import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { supabase } from '../../utils/supabase';
import { removeByUrls } from '../../utils/storage';
import { formatDateTime } from '../../utils/helpers';
import { THEMES } from '../../utils/themes';

export default function Dashboard() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const flash = useLocation().state?.flash;

  async function load() {
    const { data, error } = await supabase.from('projects').select('*').order('birthday_at', { ascending: false });
    if (error) setError(error.message);
    else setProjects(data);
  }
  useEffect(() => {
    load();
  }, []);

  async function remove(p) {
    if (!confirm(`Delete "${p.name}" (/${p.slug}) and all its uploaded files?`)) return;
    const { error } = await supabase.from('projects').delete().eq('id', p.id);
    if (error) return alert(error.message);
    await removeByUrls([p.photo_url, p.video_url, ...(p.collage_urls || [])]).catch(() => {});
    setProjects((list) => list.filter((x) => x.id !== p.id));
  }

  function copy(slug) {
    navigator.clipboard?.writeText(`${window.location.origin}/${slug}`);
    setCopied(slug);
    setTimeout(() => setCopied(''), 1500);
  }

  return (
    <>
      <div className="page-head">
        <h1>Your surprises</h1>
      </div>
      {flash && <p className="flash">{flash}</p>}
      {error && (
        <p className="form-error">
          {error}
          {/projects/.test(error) && ' — run supabase/schema.sql in the Supabase SQL editor first.'}
        </p>
      )}
      {projects === null && !error && <p className="muted">Loading…</p>}
      {projects?.length === 0 && (
        <div className="empty">
          <div className="gift">🎁</div>
          <p>No surprises yet.</p>
          <Link to="/admin/new" className="btn btn-primary">
            Create the first one
          </Link>
        </div>
      )}
      <div className="project-grid">
        {projects?.map((p) => {
          const released = new Date(p.birthday_at) <= new Date();
          return (
            <article className="project-card" key={p.id}>
              <div className="pc-thumb" style={{ background: THEMES[p.theme]?.vars['--bg'] }}>
                {p.photo_url ? <img src={p.photo_url} alt="" /> : <span>🎂</span>}
              </div>
              <div className="pc-body">
                <h3>{p.name}</h3>
                <p className="pc-url">/{p.slug}</p>
                <p className="muted small">{formatDateTime(p.birthday_at, p.timezone)}</p>
                <p className="chips">
                  <span className={`chip ${released ? 'chip-live' : 'chip-wait'}`}>{released ? 'Released' : 'Countdown'}</span>
                  <span className="chip">{THEMES[p.theme]?.label || p.theme}</span>
                  <span className="chip">{p.collage_urls?.length || 0} photos</span>
                  {p.video_url && <span className="chip">video</span>}
                </p>
                <div className="pc-actions">
                  <a href={`/${p.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                    View
                  </a>
                  <button className="btn btn-ghost btn-sm" onClick={() => copy(p.slug)}>
                    {copied === p.slug ? 'Copied!' : 'Copy link'}
                  </button>
                  <Link to={`/admin/edit/${p.id}`} className="btn btn-primary btn-sm">
                    Edit
                  </Link>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>
                    Delete
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
