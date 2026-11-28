import type { KnockRecord } from "./types";

/** Monday 00:00 local time of the week containing `d`. */
export function weekStart(d: Date): Date {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (s.getDay() + 6) % 7; // Mon=0
  s.setDate(s.getDate() - day);
  return s;
}

export function dateKey(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export interface WeekStats {
  weekStart: Date;
  knocks: number;
  wins: number;
  approvalRate: number | null; // 0..100, null with no knocks
  avgScore: number | null;
}

export function statsForWeek(knocks: KnockRecord[], start: Date): WeekStats {
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const inWeek = knocks.filter((k) => {
    const t = new Date(k.startedAt);
    return t >= start && t < end;
  });
  const wins = inWeek.filter((k) => k.outcome === "win").length;
  const scored = inWeek.filter((k) => k.total != null);
  return {
    weekStart: start,
    knocks: inWeek.length,
    wins,
    approvalRate: inWeek.length ? Math.round((wins / inWeek.length) * 100) : null,
    avgScore: scored.length ? Math.round(scored.reduce((a, k) => a + (k.total ?? 0), 0) / scored.length) : null,
  };
}

/** Oldest first, ending with the current week. */
export function weeklySeries(knocks: KnockRecord[], weeks: number, now = new Date()): WeekStats[] {
  const current = weekStart(now);
  const out: WeekStats[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const s = new Date(current);
    s.setDate(s.getDate() - 7 * i);
    out.push(statsForWeek(knocks, s));
  }
  return out;
}
