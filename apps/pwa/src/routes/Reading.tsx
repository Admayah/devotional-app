import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@devotional/ui";
import { reader } from "../lib/api.js";
import styles from "./Reading.module.css";

const CLIENT_ID = (() => {
  try {
    let id = localStorage.getItem("cid");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("cid", id); }
    return id;
  } catch {
    return crypto.randomUUID();
  }
})();

export function Reading() {
  const { date } = useParams<{ date: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const markedRef = useRef(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["devotional", date],
    queryFn: () => reader.devotional(date!),
    enabled: !!date,
    staleTime: 5 * 60_000,
  });

  const { mutate: markRead } = useMutation({
    mutationFn: () =>
      reader.createRead({
        devotionalId: data!.id,
        localDate: date!,
        clientTime: new Date().toISOString(),
        source: params.get("mode") === "listen" ? "listen" : "read",
        clientId: CLIENT_ID,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["today"] });
      void qc.invalidateQueries({ queryKey: ["devotional", date] });
    },
  });

  // Mark as read after 5 s on screen (or immediately if already loaded and not read)
  useEffect(() => {
    if (!data || data.isRead || markedRef.current) return;
    const t = setTimeout(() => {
      markedRef.current = true;
      markRead();
    }, 5_000);
    return () => clearTimeout(t);
  }, [data, markRead]);

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <button
          className={styles.back}
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          ←
        </button>
        {data && <span className={styles.headerDate}>{data.date}</span>}
      </header>

      <div className={styles.scroll}>
        {isLoading && (
          <div className={styles.content}>
            <Skeleton width="40%" height={14} />
            <Skeleton width="80%" height={36} />
            <Skeleton width="100%" height={80} />
            <Skeleton width="100%" height={160} />
          </div>
        )}

        {isError && !isLoading && (
          <div className={styles.content}>
            <p className={styles.error}>Couldn't load this devotional.</p>
            <button className={styles.retryBtn} onClick={() => navigate(-1)}>Go back</button>
          </div>
        )}

        {data && (
          <article className={styles.content}>
            <p className={styles.ref}>{data.scriptureRef}</p>
            <h1 className={styles.title}>{data.title}</h1>

            <blockquote className={styles.scripture}>
              {data.scriptureText}
            </blockquote>

            <section className={styles.section}>
              <h2 className={styles.sectionLabel}>Reflection</h2>
              <div className={styles.body}>
                {data.reflection.split("\n\n").map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>

            {data.prayer && (
              <section className={[styles.section, styles.prayerSection].join(" ")}>
                <h2 className={styles.sectionLabel}>Prayer</h2>
                <p className={styles.prayer}>{data.prayer}</p>
              </section>
            )}

            {data.isRead && (
              <div className={styles.readBadge} aria-live="polite">
                Read ✓
              </div>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
