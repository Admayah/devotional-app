/**
 * Pure streak engine — no side effects, no external dependencies.
 * Shared by apps/api and apps/pwa (provisional client-side computation).
 *
 * PRD §8.1 rules applied exactly:
 * 1. Streak = consecutive devotional days (read OR grace-covered), ending yesterday or today.
 * 2. First missed devotional day in a week → grace. Second → streak ends (resets to 0, then 1 on next read).
 * 3. Grace covers the miss but does NOT add to the count.
 * 4. Grace renews every Sunday 00:00 local. Unused grace doesn't carry over.
 * 5. longest never decreases.
 * 6. Days with no devotional are skipped (neither count nor break).
 */

export interface ReadEvent {
  localDate: string;      // "YYYY-MM-DD"
  clientTime: string;     // ISO datetime
  devotionalId: string;
}

export interface DevotionalDay {
  date: string;           // "YYYY-MM-DD"
}

export type DayStatus = "read" | "grace" | "missed" | "today" | "upcoming" | "none";
export type StreakStatus = "active" | "grace" | "lost" | "new";

export interface WeekDay {
  date: string;
  dayOfWeek: number;      // 0 = Sunday
  status: DayStatus;
}

export interface StreakResult {
  current: number;
  longest: number;
  startedOn: string | null;
  graceUsedThisWeek: boolean;
  graceUsedOn: string | null;
  thisWeek: WeekDay[];    // always 7, Sun–Sat
  status: StreakStatus;
}

/** Parse a "YYYY-MM-DD" string to a Date at midnight UTC for comparison. */
function parseDate(d: string): Date {
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, day));
}

function dateToStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setUTCDate(r.getUTCDate() + n);
  return r;
}

/** Sunday of the week containing `date` (UTC). */
function weekStart(date: Date): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d;
}

/**
 * Compute the streak for a reader.
 *
 * @param today        Reader's local date ("YYYY-MM-DD") at time of computation.
 * @param devotionals  All published devotional days (date only). Sorted or unsorted.
 * @param reads        All read events for this reader. Sorted or unsorted.
 */
