import { Check, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { formatClock, subjectName, todayKey, tx, weekBars } from "@/lib/tracker/logic";
import { useTracker } from "@/lib/tracker/store";
import { Card, hueChip, Ring, ScreenHeader } from "./ui";

const PRESETS = [15, 25, 45, 60];

export function StudyTimer() {
  const lang = useTracker((s) => s.profile.lang);
  const ambientOn = useTracker((s) => s.profile.ambient);
  const patchProfile = useTracker((s) => s.patchProfile);
  const subjects = useTracker((s) => s.subjects);
  const sessions = useTracker((s) => s.sessions);
  const timer = useTracker((s) => s.timer);
  const setTimerSubject = useTracker((s) => s.setTimerSubject);
  const setTimerMode = useTracker((s) => s.setTimerMode);
  const startTimer = useTracker((s) => s.startTimer);
  const pauseTimer = useTracker((s) => s.pauseTimer);
  const finishTimer = useTracker((s) => s.finishTimer);

  const today = todayKey();
  const todaySessions = sessions.filter((session) => session.date === today);
  const todayMin = todaySessions.reduce((sum, session) => sum + session.minutes, 0);
  const subject = subjects.find((item) => item.id === timer.subjectId);
  const progress = timer.durationSec === 0 ? 0 : Math.round(((timer.durationSec - timer.remainingSec) / timer.durationSec) * 100);
  const bars = weekBars(sessions, today, lang);
  const max = Math.max(1, ...bars.map((bar) => bar.minutes));

  return (
    <>
      <ScreenHeader title={tx(lang, "স্টাডি টাইমার", "Study timer")} />
      <div className="grid gap-3 p-4">
        <Card className="flex flex-col items-center gap-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {timer.mode === "pomodoro" ? "Pomodoro" : tx(lang, "কাস্টম", "Custom")}
          </p>
          <Ring value={progress} size="lg" label={formatClock(timer.remainingSec, lang)} />
          <p className="text-sm font-semibold">{subjectName(subject, lang)}</p>
          <p className="text-xs text-muted">
            {tx(lang, "আজ", "Today")} {todaySessions.length} {tx(lang, "সেশন", "sessions")} · {todayMin} {tx(lang, "মি.", "min")}
          </p>
          <div className="mt-2 grid w-full grid-cols-3 gap-2">
            {timer.running ? (
              <button type="button" onClick={pauseTimer} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl bg-primary text-sm font-semibold text-on-primary">
                <Pause className="h-4 w-4" />
                {tx(lang, "বিরতি", "Pause")}
              </button>
            ) : (
              <button type="button" onClick={startTimer} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl bg-primary text-sm font-semibold text-on-primary">
                <Play className="h-4 w-4" />
                {tx(lang, "শুরু", "Start")}
              </button>
            )}
            <button
              type="button"
              onClick={() => patchProfile({ ambient: !ambientOn })}
              className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl text-sm font-semibold ${ambientOn ? "bg-primary-soft text-primary" : "bg-canvas text-muted"}`}
            >
              {ambientOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              {tx(lang, "শব্দ", "Sound")}
            </button>
            <button type="button" onClick={() => finishTimer(true)} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl bg-mint-soft text-sm font-semibold text-mint">
              <Check className="h-4 w-4" />
              {tx(lang, "সম্পন্ন", "Done")}
            </button>
          </div>
        </Card>

        <Card>
          <p className="mb-2 text-sm font-bold">{tx(lang, "দৈর্ঘ্য", "Length")}</p>
          <div className="grid grid-cols-4 gap-2">
            {PRESETS.map((min) => {
              const active = timer.durationSec === min * 60 && (min === 25 ? timer.mode === "pomodoro" : timer.mode === "custom");
              return (
                <button
                  key={min}
                  type="button"
                  disabled={timer.running}
                  onClick={() => setTimerMode(min === 25 ? "pomodoro" : "custom", min)}
                  className={`min-h-11 rounded-2xl text-sm font-semibold disabled:opacity-40 ${active ? "bg-primary text-on-primary" : "bg-canvas text-ink"}`}
                >
                  {min}
                </button>
              );
            })}
          </div>
          <label className="mt-3 grid gap-1 text-xs font-medium text-muted">
            {tx(lang, "নিজের মিনিট (১–১৮০)", "Custom minutes (1–180)")}
            <input
              type="number"
              min={1}
              max={180}
              inputMode="numeric"
              disabled={timer.running}
              defaultValue={Math.round(timer.durationSec / 60)}
              key={timer.durationSec}
              onBlur={(e) => {
                const value = Number(e.target.value);
                if (!Number.isFinite(value)) return;
                setTimerMode("custom", value);
              }}
              className="min-h-11 rounded-2xl border border-line bg-canvas px-3 text-sm text-ink outline-none disabled:opacity-40"
            />
          </label>
        </Card>

        <Card>
          <p className="mb-2 text-sm font-bold">{tx(lang, "বিষয় ট্যাগ", "Subject tag")}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTimerSubject(null)}
              className={`min-h-11 rounded-full px-3 text-xs font-semibold ${timer.subjectId === null ? "bg-primary text-on-primary" : "bg-canvas text-muted"}`}
            >
              {tx(lang, "সাধারণ", "General")}
            </button>
            {subjects.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTimerSubject(item.id)}
                className={`min-h-11 rounded-full px-3 text-xs font-semibold ${timer.subjectId === item.id ? "bg-primary text-on-primary" : hueChip[item.hue]}`}
              >
                {subjectName(item, lang)}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <p className="mb-3 text-sm font-bold">{tx(lang, "গত ৭ দিন", "Last 7 days")}</p>
          <div className="grid grid-cols-7 items-end gap-2">
            {bars.map((bar) => (
              <div key={bar.date} className="grid justify-items-center gap-1">
                <div className="flex h-24 w-full items-end rounded-full bg-canvas">
                  <div className="w-full rounded-full bg-primary" style={{ height: `${Math.max(8, Math.round((bar.minutes / max) * 100))}%` }} />
                </div>
                <span className="text-xs text-muted">{bar.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
