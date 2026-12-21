import { useEffect, useState } from "react";
import { CalendarDays, Home, ListChecks, Pause, Timer, TrendingUp } from "lucide-react";
import { ambient } from "@/lib/tracker/audio";
import { formatClock, subjectName, todayKey, tx } from "@/lib/tracker/logic";
import { useTracker } from "@/lib/tracker/store";
import type { TabId } from "@/lib/tracker/types";
import { Dashboard } from "./dashboard";
import { Progress } from "./progress";
import { Routine } from "./routine";
import { SettingsSheet } from "./settings";
import { Tasks } from "./tasks";
import { StudyTimer } from "./timer";

const TABS: { id: TabId; bn: string; en: string; icon: typeof Home }[] = [
  { id: "home", bn: "হোম", en: "Home", icon: Home },
  { id: "routine", bn: "রুটিন", en: "Routine", icon: CalendarDays },
  { id: "timer", bn: "টাইমার", en: "Timer", icon: Timer },
  { id: "tasks", bn: "কাজ", en: "Tasks", icon: ListChecks },
  { id: "progress", bn: "অগ্রগতি", en: "Progress", icon: TrendingUp },
];

export function TrackerApp() {
  const [tab, setTab] = useState<TabId>("home");
  const [settings, setSettings] = useState(false);
  const lang = useTracker((s) => s.profile.lang);
  const ambientOn = useTracker((s) => s.profile.ambient);
  const toast = useTracker((s) => s.toast);
  const dismissToast = useTracker((s) => s.dismissToast);
  const timer = useTracker((s) => s.timer);
  const subjects = useTracker((s) => s.subjects);
  const pauseTimer = useTracker((s) => s.pauseTimer);

  useEffect(() => {
    const finish = () => {
      const state = useTracker.getState();
      if (!state.hydrated) {
        state.catchUp();
        state.setHydrated(true);
      }
    };
    const unsub = useTracker.persist.onFinishHydration(finish);
    if (useTracker.persist.hasHydrated()) finish();
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => useTracker.getState().tick(), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "bn" ? "bn" : "en";
  }, [lang]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => dismissToast(), 2600);
    return () => window.clearTimeout(id);
  }, [toast, dismissToast]);

  useEffect(() => {
    if (!timer.running || !ambientOn) ambient.stop();
  }, [timer.running, ambientOn]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const state = useTracker.getState();
      const reminder = state.profile.reminder;
      if (!reminder) return;
      const now = new Date();
      const stamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const key = todayKey(now);
      if (stamp === reminder && state.profile.lastReminderDate !== key) {
        state.patchProfile({ lastReminderDate: key });
        const message = tx(state.profile.lang, "পড়ার সময় হয়েছে", "Time to study");
        state.pushToast(message);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try {
            new Notification("Student Life Tracker", { body: message });
          } catch {
            /* ignore */
          }
        }
      }
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const subject = subjects.find((item) => item.id === timer.subjectId);

  return (
    <div className="min-h-dvh bg-canvas text-ink lg:bg-primary-soft">
      <div className="relative mx-auto flex h-dvh w-full max-w-xl flex-col overflow-hidden bg-canvas lg:border-x lg:border-line lg:shadow-card">
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {tab === "home" ? <Dashboard onNavigate={setTab} onSettings={() => setSettings(true)} /> : null}
          {tab === "routine" ? <Routine /> : null}
          {tab === "timer" ? <StudyTimer /> : null}
          {tab === "tasks" ? <Tasks /> : null}
          {tab === "progress" ? <Progress /> : null}
        </main>

        {timer.running && tab !== "timer" ? (
          <div className="flex items-center gap-2 px-4 pb-2">
            <button type="button" onClick={() => setTab("timer")} className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary">
              <span className="truncate">{subjectName(subject, lang)}</span>
              <span className="tabular-nums">{formatClock(timer.remainingSec, lang)}</span>
            </button>
            <button type="button" aria-label={tx(lang, "বিরতি", "Pause")} onClick={pauseTimer} className="grid h-11 w-11 place-items-center rounded-full bg-primary-soft text-primary">
              <Pause className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {toast ? (
          <div className="pointer-events-none absolute inset-x-4 top-4 z-30 rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-on-primary shadow-card">
            {toast}
          </div>
        ) : null}

        <p className="shrink-0 bg-canvas py-1 text-center text-xs font-medium text-muted">Developed by MJH</p>

        <nav className="safe-bottom grid shrink-0 grid-cols-5 border-t border-line bg-card px-1 pt-1" aria-label={tx(lang, "মেনু", "Menu")}>
          {TABS.map((item) => {
            const active = tab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-semibold ${active ? "text-primary" : "text-faint"}`}
              >
                <Icon className="h-5 w-5" />
                {tx(lang, item.bn, item.en)}
              </button>
            );
          })}
        </nav>
        {settings ? <SettingsSheet onClose={() => setSettings(false)} /> : null}
      </div>
    </div>
  );
}
