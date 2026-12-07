import { Link } from 'react-router-dom';
import ThemeFrame from '../components/ThemeFrame';

export default function Home() {
  return (
    <ThemeFrame theme="golden">
      <main className="center-screen">
        <div className="gift">🎂</div>
        <h1 className="brand-title">Birthly</h1>
        <p className="msg-text">Beautiful, themed birthday surprises with a countdown, a memory chest and a video reveal.</p>
        <div className="home-actions">
          <Link to="/signup" className="btn btn-primary">
            ✨ Create your own
          </Link>
          <Link to="/login" className="btn btn-ghost">
            Sign in
          </Link>
        </div>
      </main>
    </ThemeFrame>
  );
}
