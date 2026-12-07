import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../utils/supabase';
import { extFor, pool, removeByUrls, resizeImage, uploadFile } from '../../utils/storage';
import { browserTimeZone, formatDateTime, slugify, timeZoneOptions, utcToZonedInput, validateSlug, zonedToUtc } from '../../utils/helpers';
import { DEFAULT_TEXT_STYLE, DEFAULT_THEME, TEXT_STYLES, THEMES } from '../../utils/themes';
import ThemeFrame from '../../components/ThemeFrame';
import WishCard from '../../components/WishCard';

const MAX_COLLAGE = 16;
const ZONES = timeZoneOptions();
const MAX_VIDEO_MB = 50;
let keySeed = 0;
const nextKey = () => `k${keySeed++}`;

export default function Editor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const nav = useNavigate();
  const projectId = useRef(id || crypto.randomUUID());

  const [loaded, setLoaded] = useState(!isEdit);
  const [initial, setInitial] = useState(null);
  const [form, setForm] = useState({
    slug: '',
    name: '',
    birthday_at: '',
    timezone: browserTimeZone(),
    title: 'Happy Birthday!',
    description: '',
    theme: DEFAULT_THEME,
    text_style: DEFAULT_TEXT_STYLE,
  });
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [slugState, setSlugState] = useState('idle'); // idle | checking | ok | taken
  const [photo, setPhoto] = useState(null); // { url, file? }
  const [collage, setCollage] = useState([]); // [{ key, url, file? }]
  const [video, setVideo] = useState(null); // { url, file? }
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [replay, setReplay] = useState(0);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // load existing project
  useEffect(() => {
    if (!isEdit) return;
    supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) {
          setError(error?.message || 'Project not found');
          return;
        }
        setInitial(data);
        setForm({
          slug: data.slug,
          name: data.name,
          birthday_at: utcToZonedInput(data.birthday_at, data.timezone || 'UTC'),
          timezone: data.timezone || 'UTC',
          title: data.title,
          description: data.description,
          theme: data.theme,
          text_style: data.text_style,
        });
        setPhoto(data.photo_url ? { url: data.photo_url } : null);
        setCollage((data.collage_urls || []).map((url) => ({ key: nextKey(), url })));
        setVideo(data.video_url ? { url: data.video_url } : null);
        setLoaded(true);
      });
  }, [id, isEdit]);

  // slug availability (debounced)
  const slugError = form.slug ? validateSlug(form.slug) : null;
  useEffect(() => {
    if (!form.slug || slugError) return setSlugState('idle');
    setSlugState('checking');
    const t = setTimeout(async () => {
      const { data } = await supabase.from('projects').select('id').eq('slug', form.slug).neq('id', projectId.current).maybeSingle();
      setSlugState(data ? 'taken' : 'ok');
    }, 350);
    return () => clearTimeout(t);
  }, [form.slug, slugError]);

  function onNameChange(v) {
    setForm((f) => ({ ...f, name: v, slug: slugTouched ? f.slug : slugify(v) }));
  }

  // ───── file handlers ─────
  function pickPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please choose an image file for the photo.');
    if (photo?.file) URL.revokeObjectURL(photo.url);
    setPhoto({ url: URL.createObjectURL(file), file });
  }

  function pickCollage(e) {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    const room = MAX_COLLAGE - collage.length;
    if (files.length > room) setError(`Only ${MAX_COLLAGE} collage images are allowed — added the first ${room}.`);
    setCollage((c) => [...c, ...files.slice(0, Math.max(room, 0)).map((file) => ({ key: nextKey(), url: URL.createObjectURL(file), file }))]);
  }

  function moveCollage(i, dir) {
    setCollage((c) => {
      const j = i + dir;
      if (j < 0 || j >= c.length) return c;
      const copy = [...c];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  function removeCollage(i) {
    setCollage((c) => {
      if (c[i].file) URL.revokeObjectURL(c[i].url);
      return c.filter((_, k) => k !== i);
    });
  }

  function pickVideo(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('video/')) return setError('Please choose a video file.');
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) return setError(`Video is larger than ${MAX_VIDEO_MB} MB (Supabase free-tier limit). Please compress it.`);
    if (video?.file) URL.revokeObjectURL(video.url);
    setVideo({ url: URL.createObjectURL(file), file });
  }

  // ───── save ─────
  async function save(e) {
    e.preventDefault();
    setError('');
    const se = validateSlug(form.slug);
    if (se) return setError(se);
    if (slugState === 'taken') return setError('That URL path is already used by another project.');
    if (!form.name.trim()) return setError('Please enter a name.');
    if (!form.birthday_at) return setError('Please pick the birthday date and time.');

    setSaving(true);
    const uploaded = [];
    try {
      const pid = projectId.current;
      const stamp = Date.now();

      let photoUrl = photo?.url || null;
      if (photo?.file) {
        setStatus('Uploading photo…');
        const blob = await resizeImage(photo.file, 1600);
        photoUrl = await uploadFile(`${pid}/photo-${stamp}.${extFor(blob)}`, blob);
        uploaded.push(photoUrl);
      }

      let done = 0;
      const pending = collage.filter((c) => c.file).length;
      const collageUrls = await pool(collage, 3, async (c, i) => {
        if (!c.file) return c.url;
        const blob = await resizeImage(c.file, 1800);
        const url = await uploadFile(`${pid}/collage/${stamp}-${i}.${extFor(blob)}`, blob);
        uploaded.push(url);
        setStatus(`Uploading collage images… ${++done}/${pending}`);
        return url;
      });

      let videoUrl = video?.url || null;
      if (video?.file) {
        setStatus('Uploading video… (this can take a minute)');
        videoUrl = await uploadFile(`${pid}/video-${stamp}.${extFor(video.file)}`, video.file);
        uploaded.push(videoUrl);
      }

      setStatus('Saving…');
      const row = {
        slug: form.slug,
        name: form.name.trim(),
        birthday_at: zonedToUtc(form.birthday_at, form.timezone).toISOString(),
        timezone: form.timezone,
        title: form.title.trim(),
        description: form.description.trim(),
        photo_url: photoUrl,
        theme: form.theme,
        text_style: form.text_style,
        collage_urls: collageUrls,
        video_url: videoUrl,
        updated_at: new Date().toISOString(),
      };
      const { error: dbErr } = isEdit
        ? await supabase.from('projects').update(row).eq('id', pid)
        : await supabase.from('projects').insert({ id: pid, ...row });
      if (dbErr) throw dbErr;

      // delete files that are no longer referenced
      if (initial) {
        const keep = new Set([photoUrl, videoUrl, ...collageUrls]);
        const old = [initial.photo_url, initial.video_url, ...(initial.collage_urls || [])].filter((u) => u && !keep.has(u));
        await removeByUrls(old).catch(() => {});
      }
      nav('/admin', { state: { flash: `Saved! Your surprise is live at /${form.slug}` } });
    } catch (err) {
      await removeByUrls(uploaded).catch(() => {});
      setError(err.code === '23505' ? 'That URL path is already taken.' : err.message || 'Something went wrong while saving.');
    } finally {
      setSaving(false);
      setStatus('');
    }
  }

  const preview = useMemo(
    () => ({
      name: form.name || 'Your Name',
      title: form.title,
      description: form.description || 'Your birthday wish description will appear here.',
      photo_url: photo?.url,
      text_style: form.text_style,
    }),
    [form.name, form.title, form.description, form.text_style, photo]
  );

  if (!loaded)
    return error ? (
      <p className="form-error">{error}</p>
    ) : (
      <p className="muted">Loading…</p>
    );

  return (
    <form className="editor" onSubmit={save}>
      <div className="page-head">
        <h1>{isEdit ? `Edit · ${initial?.name || ''}` : 'New surprise'}</h1>
        <Link to="/admin" className="btn btn-ghost btn-sm">
          ← Back
        </Link>
      </div>

      <div className="editor-grid">
        <div className="editor-col">
          <section className="card">
            <h2>1 · Link</h2>
            <label className="field">
              <span>Custom URL path</span>
              <div className="slug-input">
                <em>{window.location.host}/</em>
                <input
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-/, '').slice(0, 60));
                  }}
                  placeholder="aarav-turns-25"
                  required
                />
              </div>
              <small className={slugError || slugState === 'taken' ? 'bad' : slugState === 'ok' ? 'good' : 'muted'}>
                {slugError ||
                  (slugState === 'checking' && 'Checking availability…') ||
                  (slugState === 'taken' && 'Already in use — choose another') ||
                  (slugState === 'ok' && '✓ Available') ||
                  'Lowercase letters, numbers and hyphens'}
              </small>
            </label>
          </section>

          <section className="card">
            <h2>2 · Details</h2>
            <label className="field">
              <span>Name</span>
              <input value={form.name} onChange={(e) => onNameChange(e.target.value)} placeholder="Aarav" required />
            </label>
            <div className="row2">
              <label className="field">
                <span>Birthday date &amp; time</span>
                <input type="datetime-local" value={form.birthday_at} onChange={(e) => set('birthday_at', e.target.value)} required />
              </label>
              <label className="field">
                <span>Timezone</span>
                <select value={form.timezone} onChange={(e) => set('timezone', e.target.value)}>
                  {!ZONES.popular.includes(form.timezone) && !ZONES.rest.includes(form.timezone) && <option>{form.timezone}</option>}
                  <optgroup label="Popular">
                    {ZONES.popular.map((z) => (
                      <option key={z} value={z}>
                        {z.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="All timezones">
                    {ZONES.rest.map((z) => (
                      <option key={z} value={z}>
                        {z.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
            </div>
            {form.birthday_at && (
              <p className="muted small tz-note">
                The countdown ends at {form.birthday_at.replace('T', ' ')} in {form.timezone.replace(/_/g, ' ')} — that is{' '}
                {formatDateTime(zonedToUtc(form.birthday_at, form.timezone).toISOString())} your time.
              </p>
            )}
            <label className="field">
              <span>Wish title</span>
              <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Happy Birthday!" maxLength={80} />
            </label>
            <label className="field">
              <span>Wish description</span>
              <textarea rows={5} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Write something heartfelt…" maxLength={1200} />
            </label>
            <div className="field">
              <span>Photo</span>
              <div className="photo-pick">
                <div className="photo-thumb">{photo ? <img src={photo.url} alt="" /> : <span>🎂</span>}</div>
                <div>
                  <label className="btn btn-ghost btn-sm file-btn">
                    {photo ? 'Change photo' : 'Upload photo'}
                    <input type="file" accept="image/*" onChange={pickPhoto} hidden />
                  </label>
                  {photo && (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setPhoto(null)}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <h2>3 · Theme</h2>
            <div className="field">
              <span>Overall theme</span>
              <div className="theme-grid">
                {Object.entries(THEMES).map(([key, t]) => (
                  <button
                    type="button"
                    key={key}
                    className={`theme-opt ${form.theme === key ? 'sel' : ''}`}
                    style={{ background: t.vars['--bg'], color: t.vars['--ink'] }}
                    onClick={() => set('theme', key)}
                  >
                    <i style={{ background: t.vars['--accent'] }} />
                    {t.label}
                    {key === DEFAULT_THEME && <small>default</small>}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span>Name, title &amp; description style</span>
              <div className="style-grid">
                {Object.entries(TEXT_STYLES).map(([key, s]) => (
                  <button type="button" key={key} className={`style-opt ts-${key} ${form.text_style === key ? 'sel' : ''}`} onClick={() => set('text_style', key)}>
                    <b>{s.label}</b>
                    <small>{s.hint}</small>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="card">
            <h2>
              4 · Collage images{' '}
              <small>
                {collage.length}/{MAX_COLLAGE}
              </small>
            </h2>
            <p className="muted small">Shown as a collage when the memory chest is opened. Use the arrows to reorder.</p>
            <div className="thumb-grid">
              {collage.map((c, i) => (
                <div className="thumb" key={c.key}>
                  <img src={c.url} alt="" />
                  <div className="thumb-ctl">
                    <button type="button" onClick={() => moveCollage(i, -1)} disabled={i === 0} aria-label="Move earlier">
                      ◀
                    </button>
                    <button type="button" onClick={() => removeCollage(i)} aria-label="Remove">
                      ✕
                    </button>
                    <button type="button" onClick={() => moveCollage(i, 1)} disabled={i === collage.length - 1} aria-label="Move later">
                      ▶
                    </button>
                  </div>
                </div>
              ))}
              {collage.length < MAX_COLLAGE && (
                <label className="thumb thumb-add">
                  <span>＋</span>
                  <small>Add images</small>
                  <input type="file" accept="image/*" multiple onChange={pickCollage} hidden />
                </label>
              )}
            </div>
          </section>

          <section className="card">
            <h2>5 · Video <small>optional</small></h2>
            <p className="muted small">Revealed from a second chest after the collage. MP4 or WebM, up to {MAX_VIDEO_MB} MB.</p>
            {video ? (
              <div className="video-pick">
                <video src={video.url} controls preload="metadata" />
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setVideo(null)}>
                  Remove video
                </button>
              </div>
            ) : (
              <label className="btn btn-ghost file-btn">
                Upload video
                <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={pickVideo} hidden />
              </label>
            )}
          </section>
        </div>

        <aside className="editor-side">
          <div className="preview-card">
            <div className="preview-head">
              <b>Live preview</b>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReplay((r) => r + 1)}>
                ↻ Replay animation
              </button>
            </div>
            <ThemeFrame theme={form.theme} contained>
              <div className="preview-body">
                <WishCard key={`${form.text_style}-${replay}`} project={preview} instant={replay === 0} compact />
              </div>
            </ThemeFrame>
          </div>

          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary btn-block btn-lg" disabled={saving}>
            {saving ? status || 'Saving…' : isEdit ? 'Save changes' : 'Create surprise'}
          </button>
          {isEdit && (
            <a href={`/${form.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-block">
              Open public page ↗
            </a>
          )}
        </aside>
      </div>
    </form>
  );
}
