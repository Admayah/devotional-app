import { useNavigate } from "react-router-dom";
import { Skeleton } from "@devotional/ui";
import { IconBookmark, IconUser } from "@devotional/icons";
import { useToday } from "../hooks/useToday.js";
import { getAccessToken } from "../lib/api.js";
import styles from "./Today.module.css";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function Today() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useToday();

  // Not signed in — redirect to sign-in
  if (!getAccessToken()) {
    navigate("/welcome", { replace: true });
    return null;
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const dateStr = new Date().toLocaleDateString("en-NG", {
    weekday: "long", month: "long", day: "numeric",
  });

  const streak = data?.streak;
  const devotional = data?.devotional;
  const isRead = data?.readState.isRead ?? false;

  return (
    <div className={styles.root}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <div>
            <p className={styles.date}>{dateStr}</p>
            <p className={styles.greeting}>{greeting}</p>
          </div>
          <div className={styles.headerRight}>
            <button
              className={styles.iconBtn}
              aria-label="Bookmarks"
              onClick={() => navigate("/bookmarks")}
            >
              <IconBookmark size={22} />
            </button>
            <button
              className={styles.iconBtn}
              aria-label="Profile"
              onClick={() => navigate("/profile")}
            >
              <IconUser size={22} />
            </button>
            <button
              className={styles.streakBadge}
              aria-label={`Streak: ${streak?.current ?? 0} days`}
              onClick={() => navigate("/streak")}
            >
              <span aria-hidden>🔥</span>
              <span>{streak?.current ?? 0}</span>
            </button>
          </div>
        </header>

        {/* Week ring */}
        {streak?.thisWeek && (
          <div className={styles.weekRow} aria-label="This week's reading streak">
            {streak.thisWeek.map((day) => (
              <div key={day.date} className={styles.weekDay}>
                <span className={styles.weekDayName}>{DAY_NAMES[day.dayOfWeek]}</span>
                <span
                  className={[
                    styles.weekDot,
                    styles[`dot_${day.status}`],
                  ].filter(Boolean).join(" ")}
                  aria-label={`${day.date}: ${day.status}`}
                />
              </div>
            ))}
          </div>
        )}

        {isLoading && (
          <div className={styles.card}>
            <Skeleton width="30%" height={14} />
            <Skeleton width="70%" height={24} />
            <Skeleton width="90%" height={16} />
            <Skeleton height={48} borderRadius="12px" />
          </div>
        )}

        {isError && !isLoading && (
          <div className={[styles.card, styles.errorCard].join(" ")}>
            <p className={styles.errorText}>
              {(error as Error & { status?: number })?.status === 401
                ? "Session expired — please sign in again."
                : "Couldn't load today's devotional. Check your connection."}
            </p>
            <button className={styles.retryBtn} onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        )}

        {!isLoading && !isError && !devotional && (
          <div className={styles.card}>
            <p className={styles.cardMeta}>Nothing scheduled for today</p>
            <p className={styles.cardTitle}>Come back soon — a new word is on its way.</p>
          </div>
        )}

        {!isLoading && !isError && devotional && (
          <div className={styles.card}>
            <p className={styles.cardMeta}>{devotional.scriptureRef}</p>
            <p className={styles.cardTitle}>{devotional.title}</p>
            <p className={styles.cardVerse}>{devotional.scriptureText}</p>
            <div className={styles.cardActions}>
              <button
                className={styles.btnOutline}
                onClick={() => navigate(`/reading/${devotional.date}?mode=listen`)}
              >
                Listen
              </button>
              <button
                className={[styles.btnPrimary, isRead ? styles.btnRead : ""].join(" ")}
                onClick={() => navigate(`/reading/${devotional.date}`)}
              >
                {isRead ? "Read again" : "Read"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
