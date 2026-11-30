import { useQuery } from "@tanstack/react-query";
import styles from "./Dashboard.module.css";
import { Skeleton } from "@devotional/ui";

interface DashboardData {
  awaitingReview: number;
  publishedThisWeek: number;
  activeReaders: number;
  next7Days: Array<{ id: string; date: string; status: string; title: string | null }>;
}

async function fetchDashboard(): Promise<DashboardData> {
  const token = localStorage.getItem("admin_at");
  const res = await fetch("/v1/admin/dashboard", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error("Failed to load dashboard");
  return res.json() as Promise<DashboardData>;
}

function StatCard({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statLabel}>{label}</span>
      {value === undefined ? (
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
  const { data, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: fetchDashboard });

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
          <StatCard label="Published this week" value={data?.publishedThisWeek} />
          <StatCard label="Pending review" value={data?.awaitingReview} />
          <StatCard label="Scheduled next 7 days" value={data?.next7Days.length} />
          <StatCard label="Active readers" value={data?.activeReaders} />
        </section>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Upcoming devotionals</h2>
          <div className={styles.list}>
            {isLoading &&
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className={styles.listItem}>
                  <Skeleton width="20%" height={16} />
                  <Skeleton width="50%" height={20} />
                  <Skeleton width="15%" height={24} borderRadius="12px" />
                </div>
              ))}
            {!isLoading && data?.next7Days.length === 0 && (
              <p className={styles.empty}>No devotionals scheduled for the next 7 days.</p>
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
    </div>
  );
}
