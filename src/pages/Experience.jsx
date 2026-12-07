import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { formatDateTime, preloadImages, wait } from '../utils/helpers';
import ThemeFrame from '../components/ThemeFrame';
import Countdown from '../components/Countdown';
import WishCard, { StyledName } from '../components/WishCard';
import Chest from '../components/Chest';
import Collage from '../components/Collage';
import Confetti from '../components/Confetti';
import Reveal from '../components/Reveal';

function Message({ emoji, title, children }) {
  return (
    <ThemeFrame theme="golden">
      <main className="center-screen">
        <div className="gift">{emoji}</div>
        <h1 className="msg-title">{title}</h1>
        <p className="msg-text">{children}</p>
        <Link to="/" className="btn-link">
          ← Birthly home
        </Link>
      </main>
    </ThemeFrame>
  );
}

const skewOf = (d) => (d?.server_now ? new Date(d.server_now).getTime() - Date.now() : 0);

export default function Experience() {
  const { slug } = useParams();
  const [state, setState] = useState({ status: 'loading' });
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const fetchProject = useCallback(() => supabase.rpc('get_project', { p_slug: slug }), [slug]);

  useEffect(() => {
    let cancel = false;
    setState({ status: 'loading' });
    fetchProject().then(({ data, error }) => {
      if (cancel) return;
      if (error) setState({ status: 'error', message: error.message });
      else if (!data) setState({ status: 'missing' });
      else setState({ status: 'ready', project: data, skew: skewOf(data) });
    });
    return () => {
      cancel = true;
    };
  }, [slug, fetchProject]);

  // The countdown hit zero on this device: ask the server for the real content (retry if our clock is a bit ahead).
  const timeUp = useCallback(async () => {
    for (let i = 0; i < 40 && alive.current; i++) {
      const { data } = await fetchProject();
      if (data && !data.locked) return setState((s) => ({ ...s, project: data }));
      await wait(1500);
    }
  }, [fetchProject]);

  // Early-access password. Resolves true when it was right.
  const unlock = useCallback(
    async (password) => {
      const { data, error } = await supabase.rpc('unlock_project', { p_slug: slug, p_password: password });
      if (error) throw error;
      if (!data) return false;
      setState((s) => ({ ...s, project: data }));
      return true;
    },
    [slug]
  );

  useEffect(() => {
    if (state.status === 'ready') document.title = `${state.project.name}'s Birthday · Birthly`;
    return () => {
      document.title = 'Birthly';
    };
  }, [state]);

  if (state.status === 'loading')
    return (
      <ThemeFrame theme="golden">
        <main className="center-screen">
          <div className="gift pulse">🎁</div>
        </main>
      </ThemeFrame>
    );
  if (state.status === 'missing')
    return (
      <Message emoji="🔍" title="Nothing here yet">
        We couldn't find a birthday surprise at <b>/{slug}</b>.
      </Message>
    );
  if (state.status === 'error')
    return (
      <Message emoji="⚠️" title="Something went wrong">
        {state.message}
      </Message>
    );
  return <Show project={state.project} skew={state.skew} onTimeUp={timeUp} onUnlock={unlock} />;
}

