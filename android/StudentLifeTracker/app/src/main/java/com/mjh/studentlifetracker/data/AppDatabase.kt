package com.mjh.studentlifetracker.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        ProfileEntity::class,
        SubjectEntity::class,
        ClassSlotEntity::class,
        AttendanceEntity::class,
        TaskEntity::class,
        SessionEntity::class,
        HabitEntity::class,
        HabitLogEntity::class,
        MoodEntity::class,
        GradeEntity::class,
        NoteEntity::class,
        ExamEntity::class,
        TimerEntity::class,
    ],
    version = 2,
    exportSchema = false,
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun profileDao(): ProfileDao
    abstract fun subjectDao(): SubjectDao
    abstract fun classDao(): ClassDao
    abstract fun attendanceDao(): AttendanceDao
    abstract fun taskDao(): TaskDao
    abstract fun sessionDao(): SessionDao
    abstract fun habitDao(): HabitDao
    abstract fun habitLogDao(): HabitLogDao
    abstract fun moodDao(): MoodDao
    abstract fun gradeDao(): GradeDao
    abstract fun noteDao(): NoteDao
    abstract fun examDao(): ExamDao
    abstract fun timerDao(): TimerDao

    companion object {
        fun build(context: Context): AppDatabase =
            Room.databaseBuilder(context, AppDatabase::class.java, "student-life.db")
                .addMigrations(MIGRATION_1_2)
                .build()
    }
}
