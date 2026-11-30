import styles from "./Today.module.css";

export function Today() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className={styles.root}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <div>
            <p className={styles.date}>{new Date().toLocaleDateString("en-NG", { weekday: "long", month: "long", day: "numeric" })}</p>
            <p className={styles.greeting}>{greeting}</p>
          </div>
          <div className={styles.streakBadge} aria-label="Streak: 0 days">
            <span>🔥</span>
            <span>0</span>
          </div>
        </header>

        <section className={styles.card}>
          <p className={styles.cardMeta}>Today · loading…</p>
          <p className={styles.cardTitle}>Loading today's devotional…</p>
          <div className={styles.cardActions}>
            <button className={styles.btnOutline}>Listen</button>
            <button className={styles.btnPrimary}>Read</button>
          </div>
        </section>
      </div>
    </div>
  );
}