function EarlyAccess({ onUnlock }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  async function submit(e) {
    e.preventDefault();
    if (!pw) return;
    setBusy(true);
    setError('');
    try {
      const ok = await onUnlock(pw);
      if (!ok) {
        setError("That password isn't right. Please try again.");
        setShake((n) => n + 1);
        setPw('');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!open)
    return (
      <button type="button" className="early-link" onClick={() => setOpen(true)}>
        🔑 Have an early access password?
      </button>
    );
  return (
    <form className="early-form" onSubmit={submit}>
      <div className="early-row" key={shake} data-shake={shake > 0}>
        <input type="password" autoFocus autoComplete="off" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Early access password" />
        <button className="btn btn-primary btn-sm" disabled={busy || !pw}>
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </div>
      {error && <p className="early-error">{error}</p>}
    </form>
  );
}

function Show({ project, skew, onTimeUp, onUnlock }) {
  const target = useMemo(() => new Date(project.birthday_at).getTime(), [project.birthday_at]);
  const [burst, setBurst] = useState(0);
  const [timeIsUp, setTimeIsUp] = useState(false);
  const fire = useCallback(() => setBurst((b) => b + 1), []);

  return (
    <ThemeFrame theme={project.theme}>
      <Confetti burst={burst} />
      {project.locked ? (
        <main className={`center-screen ts-${project.text_style}`}>
          <div className="gift">🎁</div>
          <p className="cd-eyebrow">A little surprise for</p>
          <h1 className="wish-name cd-name">
            <StyledName text={project.name} textStyle={project.text_style} />
          </h1>
          <p className="cd-eyebrow">is ready to be unwrapped in</p>
          <Countdown
            target={target}
            skew={skew}
            onComplete={() => {
              setTimeIsUp(true);
              onTimeUp();
            }}
          />
          <p className="cd-date">{timeIsUp ? '✨ Unwrapping your surprise…' : formatDateTime(project.birthday_at, project.timezone)}</p>
          {project.has_early_password && <EarlyAccess onUnlock={onUnlock} />}
        </main>
      ) : (
        <WishFlow project={project} onBurst={fire} />
      )}
    </ThemeFrame>
  );
}

function WishFlow({ project, onBurst }) {
  const images = project.collage_urls || [];
  const hasCollage = images.length > 0;
  const hasVideo = Boolean(project.video_url);

  const [memOpen, setMemOpen] = useState(false);
  const [showCollage, setShowCollage] = useState(false);
  const [collageDone, setCollageDone] = useState(false);
  const [vidOpen, setVidOpen] = useState(false);
  const [vidReady, setVidReady] = useState(false);

  const memSection = useRef(null);
  const memChest = useRef(null);
  const vidSection = useRef(null);
  const video = useRef(null);

  useEffect(() => {
    const t = setTimeout(onBurst, 500);
    return () => clearTimeout(t);
  }, [onBurst]);

  const videoChestVisible = hasVideo && (!hasCollage || collageDone);

  async function openMemories() {
    if (memOpen) return;
    setMemOpen(true);
    onBurst();
    memSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    await Promise.all([preloadImages(images), wait(1100)]);
    setShowCollage(true);
  }

  async function openVideo() {
    if (vidOpen) return;
    setVidOpen(true);
    onBurst();
    vidSection.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await wait(1100);
    setVidReady(true);
  }

  useEffect(() => {
    if (vidReady) video.current?.play().catch(() => {});
  }, [vidReady]);

  return (
    <div className="flow">
      <section className="hero">
        <WishCard project={project} />
        {(hasCollage || hasVideo) && (
          <button className="scroll-hint" onClick={() => (memSection.current || vidSection.current)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
            There's more <span>↓</span>
          </button>
        )}
      </section>

      {hasCollage && (
        <section className="stage" ref={memSection}>
          <Reveal>
            <h2 className="stage-title">A chest full of memories</h2>
            <p className="stage-sub">{memOpen ? 'Here come the moments we treasure…' : 'Tap the chest to open it'}</p>
          </Reveal>
          <Reveal className="chest-wrap">
            <div ref={memChest} className="chest-anchor">
              <Chest open={memOpen} onClick={openMemories} label="Open the chest of memories" />
            </div>
          </Reveal>
          {showCollage && <Collage images={images} originRef={memChest} onDone={() => setCollageDone(true)} />}
          {collageDone && hasVideo && (
            <button className="scroll-hint" onClick={() => vidSection.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
              One more surprise <span>↓</span>
            </button>
          )}
        </section>
      )}

      {videoChestVisible && (
        <section className="stage" ref={vidSection}>
          <Reveal>
            <h2 className="stage-title">One last surprise</h2>
            <p className="stage-sub">{vidOpen ? 'Get ready…' : 'Tap the chest to play it'}</p>
          </Reveal>
          <Reveal className="chest-wrap">
            <Chest open={vidOpen} onClick={openVideo} label="Open the video chest" icon="play" tone="ruby" />
          </Reveal>
          {vidReady && (
            <div className="video-frame">
              <video ref={video} src={project.video_url} controls playsInline preload="metadata" />
            </div>
          )}
        </section>
      )}

      <footer className="flow-footer">
        <p>Made with ♥ on Birthly</p>
      </footer>
    </div>
  );
}
