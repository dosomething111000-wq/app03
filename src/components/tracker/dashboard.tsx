import { Bell, CalendarClock, Clock3, Languages, Settings } from "lucide-react";
import {
  attendanceRate,
  dateForWeekIndex,
  formatTime,
  greeting,
  helloLine,
  levelFromXp,
  localizeNumber,
  minutesBetween,
  studyStreak,
  subjectName,
  todayKey,
  tx,
  upcomingClass,
  weekIndex,
  xpFrom,
} from "@/lib/tracker/logic";
import { useTracker } from "@/lib/tracker/store";
import type { TabId } from "@/lib/tracker/types";
import { Bar, Card, hueChip, IconBtn, Ring, ScreenHeader } from "./ui";

const MOODS = [
  { id: 1 as const, bn: "খারাপ", en: "Low" },
  { id: 2 as const, bn: "মোটামুটি", en: "Okay" },
  { id: 3 as const, bn: "ভালো", en: "Good" },
  { id: 4 as const, bn: "দারুণ", en: "Great" },
  { id: 5 as const, bn: "ফোকাস", en: "Focus" },
];

export function Dashboard({ onNavigate, onSettings }: { onNavigate: (tab: TabId) => void; onSettings: () => void }) {
  const profile = useTracker((s) => s.profile);
  const subjects = useTracker((s) => s.subjects);
  const classes = useTracker((s) => s.classes);
  const attendance = useTracker((s) => s.attendance);
  const tasks = useTracker((s) => s.tasks);
  const sessions = useTracker((s) => s.sessions);
  const habitLogs = useTracker((s) => s.habitLogs);
  const moods = useTracker((s) => s.moods);
  const exams = useTracker((s) => s.exams);
  const toggleLang = useTracker((s) => s.toggleLang);
  const setMood = useTracker((s) => s.setMood);
  const setAttendance = useTracker((s) => s.setAttendance);
  const startTimer = useTracker((s) => s.startTimer);
  const lang = profile.lang;
  const today = todayKey();
  const goal = Math.max(1, profile.dailyGoalMin);
  const todayMin = minutesBetween(sessions, today, today);
  const weekMin = minutesBetween(sessions, dateForWeekIndex(0), today);
  const pct = Math.min(100, Math.round((todayMin / goal) * 100));
  const rate = attendanceRate(attendance);
  const pending = tasks.filter((task) => !task.done).length;
  const xp = xpFrom({ sessions, habitLogs, tasks, attendance, moods });
  const level = levelFromXp(xp);
  const streak = studyStreak(sessions, today);
  const next = upcomingClass(classes);
  const nextSubject = subjects.find((subject) => subject.id === next?.slot.subjectId);
  const day = weekIndex(new Date());
  const schedule = classes.filter((slot) => slot.day === day).slice().sort((a, b) => a.start.localeCompare(b.start));
  const mood = moods.find((row) => row.date === today)?.mood;
  const exam = exams.filter((item) => item.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const examDays = exam ? Math.round((new Date(exam.date + "T12:00:00").getTime() - new Date(today + "T12:00:00").getTime()) / 86400000) : null;
  const letter = (profile.name.trim() || "S").slice(0, 1);

  return (
    <>
      <ScreenHeader title={tx(lang, "হোম", "Home")}>
        <IconBtn label={tx(lang, "ভাষা", "Language")} onClick={toggleLang}>
          <Languages className="h-5 w-5" />
        </IconBtn>
        <IconBtn label={tx(lang, "রিমাইন্ডার", "Reminder")} onClick={onSettings}>
          <Bell className="h-5 w-5" />
        </IconBtn>
        <IconBtn label={tx(lang, "সেটিংস", "Settings")} onClick={onSettings}>
          <Settings className="h-5 w-5" />
        </IconBtn>
      </ScreenHeader>
      <div className="grid gap-3 p-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary text-lg font-bold text-on-primary">{letter}</div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">{helloLine(lang)}</p>
              <p className="truncate text-lg font-bold">{profile.name || tx(lang, "শিক্ষার্থী", "Student")}</p>
              <p className="text-xs text-muted">{greeting(lang)}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              {tx(lang, "লেভেল", "Level")} {localizeNumber(level, lang)}
            </span>
            <span className="rounded-full bg-amber-soft px-3 py-1 text-xs font-semibold text-amber">
              {localizeNumber(streak, lang)} {tx(lang, "দিনের ধারা", "day streak")}
            </span>
          </div>
        </Card>

        {exam && examDays !== null ? (
          <button type="button" onClick={() => onNavigate("routine")} className="rounded-3xl bg-coral-soft px-4 py-3 text-left">
            <p className="text-xs font-semibold text-coral">{tx(lang, "পরীক্ষার কাউন্টডাউন", "Exam countdown")}</p>
            <p className="text-sm font-bold text-ink">
              {exam.title} · {localizeNumber(examDays, lang)} {tx(lang, "দিন", "days")}
            </p>
          </button>
        ) : null}

        <Card>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{tx(lang, "আজকের পড়ার লক্ষ্য", "Today's study goal")}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-primary">{localizeNumber(pct, lang)}%</p>
              <p className="text-xs text-muted">
                {localizeNumber(todayMin, lang)} / {localizeNumber(goal, lang)} {tx(lang, "মিনিট", "min")}
              </p>
              <div className="mt-3">
                <Bar value={pct} />
              </div>
            </div>
            <Ring value={pct} label={`${localizeNumber(pct, lang)}%`} />
          </div>
          <button
            type="button"
            onClick={() => {
              startTimer();
              onNavigate("timer");
            }}
            className="mt-3 min-h-11 w-full rounded-2xl bg-primary-soft text-sm font-semibold text-primary"
          >
            {tx(lang, "ফোকাস শুরু", "Start focus")}
          </button>
        </Card>

        <Card className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-soft text-primary">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">
              {next?.when === "now" ? tx(lang, "এখন চলছে", "Happening now") : tx(lang, "পরের ক্লাস", "Next class")}
            </p>
            {next && nextSubject ? (
              <>
                <p className="truncate font-bold">{subjectName(nextSubject, lang)}</p>
                <p className="text-xs text-muted">
                  {formatTime(next.slot.start, lang)} – {formatTime(next.slot.end, lang)} · {next.slot.room}
                </p>
              </>
            ) : (
              <p className="font-semibold">{tx(lang, "কোনো ক্লাস নেই", "No class lined up")}</p>
            )}
          </div>
          {next ? (
            <button
              type="button"
              onClick={() => setAttendance(next.slot.subjectId, today, true)}
              className="min-h-11 rounded-2xl bg-mint-soft px-3 text-xs font-semibold text-mint"
            >
              {tx(lang, "উপস্থিত", "Present")}
            </button>
          ) : null}
        </Card>

        <div className="grid grid-cols-3 gap-2">
          <Stat label={tx(lang, "উপস্থিতি", "Attendance")} value={rate === null ? "—" : `${localizeNumber(rate, lang)}%`} tone="text-mint" />
          <Stat label={tx(lang, "এই সপ্তাহ", "This week")} value={`${localizeNumber((weekMin / 60).toFixed(1), lang)}`} hint={tx(lang, "ঘণ্টা", "hrs")} tone="text-amber" />
          <Stat label={tx(lang, "বাকি কাজ", "Pending")} value={localizeNumber(pending, lang)} tone="text-primary" onClick={() => onNavigate("tasks")} />
        </div>

        <Card>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-bold">{tx(lang, "আজকের রুটিন", "Today's schedule")}</h2>
            <button type="button" onClick={() => onNavigate("routine")} className="text-xs font-semibold text-primary">
              {tx(lang, "সব", "See all")}
            </button>
          </div>
          <div className="grid gap-2">
            {schedule.length === 0 ? (
              <p className="text-sm text-muted">{tx(lang, "আজ ক্লাস খালি", "No classes today")}</p>
            ) : (
              schedule.map((slot) => {
                const subject = subjects.find((item) => item.id === slot.subjectId);
                return (
                  <div key={slot.id} className="flex items-center gap-3">
                    <Clock3 className="h-4 w-4 shrink-0 text-muted" />
                    <div className="w-24 shrink-0 text-xs font-semibold tabular-nums text-muted">{formatTime(slot.start, lang)}</div>
                    <span className={`truncate rounded-full px-2 py-1 text-xs font-semibold ${subject ? hueChip[subject.hue] : "bg-canvas text-ink"}`}>
                      {subjectName(subject, lang)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-bold">{tx(lang, "মুড চেক-ইন", "Mood check-in")}</h2>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {MOODS.map((item) => {
              const active = mood === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMood(today, item.id)}
                  className={`grid min-h-16 place-items-center rounded-2xl text-xs font-semibold ${active ? "bg-primary text-on-primary" : "bg-canvas text-muted"}`}
                >
                  {tx(lang, item.bn, item.en)}
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, hint, tone, onClick }: { label: string; value: string; hint?: string; tone: string; onClick?: () => void }) {
  const body = (
    <>
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-xl font-bold tabular-nums ${tone}`}>{value}</p>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="rounded-3xl border border-line bg-card p-3 text-left shadow-card">
        {body}
      </button>
    );
  }
  return <div className="rounded-3xl border border-line bg-card p-3 text-left shadow-card">{body}</div>;
}
