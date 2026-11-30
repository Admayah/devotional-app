import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@devotional/ui";
import { bookmarkApi } from "../lib/api.js";
import styles from "./Bookmarks.module.css";

export function Bookmarks() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["bookmarks"],
    queryFn: () => bookmarkApi.list(),
    staleTime: 60_000,
  });

  const { mutate: removeBookmark } = useMutation({
    mutationFn: (devotionalId: string) => bookmarkApi.remove(devotionalId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["bookmarks"] }),
  });

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <button className={styles.back} onClick={() => navigate(-1)} aria-label="Go back">←</button>
        <h1 className={styles.title}>Bookmarks</h1>
      </header>

      <div className={styles.scroll}>
        {isLoading && (
          <div className={styles.list}>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={styles.skeletonItem}>
                <Skeleton width="20%" height={12} />
                <Skeleton width="70%" height={20} />
                <Skeleton width="40%" height={14} />
              </div>
            ))}
          </div>
        )}

        {!isLoading && (!data || data.length === 0) && (
          <div className={styles.empty}>
            <p className={styles.emptyIcon}>🔖</p>
            <p className={styles.emptyTitle}>No bookmarks yet</p>
            <p className={styles.emptyHint}>Tap the bookmark icon while reading to save a devotional here.</p>
          </div>
        )}

        {data && data.length > 0 && (
          <ul className={styles.list} aria-label="Bookmarked devotionals">
            {data.map((item) => (
              <li key={item.devotionalId} className={styles.item}>
                <button
                  className={styles.itemContent}
                  onClick={() => navigate(`/reading/${item.date}`)}
                >
                  <span className={styles.itemDate}>{item.date}</span>
                  <span className={styles.itemTitle}>{item.title}</span>
                  <span className={styles.itemRef}>{item.scriptureRef}</span>
                </button>
                <button
                  className={styles.removeBtn}
                  onClick={() => removeBookmark(item.devotionalId)}
                  aria-label={`Remove bookmark for ${item.title}`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" opacity=".25" />
                    <path fill="none" d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
