import { addDaysKey, todayKey, uid } from "./logic";
import type { TrackerData } from "./types";

const SLOTS: [string, string][] = [
  ["09:00", "09:45"],
  ["09:50", "10:35"],
  ["10:40", "11:25"],
  ["11:30", "12:15"],
];

const PLAN = [
  ["bangla", "english", "math", "physics"],
  ["chem", "bio", "bangla", "ict"],
  ["math", "physics", "chem", "english"],
  ["bio", "bangla", "math", "physics"],
  ["english", "chem", "ict", "bio"],
  ["physics", "math", "bangla", "chem"],
  ["english"],
];

const ROOMS = ["২০১", "২০১", "১০৫", "ল্যাব"];

export function seed(now = new Date()): TrackerData {
  const today = todayKey(now);
  const subjects = [
    { id: "bangla", nameBn: "বাংলা", nameEn: "Bangla", hue: "coral" as const, teacher: "রহিমা আক্তার", contact: "" },
    { id: "english", nameBn: "ইংরেজি", nameEn: "English", hue: "iris" as const, teacher: "কামরুল হাসান", contact: "" },
    { id: "math", nameBn: "গণিত", nameEn: "Mathematics", hue: "mint" as const, teacher: "নাসরিন সুলতানা", contact: "" },
    { id: "physics", nameBn: "পদার্থবিজ্ঞান", nameEn: "Physics", hue: "sky" as const, teacher: "ইমরান হোসেন", contact: "" },
    { id: "chem", nameBn: "রসায়ন", nameEn: "Chemistry", hue: "amber" as const, teacher: "ফারহানা ইসলাম", contact: "" },
    { id: "bio", nameBn: "জীববিজ্ঞান", nameEn: "Biology", hue: "mint" as const, teacher: "মাহমুদুল করিম", contact: "" },
    { id: "ict", nameBn: "আইসিটি", nameEn: "ICT", hue: "iris" as const, teacher: "তানভীর আহমেদ", contact: "" },
  ];

  const classes = PLAN.flatMap((ids, day) =>
    ids.map((subjectId, index) => ({
      id: `class-${day}-${index}`,
      subjectId,
      day,
      start: SLOTS[index]?.[0] ?? "09:00",
      end: SLOTS[index]?.[1] ?? "09:45",
      room: day === 6 ? "পড়ার ঘর" : `কক্ষ ${ROOMS[index] ?? "২০১"}`,
    })),
  );

  const attendance = subjects.flatMap((subject, subjectIndex) => {
    const rows = [];
    for (let i = 1; i <= 12; i += 1) {
      rows.push({
        id: `att-${subject.id}-${i}`,
        subjectId: subject.id,
        date: addDaysKey(today, -i),
        present: (i + subjectIndex) % 12 !== 0,
      });
    }
    return rows;
  });

  const tasks = [
    {
      id: "task-phy",
      title: "পদার্থ অধ্যায় ৫ — গতি",
      subjectId: "physics",
      kind: "chapter" as const,
      priority: "high" as const,
      due: addDaysKey(today, 3),
      progress: 45,
      done: false,
      notes: "সূত্র ও ১০টি অংক",
    },
    {
      id: "task-ban",
      title: "বাংলা নিবন্ধ খসড়া",
      subjectId: "bangla",
      kind: "assignment" as const,
      priority: "med" as const,
      due: addDaysKey(today, 5),
      progress: 20,
      done: false,
      notes: "",
    },
    {
      id: "task-eng",
      title: "ইংরেজি মৌখিক — vocabulary",
      subjectId: "english",
      kind: "oral" as const,
      priority: "high" as const,
      due: addDaysKey(today, 1),
      progress: 60,
      done: false,
      notes: "২০টি শব্দ",
    },
    {
      id: "task-math",
      title: "গণিত লিখিত অনুশীলন",
      subjectId: "math",
      kind: "written" as const,
      priority: "med" as const,
      due: addDaysKey(today, 2),
      progress: 10,
      done: false,
      notes: "",
    },
    {
      id: "task-chem",
      title: "রসায়ন রিভিশন নোট",
      subjectId: "chem",
      kind: "revision" as const,
      priority: "low" as const,
      due: addDaysKey(today, -1),
      progress: 70,
      done: false,
      notes: "অধ্যায় ২ ও ৩",
    },
    {
      id: "task-done-1",
      title: "জীব কোষ অধ্যায়",
      subjectId: "bio",
      kind: "chapter" as const,
      priority: "med" as const,
      due: addDaysKey(today, -3),
      progress: 100,
      done: true,
      notes: "",
    },
    {
      id: "task-done-2",
      title: "আইসিটি অ্যাসাইনমেন্ট",
      subjectId: "ict",
      kind: "assignment" as const,
      priority: "low" as const,
      due: addDaysKey(today, -4),
      progress: 100,
      done: true,
      notes: "",
    },
    {
      id: "task-done-3",
      title: "ইংরেজি অনুচ্ছেদ",
      subjectId: "english",
      kind: "written" as const,
      priority: "med" as const,
      due: addDaysKey(today, -2),
      progress: 100,
      done: true,
      notes: "",
    },
  ];

  const sessionPlan: { ago: number; blocks: number[] }[] = [
    { ago: 0, blocks: [80, 50, 43] },
    { ago: 1, blocks: [50, 40] },
    { ago: 2, blocks: [60] },
    { ago: 3, blocks: [75] },
    { ago: 4, blocks: [40] },
    { ago: 5, blocks: [100] },
  ];
  const subjectCycle = ["physics", "math", "english", "chem", "bangla", "bio"];
  let sessionCursor = 0;
  const sessions = sessionPlan.flatMap((day) =>
    day.blocks.map((minutes) => {
      const subjectId = subjectCycle[sessionCursor % subjectCycle.length] ?? null;
      sessionCursor += 1;
      return {
        id: uid(),
        subjectId,
        date: addDaysKey(today, -day.ago),
        minutes,
        mode: minutes === 25 || minutes === 50 ? ("pomodoro" as const) : ("custom" as const),
      };
    }),
  );

  const habits = [
    { id: "read", nameBn: "পড়া", nameEn: "Reading", icon: "book" as const },
    { id: "revise", nameBn: "রিভিশন", nameEn: "Revision", icon: "refresh" as const },
    { id: "wake", nameBn: "সকালে ওঠা", nameEn: "Wake up", icon: "sun" as const },
    { id: "vocab", nameBn: "ভোকাবুলারি", nameEn: "Vocabulary", icon: "languages" as const },
    { id: "notes", nameBn: "নোট", nameEn: "Notes", icon: "pen" as const },
  ];

  const habitLogs = habits.flatMap((habit, habitIndex) => {
    const logs = [];
    for (let i = 1; i <= 10; i += 1) {
      if ((i + habitIndex) % 3 === 0) continue;
      logs.push({ habitId: habit.id, date: addDaysKey(today, -i), done: true, imageId: null });
    }
    return logs;
  });

  const terms = ["টেস্ট", "১ম", "নির্বাচনী", "২য়"];
  const bases = [64, 72, 78, 86];
  const grades = terms.flatMap((term, termIndex) =>
    subjects.map((subject, subjectIndex) => ({
      id: `grade-${term}-${subject.id}`,
      subjectId: subject.id,
      term,
      score: Math.min(98, bases[termIndex]! + ((subjectIndex * 3) % 9) - 2),
      max: 100,
    })),
  );

  return {
    profile: {
      name: "তামিম",
      lang: "bn",
      dailyGoalMin: 240,
      ambient: false,
      reminder: "20:00",
      lastReminderDate: "",
    },
    subjects,
    classes,
    attendance,
    tasks,
    sessions,
    habits,
    habitLogs,
    moods: [{ date: addDaysKey(today, -1), mood: 4 }],
    grades,
    notes: [
      {
        id: "note-1",
        subjectId: "physics",
        title: "গতির সূত্র",
        body: "v = u + at এবং s = ut + ½at²। এককে সতর্ক থাকতে হবে।",
        date: addDaysKey(today, -1),
      },
      {
        id: "note-2",
        subjectId: "chem",
        title: "মোল ধারণা",
        body: "১ মোল = 6.022×10²³ কণা। মোলার ভর দিয়ে গ্রাম বের হবে।",
        date: addDaysKey(today, -2),
      },
    ],
    exams: [
      {
        id: "exam-1",
        title: "অর্ধবার্ষিক পরীক্ষা",
        date: addDaysKey(today, 18),
        note: "পদার্থ ও রসায়ন আগে শেষ করো",
      },
    ],
    timer: {
      running: false,
      mode: "pomodoro",
      subjectId: "physics",
      durationSec: 25 * 60,
      remainingSec: 25 * 60,
      endsAt: null,
    },
  };
}
