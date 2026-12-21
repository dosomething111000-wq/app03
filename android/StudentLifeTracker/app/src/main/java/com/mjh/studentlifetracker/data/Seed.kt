package com.mjh.studentlifetracker.data

import com.mjh.studentlifetracker.util.addDays
import com.mjh.studentlifetracker.util.todayKey
import com.mjh.studentlifetracker.util.uid

object Seed {
    suspend fun insert(db: AppDatabase) {
        val today = todayKey()
        db.profileDao().upsert(ProfileEntity())
        val subjects = listOf(
            SubjectEntity("bangla", "বাংলা", "Bangla", "coral", "রহিমা আক্তার"),
            SubjectEntity("english", "ইংরেজি", "English", "iris", "কামরুল হাসান"),
            SubjectEntity("math", "গণিত", "Mathematics", "mint", "নাসরিন সুলতানা"),
            SubjectEntity("physics", "পদার্থবিজ্ঞান", "Physics", "sky", "ইমরান হোসেন"),
            SubjectEntity("chem", "রসায়ন", "Chemistry", "amber", "ফারহানা ইসলাম"),
            SubjectEntity("bio", "জীববিজ্ঞান", "Biology", "mint", "মাহমুদুল করিম"),
            SubjectEntity("ict", "আইসিটি", "ICT", "iris", "তানভীর আহমেদ"),
        )
        db.subjectDao().upsertAll(subjects)
        val plan = listOf(
            listOf("bangla", "english", "math", "physics"),
            listOf("chem", "bio", "bangla", "ict"),
            listOf("math", "physics", "chem", "english"),
            listOf("bio", "bangla", "math", "physics"),
            listOf("english", "chem", "ict", "bio"),
            listOf("physics", "math", "bangla", "chem"),
            listOf("english"),
        )
        val slots = listOf("09:00" to "09:45", "09:50" to "10:35", "10:40" to "11:25", "11:30" to "12:15")
        val rooms = listOf("২০১", "২০১", "১০৫", "ল্যাব")
        val classes = plan.flatMapIndexed { day, ids ->
            ids.mapIndexed { index, subjectId ->
                ClassSlotEntity(
                    id = "class-$day-$index",
                    subjectId = subjectId,
                    day = day,
                    start = slots[index].first,
                    end = slots[index].second,
                    room = if (day == 6) "পড়ার ঘর" else "কক্ষ ${rooms[index]}",
                )
            }
        }
        db.classDao().upsertAll(classes)
        val attendance = subjects.flatMapIndexed { subjectIndex, subject ->
            (1..12).map { i ->
                AttendanceEntity(
                    id = "att-${subject.id}-$i",
                    subjectId = subject.id,
                    date = addDays(today, -i),
                    present = (i + subjectIndex) % 12 != 0,
                )
            }
        }
        db.attendanceDao().upsertAll(attendance)
        db.taskDao().upsertAll(
            listOf(
                TaskEntity(uid(), "পদার্থ অধ্যায় ৫ — গতি", "physics", "chapter", "high", addDays(today, 3), 45, false, "সূত্র ও ১০টি অংক"),
                TaskEntity(uid(), "বাংলা নিবন্ধ খসড়া", "bangla", "assignment", "med", addDays(today, 5), 20, false, ""),
                TaskEntity(uid(), "ইংরেজি মৌখিক — vocabulary", "english", "oral", "high", addDays(today, 1), 60, false, "২০টি শব্দ"),
                TaskEntity(uid(), "গণিত লিখিত অনুশীলন", "math", "written", "med", addDays(today, 2), 10, false, ""),
                TaskEntity(uid(), "রসায়ন রিভিশন নোট", "chem", "revision", "low", addDays(today, -1), 70, false, ""),
                TaskEntity(uid(), "জীব কোষ অধ্যায়", "bio", "chapter", "med", addDays(today, -3), 100, true, ""),
                TaskEntity(uid(), "আইসিটি অ্যাসাইনমেন্ট", "ict", "assignment", "low", addDays(today, -4), 100, true, ""),
                TaskEntity(uid(), "ইংরেজি অনুচ্ছেদ", "english", "written", "med", addDays(today, -2), 100, true, ""),
            ),
        )
        val blocks = listOf(0 to listOf(80, 50, 43), 1 to listOf(50, 40), 2 to listOf(60), 3 to listOf(75), 4 to listOf(40), 5 to listOf(100))
        val cycle = listOf("physics", "math", "english", "chem", "bangla", "bio")
        var cursor = 0
        val sessions = blocks.flatMap { (ago, mins) ->
            mins.map { minutes ->
                val subjectId = cycle[cursor % cycle.size]
                cursor += 1
                SessionEntity(uid(), subjectId, addDays(today, -ago), minutes, "custom")
            }
        }
        db.sessionDao().upsertAll(sessions)
        val habits = listOf(
            HabitEntity("read", "পড়া", "Reading", "book"),
            HabitEntity("revise", "রিভিশন", "Revision", "refresh"),
            HabitEntity("wake", "সকালে ওঠা", "Wake up", "sun"),
            HabitEntity("vocab", "ভোকাবুলারি", "Vocabulary", "languages"),
            HabitEntity("notes", "নোট", "Notes", "pen"),
        )
        db.habitDao().upsertAll(habits)
        val logs = habits.flatMapIndexed { habitIndex, habit ->
            (1..10).mapNotNull { i ->
                if ((i + habitIndex) % 3 == 0) null
                else HabitLogEntity(habit.id, addDays(today, -i), true, null)
            }
        }
        db.habitLogDao().upsertAll(logs)
        db.moodDao().upsert(MoodEntity(addDays(today, -1), 4))
        val terms = listOf("টেস্ট", "১ম", "নির্বাচনী", "২য়")
        val bases = listOf(64, 72, 78, 86)
        val grades = terms.flatMapIndexed { termIndex, term ->
            subjects.mapIndexed { subjectIndex, subject ->
                GradeEntity(
                    id = "grade-$term-${subject.id}",
                    subjectId = subject.id,
                    term = term,
                    score = (bases[termIndex] + (subjectIndex * 3) % 9 - 2).coerceAtMost(98),
                    max = 100,
                )
            }
        }
        db.gradeDao().upsertAll(grades)
        db.noteDao().upsertAll(
            listOf(
                NoteEntity(uid(), "physics", "গতির সূত্র", "v = u + at এবং s = ut + ½at²।", addDays(today, -1)),
                NoteEntity(uid(), "chem", "মোল ধারণা", "১ মোল = 6.022×10²³ কণা।", addDays(today, -2)),
            ),
        )
        db.examDao().upsert(ExamEntity(uid(), "অর্ধবার্ষিক পরীক্ষা", addDays(today, 18), "পদার্থ ও রসায়ন আগে শেষ করো"))
        db.timerDao().upsert(TimerEntity())
    }
}
