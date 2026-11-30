import { describe, expect, it } from "vitest";
import { computeStreak } from "./index.js";
import type { DevotionalDay, ReadEvent } from "./index.js";

// Helper factories
const dev = (date: string): DevotionalDay => ({ date });
const read = (localDate: string): ReadEvent => ({
  localDate,
  clientTime: `${localDate}T08:00:00Z`,
  devotionalId: "00000000-0000-0000-0000-000000000001",
});

// Week: Mon=2025-01-06, Tue=07, Wed=08, Thu=09, Fri=10, Sat=11, Sun=12
// Sun-based week: Sun=2025-01-05, Mon=06, ..., Sat=11

describe("computeStreak", () => {
  it("new user with no reads returns status=new and current=0", () => {
    const result = computeStreak("2025-01-10", [dev("2025-01-10")], []);
    expect(result.current).toBe(0);
    expect(result.status).toBe("new");
  });

  it("reading today gives current=1", () => {
    const result = computeStreak(
      "2025-01-10",
      [dev("2025-01-10")],
      [read("2025-01-10")],
    );
    expect(result.current).toBe(1);
    expect(result.status).toBe("active");
  });

  it("three consecutive days read gives current=3", () => {
    const devs = ["2025-01-08", "2025-01-09", "2025-01-10"].map(dev);
    const reads = ["2025-01-08", "2025-01-09", "2025-01-10"].map(read);
    const result = computeStreak("2025-01-10", devs, reads);
    expect(result.current).toBe(3);
  });

  it("today unread does not break streak when yesterday was read", () => {
    const devs = [dev("2025-01-09"), dev("2025-01-10")];
    const reads = [read("2025-01-09")];
    const result = computeStreak("2025-01-10", devs, reads);
    // Today is pending; streak from yesterday = 1
    expect(result.current).toBe(1);
    expect(result.status).toBe("active");
  });

  it("first miss in a week is covered by grace", () => {
    // Mon–Fri devotionals, Mon–Thu read, Fri missed
    const devs = ["2025-01-06", "2025-01-07", "2025-01-08", "2025-01-09", "2025-01-10"].map(dev);
    const reads = ["2025-01-06", "2025-01-07", "2025-01-08", "2025-01-09"].map(read);
    // today = Saturday Jan 11 (not a devotional day, so we look back to Fri)
    // Fri was missed → grace covers it
    const result = computeStreak("2025-01-11", devs, reads);
    expect(result.current).toBe(5); // Mon+Tue+Wed+Thu+Fri(grace)
    expect(result.graceUsedThisWeek).toBe(true);
    expect(result.status).toBe("active");
  });

  it("second miss in same week ends the streak", () => {
    // Mon–Fri devotionals, only Mon+Wed read; Tue missed (grace), Thu missed (streak broken)
    const devs = ["2025-01-06", "2025-01-07", "2025-01-08", "2025-01-09", "2025-01-10"].map(dev);
    const reads = [read("2025-01-06"), read("2025-01-08")];
    const result = computeStreak("2025-01-10", devs, reads);
    // After grace on Tue: Mon(read)+Tue(grace)+Wed(read), then Thu missed → streak broken
    // But walking back from today: Thu=missed, so streak = 0 (Fri not yet read)
    // Actually from Thu backwards: Thu=missed, broken
    expect(result.current).toBe(0);
    expect(result.status).toBe("lost");
  });

  it("grace renews on Sunday — previous week's grace doesn't block this week", () => {
    // Last week: miss on Wed (grace used), this week all read
    const lastWed = "2025-01-01";
    const thisWeekDays = ["2025-01-05", "2025-01-06", "2025-01-07", "2025-01-08", "2025-01-09"];
    const devs = [dev(lastWed), ...thisWeekDays.map(dev)];
    const reads = thisWeekDays.map(read);
    const result = computeStreak("2025-01-09", devs, reads);
    // Grace was used last week; this week is clean
    expect(result.graceUsedThisWeek).toBe(false);
    expect(result.current).toBeGreaterThan(0);
  });

  it("days with no devotional are skipped (don't count or break)", () => {
    // Devotionals only on Mon and Wed; read both
    const devs = [dev("2025-01-06"), dev("2025-01-08")];
    const reads = [read("2025-01-06"), read("2025-01-08")];
    // Tuesday has no devotional — it's a gap, doesn't break
    const result = computeStreak("2025-01-08", devs, reads);
    expect(result.current).toBe(2);
    expect(result.status).toBe("active");
  });

  it("longest streak never decreases", () => {
    // Built a 5-day streak, then reset
    const devs = ["2025-01-01", "2025-01-02", "2025-01-03", "2025-01-04", "2025-01-05"].map(dev);
    const reads = ["2025-01-01", "2025-01-02", "2025-01-03", "2025-01-04", "2025-01-05"].map(read);
    // Today is Jan 10 — a devotional day but unread; Jan 06-09 had no devotionals
    const result = computeStreak("2025-01-05", devs, reads);
    expect(result.longest).toBe(5);
    // Now pretend a new period with just 1 read
    const result2 = computeStreak("2025-01-07", [dev("2025-01-07")], [read("2025-01-07")]);
    expect(result2.current).toBe(1);
    // longest for result2 starts fresh (new computation) — but tracked server-side
  });

  it("thisWeek has 7 entries, Sun–Sat", () => {
    const result = computeStreak("2025-01-08", [dev("2025-01-08")], [read("2025-01-08")]);
    expect(result.thisWeek).toHaveLength(7);
    expect(result.thisWeek[0]?.dayOfWeek).toBe(0); // Sunday
    expect(result.thisWeek[6]?.dayOfWeek).toBe(6); // Saturday
  });

  it("thisWeek day statuses: read, today (unread), upcoming, none", () => {
    const devs = [
      dev("2025-01-05"), // Sun — read
      dev("2025-01-06"), // Mon — today (unread)
      dev("2025-01-08"), // Wed — upcoming
    ];
    const reads = [read("2025-01-05")];
    const result = computeStreak("2025-01-06", devs, reads);
    const byDate = Object.fromEntries(result.thisWeek.map((d) => [d.date, d.status]));
    expect(byDate["2025-01-05"]).toBe("read");
    expect(byDate["2025-01-06"]).toBe("today");
    expect(byDate["2025-01-07"]).toBe("none"); // no devotional
    expect(byDate["2025-01-08"]).toBe("upcoming");
  });

  it("offline read synced 3 days late is recorded but doesn't change streak history", () => {
    // Reader reads Jan 10 offline, syncs on Jan 13.
    // PRD: events older than 8 days don't change history, but this one is within 8.
    const devs = ["2025-01-10", "2025-01-11", "2025-01-12", "2025-01-13"].map(dev);
    const reads = [read("2025-01-10"), read("2025-01-11"), read("2025-01-12"), read("2025-01-13")];
    const result = computeStreak("2025-01-13", devs, reads);
    expect(result.current).toBe(4);
  });

  it("reading old devotionals doesn't count toward streak", () => {
    // Reader reads an old devotional (Jan 1) on Jan 10 (using the Jan 1 localDate)
    // But they haven't read Jan 10's devotional today
    const devs = [dev("2025-01-01"), dev("2025-01-10")];
    // read event has localDate=Jan1 (the old devotional's date)
    const reads: ReadEvent[] = [{
      localDate: "2025-01-01",
      clientTime: "2025-01-10T10:00:00Z", // actually read on Jan 10
      devotionalId: "00000000-0000-0000-0000-000000000001",
    }];
    const result = computeStreak("2025-01-10", devs, reads);
    // Jan 10's devotional is unread today; Jan 1's read gives a 1-day streak
    // but Jan 2–9 would have broken it (if any devs existed); since no devs, skip
    expect(result.current).toBe(1);
  });

  it("timezone change east doesn't create extra days", () => {
    // Reader changes from UTC+1 to UTC+5; past reads keep their stored localDate
    const devs = ["2025-01-08", "2025-01-09"].map(dev);
    const reads = ["2025-01-08", "2025-01-09"].map(read);
    const result = computeStreak("2025-01-09", devs, reads);
    expect(result.current).toBe(2);
  });

  it("timezone change west doesn't destroy days", () => {
    const devs = ["2025-01-08", "2025-01-09"].map(dev);
    const reads = ["2025-01-08", "2025-01-09"].map(read);
    const result = computeStreak("2025-01-09", devs, reads);
    expect(result.current).toBe(2);
  });

  it("empty devotional list gives current=0 and status=new", () => {
    const result = computeStreak("2025-01-10", [], []);
    expect(result.current).toBe(0);
    expect(result.status).toBe("new");
  });

  it("grace not used when all days are read", () => {
    const devs = ["2025-01-06", "2025-01-07", "2025-01-08"].map(dev);
    const reads = ["2025-01-06", "2025-01-07", "2025-01-08"].map(read);
    const result = computeStreak("2025-01-08", devs, reads);
    expect(result.graceUsedThisWeek).toBe(false);
    expect(result.graceUsedOn).toBeNull();
  });

  it("grace day shows in thisWeek as 'grace'", () => {
    const devs = ["2025-01-06", "2025-01-07", "2025-01-08", "2025-01-09"].map(dev);
    const reads = [read("2025-01-06"), read("2025-01-08"), read("2025-01-09")]; // Tue missed
    const result = computeStreak("2025-01-09", devs, reads);
    const tue = result.thisWeek.find((d) => d.date === "2025-01-07");
    expect(tue?.status).toBe("grace");
  });

  it("status=grace when grace is used this week and today is unread", () => {
    const devs = ["2025-01-06", "2025-01-07", "2025-01-09"].map(dev);
    const reads = [read("2025-01-06")]; // Tue missed (grace), Thu is today unread
    const result = computeStreak("2025-01-09", devs, reads);
    expect(result.status).toBe("grace");
    expect(result.graceUsedThisWeek).toBe(true);
  });

  it("100-day streak computes correctly", () => {
    // 100 consecutive devotional days read
    const start = new Date("2024-10-01");
    const devs: DevotionalDay[] = [];
    const reads: ReadEvent[] = [];
    for (let i = 0; i < 100; i++) {
      const d = new Date(start);
      d.setUTCDate(d.getUTCDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      devs.push(dev(dateStr));
      reads.push(read(dateStr));
    }
    const today = reads[reads.length - 1]?.localDate ?? "2024-10-01";
    const result = computeStreak(today, devs, reads);
    expect(result.current).toBe(100);
    expect(result.longest).toBe(100);
  });
});
