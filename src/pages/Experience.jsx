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

export default function Experience({ demoProject }) {
  const { slug } = useParams();
  const [state, setState] = useState(demoProject ? { status: 'ready', project: demoProject } : { status: 'loading' });

  useEffect(() => {
    if (demoProject) return;
    let cancel = false;
    setState({ status: 'loading' });
    supabase
      .from('projects')
      .select('*')
      .eq('slug', slug)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancel) return;
        if (error) setState({ status: 'error', message: error.message });
        else if (!data) setState({ status: 'missing' });
        else setState({ status: 'ready', project: data });
      });
    return () => {
      cancel = true;
    };
  }, [slug, demoProject]);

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
  return <Show project={state.project} />;
}

function Show({ project }) {
  const target = useMemo(() => new Date(project.birthday_at).getTime(), [project.birthday_at]);
  const [released, setReleased] = useState(() => Date.now() >= target);
  const [burst, setBurst] = useState(0);
  const fire = useCallback(() => setBurst((b) => b + 1), []);

  return (
    <ThemeFrame theme={project.theme}>
      <Confetti burst={burst} />
      {released ? (
        <WishFlow project={project} onBurst={fire} />
      ) : (
        <main className={`center-screen ts-${project.text_style}`}>
          <div className="gift">🎁</div>
          <p className="cd-eyebrow">A little surprise for</p>
          <h1 className="wish-name cd-name">
            <StyledName text={project.name} textStyle={project.text_style} />
          </h1>
          <p className="cd-eyebrow">is ready to be unwrapped in</p>
          <Countdown
            target={target}
            onComplete={() => {
              setReleased(true);
              fire();
            }}
          />
          <p className="cd-date">{formatDateTime(project.birthday_at, project.timezone)}</p>
        </main>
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
