const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** Gregorian Easter calculation (Butcher algorithm) */
function getEaster(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function dateOnly(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** First Sunday of Advent — the Sunday nearest to Nov 30 */
function getAdventStart(year: number): Date {
  const nov30 = new Date(year, 10, 30);
  const dow = nov30.getDay(); // 0=Sun
  const offset = dow <= 3 ? -dow : 7 - dow;
  return addDays(nov30, offset);
}

export interface SeasonContext {
  season: string;
  seasonDetail: string;
  dayOfWeek: string;
  date: string;
}

export function getSeasonContext(date: Date): SeasonContext {
  const year = date.getFullYear();
  const ds = dateOnly(date);
  const dayOfWeek = DAYS[date.getDay()] ?? "Sunday";

  const easter = getEaster(year);
  const ashWednesday = addDays(easter, -46);
  const palmSunday = addDays(easter, -7);
  const pentecost = addDays(easter, 49);
  const adventStart = getAdventStart(year);
  const adventStartPrev = getAdventStart(year - 1);

  // Christmas / Christmastide (Dec 25 – Jan 5)
  const christmasDec25 = new Date(year, 11, 25);
  const christmasJan5 = new Date(year, 0, 5);
  if (ds >= dateOnly(christmasDec25) || ds <= dateOnly(christmasJan5)) {
    return { season: "Christmas", seasonDetail: "Christmastide — celebrating the Incarnation", dayOfWeek, date: ds };
  }

  // Advent (adventStart – Dec 24)
  const dec24 = new Date(year, 11, 24);
  if (ds >= dateOnly(adventStart) && ds <= dateOnly(dec24)) {
    const weekNum = Math.min(4, Math.floor((date.getTime() - adventStart.getTime()) / (7 * 86400000)) + 1);
    return { season: "Advent", seasonDetail: `Week ${weekNum} of Advent — a season of hopeful expectation`, dayOfWeek, date: ds };
  }

  // Check previous year's Advent (Jan 1-5 edge case handled above, so this covers nothing now — left for correctness)
  const prevDec24 = new Date(year - 1, 11, 24);
  if (ds >= dateOnly(adventStartPrev) && ds <= dateOnly(prevDec24)) {
    return { season: "Advent", seasonDetail: "Advent — a season of hopeful expectation", dayOfWeek, date: ds };
  }

  // Holy Week (Palm Sunday – Holy Saturday)
  const holySaturday = addDays(easter, -1);
  if (ds >= dateOnly(palmSunday) && ds < dateOnly(easter)) {
    const isHolyThursday = ds === dateOnly(addDays(easter, -3));
    const isGoodFriday = ds === dateOnly(addDays(easter, -2));
    const detail = isGoodFriday ? "Good Friday — the day of the cross" :
      isHolyThursday ? "Maundy Thursday — the night of the Last Supper" :
      ds === dateOnly(palmSunday) ? "Palm Sunday — the triumphal entry" :
      "Holy Week — walking with Jesus toward the cross";
    return { season: "Holy Week", seasonDetail: detail, dayOfWeek, date: ds };
  }
  void holySaturday; // suppress unused warning

  // Lent (Ash Wednesday – Palm Sunday)
  if (ds >= dateOnly(ashWednesday) && ds < dateOnly(palmSunday)) {
    const lentDay = Math.round((date.getTime() - ashWednesday.getTime()) / 86400000) + 1;
    return { season: "Lent", seasonDetail: `Day ${lentDay} of Lent — a time of repentance and renewal`, dayOfWeek, date: ds };
  }

  // Eastertide (Easter – Pentecost)
  if (ds >= dateOnly(easter) && ds <= dateOnly(pentecost)) {
    const easterDay = Math.round((date.getTime() - easter.getTime()) / 86400000) + 1;
    if (easterDay === 1) return { season: "Easter", seasonDetail: "Easter Sunday — He is risen!", dayOfWeek, date: ds };
    return { season: "Easter", seasonDetail: `Eastertide Day ${easterDay} — living in resurrection joy`, dayOfWeek, date: ds };
  }

  // Ordinary Time by natural season
  const month = date.getMonth() + 1;
  if (month >= 6 && month <= 8) return { season: "Summer", seasonDetail: "Ordinary Time in summer — finding the sacred in the everyday", dayOfWeek, date: ds };
  if (month >= 9 && month <= 11) return { season: "Harvest", seasonDetail: "Ordinary Time in autumn — a season of gratitude and harvest", dayOfWeek, date: ds };

  // Jan 6 – Ash Wednesday (Epiphany season) + early Dec before Advent
  return { season: "Epiphany", seasonDetail: "Epiphany season — following the light of Christ", dayOfWeek, date: ds };
}
