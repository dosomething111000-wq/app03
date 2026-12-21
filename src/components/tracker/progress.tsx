import { useEffect, useState } from "react";
import { Camera, Trash2, Trophy } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fileToDataUrl, getImage, saveImage } from "@/lib/tracker/images";
import {
  badges,
  latestSubjectPercent,
  localizeNumber,
  monthCells,
  MONTHS,
  subjectName,
  termTrend,
  todayKey,
  tx,
  uid,
} from "@/lib/tracker/logic";
import { useTracker } from "@/lib/tracker/store";
import type { HabitIcon } from "@/lib/tracker/types";
import { Bar, Btn, Card, Empty, fieldClass, habitIcon, hueChip, ScreenHeader, Sheet } from "./ui";

export function Progress() {
  const lang = useTracker((s) => s.profile.lang);
  const subjects = useTracker((s) => s.subjects);
  const grades = useTracker((s) => s.grades);
  const habits = useTracker((s) => s.habits);
  const habitLogs = useTracker((s) => s.habitLogs);
  const sessions = useTracker((s) => s.sessions);
  const tasks = useTracker((s) => s.tasks);
  const attendance = useTracker((s) => s.attendance);
  const addGrade = useTracker((s) => s.addGrade);
  const removeGrade = useTracker((s) => s.removeGrade);
  const toggleHabit = useTracker((s) => s.toggleHabit);
  const addHabit = useTracker((s) => s.addHabit);
  const removeHabit = useTracker((s) => s.removeHabit);
  const setHabitImage = useTracker((s) => s.setHabitImage);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [habitName, setHabitName] = useState("");
  const [habitKind, setHabitKind] = useState<HabitIcon>("pen");
  const today = todayKey();
  const trend = termTrend(grades);
  const latest = trend[trend.length - 1];
  const prev = trend[trend.length - 2];
  const delta = latest && prev ? Math.round((latest.gpa - prev.gpa) * 100) / 100 : null;
  const earned = badges({ sessions, tasks, attendance, habitLogs, today });
  const cells = monthCells(today);
  const [y, m] = today.split("-").map(Number);
  const studied = new Set(sessions.filter((session) => session.minutes > 0).map((session) => session.date));
  const habitDays = new Set(habitLogs.filter((log) => log.done).map((log) => log.date));

  return (
    <>
      <ScreenHeader title={tx(lang, "ফলাফল ও অভ্যাস", "Grades & habits")} />
      <div className="grid gap-3 p-4">
        <Card>
          <p className="text-xs font-semibold text-muted">{tx(lang, "বর্তমান জিপিএ", "Current GPA")}</p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <p className="text-4xl font-bold tabular-nums text-primary">{latest ? localizeNumber(latest.gpa.toFixed(2), lang) : "—"}</p>
            {delta !== null ? (
              <p className={`text-sm font-semibold ${delta >= 0 ? "text-mint" : "text-coral"}`}>
                {delta >= 0 ? "+" : ""}
                {localizeNumber(delta.toFixed(2), lang)}
              </p>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-muted">{tx(lang, "নম্বর থেকে ৫.০০ স্কেল", "Marks mapped onto a 5.00 scale")}</p>
          <div className="mt-3 h-40 w-full">
            {trend.length === 0 ? (
              <Empty text={tx(lang, "নম্বর যোগ করলে চার্ট আসবে", "Add marks to see the chart")} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend}>
                  <XAxis dataKey="term" tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 5]} width={28} tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value) => {
                      const raw = Array.isArray(value) ? value[0] : value;
                      const n = Number(raw);
                      return [localizeNumber(Number.isFinite(n) ? n.toFixed(2) : raw, lang), "GPA"];
                    }}
                    contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-line)", borderRadius: 16, color: "var(--color-ink)" }}
                  />
                  <Line type="monotone" dataKey="gpa" stroke="var(--color-primary)" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
          <button type="button" onClick={() => setGradeOpen(true)} className="mt-2 min-h-11 w-full rounded-2xl bg-primary-soft text-sm font-semibold text-primary">
            {tx(lang, "নম্বর যোগ", "Add marks")}
          </button>
        </Card>

        <Card>
          <h2 className="mb-3 font-bold">{tx(lang, "বিষয়ভিত্তিক নম্বর", "Subject marks")}</h2>
          <div className="grid gap-3">
            {subjects.map((subject) => {
              const pct = latestSubjectPercent(grades, subject.id);
              return (
                <div key={subject.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-semibold">{subjectName(subject, lang)}</span>
                    <span className="font-bold tabular-nums">{pct === null ? "—" : `${localizeNumber(pct, lang)}%`}</span>
                  </div>
                  <Bar value={pct ?? 0} />
                </div>
              );
            })}
          </div>
          <div className="mt-3 grid gap-2">
            {grades.slice(-6).reverse().map((grade) => {
              const subject = subjects.find((item) => item.id === grade.subjectId);
              return (
                <div key={grade.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted">
                    {subjectName(subject, lang)} · {grade.term} · {grade.score}/{grade.max}
                  </span>
                  <button type="button" onClick={() => removeGrade(grade.id)} className="font-semibold text-coral">
                    {tx(lang, "মুছো", "Delete")}
                  </button>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="font-bold">{tx(lang, "আজকের অভ্যাস", "Today's habits")}</h2>
          <div className="mt-3 grid gap-2">
            {habits.map((habit) => (
              <HabitRow key={habit.id} habitId={habit.id} canDelete={!["read", "revise", "wake", "vocab", "notes"].includes(habit.id)} />
            ))}
          </div>
          <div className="mt-3 grid gap-2">
            <input className={fieldClass} placeholder={tx(lang, "নতুন অভ্যাস", "New habit")} value={habitName} onChange={(e) => setHabitName(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {(["book", "refresh", "sun", "languages", "pen"] as HabitIcon[]).map((icon) => {
                const Icon = habitIcon(icon);
                return (
                  <button key={icon} type="button" onClick={() => setHabitKind(icon)} className={`grid h-11 w-11 place-items-center rounded-2xl ${habitKind === icon ? "bg-primary text-on-primary" : "bg-canvas text-muted"}`}>
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
            <Btn
              tone="soft"
              onClick={() => {
                addHabit(habitName, habitKind);
                setHabitName("");
              }}
            >
              {tx(lang, "অভ্যাস যোগ", "Add habit")}
            </Btn>
          </div>
        </Card>

        <Card>
          <h2 className="font-bold">
            {MONTHS[lang][(m ?? 1) - 1]} {localizeNumber(y ?? "", lang)}
          </h2>
          <p className="mb-2 text-xs text-muted">{tx(lang, "পড়া বা অভ্যাস করা দিন", "Days you studied or kept a habit")}</p>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted">
            {["শনি", "রবি", "সোম", "মঙ্গল", "বুধ", "বৃহ", "শুক্র"].map((label, index) => (
              <span key={label}>{lang === "bn" ? label : ["Sa", "Su", "Mo", "Tu", "We", "Th", "Fr"][index]}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              if (!cell.day) return <span key={cell.key} />;
              const hot = studied.has(cell.key) || habitDays.has(cell.key);
              const isToday = cell.key === today;
              return (
                <span
                  key={cell.key}
                  className={`grid h-9 place-items-center rounded-full text-xs font-semibold ${hot ? "bg-primary text-on-primary" : "bg-canvas text-ink"} ${isToday ? "ring-2 ring-amber" : ""}`}
                >
                  {localizeNumber(cell.day, lang)}
                </span>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <Trophy className="h-4 w-4 text-amber" />
            {tx(lang, "অর্জন", "Achievements")}
          </h2>
          <div className="grid gap-2">
            {earned.map((badge) => (
              <div key={badge.id} className={`rounded-2xl px-3 py-2 ${badge.earned ? "bg-amber-soft" : "bg-canvas"}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{lang === "bn" ? badge.titleBn : badge.titleEn}</p>
                  <span className="text-xs font-bold text-muted">
                    {localizeNumber(badge.current, lang)}/{localizeNumber(badge.goal, lang)}
                  </span>
                </div>
                <p className="text-xs text-muted">{lang === "bn" ? badge.detailBn : badge.detailEn}</p>
                <div className="mt-2">
                  <Bar value={badge.goal ? (badge.current / badge.goal) * 100 : 0} tone={badge.earned ? "bg-amber" : "bg-primary"} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {gradeOpen ? (
        <GradeSheet
          onClose={() => setGradeOpen(false)}
          onSave={(input) => {
            addGrade(input);
            setGradeOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function HabitRow({ habitId, canDelete }: { habitId: string; canDelete: boolean }) {
  const lang = useTracker((s) => s.profile.lang);
  const habit = useTracker((s) => s.habits.find((item) => item.id === habitId));
  const log = useTracker((s) => s.habitLogs.find((item) => item.habitId === habitId && item.date === todayKey()));
  const toggleHabit = useTracker((s) => s.toggleHabit);
  const removeHabit = useTracker((s) => s.removeHabit);
  const setHabitImage = useTracker((s) => s.setHabitImage);
  const [src, setSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);
  const today = todayKey();

  useEffect(() => {
    let live = true;
    if (!log?.imageId) {
      setSrc(null);
      return;
    }
    void getImage(log.imageId)
      .then((value) => {
        if (live) setSrc(value);
      })
      .catch(() => {
        if (live) setSrc(null);
      });
    return () => {
      live = false;
    };
  }, [log?.imageId]);

  if (!habit) return null;
  const Icon = habitIcon(habit.icon);
  const name = lang === "bn" ? habit.nameBn : habit.nameEn;

  return (
    <div className="flex items-center gap-2 rounded-2xl bg-canvas px-2 py-2">
      <button
        type="button"
        onClick={() => toggleHabit(habit.id, today)}
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${log?.done ? "bg-mint text-on-primary" : "bg-card text-muted"}`}
        aria-pressed={!!log?.done}
        aria-label={name}
      >
        <Icon className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="text-xs text-muted">{log?.done ? tx(lang, "হয়েছে", "Done") : tx(lang, "বাকি", "Not yet")}</p>
      </div>
      {src ? (
        <button type="button" onClick={() => setZoom(true)} className="h-11 w-11 overflow-hidden rounded-xl">
          <img src={src} alt={name} className="h-full w-full object-cover" />
        </button>
      ) : null}
      <label className="grid h-11 w-11 cursor-pointer place-items-center text-muted">
        <Camera className="h-4 w-4" />
        <span className="sr-only">{tx(lang, "ছবি", "Photo")}</span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            void fileToDataUrl(file).then(async (data) => {
              const id = uid();
              await saveImage(id, data);
              await setHabitImage(habit.id, today, id);
            });
          }}
        />
      </label>
      {canDelete ? (
        <button type="button" aria-label={tx(lang, "মুছো", "Delete")} onClick={() => removeHabit(habit.id)} className="grid h-11 w-11 place-items-center text-muted">
          <Trash2 className="h-4 w-4" />
        </button>
      ) : null}
      {zoom && src ? (
        <Sheet title={name} onClose={() => setZoom(false)}>
          <img src={src} alt={name} className="w-full rounded-2xl object-cover" />
          <div className="mt-3">
            <Btn tone="danger" onClick={() => void setHabitImage(habit.id, today, null).then(() => setZoom(false))}>
              {tx(lang, "ছবি সরানো", "Remove photo")}
            </Btn>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

function GradeSheet({ onClose, onSave }: { onClose: () => void; onSave: (input: { subjectId: string; term: string; score: number; max: number }) => void }) {
  const lang = useTracker((s) => s.profile.lang);
  const subjects = useTracker((s) => s.subjects);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [term, setTerm] = useState("");
  const [score, setScore] = useState("80");
  const [max, setMax] = useState("100");
  return (
    <Sheet title={tx(lang, "নম্বর যোগ", "Add marks")} onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const scoreN = Number(score);
          const maxN = Number(max);
          if (!subjectId || !term.trim() || !Number.isFinite(scoreN) || !Number.isFinite(maxN) || maxN <= 0) return;
          onSave({ subjectId, term: term.trim(), score: scoreN, max: maxN });
        }}
      >
        <select className={fieldClass} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subjectName(subject, lang)}
            </option>
          ))}
        </select>
        <input className={fieldClass} placeholder={tx(lang, "টার্ম, যেমন ২য়", "Term, e.g. Term 2")} value={term} onChange={(e) => setTerm(e.target.value)} required />
        <div className="grid grid-cols-2 gap-2">
          <input className={fieldClass} inputMode="decimal" value={score} onChange={(e) => setScore(e.target.value)} aria-label={tx(lang, "নম্বর", "Score")} />
          <input className={fieldClass} inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value)} aria-label={tx(lang, "পূর্ণমান", "Out of")} />
        </div>
        <Btn type="submit">{tx(lang, "সেভ", "Save")}</Btn>
      </form>
    </Sheet>
  );
}
