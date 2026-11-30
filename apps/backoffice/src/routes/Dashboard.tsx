import styles from "./Dashboard.module.css";
import { Skeleton } from "@devotional/ui";

export function Dashboard() {
  return (
    <div className={styles.root}>
      <aside className={styles.sidebar}>
        <div className={styles.wordmark}>Daily Word</div>
        <nav className={styles.nav}>
          <a className={styles.navItem} href="/" aria-current="page">Dashboard</a>
          <a className={styles.navItem} href="/devotionals">Devotionals</a>
          <a className={styles.navItem} href="/team">Team</a>
          <a className={styles.navItem} href="/voices">Voices</a>
        </nav>
      </aside>
      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>Dashboard</h1>
        </header>
        <section className={styles.stats}>
          {["Published this week", "Pending review", "Scheduled", "Active readers"].map((label) => (
            <div key={label} className={styles.statCard}>
              <span className={styles.statLabel}>{label}</span>
              <Skeleton width="40%" height={32} />
            </div>
          ))}
        </section>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Upcoming devotionals</h2>
          <div className={styles.list}>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={styles.listItem}>
                <Skeleton width="20%" height={16} />
                <Skeleton width="50%" height={20} />
                <Skeleton width="15%" height={24} borderRadius="12px" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
