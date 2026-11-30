import { Link } from "react-router-dom";
import styles from "./Welcome.module.css";

export function Welcome() {
  return (
    <div className={styles.root}>
      {/* ── Brand hero ── */}
      <div className={styles.hero}>
        <div className={styles.flame} aria-hidden>
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M32 6C32 6 52 20 52 36C52 47.0 43.0 56 32 56C21.0 56 12 47.0 12 36C12 20 32 6 32 6Z"
              fill="white" fillOpacity="0.92"
            />
            <path
              d="M32 24C32 24 42 32 42 39C42 44.5 37.5 49 32 49C26.5 49 22 44.5 22 39C22 32 32 24 32 24Z"
              fill="#C1603A" fillOpacity="0.45"
            />
          </svg>
        </div>
        <p className={styles.wordmark}>Daily Word</p>
        <h1 className={styles.headline}>
          A quiet moment<br />with God, every day.
        </h1>
      </div>

      {/* ── CTA section ── */}
      <div className={styles.actions}>
        <Link to="/sign-in" className={styles.cta}>Get started</Link>
        <p className={styles.legal}>
          <a href="/terms">Terms</a>
          {" · "}
          <a href="/privacy">Privacy</a>
        </p>
      </div>
    </div>
  );
}
