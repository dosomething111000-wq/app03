import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ambient, chime } from "./audio";
import { deleteImage, saveImage } from "./images";
import { todayKey, tx, uid, localizeNumber } from "./logic";
import { seed } from "./seed";
import type {
  Attendance,
  BackupFile,
  ClassSlot,
  Exam,
  Grade,
  Habit,
  HabitIcon,
  Lang,
  Note,
  Priority,
  Subject,
  Task,
  TaskKind,
  TrackerData,
} from "./types";

type TrackerState = TrackerData & {
  toast: string | null;
  hydrated: boolean;
  setHydrated: (value: boolean) => void;
  dismissToast: () => void;
  pushToast: (message: string) => void;
  patchProfile: (patch: Partial<TrackerData["profile"]>) => void;
  toggleLang: () => void;
  addSubject: (input: { nameBn: string; nameEn: string; teacher: string }) => void;
  removeSubject: (id: string) => void;
  addClass: (input: Omit<ClassSlot, "id">) => void;
  removeClass: (id: string) => void;
  setAttendance: (subjectId: string, date: string, present: boolean) => void;
  markAllPresent: (date: string, subjectIds: string[]) => void;
  addTask: (input: Omit<Task, "id" | "done" | "progress"> & { progress?: number }) => void;
  patchTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
  addHabit: (name: string, icon: HabitIcon) => void;
  removeHabit: (id: string) => void;
  toggleHabit: (habitId: string, date: string) => void;
  setHabitImage: (habitId: string, date: string, imageId: string | null) => Promise<void>;
  setMood: (date: string, mood: 1 | 2 | 3 | 4 | 5) => void;
  addGrade: (input: Omit<Grade, "id">) => void;
  removeGrade: (id: string) => void;
  addNote: (input: Omit<Note, "id">) => void;
  removeNote: (id: string) => void;
  addExam: (input: Omit<Exam, "id">) => void;
  removeExam: (id: string) => void;
  setTimerSubject: (subjectId: string | null) => void;
  setTimerMode: (mode: "pomodoro" | "custom", minutes?: number) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  finishTimer: (manual: boolean) => void;
  tick: () => void;
  catchUp: () => void;
  resetAll: () => void;
  importData: (raw: unknown) => boolean;
};

const memory = new Map<string, string>();

const safeStorage = {
  getItem: (key: string) => (typeof window === "undefined" ? (memory.get(key) ?? null) : localStorage.getItem(key)),
  setItem: (key: string, value: string) => {
    if (typeof window === "undefined") memory.set(key, value);
    else localStorage.setItem(key, value);
  },
  removeItem: (key: string) => {
    if (typeof window === "undefined") memory.delete(key);
    else localStorage.removeItem(key);
  },
};

function notify(title: string, body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body });
  } catch {
    /* ignore */
  }
}

function dataOf(state: TrackerState): TrackerData {
  return {
    profile: state.profile,
    subjects: state.subjects,
    classes: state.classes,
    attendance: state.attendance,
    tasks: state.tasks,
    sessions: state.sessions,
    habits: state.habits,
    habitLogs: state.habitLogs,
    moods: state.moods,
    grades: state.grades,
    notes: state.notes,
    exams: state.exams,
    timer: state.timer,
  };
}

function isBackup(value: unknown): value is BackupFile {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<BackupFile>;
  return row.version === 1 && !!row.profile && Array.isArray(row.subjects) && Array.isArray(row.tasks);
}

