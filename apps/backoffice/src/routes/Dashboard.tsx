import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Skeleton } from "@devotional/ui";
import styles from "./Dashboard.module.css";

interface DashboardData {
  awaitingReview: number;
  publishedThisWeek: number;
  activeReaders: number;
  next7Days: Array<{ id: string; date: string; status: string; title: string | null }>;
}

async function fetchDashboard(signal: AbortSignal): Promise<DashboardData> {
  const token = localStorage.getItem("admin_at");
  const res = await fetch("/v1/admin/dashboard", {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error("Failed to load dashboard");
  return res.json() as Promise<DashboardData>;
}

function StatCard({ label, value, isError }: { label: string; value: number | undefined; isError: boolean }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statLabel}>{label}</span>
      {isError ? (
        <span className={styles.statError}>—</span>
      ) : value === undefined ? (
        <Skeleton width="40%" height={32} />
      ) : (
        <span className={styles.statValue}>{value.toLocaleString()}</span>
      )}
    </div>
  );
}

function statusBadge(status: string) {
  const map: Record<string, string | undefined> = {
    scheduled: styles.badgeScheduled,
    in_review: styles.badgeReview,
    draft: styles.badgeDraft,
  };
  return `${styles.badge} ${map[status] ?? ""}`;
}

export function Dashboard() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: ({ signal }) => fetchDashboard(signal),
  });

  return (
    <div className={styles.root}>
      {/* ── Sidebar ── */}
      <aside className={styles.sidebar}>
        <div className={styles.wordmark}>Daily Word</div>
        <nav className={styles.nav}>
          <a className={styles.navItem} href="/" aria-current="page">Dashboard</a>
          <a className={styles.navItem} href="/devotionals">Devotionals</a>
          <a className={styles.navItem} href="/team">Team</a>
          <a className={styles.navItem} href="/voices">Voices</a>
        </nav>
      </aside>

      {/* ── Main ── */}
      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>Dashboard</h1>
        </header>

        {/* Stats */}
        <section className={styles.stats}>
          <StatCard label="Published this week"      value={data?.publishedThisWeek} isError={isError} />
          <StatCard label="Pending review"            value={data?.awaitingReview}    isError={isError} />
          <StatCard label="Scheduled next 7 days"    value={data?.next7Days.length}  isError={isError} />
          <StatCard label="Active readers"            value={data?.activeReaders}     isError={isError} />
        </section>

        {/* Upcoming */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Upcoming devotionals</h2>
          <div className={styles.list}>
            {isLoading && Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={styles.listItem}>
                <Skeleton width="20%" height={16} />
                <Skeleton width="50%" height={20} />
                <Skeleton width="15%" height={24} borderRadius="12px" />
              </div>
            ))}

            {isError && (
              <div className={styles.listError}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><circle cx="12" cy="16" r=".5" fill="currentColor"/>
                </svg>
                <p>Couldn't load data.</p>
                <button className={styles.retryBtn} onClick={() => void refetch()}>Retry</button>
              </div>
            )}

            {!isLoading && !isError && data?.next7Days.length === 0 && (
              <div className={styles.emptyUpcoming}>
                <svg className={styles.emptyIcon} viewBox="0 0 48 48" fill="none" aria-hidden>
                  <rect x="6" y="10" width="36" height="32" rx="4" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M6 18h36" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M16 6v8M32 6v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  <path d="M18 28h12M24 22v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <p className={styles.emptyHeading}>Nothing scheduled this week</p>
                <p className={styles.emptyHint}>Create a devotional and schedule it to see it here.</p>
                <Link className={styles.emptyAction} to="/devotionals/new">New devotional</Link>
              </div>
            )}

            {data?.next7Days.map((d) => (
              <a key={d.id} className={styles.listItem} href={`/devotionals/${d.id}`}>
                <span className={styles.listDate}>{d.date}</span>
                <span className={styles.listTitle}>{d.title ?? "Untitled"}</span>
                <span className={statusBadge(d.status)}>{d.status.replace("_", " ")}</span>
              </a>
            ))}
          </div>
        </section>
      </main>

      {/* ── Mobile bottom nav ── */}
      <nav className={styles.mobileNav} aria-label="Main navigation">
        <a className={`${styles.mobileNavItem} ${styles.mobileNavActive}`} href="/">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 12L12 3l9 9"/><path d="M9 21V12h6v9"/>
          </svg>
          Dashboard
        </a>
        <a className={styles.mobileNavItem} href="/devotionals">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
          Devotionals
        </a>
        <a className={styles.mobileNavItem} href="/team">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          Team
        </a>
      </nav>
    </div>
  );
}
