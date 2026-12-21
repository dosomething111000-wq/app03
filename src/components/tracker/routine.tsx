import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  DAYS,
  attendanceRate,
  dateForWeekIndex,
  formatDayLabel,
  formatTime,
  isFuture,
  localizeNumber,
  subjectName,
  todayKey,
  tx,
  weekIndex,
} from "@/lib/tracker/logic";
import { useTracker } from "@/lib/tracker/store";
import { Btn, Card, Empty, fieldClass, hueBar, hueChip, IconBtn, ScreenHeader, Sheet } from "./ui";

export function Routine() {
  const lang = useTracker((s) => s.profile.lang);
  const subjects = useTracker((s) => s.subjects);
  const classes = useTracker((s) => s.classes);
  const attendance = useTracker((s) => s.attendance);
  const notes = useTracker((s) => s.notes);
  const exams = useTracker((s) => s.exams);
  const addClass = useTracker((s) => s.addClass);
  const removeClass = useTracker((s) => s.removeClass);
  const setAttendance = useTracker((s) => s.setAttendance);
  const markAllPresent = useTracker((s) => s.markAllPresent);
  const addNote = useTracker((s) => s.addNote);
  const removeNote = useTracker((s) => s.removeNote);
  const addExam = useTracker((s) => s.addExam);
  const removeExam = useTracker((s) => s.removeExam);
  const pushToast = useTracker((s) => s.pushToast);

  const [day, setDay] = useState(() => weekIndex(new Date()));
  const [classOpen, setClassOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [examOpen, setExamOpen] = useState(false);
  const [openNote, setOpenNote] = useState<string | null>(null);
  const today = todayKey();
  const selectedDate = dateForWeekIndex(day);
  const slots = classes.filter((slot) => slot.day === day).slice().sort((a, b) => a.start.localeCompare(b.start));
  const future = isFuture(selectedDate, today);

  return (
    <>
      <ScreenHeader title={tx(lang, "রুটিন ও উপস্থিতি", "Routine & attendance")}>
        <IconBtn label={tx(lang, "ক্লাস যোগ", "Add class")} onClick={() => setClassOpen(true)}>
          <Plus className="h-5 w-5" />
        </IconBtn>
      </ScreenHeader>
      <div className="grid gap-3 p-4">
        <div className="grid grid-cols-7 gap-1">
          {DAYS.map((label, index) => {
            const active = index === day;
            const isToday = dateForWeekIndex(index) === today;
            return (
              <button
                key={label.en}
                type="button"
                onClick={() => setDay(index)}
                className={`min-h-11 rounded-2xl text-xs font-semibold ${active ? "bg-primary text-on-primary" : "bg-card text-muted"}`}
              >
                {label[lang]}
                {isToday ? <span className="mt-0.5 block text-xs leading-none">{tx(lang, "আজ", "Now")}</span> : null}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted">{formatDayLabel(selectedDate, lang)}</p>

        <div className="grid gap-2">
          {slots.length === 0 ? <Empty text={tx(lang, "এই দিনে ক্লাস নেই", "No classes this day")} /> : null}
          {slots.map((slot) => {
            const subject = subjects.find((item) => item.id === slot.subjectId);
            return (
              <div key={slot.id} className="flex overflow-hidden rounded-3xl border border-line bg-card shadow-card">
                <div className={`w-1.5 ${subject ? hueBar[subject.hue] : "bg-line"}`} />
                <div className="flex min-w-0 flex-1 items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{subjectName(subject, lang)}</p>
                    <p className="text-xs text-muted">
                      {formatTime(slot.start, lang)} – {formatTime(slot.end, lang)}
                    </p>
                    <p className="text-xs text-muted">{slot.room}</p>
                  </div>
                  <button type="button" aria-label={tx(lang, "মুছো", "Delete")} onClick={() => removeClass(slot.id)} className="grid h-11 w-11 place-items-center text-muted">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-bold">{tx(lang, "উপস্থিতি", "Attendance")}</h2>
            <button
              type="button"
              disabled={future || subjects.length === 0}
              onClick={() => markAllPresent(selectedDate, subjects.map((subject) => subject.id))}
              className="text-xs font-semibold text-primary disabled:opacity-40"
            >
              {tx(lang, "সব উপস্থিত", "Mark all present")}
            </button>
          </div>
          {future ? <p className="text-sm text-muted">{tx(lang, "ভবিষ্যতের দিনে লগ বন্ধ", "You can't log a future day")}</p> : null}
          <div className="grid gap-3">
            {subjects.map((subject) => {
              const rate = attendanceRate(attendance, subject.id);
              const row = attendance.find((item) => item.subjectId === subject.id && item.date === selectedDate);
              return (
                <div key={subject.id} className="grid gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${hueChip[subject.hue]}`}>{subjectName(subject, lang)}</span>
                    <span className="text-sm font-bold tabular-nums text-mint">{rate === null ? "—" : `${localizeNumber(rate, lang)}%`}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-mint" style={{ width: `${rate ?? 0}%` }} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={future}
                      onClick={() => setAttendance(subject.id, selectedDate, true)}
                      className={`min-h-11 rounded-2xl text-sm font-semibold disabled:opacity-40 ${row?.present === true ? "bg-mint text-on-primary" : "bg-mint-soft text-mint"}`}
                    >
                      {tx(lang, "উপস্থিত", "Present")}
                    </button>
                    <button
                      type="button"
                      disabled={future}
                      onClick={() => setAttendance(subject.id, selectedDate, false)}
                      className={`min-h-11 rounded-2xl text-sm font-semibold disabled:opacity-40 ${row?.present === false ? "bg-coral text-on-primary" : "bg-coral-soft text-coral"}`}
                    >
                      {tx(lang, "অনুপস্থিত", "Absent")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-bold">{tx(lang, "পরীক্ষা", "Exams")}</h2>
            <button type="button" onClick={() => setExamOpen(true)} className="text-xs font-semibold text-primary">
              {tx(lang, "যোগ", "Add")}
            </button>
          </div>
          <div className="grid gap-2">
            {exams.length === 0 ? <Empty text={tx(lang, "কোনো পরীক্ষা যোগ করা হয়নি", "No exams yet")} /> : null}
            {exams
              .slice()
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((exam) => (
                <div key={exam.id} className="flex items-start justify-between gap-2 rounded-2xl bg-canvas px-3 py-2">
                  <div>
                    <p className="font-semibold">{exam.title}</p>
                    <p className="text-xs text-muted">{formatDayLabel(exam.date, lang)}</p>
                    {exam.note ? <p className="text-xs text-muted">{exam.note}</p> : null}
                  </div>
                  <button type="button" aria-label={tx(lang, "মুছো", "Delete")} onClick={() => removeExam(exam.id)} className="grid h-11 w-11 place-items-center text-muted">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
          </div>
        </Card>

        <Card>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-bold">{tx(lang, "রিভিশন নোট", "Revision notes")}</h2>
            <button type="button" onClick={() => setNoteOpen(true)} className="text-xs font-semibold text-primary">
              {tx(lang, "যোগ", "Add")}
            </button>
          </div>
          <div className="grid gap-2">
            {notes.length === 0 ? <Empty text={tx(lang, "নোট খালি", "No notes yet")} /> : null}
            {notes.map((note) => {
              const subject = subjects.find((item) => item.id === note.subjectId);
              const open = openNote === note.id;
              return (
                <div key={note.id} className="rounded-2xl bg-canvas px-3 py-2">
                  <button type="button" onClick={() => setOpenNote(open ? null : note.id)} className="w-full text-left">
                    <p className="font-semibold">{note.title}</p>
                    <p className="text-xs text-muted">{subjectName(subject, lang)}</p>
                    <p className={`mt-1 text-sm text-ink ${open ? "" : "line-clamp-2"}`}>{note.body}</p>
                  </button>
                  <button type="button" onClick={() => removeNote(note.id)} className="mt-1 text-xs font-semibold text-coral">
                    {tx(lang, "মুছো", "Delete")}
                  </button>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="mb-2 font-bold">{tx(lang, "শিক্ষক", "Teachers")}</h2>
          <div className="grid gap-2">
            {subjects.filter((subject) => subject.teacher).map((subject) => (
              <div key={subject.id} className="flex items-center gap-3">
                <div className={`grid h-10 w-10 place-items-center rounded-2xl text-xs font-bold ${hueChip[subject.hue]}`}>
                  {subject.teacher.slice(0, 1)}
                </div>
                <div>
                  <p className="text-sm font-semibold">{subject.teacher}</p>
                  <p className="text-xs text-muted">{subjectName(subject, lang)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {classOpen ? (
        <ClassSheet
          onClose={() => setClassOpen(false)}
          onSave={(input) => {
            if (input.end <= input.start) {
              pushToast(tx(lang, "শেষ সময় শুরুর পরে হতে হবে", "End time must be after the start"));
              return;
            }
            addClass(input);
            setClassOpen(false);
          }}
        />
      ) : null}
      {noteOpen ? (
        <NoteSheet
          onClose={() => setNoteOpen(false)}
          onSave={(input) => {
            addNote({ ...input, date: today });
            setNoteOpen(false);
          }}
        />
      ) : null}
      {examOpen ? (
        <ExamSheet
          onClose={() => setExamOpen(false)}
          onSave={(input) => {
            addExam(input);
            setExamOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function ClassSheet({ onClose, onSave }: { onClose: () => void; onSave: (input: { subjectId: string; day: number; start: string; end: string; room: string }) => void }) {
  const lang = useTracker((s) => s.profile.lang);
  const subjects = useTracker((s) => s.subjects);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [day, setDay] = useState(0);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("09:45");
  const [room, setRoom] = useState("");
  return (
    <Sheet title={tx(lang, "ক্লাস যোগ", "Add class")} onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!subjectId) return;
          onSave({ subjectId, day, start, end, room: room.trim() || tx(lang, "কক্ষ", "Room") });
        }}
      >
        <select className={fieldClass} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subjectName(subject, lang)}
            </option>
          ))}
        </select>
        <select className={fieldClass} value={day} onChange={(e) => setDay(Number(e.target.value))}>
          {DAYS.map((label, index) => (
            <option key={label.en} value={index}>
              {label[lang]}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input type="time" className={fieldClass} value={start} onChange={(e) => setStart(e.target.value)} required />
          <input type="time" className={fieldClass} value={end} onChange={(e) => setEnd(e.target.value)} required />
        </div>
        <input className={fieldClass} placeholder={tx(lang, "কক্ষ", "Room")} value={room} onChange={(e) => setRoom(e.target.value)} />
        <Btn type="submit">{tx(lang, "সেভ", "Save")}</Btn>
      </form>
    </Sheet>
  );
}

function NoteSheet({ onClose, onSave }: { onClose: () => void; onSave: (input: { subjectId: string | null; title: string; body: string }) => void }) {
  const lang = useTracker((s) => s.profile.lang);
  const subjects = useTracker((s) => s.subjects);
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <Sheet title={tx(lang, "নোট", "Note")} onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ subjectId: subjectId || null, title, body });
        }}
      >
        <select className={fieldClass} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
          <option value="">{tx(lang, "বিষয় নেই", "No subject")}</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subjectName(subject, lang)}
            </option>
          ))}
        </select>
        <input className={fieldClass} placeholder={tx(lang, "শিরোনাম", "Title")} value={title} onChange={(e) => setTitle(e.target.value)} required />
        <textarea className={`${fieldClass} min-h-28`} placeholder={tx(lang, "নোট", "Note")} value={body} onChange={(e) => setBody(e.target.value)} />
        <Btn type="submit">{tx(lang, "সেভ", "Save")}</Btn>
      </form>
    </Sheet>
  );
}

function ExamSheet({ onClose, onSave }: { onClose: () => void; onSave: (input: { title: string; date: string; note: string }) => void }) {
  const lang = useTracker((s) => s.profile.lang);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayKey());
  const [note, setNote] = useState("");
  return (
    <Sheet title={tx(lang, "পরীক্ষা", "Exam")} onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ title, date, note });
        }}
      >
        <input className={fieldClass} placeholder={tx(lang, "পরীক্ষার নাম", "Exam name")} value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input type="date" className={fieldClass} value={date} onChange={(e) => setDate(e.target.value)} required />
        <input className={fieldClass} placeholder={tx(lang, "নোট", "Note")} value={note} onChange={(e) => setNote(e.target.value)} />
        <Btn type="submit">{tx(lang, "সেভ", "Save")}</Btn>
      </form>
    </Sheet>
  );
}
