import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Skeleton, BottomSheet } from "@devotional/ui";
import { reader, bookmarkApi, shareApi } from "../lib/api.js";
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

  const [bookmarked, setBookmarked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isCreatingShare, setIsCreatingShare] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["devotional", date],
    queryFn: () => reader.devotional(date!),
    enabled: !!date,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (data?.isBookmarked !== undefined) setBookmarked(data.isBookmarked);
  }, [data?.isBookmarked]);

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

  const { mutate: toggleBookmark } = useMutation({
    mutationFn: () =>
      bookmarked ? bookmarkApi.remove(data!.id) : bookmarkApi.add(data!.id),
    onMutate: () => setBookmarked((b) => !b),
    onError: () => setBookmarked((b) => !b),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["bookmarks"] }),
  });

  useEffect(() => {
    if (!data || data.isRead || markedRef.current) return;
    const t = setTimeout(() => {
      markedRef.current = true;
      markRead();
    }, 5_000);
    return () => clearTimeout(t);
  }, [data, markRead]);

  const handleOpenShare = async () => {
    setShareOpen(true);
    if (shareUrl || !data) return;
    setIsCreatingShare(true);
    try {
      const result = await shareApi.create({
        devotionalId: data.id,
        lang: data.lang,
        style: "terracotta",
        format: "square",
      });
      setShareUrl(result.url);
    } catch {
      // best-effort
    } finally {
      setIsCreatingShare(false);
    }
  };

  const logShare = (target: string) => {
    if (!shareUrl) return;
    const parts = shareUrl.split("/");
    const shareId = parts[parts.length - 1];
    if (shareId) {
      void shareApi.logEvent({ target, shareId });
    } else {
      void shareApi.logEvent({ target });
    }
  };

  const handleWhatsApp = () => {
    if (!shareUrl || !data) return;
    const text = `${data.shareLine || data.title}\n\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    logShare("whatsapp");
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      logShare("copy");
    } catch {}
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            className={styles.back}
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            ←
          </button>
          {data && <span className={styles.headerDate}>{data.date}</span>}
        </div>
        <div className={styles.headerActions}>
          {data && (
            <>
              <button
                className={styles.iconBtn}
                onClick={() => toggleBookmark()}
                aria-label={bookmarked ? "Remove bookmark" : "Bookmark"}
                aria-pressed={bookmarked}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill={bookmarked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
              </button>
              <button
                className={styles.iconBtn}
                onClick={() => void handleOpenShare()}
                aria-label="Share"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
              </button>
            </>
          )}
        </div>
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

      <BottomSheet open={shareOpen} onClose={() => setShareOpen(false)} title="Share">
        <div className={styles.shareList}>
          {isCreatingShare && (
            <p className={styles.shareMsg}>Generating link…</p>
          )}
          {!isCreatingShare && shareUrl && (
            <>
              <button className={styles.shareOption} onClick={handleWhatsApp}>
                <span className={styles.shareIcon} aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                    <path d="M12.004 2a10 10 0 0 0-8.667 14.955L2 22l5.232-1.312A10 10 0 1 0 12.004 2z" opacity=".3" />
                    <path d="M12.004 3.5a8.5 8.5 0 1 0 4.496 15.75L21 20.5l-1.254-4.5A8.5 8.5 0 0 0 12.004 3.5z" />
                  </svg>
                </span>
                <span>Share to WhatsApp</span>
              </button>
              <button className={styles.shareOption} onClick={() => void handleCopy()}>
                <span className={styles.shareIcon} aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                </span>
                <span>{copied ? "Copied!" : "Copy link"}</span>
              </button>
            </>
          )}
          {!isCreatingShare && !shareUrl && (
            <p className={styles.shareMsg}>Couldn't generate a link. Try again.</p>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