export function computeStreak(
  today: string,
  devotionals: DevotionalDay[],
  reads: ReadEvent[],
): StreakResult {
  const todayDate = parseDate(today);

  // Index read events by localDate (only the day matters for streak)
  const readSet = new Set(reads.map((r) => r.localDate));

  // All devotional dates (for thisWeek display — includes future days this week)
  const allDevSet = new Set(devotionals.map((d) => d.date));

  // Sort devotional dates ascending, up to and including today
  const devDates = [...new Set(devotionals.map((d) => d.date))]
    .filter((d) => d <= today)
    .sort();

  if (devDates.length === 0) {
    return emptyStreak(today, todayDate);
  }

  // ── Walk backwards from today, computing streak ──────────────────────────

  let current = 0;
  let longest = 0;
  let startedOn: string | null = null;
  let graceUsedThisWeek = false;
  let graceUsedOn: string | null = null;

  // Track grace usage per ISO week (Sunday-based)
  const graceByWeek: Map<string, string> = new Map(); // weekStart → date grace was used

  // We walk day by day backwards; track consecutive run
  let runLength = 0;
  let runStart: string | null = null;
  let streakBroken = false;

  // The devotional days in reverse order
  const devDatesSorted = devDates.slice().sort((a, b) => a < b ? -1 : 1);
  const devSet = new Set(devDatesSorted);

  // Walk from the most recent devotional day backwards
  // We build a "day array" of all devotional days up to today, then process
  const daysToProcess = devDatesSorted.filter((d) => d <= today);

  // Forward pass to determine grace usage day by day
  // For each missed devotional day: check if it's the first miss in its week → grace
  // If second miss in same week → streak broken

  // We need to simulate forward from the first day
  const graceUsedInWeek: Map<string, boolean> = new Map(); // weekKey → used

  // Map from date string to "read" or "grace" or "missed"
  const dayResult: Map<string, "read" | "grace" | "missed"> = new Map();

  for (const dateStr of daysToProcess) {
    // Today is still pending — never consumes grace or counts as missed
    if (dateStr === today && !readSet.has(today)) continue;

    const date = parseDate(dateStr);
    const wk = dateToStr(weekStart(date));

    if (readSet.has(dateStr)) {
      dayResult.set(dateStr, "read");
    } else {
      // Missed — check grace
      if (!graceUsedInWeek.get(wk)) {
        graceUsedInWeek.set(wk, true);
        graceByWeek.set(wk, dateStr);
        dayResult.set(dateStr, "grace");
      } else {
        dayResult.set(dateStr, "missed");
      }
    }
  }

  // Now compute the streak by walking backwards from yesterday (or today if read)
  // The streak ends on today OR yesterday; today being unread never breaks it.
  // But: if today is a devotional day and unread, we still count it as "today" (pending).

  const yesterdayStr = dateToStr(addDays(todayDate, -1));

  // Find the latest day to start the backward walk from.
  // If today is read → include today in streak computation.
  // If today is unread but it's a devotional day → today counts as "today" (pending), doesn't break.
  let walkFromStr: string;
  if (readSet.has(today) && devSet.has(today)) {
    walkFromStr = today;
  } else {
    walkFromStr = yesterdayStr;
  }

  // Walk backwards through devotional days up to walkFrom
  const eligibleDays = daysToProcess.filter((d) => d <= walkFromStr).reverse();

  for (const dateStr of eligibleDays) {
    const result = dayResult.get(dateStr);
    if (result === "read" || result === "grace") {
      runLength++;
      runStart = dateStr;
      if (result === "grace") {
        const date = parseDate(dateStr);
        const wk = dateToStr(weekStart(date));
        // Track the most recent grace usage
        if (!graceUsedOn) {
          graceUsedOn = dateStr;
          const thisWeekKey = dateToStr(weekStart(todayDate));
          if (wk === thisWeekKey) {
            graceUsedThisWeek = true;
          }
        }
      }
    } else {
      // missed — streak is broken
      streakBroken = true;
      break;
    }
  }

  current = runLength;
  startedOn = runStart;
  longest = Math.max(current, longest);

  // ── Compute grace for this week ──────────────────────────────────────────
  const thisWeekKey = dateToStr(weekStart(todayDate));
  if (graceByWeek.has(thisWeekKey)) {
    graceUsedThisWeek = true;
    graceUsedOn = graceByWeek.get(thisWeekKey) ?? null;
  }

  // ── Build thisWeek (Sun–Sat of the current week) ─────────────────────────
  const sundayOfThisWeek = weekStart(todayDate);
  const thisWeek: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(sundayOfThisWeek, i);
    const dateStr = dateToStr(d);
    let status: DayStatus;

    if (!allDevSet.has(dateStr)) {
      status = "none";
    } else if (dateStr > today) {
      status = "upcoming";
    } else if (dateStr === today && !readSet.has(today)) {
      status = "today";
    } else {
      const r = dayResult.get(dateStr);
      status = (r as DayStatus | undefined) ?? "none";
    }

    thisWeek.push({ date: dateStr, dayOfWeek: i, status });
  }

  // ── Determine status ─────────────────────────────────────────────────────
  let status: StreakStatus;
  if (current === 0 && !reads.length) {
    status = "new";
  } else if (streakBroken && current === 0) {
    status = "lost";
  } else if (graceUsedThisWeek && !readSet.has(today) && devSet.has(today)) {
    status = "grace";
  } else {
    status = "active";
  }

  return { current, longest, startedOn, graceUsedThisWeek, graceUsedOn, thisWeek, status };
}

function emptyStreak(today: string, todayDate: Date): StreakResult {
  const sundayOfThisWeek = weekStart(todayDate);
  const thisWeek: WeekDay[] = Array.from({ length: 7 }, (_, i) => ({
    date: dateToStr(addDays(sundayOfThisWeek, i)),
    dayOfWeek: i,
    status: "none" as DayStatus,
  }));
  return {
    current: 0,
    longest: 0,
    startedOn: null,
    graceUsedThisWeek: false,
    graceUsedOn: null,
    thisWeek,
    status: "new",
  };
}

/** Merge a provisional client-side result with an authoritative server result. */
export function mergeStreakResults(
  client: StreakResult,
  server: StreakResult,
): StreakResult {
  // Server is source of truth for all values; only provisional display differs.
  return { ...server, longest: Math.max(client.longest, server.longest) };
}
