import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Skeleton } from "@devotional/ui";
import { reader } from "../lib/api.js";
import styles from "./Streak.module.css";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const STATUS_LABEL: Record<string, string> = {
  active: "On a streak",
  grace: "Grace day — read today to keep it going",
  lost: "Streak reset — start a new one today",
  new: "Read today to start your first streak",
};

export function Streak() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ["streak"],
    queryFn: () => reader.streak(),
    staleTime: 60_000,
  });

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <button className={styles.back} onClick={() => navigate(-1)} aria-label="Go back">←</button>
        <h1 className={styles.title}>Streak</h1>
      </header>

      <div className={styles.scroll}>
        {isLoading ? (
          <div className={styles.loading}>
            <Skeleton width="120px" height={96} borderRadius="12px" />
            <Skeleton width="60%" height={16} />
          </div>
        ) : data ? (
          <>
            <div className={styles.hero}>
              <span className={styles.flame} aria-hidden="true">🔥</span>
              <span className={styles.count} aria-label={`${data.current} day streak`}>{data.current}</span>
              <span className={styles.unit}>{data.current === 1 ? "day" : "days"}</span>
              {data.status && (
                <p className={styles.statusLabel}>{STATUS_LABEL[data.status] ?? data.status}</p>
              )}
            </div>

            {data.thisWeek && data.thisWeek.length > 0 && (
              <section className={styles.section} aria-label="This week">
                <h2 className={styles.sectionTitle}>This week</h2>
                <div className={styles.weekRow}>
                  {data.thisWeek.map((day) => (
                    <div key={day.date} className={styles.weekDay}>
                      <span className={styles.weekDayName}>{DAY_NAMES[day.dayOfWeek]}</span>
                      <span
                        className={[styles.weekDot, styles[`dot_${day.status}`]].filter(Boolean).join(" ")}
                        aria-label={`${day.date}: ${day.status}`}
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className={styles.section}>
              <div className={styles.stats}>
                <div className={styles.stat}>
                  <span className={styles.statValue}>{data.current}</span>
                  <span className={styles.statLabel}>Current</span>
                </div>
                <div className={styles.stat}>
                  <span className={styles.statValue}>{data.longest}</span>
                  <span className={styles.statLabel}>Longest</span>
                </div>
                {data.startedOn && (
                  <div className={[styles.stat, styles.statWide].join(" ")}>
                    <span className={styles.statValue}>{data.startedOn}</span>
                    <span className={styles.statLabel}>Streak started</span>
                  </div>
                )}
              </div>
            </section>

            {data.graceUsedThisWeek && (
              <p className={styles.graceNote}>
                Grace day used this week — the streak continues even if you missed a day.
              </p>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
