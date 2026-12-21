export type Lang = "bn" | "en";

export type Hue = "iris" | "mint" | "amber" | "coral" | "sky";

export type HabitIcon = "book" | "refresh" | "sun" | "languages" | "pen";

export type TaskKind = "assignment" | "chapter" | "oral" | "written" | "revision";

export type Priority = "high" | "med" | "low";

export type TabId = "home" | "routine" | "timer" | "tasks" | "progress";

export type Subject = {
  id: string;
  nameBn: string;
  nameEn: string;
  hue: Hue;
  teacher: string;
  contact: string;
};

export type ClassSlot = {
  id: string;
  subjectId: string;
  day: number;
  start: string;
  end: string;
  room: string;
};

export type Attendance = {
  id: string;
  subjectId: string;
  date: string;
  present: boolean;
};

export type Task = {
  id: string;
  title: string;
  subjectId: string | null;
  kind: TaskKind;
  priority: Priority;
  due: string;
  progress: number;
  done: boolean;
  notes: string;
};

export type Session = {
  id: string;
  subjectId: string | null;
  date: string;
  minutes: number;
  mode: "pomodoro" | "custom";
};

export type Habit = {
  id: string;
  nameBn: string;
  nameEn: string;
  icon: HabitIcon;
};

export type HabitLog = {
  habitId: string;
  date: string;
  done: boolean;
  imageId: string | null;
};

export type MoodLog = {
  date: string;
  mood: 1 | 2 | 3 | 4 | 5;
};

export type Grade = {
  id: string;
  subjectId: string;
  term: string;
  score: number;
  max: number;
};

export type Note = {
  id: string;
  subjectId: string | null;
  title: string;
  body: string;
  date: string;
};

export type Exam = {
  id: string;
  title: string;
  date: string;
  note: string;
};

export type Profile = {
  name: string;
  lang: Lang;
  dailyGoalMin: number;
  ambient: boolean;
  reminder: string;
  lastReminderDate: string;
};

export type TimerState = {
  running: boolean;
  mode: "pomodoro" | "custom";
  subjectId: string | null;
  durationSec: number;
  remainingSec: number;
  endsAt: number | null;
};

export type TrackerData = {
  profile: Profile;
  subjects: Subject[];
  classes: ClassSlot[];
  attendance: Attendance[];
  tasks: Task[];
  sessions: Session[];
  habits: Habit[];
  habitLogs: HabitLog[];
  moods: MoodLog[];
  grades: Grade[];
  notes: Note[];
  exams: Exam[];
  timer: TimerState;
};

export type BackupFile = TrackerData & {
  version: 1;
  images: Record<string, string>;
};
