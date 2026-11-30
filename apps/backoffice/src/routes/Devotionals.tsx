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

export function Devotionals() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "devotionals", statusFilter, page],
    queryFn: () => adminApi.listDevotionals(statusFilter ? { page, status: statusFilter } : { page }),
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
      <aside className={styles.sidebar}>
        <div className={styles.wordmark}>Daily Word</div>
        <nav className={styles.nav}>
          <a className={styles.navItem} href="/">Dashboard</a>
          <a className={styles.navItem} href="/devotionals" aria-current="page">Devotionals</a>
          <a className={styles.navItem} href="/team">Team</a>
          <a className={styles.navItem} href="/voices">Voices</a>
        </nav>
      </aside>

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

          {isLoading && (
            <>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className={styles.row}>
                  <span className={styles.colDate}><Skeleton width="80px" height={16} /></span>
                  <span className={styles.colTitle}><Skeleton width="60%" height={16} /></span>
                  <span className={styles.colStatus}><Skeleton width="80px" height={24} borderRadius="12px" /></span>
                  <span className={styles.colActions}><Skeleton width="60px" height={32} borderRadius="6px" /></span>
                </div>
              ))}
            </>
          )}

          {!isLoading && rows.length === 0 && (
            <div className={styles.empty}>
              <p className={styles.emptyText}>No devotionals yet.</p>
              <Button variant="primary" onClick={() => navigate("/devotionals/new")}>
                Create the first one
              </Button>
            </div>
          )}

          {rows.map((row) => (
            <div key={row.id} className={styles.row}>
              <span className={styles.colDate}>{row.date}</span>
              <span className={styles.colTitle}>
                <Link className={styles.titleLink} to={`/devotionals/${row.id}`}>
                  {row.title ?? "Untitled"}
                </Link>
              </span>
              <span className={styles.colStatus}>
                <StatusChip status={row.status ?? "draft"} />
              </span>
              <span className={styles.colActions}>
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
    </div>
  );
}
