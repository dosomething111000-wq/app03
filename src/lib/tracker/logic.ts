import type { Attendance, ClassSlot, Grade, HabitLog, Lang, Session, Subject, Task } from "./types";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export const DAYS = [
  { bn: "শনি", en: "Sat" },
  { bn: "রবি", en: "Sun" },
  { bn: "সোম", en: "Mon" },
  { bn: "মঙ্গল", en: "Tue" },
  { bn: "বুধ", en: "Wed" },
  { bn: "বৃহ", en: "Thu" },
  { bn: "শুক্র", en: "Fri" },
] as const;

export const MONTHS = {
  bn: ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
} as const;

export function tx(lang: Lang, bn: string, en: string) {
  return lang === "bn" ? bn : en;
}

export function localizeNumber(value: string | number, lang: Lang) {
  const text = String(value);
  if (lang !== "bn") return text;
  return text.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysKey(key: string, days: number) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, d ?? 1);
  date.setDate(date.getDate() + days);
  return todayKey(date);
}

export function weekIndex(date: Date) {
  return (date.getDay() + 1) % 7;
}

export function weekIndexFromKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return weekIndex(new Date(y, (m ?? 1) - 1, d ?? 1));
}

export function dateForWeekIndex(index: number, now = new Date()) {
  return addDaysKey(todayKey(now), index - weekIndex(now));
}

export function subjectName(subject: Subject | undefined, lang: Lang) {
  if (!subject) return tx(lang, "বিষয় নেই", "No subject");
  return lang === "bn" ? subject.nameBn : subject.nameEn;
}

export function atTime(dateKey: string, hm: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = hm.split(":").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0, 0, 0);
}

export function formatTime(hm: string, lang: Lang) {
  const [hs, ms] = hm.split(":");
  let h = Number(hs);
  const suffix = lang === "bn" ? (h < 12 ? "পূর্বাহ্ন" : "অপরাহ্ন") : h < 12 ? "AM" : "PM";
  const h12 = h % 12 || 12;
  return `${localizeNumber(h12, lang)}:${localizeNumber((ms ?? "00").padStart(2, "0"), lang)} ${suffix}`;
}

export function formatClock(totalSec: number, lang: Lang) {
  const safe = Math.max(0, totalSec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return localizeNumber(`${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`, lang);
}

export function formatDayLabel(key: string, lang: Lang) {
  const [y, m, d] = key.split("-").map(Number);
  const month = MONTHS[lang][(m ?? 1) - 1] ?? "";
  return `${localizeNumber(d ?? 1, lang)} ${month} ${localizeNumber(y ?? "", lang)}`;
}

export function greeting(lang: Lang, date = new Date()) {
  const h = date.getHours();
  if (lang === "bn") {
    if (h < 5) return "শুভ রাত্রি";
    if (h < 12) return "শুভ সকাল";
    if (h < 17) return "শুভ দুপুর";
    if (h < 20) return "শুভ সন্ধ্যা";
    return "শুভ রাত্রি";
  }
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 20) return "Good evening";
  return "Good night";
}

export function helloLine(lang: Lang) {
  return tx(lang, "আসসালামু আলাইকুম", "Hello");
}

export function attendanceRate(rows: Attendance[], subjectId?: string) {
  const list = subjectId ? rows.filter((row) => row.subjectId === subjectId) : rows;
  if (!list.length) return null;
  return Math.round((list.filter((row) => row.present).length / list.length) * 100);
}

export function minutesBetween(sessions: Session[], from: string, to: string) {
  return sessions
    .filter((session) => session.date >= from && session.date <= to)
    .reduce((sum, session) => sum + session.minutes, 0);
}

export function studyStreak(sessions: Session[], today = todayKey()) {
  const days = new Set(sessions.filter((session) => session.minutes > 0).map((session) => session.date));
  let cursor = days.has(today) ? today : addDaysKey(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDaysKey(cursor, -1);
  }
  return streak;
}

export function gpaFromPercent(percent: number): number {
  if (percent >= 80) return 5;
  if (percent >= 70) return 4;
  if (percent >= 60) return 3.5;
  if (percent >= 50) return 3;
  if (percent >= 40) return 2;
  if (percent >= 33) return 1;
  return 0;
}

export function termTrend(grades: Grade[]) {
  const terms: string[] = [];
  for (const grade of grades) {
    if (!terms.includes(grade.term)) terms.push(grade.term);
  }
  return terms.map((term) => {
    const rows = grades.filter((grade) => grade.term === term);
    const bySubject = new Map<string, number[]>();
    for (const row of rows) {
      const pct = row.max > 0 ? (row.score / row.max) * 100 : 0;
      const list = bySubject.get(row.subjectId) ?? [];
      list.push(pct);
      bySubject.set(row.subjectId, list);
    }
    const gpas = [...bySubject.values()].map((list) => {
      const avg = list.reduce((a, b) => a + b, 0) / list.length;
      return gpaFromPercent(avg);
    });
    const gpa = gpas.length ? gpas.reduce((a, b) => a + b, 0) / gpas.length : 0;
    return { term, gpa: Math.round(gpa * 100) / 100 };
  });
}

export function latestSubjectPercent(grades: Grade[], subjectId: string) {
  const rows = grades.filter((grade) => grade.subjectId === subjectId);
  const last = rows[rows.length - 1];
  if (!last || last.max <= 0) return null;
  return Math.round((last.score / last.max) * 100);
}

