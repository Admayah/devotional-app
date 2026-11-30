import { Link } from "react-router-dom";
import { Button } from "@devotional/ui";
import styles from "./Welcome.module.css";

export function Welcome() {
  return (
    <div className={styles.root}>
      <div className={styles.inner}>
        <div className={styles.wordmark}>Daily Word</div>
        <p className={styles.headline}>A quiet moment with God, every day.</p>
        <div className={styles.actions}>
          <Button fullWidth>
            <Link to="/sign-in" className={styles.link}>Get started</Link>
          </Button>
        </div>
        <p className={styles.legal}>
          <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a>
        </p>
      </div>
    </div>
  );
}
