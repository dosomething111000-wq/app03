import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatDayLabel, localizeNumber, subjectName, taskProgress, todayKey, tx } from "@/lib/tracker/logic";
import { PRIORITIES, TASK_KINDS, useTracker } from "@/lib/tracker/store";
import type { Priority, TaskKind } from "@/lib/tracker/types";
import { Bar, Btn, Card, Empty, fieldClass, kindLabel, priorityLabel, priorityTone, ScreenHeader, Sheet } from "./ui";

export function Tasks() {
  const lang = useTracker((s) => s.profile.lang);
  const subjects = useTracker((s) => s.subjects);
  const tasks = useTracker((s) => s.tasks);
  const patchTask = useTracker((s) => s.patchTask);
  const removeTask = useTracker((s) => s.removeTask);
  const addTask = useTracker((s) => s.addTask);
  const [filter, setFilter] = useState<TaskKind | "all">("all");
  const [open, setOpen] = useState(false);
  const today = todayKey();
  const visible = tasks.filter((task) => filter === "all" || task.kind === filter);
  const overall = taskProgress(tasks);
  const chapterTasks = tasks.filter((task) => task.kind === "chapter");
  const syllabus = taskProgress(chapterTasks);

  return (
    <>
      <div className="safe-top flex shrink-0 items-center justify-between bg-primary px-4 pb-5 text-on-primary">
        <div>
          <h1 className="text-lg font-bold">{tx(lang, "কাজ ও সিলেবাস", "Tasks & syllabus")}</h1>
          <p className="text-xs text-primary-soft">{localizeNumber(overall, lang)}% {tx(lang, "সম্পন্ন", "done")}</p>
        </div>
        <button type="button" aria-label={tx(lang, "কাজ যোগ", "Add task")} onClick={() => setOpen(true)} className="grid h-11 w-11 place-items-center rounded-full bg-primary-deep">
          <Plus className="h-5 w-5" />
        </button>
      </div>
      <div className="grid gap-3 p-4">
        <Card>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold">{tx(lang, "সব কাজ", "All tasks")}</span>
            <span className="font-bold text-primary">{localizeNumber(overall, lang)}%</span>
          </div>
          <Bar value={overall} />
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="font-semibold">{tx(lang, "সিলেবাস অধ্যায়", "Syllabus chapters")}</span>
            <span className="font-bold text-mint">{chapterTasks.length ? `${localizeNumber(syllabus, lang)}%` : "—"}</span>
          </div>
          <div className="mt-2">
            <Bar value={syllabus} tone="bg-mint" />
          </div>
        </Card>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <FilterChip active={filter === "all"} label={tx(lang, "সব", "All")} onClick={() => setFilter("all")} />
          {TASK_KINDS.map((kind) => (
            <FilterChip key={kind} active={filter === kind} label={kindLabel(kind, lang)} onClick={() => setFilter(kind)} />
          ))}
        </div>

        {visible.length === 0 ? <Empty text={tx(lang, "এই ফিল্টারে কাজ নেই", "Nothing in this filter")} /> : null}
        {visible.map((task) => {
          const subject = subjects.find((item) => item.id === task.subjectId);
          const overdue = !task.done && task.due && task.due < today;
          return (
            <Card key={task.id} className="grid gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className={`font-bold ${task.done ? "text-muted line-through" : ""}`}>{task.title}</p>
                  <p className="text-xs text-muted">{subjectName(subject, lang)}</p>
                </div>
                <button type="button" aria-label={tx(lang, "মুছো", "Delete")} onClick={() => removeTask(task.id)} className="grid h-11 w-11 shrink-0 place-items-center text-muted">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-canvas px-2 py-1 text-xs font-semibold text-muted">{kindLabel(task.kind, lang)}</span>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${priorityTone(task.priority)}`}>{priorityLabel(task.priority, lang)}</span>
                {task.due ? (
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${overdue ? "bg-coral-soft text-coral" : "bg-canvas text-muted"}`}>
                    {formatDayLabel(task.due, lang)}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <Bar value={task.done ? 100 : task.progress} tone={task.done ? "bg-mint" : "bg-primary"} />
                </div>
                <span className="w-10 text-right text-xs font-bold tabular-nums">{localizeNumber(task.done ? 100 : task.progress, lang)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={task.done ? 100 : task.progress}
                aria-label={task.title}
                onChange={(e) => patchTask(task.id, { progress: Number(e.target.value), done: Number(e.target.value) >= 100 })}
                className="w-full accent-primary"
              />
              {task.notes ? <p className="text-xs text-muted">{task.notes}</p> : null}
              <button
                type="button"
                onClick={() => patchTask(task.id, { done: !task.done, progress: task.done ? task.progress : 100 })}
                className={`min-h-11 rounded-2xl text-sm font-semibold ${task.done ? "bg-canvas text-muted" : "bg-mint-soft text-mint"}`}
              >
                {task.done ? tx(lang, "আবার খোলো", "Mark undone") : tx(lang, "শেষ হয়েছে", "Mark done")}
              </button>
            </Card>
          );
        })}
      </div>
      {open ? (
        <TaskSheet
          onClose={() => setOpen(false)}
          onSave={(input) => {
            addTask(input);
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`min-h-11 shrink-0 rounded-full px-3 text-xs font-semibold ${active ? "bg-primary text-on-primary" : "bg-card text-muted"}`}>
      {label}
    </button>
  );
}

function TaskSheet({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (input: { title: string; subjectId: string | null; kind: TaskKind; priority: Priority; due: string; notes: string }) => void;
}) {
  const lang = useTracker((s) => s.profile.lang);
  const subjects = useTracker((s) => s.subjects);
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [kind, setKind] = useState<TaskKind>("assignment");
  const [priority, setPriority] = useState<Priority>("med");
  const [due, setDue] = useState("");
  const [notes, setNotes] = useState("");
  return (
    <Sheet title={tx(lang, "নতুন কাজ", "New task")} onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ title, subjectId: subjectId || null, kind, priority, due, notes });
        }}
      >
        <input className={fieldClass} placeholder={tx(lang, "কাজের নাম", "Task title")} value={title} onChange={(e) => setTitle(e.target.value)} required />
        <select className={fieldClass} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
          <option value="">{tx(lang, "বিষয় নেই", "No subject")}</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subjectName(subject, lang)}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          {TASK_KINDS.map((item) => (
            <button key={item} type="button" onClick={() => setKind(item)} className={`min-h-11 rounded-full px-3 text-xs font-semibold ${kind === item ? "bg-primary text-on-primary" : "bg-canvas text-muted"}`}>
              {kindLabel(item, lang)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {PRIORITIES.map((item) => (
            <button key={item} type="button" onClick={() => setPriority(item)} className={`min-h-11 rounded-2xl text-xs font-semibold ${priority === item ? "bg-primary text-on-primary" : "bg-canvas text-ink"}`}>
              {priorityLabel(item, lang)}
            </button>
          ))}
        </div>
        <input type="date" className={fieldClass} value={due} onChange={(e) => setDue(e.target.value)} />
        <textarea className={`${fieldClass} min-h-20`} placeholder={tx(lang, "নোট", "Notes")} value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Btn type="submit">{tx(lang, "যোগ করো", "Add task")}</Btn>
      </form>
    </Sheet>
  );
}
