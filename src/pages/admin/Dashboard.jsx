import { useEffect, useState } from 'react';
import { Link, useLocation, useOutletContext } from 'react-router-dom';
import { supabase } from '../../utils/supabase';
import { removeByUrls } from '../../utils/storage';
import { formatDateTime } from '../../utils/helpers';
import { THEMES } from '../../utils/themes';
import { useAuth } from '../../context/AuthContext';

export default function Dashboard() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [q, setQ] = useState('');
  const flash = useLocation().state?.flash;
  const { base, scope } = useOutletContext();
  const { user } = useAuth();
  const all = scope === 'all';

  useEffect(() => {
    let query = all
      ? supabase.from('projects').select('*, owner:profiles(email, full_name)')
      : supabase.from('projects').select('*').eq('owner_id', user.id);
    query.order('birthday_at', { ascending: false }).then(({ data, error }) => {
      if (error) setError(error.message);
      else setProjects(data);
    });
  }, [all, user.id]);

  const shown = projects?.filter((p) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return [p.name, p.slug, p.owner?.email, p.owner?.full_name].some((v) => v?.toLowerCase().includes(needle));
  });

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
        <h1>
          {all ? 'All surprises' : 'My surprises'}
          {projects && <small className="count">{projects.length}</small>}
        </h1>
        {all && projects?.length > 0 && <input className="search" placeholder="Search name, link or owner…" value={q} onChange={(e) => setQ(e.target.value)} />}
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
          <Link to={`${base}/new`} className="btn btn-primary">
            Create the first one
          </Link>
        </div>
      )}
      <div className="project-grid">
        {shown?.map((p) => {
          const released = new Date(p.birthday_at) <= new Date();
          return (
            <article className="project-card" key={p.id}>
              <div className="pc-thumb" style={{ background: THEMES[p.theme]?.vars['--bg'] }}>
                {p.photo_url ? <img src={p.photo_url} alt="" /> : <span>🎂</span>}
              </div>
              <div className="pc-body">
                <h3>{p.name}</h3>
                <p className="pc-url">/{p.slug}</p>
                {all && (
                  <p className="muted small owner">
                    👤 {p.owner ? `${p.owner.full_name || 'No name'} · ${p.owner.email}` : p.owner_id ? 'Unknown owner' : 'No owner'}
                  </p>
                )}
                <p className="muted small">{formatDateTime(p.birthday_at, p.timezone)}</p>
                <p className="chips">
                  <span className={`chip ${released ? 'chip-live' : 'chip-wait'}`}>{released ? 'Released' : 'Countdown'}</span>
                  <span className="chip">{THEMES[p.theme]?.label || p.theme}</span>
                  <span className="chip">{p.collage_urls?.length || 0} photos</span>
                  {p.video_url && <span className="chip">video</span>}
                  {p.has_early_password && <span className="chip">🔑 early access</span>}
                </p>
                <div className="pc-actions">
                  <a href={`/${p.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                    View
                  </a>
                  <button className="btn btn-ghost btn-sm" onClick={() => copy(p.slug)}>
                    {copied === p.slug ? 'Copied!' : 'Copy link'}
                  </button>
                  <Link to={`${base}/edit/${p.id}`} className="btn btn-primary btn-sm">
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
