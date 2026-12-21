package com.mjh.studentlifetracker.util

import com.mjh.studentlifetracker.data.AttendanceEntity
import com.mjh.studentlifetracker.data.ClassSlotEntity
import com.mjh.studentlifetracker.data.GradeEntity
import com.mjh.studentlifetracker.data.HabitLogEntity
import com.mjh.studentlifetracker.data.SessionEntity
import com.mjh.studentlifetracker.data.SubjectEntity
import com.mjh.studentlifetracker.data.TaskEntity
import java.util.Calendar
import java.util.UUID

private val BN = "০১২৩৪৫৬৭৮৯"

fun uid(): String = UUID.randomUUID().toString()

fun tx(lang: String, bn: String, en: String) = if (lang == "bn") bn else en

fun loc(value: Any, lang: String): String {
    val text = value.toString()
    if (lang != "bn") return text
    return buildString {
        for (ch in text) {
            append(if (ch.isDigit()) BN[ch.digitToInt()] else ch)
        }
    }
}

fun todayKey(cal: Calendar = Calendar.getInstance()): String =
    "%04d-%02d-%02d".format(cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH))

fun addDays(key: String, days: Int): String {
    val p = key.split("-")
    val cal = Calendar.getInstance()
    cal.set(p[0].toInt(), p[1].toInt() - 1, p[2].toInt(), 12, 0, 0)
    cal.set(Calendar.MILLISECOND, 0)
    cal.add(Calendar.DAY_OF_MONTH, days)
    return todayKey(cal)
}

fun weekIndex(cal: Calendar = Calendar.getInstance()): Int {
    val day = cal.get(Calendar.DAY_OF_WEEK)
    return if (day == Calendar.SATURDAY) 0 else day
}

fun weekIndexOf(key: String): Int {
    val p = key.split("-")
    val cal = Calendar.getInstance()
    cal.set(p[0].toInt(), p[1].toInt() - 1, p[2].toInt(), 12, 0, 0)
    return weekIndex(cal)
}

fun dateForWeekIndex(index: Int, now: Calendar = Calendar.getInstance()): String =
    addDays(todayKey(now), index - weekIndex(now))

val DAY_LABELS = listOf(
    "শনি" to "Sat",
    "রবি" to "Sun",
    "সোম" to "Mon",
    "মঙ্গল" to "Tue",
    "বুধ" to "Wed",
    "বৃহ" to "Thu",
    "শুক্র" to "Fri",
)

fun subjectName(subject: SubjectEntity?, lang: String): String {
    if (subject == null) return tx(lang, "বিষয় নেই", "No subject")
    return if (lang == "bn") subject.nameBn else subject.nameEn
}

fun formatClock(totalSec: Int, lang: String): String {
    val safe = totalSec.coerceAtLeast(0)
    val text = "%02d:%02d".format(safe / 60, safe % 60)
    return loc(text, lang)
}

fun formatTime(hm: String, lang: String): String {
    val parts = hm.split(":")
    val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
    val m = parts.getOrNull(1) ?: "00"
    val suffix = if (lang == "bn") if (h < 12) "পূর্বাহ্ন" else "অপরাহ্ন" else if (h < 12) "AM" else "PM"
    val h12 = if (h % 12 == 0) 12 else h % 12
    return "${loc(h12, lang)}:${loc(m.padStart(2, '0'), lang)} $suffix"
}

fun greeting(lang: String, cal: Calendar = Calendar.getInstance()): String {
    val h = cal.get(Calendar.HOUR_OF_DAY)
    return if (lang == "bn") {
        when {
            h < 5 || h >= 20 -> "শুভ রাত্রি"
            h < 12 -> "শুভ সকাল"
            h < 17 -> "শুভ দুপুর"
            else -> "শুভ সন্ধ্যা"
        }
    } else {
        when {
            h < 5 || h >= 20 -> "Good night"
            h < 12 -> "Good morning"
            h < 17 -> "Good afternoon"
            else -> "Good evening"
        }
    }
}

fun attendanceRate(rows: List<AttendanceEntity>, subjectId: String? = null): Int? {
    val list = if (subjectId == null) rows else rows.filter { it.subjectId == subjectId }
    if (list.isEmpty()) return null
    return (list.count { it.present } * 100) / list.size
}

fun gpaFromPercent(percent: Int): Double = when {
    percent >= 80 -> 5.0
    percent >= 70 -> 4.0
    percent >= 60 -> 3.5
    percent >= 50 -> 3.0
    percent >= 40 -> 2.0
    percent >= 33 -> 1.0
    else -> 0.0
}

fun termGpa(grades: List<GradeEntity>): List<Pair<String, Double>> {
    val terms = grades.map { it.term }.distinct()
    return terms.map { term ->
        val bySubject = grades.filter { it.term == term }.groupBy { it.subjectId }
        val values = bySubject.values.map { rows ->
            val avg = rows.map { if (it.max == 0) 0 else it.score * 100 / it.max }.average()
            gpaFromPercent(avg.toInt())
        }
        term to if (values.isEmpty()) 0.0 else values.average()
    }
}

fun xpOf(
    sessions: List<SessionEntity>,
    logs: List<HabitLogEntity>,
    tasks: List<TaskEntity>,
    attendance: List<AttendanceEntity>,
    moods: Int,
): Int = sessions.size * 25 + logs.count { it.done } * 10 + tasks.count { it.done } * 20 + attendance.size * 5 + moods * 2

data class Upcoming(val slot: ClassSlotEntity, val whenLabel: String, val date: String)

fun upcomingClass(classes: List<ClassSlotEntity>, now: Calendar = Calendar.getInstance()): Upcoming? {
    val today = todayKey(now)
    for (add in 0 until 8) {
        val date = addDays(today, add)
        val day = weekIndexOf(date)
        val slots = classes.filter { it.day == day }.sortedBy { it.start }
        for (slot in slots) {
            val start = atMinutes(date, slot.start)
            val end = atMinutes(date, slot.end)
            val current = now.timeInMillis
            if (add == 0 && current in start..end) return Upcoming(slot, "now", date)
            if (current < start) return Upcoming(slot, "next", date)
        }
    }
    return null
}

private fun atMinutes(date: String, hm: String): Long {
    val p = date.split("-")
    val t = hm.split(":")
    val cal = Calendar.getInstance()
    cal.set(p[0].toInt(), p[1].toInt() - 1, p[2].toInt(), t[0].toInt(), t.getOrNull(1)?.toIntOrNull() ?: 0, 0)
    cal.set(Calendar.MILLISECOND, 0)
    return cal.timeInMillis
}

fun studyStreak(sessions: List<SessionEntity>, today: String = todayKey()): Int {
    val days = sessions.filter { it.minutes > 0 }.map { it.date }.toSet()
    var cursor = if (days.contains(today)) today else addDays(today, -1)
    var streak = 0
    while (days.contains(cursor)) {
        streak += 1
        cursor = addDays(cursor, -1)
    }
    return streak
}