export function upcomingClass(classes: ClassSlot[], now = new Date()) {
  const today = todayKey(now);
  for (let add = 0; add < 8; add += 1) {
    const date = addDaysKey(today, add);
    const day = weekIndexFromKey(date);
    const slots = classes
      .filter((slot) => slot.day === day)
      .slice()
      .sort((a, b) => a.start.localeCompare(b.start));
    for (const slot of slots) {
      const start = atTime(date, slot.start);
      const end = atTime(date, slot.end);
      if (add === 0 && now >= start && now <= end) return { slot, when: "now" as const, date };
      if (now < start) return { slot, when: "next" as const, date };
    }
  }
  return null;
}

export function weekBars(sessions: Session[], today = todayKey(), lang: Lang = "bn") {
  const rows = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = addDaysKey(today, -i);
    const label = DAYS[weekIndexFromKey(date)][lang];
    const minutes = sessions.filter((session) => session.date === date).reduce((sum, session) => sum + session.minutes, 0);
    rows.push({ date, label, minutes });
  }
  return rows;
}

export function monthCells(today = todayKey()) {
  const [y, m] = today.split("-").map(Number);
  const first = new Date(y, (m ?? 1) - 1, 1);
  const lead = weekIndex(first);
  const days = new Date(y, m ?? 1, 0).getDate();
  const cells: { key: string; day: number | null }[] = [];
  for (let i = 0; i < lead; i += 1) cells.push({ key: `pad-${i}`, day: null });
  for (let day = 1; day <= days; day += 1) {
    const key = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ key, day });
  }
  return cells;
}

export function xpFrom(data: {
  sessions: Session[];
  habitLogs: HabitLog[];
  tasks: Task[];
  attendance: Attendance[];
  moods: { date: string }[];
}) {
  return (
    data.sessions.length * 25 +
    data.habitLogs.filter((log) => log.done).length * 10 +
    data.tasks.filter((task) => task.done).length * 20 +
    data.attendance.length * 5 +
    data.moods.length * 2
  );
}

export type Badge = {
  id: string;
  titleBn: string;
  titleEn: string;
  detailBn: string;
  detailEn: string;
  earned: boolean;
  current: number;
  goal: number;
};

export function badges(input: {
  sessions: Session[];
  tasks: Task[];
  attendance: Attendance[];
  habitLogs: HabitLog[];
  today?: string;
}): Badge[] {
  const today = input.today ?? todayKey();
  const minutes = input.sessions.reduce((sum, session) => sum + session.minutes, 0);
  const streak = studyStreak(input.sessions, today);
  const doneTasks = input.tasks.filter((task) => task.done).length;
  const wake = input.habitLogs.filter((log) => log.habitId === "wake" && log.done).length;
  const weekAgo = addDaysKey(today, -6);
  const recent = input.attendance.filter((row) => row.date >= weekAgo && row.date <= today);
  const perfect = recent.length >= 5 && recent.every((row) => row.present);
  return [
    {
      id: "first",
      titleBn: "প্রথম ফোকাস",
      titleEn: "First focus",
      detailBn: "একটি পড়ার সেশন শেষ",
      detailEn: "Finish one study session",
      earned: input.sessions.length >= 1,
      current: Math.min(input.sessions.length, 1),
      goal: 1,
    },
    {
      id: "week",
      titleBn: "সাত দিন",
      titleEn: "Seven-day streak",
      detailBn: "টানা ৭ দিন পড়া",
      detailEn: "Study 7 days in a row",
      earned: streak >= 7,
      current: Math.min(streak, 7),
      goal: 7,
    },
    {
      id: "century",
      titleBn: "হাজার মিনিট",
      titleEn: "Thousand minutes",
      detailBn: "মোট ১০০০ মিনিট পড়া",
      detailEn: "Log 1000 study minutes",
      earned: minutes >= 1000,
      current: Math.min(minutes, 1000),
      goal: 1000,
    },
    {
      id: "tasks",
      titleBn: "দশটি কাজ",
      titleEn: "Ten tasks",
      detailBn: "১০টি কাজ শেষ",
      detailEn: "Complete 10 tasks",
      earned: doneTasks >= 10,
      current: Math.min(doneTasks, 10),
      goal: 10,
    },
    {
      id: "attend",
      titleBn: "পূর্ণ উপস্থিতি",
      titleEn: "Full attendance",
      detailBn: "গত ৭ দিনে সব উপস্থিত",
      detailEn: "All present across the last 7 days",
      earned: perfect,
      current: perfect ? 1 : 0,
      goal: 1,
    },
    {
      id: "early",
      titleBn: "ভোরের পাখি",
      titleEn: "Early bird",
      detailBn: "৫ দিন সকালে ওঠা",
      detailEn: "Wake-up habit 5 times",
      earned: wake >= 5,
      current: Math.min(wake, 5),
      goal: 5,
    },
    {
      id: "ten",
      titleBn: "দশ সেশন",
      titleEn: "Ten sessions",
      detailBn: "১০টি ফোকাস সেশন",
      detailEn: "Finish 10 focus sessions",
      earned: input.sessions.length >= 10,
      current: Math.min(input.sessions.length, 10),
      goal: 10,
    },
  ];
}

export function levelFromXp(xp: number) {
  return Math.floor(xp / 100) + 1;
}

export function isFuture(dateKey: string, today = todayKey()) {
  return dateKey > today;
}

export function taskProgress(tasks: Task[]) {
  if (!tasks.length) return 0;
  const sum = tasks.reduce((total, task) => total + (task.done ? 100 : task.progress), 0);
  return Math.round(sum / tasks.length);
}
