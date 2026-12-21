package com.mjh.studentlifetracker.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "profile")
data class ProfileEntity(
    @PrimaryKey val id: Int = 1,
    val name: String = "তামিম",
    val lang: String = "bn",
    val dailyGoalMin: Int = 240,
    val ambient: Boolean = false,
    val reminder: String = "20:00",
    val lastReminderDate: String = "",
)

@Entity(tableName = "subjects")
data class SubjectEntity(
    @PrimaryKey val id: String,
    val nameBn: String,
    val nameEn: String,
    val hue: String,
    val teacher: String,
)

@Entity(tableName = "classes")
data class ClassSlotEntity(
    @PrimaryKey val id: String,
    val subjectId: String,
    val day: Int,
    val start: String,
    val end: String,
    val room: String,
)

@Entity(tableName = "attendance")
data class AttendanceEntity(
    @PrimaryKey val id: String,
    val subjectId: String,
    val date: String,
    val present: Boolean,
)

@Entity(tableName = "tasks")
data class TaskEntity(
    @PrimaryKey val id: String,
    val title: String,
    val subjectId: String?,
    val kind: String,
    val priority: String,
    val due: String,
    val progress: Int,
    val done: Boolean,
    val notes: String,
)

@Entity(tableName = "sessions")
data class SessionEntity(
    @PrimaryKey val id: String,
    val subjectId: String?,
    val date: String,
    val minutes: Int,
    val mode: String,
)

@Entity(tableName = "habits")
data class HabitEntity(
    @PrimaryKey val id: String,
    val nameBn: String,
    val nameEn: String,
    val icon: String,
)

@Entity(primaryKeys = ["habitId", "date"], tableName = "habit_logs")
data class HabitLogEntity(
    val habitId: String,
    val date: String,
    val done: Boolean,
    val imageName: String?,
)

@Entity(tableName = "moods")
data class MoodEntity(
    @PrimaryKey val date: String,
    val mood: Int,
)

@Entity(tableName = "grades")
data class GradeEntity(
    @PrimaryKey val id: String,
    val subjectId: String,
    val term: String,
    val score: Int,
    val max: Int,
)

@Entity(tableName = "notes")
data class NoteEntity(
    @PrimaryKey val id: String,
    val subjectId: String?,
    val title: String,
    val body: String,
    val date: String,
)

@Entity(tableName = "exams")
data class ExamEntity(
    @PrimaryKey val id: String,
    val title: String,
    val date: String,
    val note: String,
)

@Entity(tableName = "timer")
data class TimerEntity(
    @PrimaryKey val id: Int = 1,
    val running: Boolean = false,
    val mode: String = "pomodoro",
    val subjectId: String? = "physics",
    val durationSec: Int = 1500,
    val remainingSec: Int = 1500,
    val endsAt: Long? = null,
) {
    fun left(now: Long = System.currentTimeMillis()): Int {
        val end = endsAt
        if (running && end != null) return ((end - now) / 1000L).toInt().coerceAtLeast(0)
        return remainingSec.coerceAtLeast(0)
    }
}
