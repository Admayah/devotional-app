import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { StatusChip, Button, Skeleton } from "@devotional/ui";
import { adminApi } from "../lib/api.js";
import styles from "./Devotionals.module.css";

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "in_review", label: "In review" },
  { value: "scheduled", label: "Scheduled" },
];

function EmptyState({ statusFilter, onNew }: { statusFilter: string; onNew: () => void }) {
  const isFiltered = statusFilter !== "";
  const label = STATUS_FILTERS.find((f) => f.value === statusFilter)?.label ?? statusFilter;

  return (
    <div className={styles.empty}>
      <svg className={styles.emptyIcon} viewBox="0 0 48 48" fill="none" aria-hidden>
        <rect x="10" y="4" width="28" height="40" rx="3" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M17 14h14M17 21h14M17 28h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        {isFiltered && (
          <path d="M30 32l8 8M38 32l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
        )}
      </svg>
      <p className={styles.emptyHeading}>
        {isFiltered ? `No ${label.toLowerCase()} devotionals` : "No devotionals yet"}
      </p>
      <p className={styles.emptyHint}>
        {isFiltered
          ? `Nothing matches the "${label}" filter right now.`
          : "Create your first devotional to get started."}
      </p>
      {!isFiltered && (
        <Button variant="primary" onClick={onNew}>New devotional</Button>
      )}
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className={styles.errorState}>
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><circle cx="12" cy="16" r=".5" fill="currentColor"/>
      </svg>
      <p>Couldn't load devotionals.</p>
      <button className={styles.retryBtn} onClick={onRetry}>Retry</button>
    </div>
  );
}

export function Devotionals() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin", "devotionals", statusFilter, page],
    queryFn: ({ signal }) =>
      adminApi.listDevotionals(statusFilter ? { page, status: statusFilter } : { page }, signal),
    staleTime: 30_000,
  });

  const { mutate: schedule } = useMutation({
    mutationFn: (id: string) => adminApi.scheduleDevotional(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin", "devotionals"] }),
  });

  const rows = data?.data ?? [];
  const total = data?.total ?? 0;

  return (
    <div className={styles.root}>
      {/* ── Sidebar ── */}
      <aside className={styles.sidebar}>
        <div className={styles.wordmark}>Daily Word</div>
        <nav className={styles.nav}>
          <a className={styles.navItem} href="/">Dashboard</a>
          <a className={styles.navItem} href="/devotionals" aria-current="page">Devotionals</a>
          <a className={styles.navItem} href="/team">Team</a>
          <a className={styles.navItem} href="/voices">Voices</a>
        </nav>
      </aside>

      {/* ── Main ── */}
      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>Devotionals</h1>
          <Button variant="primary" onClick={() => navigate("/devotionals/new")}>
            + New devotional
          </Button>
        </header>

        <div className={styles.filters}>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              className={[styles.filterBtn, statusFilter === f.value ? styles.filterActive : ""].join(" ")}
              onClick={() => { setStatusFilter(f.value); setPage(1); }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className={styles.table}>
          <div className={styles.thead}>
            <span className={styles.colDate}>Date</span>
            <span className={styles.colTitle}>Title</span>
            <span className={styles.colStatus}>Status</span>
            <span className={styles.colActions}>Actions</span>
          </div>

          {isLoading && Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={styles.row}>
              <span className={styles.colDate}><Skeleton width="80px" height={16} /></span>
              <span className={styles.colTitle}><Skeleton width="60%" height={16} /></span>
              <span className={styles.colStatus}><Skeleton width="80px" height={24} borderRadius="12px" /></span>
              <span className={styles.colActions}><Skeleton width="60px" height={32} borderRadius="6px" /></span>
            </div>
          ))}

          {isError && <ErrorState onRetry={() => void refetch()} />}

          {!isLoading && !isError && rows.length === 0 && (
            <EmptyState statusFilter={statusFilter} onNew={() => navigate("/devotionals/new")} />
          )}

          {rows.map((row) => (
            <div key={row.id} className={styles.row}>
              <span className={styles.colDate} data-label="Date">{row.date}</span>
              <span className={styles.colTitle} data-label="Title">
                <Link className={styles.titleLink} to={`/devotionals/${row.id}`}>
                  {row.title ?? "Untitled"}
                </Link>
              </span>
              <span className={styles.colStatus} data-label="Status">
                <StatusChip status={row.status ?? "draft"} />
              </span>
              <span className={styles.colActions} data-label="Actions">
                <div className={styles.actionGroup}>
                  <Button variant="secondary" size="sm" onClick={() => navigate(`/devotionals/${row.id}`)}>
                    Edit
                  </Button>
                  {row.status === "in_review" && (
                    <Button variant="primary" size="sm" onClick={() => schedule(row.id)}>
                      Schedule
                    </Button>
                  )}
                </div>
              </span>
            </div>
          ))}
        </div>

        {total > 20 && (
          <div className={styles.pagination}>
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className={styles.pageInfo}>Page {page} · {total} total</span>
            <Button variant="secondary" disabled={rows.length < 20} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        )}
      </main>

      {/* ── Mobile bottom nav ── */}
      <nav className={styles.mobileNav} aria-label="Main navigation">
        <a className={styles.mobileNavItem} href="/">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 12L12 3l9 9"/><path d="M9 21V12h6v9"/>
          </svg>
          Dashboard
        </a>
        <a className={`${styles.mobileNavItem} ${styles.mobileNavActive}`} href="/devotionals">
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