export const useTracker = create<TrackerState>()(
  persist(
    (set, get) => ({
      ...seed(),
      toast: null,
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      dismissToast: () => set({ toast: null }),
      pushToast: (toast) => set({ toast }),
      patchProfile: (patch) => set({ profile: { ...get().profile, ...patch } }),
      toggleLang: () => {
        const lang: Lang = get().profile.lang === "bn" ? "en" : "bn";
        set({ profile: { ...get().profile, lang } });
      },
      addSubject: ({ nameBn, nameEn, teacher }) => {
        const hues: Subject["hue"][] = ["iris", "mint", "amber", "coral", "sky"];
        const hue = hues[get().subjects.length % hues.length] ?? "iris";
        const subject: Subject = {
          id: uid(),
          nameBn: nameBn.trim() || nameEn.trim(),
          nameEn: nameEn.trim() || nameBn.trim(),
          hue,
          teacher: teacher.trim(),
          contact: "",
        };
        if (!subject.nameBn) return;
        set({ subjects: [...get().subjects, subject] });
      },
      removeSubject: (id) =>
        set({
          subjects: get().subjects.filter((subject) => subject.id !== id),
          classes: get().classes.filter((slot) => slot.subjectId !== id),
          tasks: get().tasks.map((task) => (task.subjectId === id ? { ...task, subjectId: null } : task)),
          timer: get().timer.subjectId === id ? { ...get().timer, subjectId: null } : get().timer,
        }),
      addClass: (input) => set({ classes: [...get().classes, { ...input, id: uid() }] }),
      removeClass: (id) => set({ classes: get().classes.filter((slot) => slot.id !== id) }),
      setAttendance: (subjectId, date, present) => {
        const rest = get().attendance.filter((row) => !(row.subjectId === subjectId && row.date === date));
        const current = get().attendance.find((row) => row.subjectId === subjectId && row.date === date);
        if (current && current.present === present) {
          set({ attendance: rest });
          return;
        }
        const row: Attendance = { id: uid(), subjectId, date, present };
        set({ attendance: [...rest, row] });
      },
      markAllPresent: (date, subjectIds) => {
        const rest = get().attendance.filter((row) => row.date !== date || !subjectIds.includes(row.subjectId));
        const rows = subjectIds.map((subjectId) => ({ id: uid(), subjectId, date, present: true }));
        set({ attendance: [...rest, ...rows] });
      },
      addTask: (input) => {
        const task: Task = {
          id: uid(),
          title: input.title.trim(),
          subjectId: input.subjectId,
          kind: input.kind,
          priority: input.priority,
          due: input.due,
          progress: input.progress ?? 0,
          done: false,
          notes: input.notes.trim(),
        };
        if (!task.title) return;
        set({ tasks: [task, ...get().tasks] });
      },
      patchTask: (id, patch) =>
        set({
          tasks: get().tasks.map((task) => {
            if (task.id !== id) return task;
            const next = { ...task, ...patch };
            if (next.done) next.progress = 100;
            if (next.progress >= 100) next.done = true;
            if (next.progress < 100 && patch.done === false) next.done = false;
            return next;
          }),
        }),
      removeTask: (id) => set({ tasks: get().tasks.filter((task) => task.id !== id) }),
      addHabit: (name, icon) => {
        const label = name.trim();
        if (!label) return;
        const habit: Habit = { id: uid(), nameBn: label, nameEn: label, icon };
        set({ habits: [...get().habits, habit] });
      },
      removeHabit: (id) =>
        set({
          habits: get().habits.filter((habit) => habit.id !== id),
          habitLogs: get().habitLogs.filter((log) => log.habitId !== id),
        }),
      toggleHabit: (habitId, date) => {
        const existing = get().habitLogs.find((log) => log.habitId === habitId && log.date === date);
        if (!existing) {
          set({ habitLogs: [...get().habitLogs, { habitId, date, done: true, imageId: null }] });
          return;
        }
        set({
          habitLogs: get().habitLogs.map((log) =>
            log.habitId === habitId && log.date === date ? { ...log, done: !log.done } : log,
          ),
        });
      },
      setHabitImage: async (habitId, date, imageId) => {
        const existing = get().habitLogs.find((log) => log.habitId === habitId && log.date === date);
        if (existing?.imageId && existing.imageId !== imageId) {
          await deleteImage(existing.imageId).catch(() => undefined);
        }
        if (!existing) {
          set({ habitLogs: [...get().habitLogs, { habitId, date, done: true, imageId }] });
          return;
        }
        set({
          habitLogs: get().habitLogs.map((log) =>
            log.habitId === habitId && log.date === date ? { ...log, imageId, done: imageId ? true : log.done } : log,
          ),
        });
      },
      setMood: (date, mood) => {
        const rest = get().moods.filter((row) => row.date !== date);
        set({ moods: [...rest, { date, mood }] });
      },
      addGrade: (input) => {
        if (!input.term.trim() || input.max <= 0) return;
        set({ grades: [...get().grades, { ...input, id: uid(), term: input.term.trim() }] });
      },
      removeGrade: (id) => set({ grades: get().grades.filter((grade) => grade.id !== id) }),
      addNote: (input) => {
        if (!input.title.trim()) return;
        set({ notes: [{ ...input, id: uid(), title: input.title.trim(), body: input.body.trim() }, ...get().notes] });
      },
      removeNote: (id) => set({ notes: get().notes.filter((note) => note.id !== id) }),
      addExam: (input) => {
        if (!input.title.trim() || !input.date) return;
        set({ exams: [...get().exams, { ...input, id: uid(), title: input.title.trim() }] });
      },
      removeExam: (id) => set({ exams: get().exams.filter((exam) => exam.id !== id) }),
      setTimerSubject: (subjectId) => set({ timer: { ...get().timer, subjectId } }),
      setTimerMode: (mode, minutes) => {
        const timer = get().timer;
        if (timer.running) return;
        const mins = Math.max(1, Math.min(180, Math.round(minutes ?? (mode === "pomodoro" ? 25 : timer.durationSec / 60))));
        const durationSec = mins * 60;
        set({ timer: { ...timer, mode, durationSec, remainingSec: durationSec, endsAt: null } });
      },
      startTimer: () => {
        const timer = get().timer;
        if (timer.running || timer.remainingSec <= 0) return;
        set({ timer: { ...timer, running: true, endsAt: Date.now() + timer.remainingSec * 1000 } });
        if (get().profile.ambient) ambient.start();
      },
      pauseTimer: () => {
        const timer = get().timer;
        if (!timer.running || !timer.endsAt) return;
        const remainingSec = Math.max(0, Math.round((timer.endsAt - Date.now()) / 1000));
        set({ timer: { ...timer, running: false, endsAt: null, remainingSec } });
        ambient.stop();
      },
      finishTimer: (manual) => {
        const timer = get().timer;
        const spent = timer.running ? timer.durationSec - timer.remainingSec : timer.durationSec - timer.remainingSec;
        const seconds = manual ? Math.max(0, spent) : timer.durationSec;
        const lang = get().profile.lang;
        if (manual && seconds < 30) {
          set({
            timer: { ...timer, running: false, endsAt: null, remainingSec: timer.durationSec },
            toast: tx(lang, "কমপক্ষে ৩০ সেকেন্ড পড়লে তবেই সেভ হবে", "Study at least 30 seconds to save"),
          });
          ambient.stop();
          return;
        }
        const minutes = Math.max(1, Math.round(seconds / 60));
        set({
          sessions: [
            ...get().sessions,
            { id: uid(), subjectId: timer.subjectId, date: todayKey(), minutes, mode: timer.mode },
          ],
          timer: {
            ...timer,
            running: false,
            endsAt: null,
            remainingSec: timer.durationSec,
          },
          toast: tx(
            lang,
            `${localizeNumber(minutes, lang)} মিনিট যোগ হয়েছে`,
            `${minutes} minutes saved`,
          ),
        });
        ambient.stop();
        chime();
        if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(40);
        notify("Student Life Tracker", tx(lang, "পড়ার সেশন শেষ", "Study session complete"));
      },
      tick: () => {
        const timer = get().timer;
        if (!timer.running || !timer.endsAt) return;
        const remainingSec = Math.max(0, Math.round((timer.endsAt - Date.now()) / 1000));
        if (remainingSec <= 0) {
          get().finishTimer(false);
          return;
        }
        if (remainingSec !== timer.remainingSec) set({ timer: { ...timer, remainingSec } });
      },
      catchUp: () => {
        const timer = get().timer;
        if (timer.running && timer.endsAt && timer.endsAt <= Date.now()) get().finishTimer(false);
        else if (timer.running && timer.endsAt) {
          const remainingSec = Math.max(0, Math.round((timer.endsAt - Date.now()) / 1000));
          set({ timer: { ...get().timer, remainingSec } });
        }
      },
      resetAll: () => {
        ambient.stop();
        const lang = get().profile.lang;
        set({ ...seed(), toast: tx(lang, "নতুন করে শুরু", "Started fresh"), hydrated: true });
      },
      importData: (raw) => {
        if (!isBackup(raw)) {
          set({ toast: tx(get().profile.lang, "ফাইলটি ঠিক নয়", "That file is not a backup") });
          return false;
        }
        const images = raw.images ?? {};
        void Promise.all(Object.entries(images).map(([id, data]) => saveImage(id, data))).catch(() => undefined);
        const current = get();
        set({
          profile: { ...current.profile, ...raw.profile },
          subjects: raw.subjects ?? [],
          classes: raw.classes ?? [],
          attendance: raw.attendance ?? [],
          tasks: raw.tasks ?? [],
          sessions: raw.sessions ?? [],
          habits: raw.habits ?? [],
          habitLogs: raw.habitLogs ?? [],
          moods: raw.moods ?? [],
          grades: raw.grades ?? [],
          notes: raw.notes ?? [],
          exams: raw.exams ?? [],
          timer: { ...current.timer, ...(raw.timer ?? {}), running: false, endsAt: null },
          toast: tx(raw.profile?.lang ?? "bn", "ব্যাকআপ বসানো হয়েছে", "Backup restored"),
          hydrated: true,
        });
        return true;
      },
    }),
    {
      name: "student-life-tracker-v1",
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => dataOf(state),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<TrackerData>;
        return {
          ...current,
          ...saved,
          profile: { ...current.profile, ...saved.profile },
          timer: { ...current.timer, ...saved.timer },
        };
      },
    },
  ),
);

export function snapshotData(): TrackerData {
  const state = useTracker.getState();
  return dataOf(state);
}

export const TASK_KINDS: TaskKind[] = ["assignment", "chapter", "oral", "written", "revision"];
export const PRIORITIES: Priority[] = ["high", "med", "low"];
