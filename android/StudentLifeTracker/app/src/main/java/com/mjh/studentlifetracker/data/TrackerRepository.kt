package com.mjh.studentlifetracker.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.room.withTransaction
import com.mjh.studentlifetracker.util.todayKey
import com.mjh.studentlifetracker.util.uid
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.io.File
import java.io.FileOutputStream
import kotlin.math.max

class TrackerRepository(private val db: AppDatabase, context: Context) {
    private val appContext = context.applicationContext
    private val lock = Mutex()

    val profile = db.profileDao().observe().map { it ?: ProfileEntity() }
    val seeded = db.profileDao().observe().map { it != null }
    val subjects = db.subjectDao().observe()
    val classes = db.classDao().observe()
    val attendance = db.attendanceDao().observe()
    val tasks = db.taskDao().observe()
    val sessions = db.sessionDao().observe()
    val habits = db.habitDao().observe()
    val habitLogs = db.habitLogDao().observe()
    val moods = db.moodDao().observe()
    val grades = db.gradeDao().observe()
    val notes = db.noteDao().observe()
    val exams = db.examDao().observe()
    val timer = db.timerDao().observe().map { it ?: TimerEntity() }

    suspend fun seedIfEmpty() {
        if (db.profileDao().get() == null) Seed.insert(db)
    }

    suspend fun profileOnce(): ProfileEntity = db.profileDao().get() ?: ProfileEntity()

    suspend fun currentTimer(): TimerEntity = db.timerDao().get() ?: TimerEntity()

    suspend fun updateProfile(row: ProfileEntity) = db.profileDao().upsert(row.copy(id = 1))

    suspend fun upsertSubject(row: SubjectEntity) = db.subjectDao().upsert(row)

    suspend fun deleteSubject(id: String) = db.withTransaction {
        db.classDao().deleteBySubject(id)
        db.taskDao().clearSubject(id)
        db.subjectDao().delete(id)
    }

    suspend fun upsertClass(row: ClassSlotEntity) = db.classDao().upsert(row)
    suspend fun deleteClass(id: String) = db.classDao().delete(id)

    suspend fun setAttendance(subjectId: String, date: String, present: Boolean) {
        val existing = db.attendanceDao().find(subjectId, date)
        if (existing != null && existing.present == present) {
            db.attendanceDao().delete(existing.id)
            return
        }
        db.attendanceDao().upsert(AttendanceEntity(existing?.id ?: uid(), subjectId, date, present))
    }

    suspend fun markAllPresent(date: String, subjectIds: List<String>) {
        db.attendanceDao().deleteDate(date)
        db.attendanceDao().upsertAll(subjectIds.map { AttendanceEntity(uid(), it, date, true) })
    }

    suspend fun upsertTask(row: TaskEntity) = db.taskDao().upsert(row)
    suspend fun deleteTask(id: String) = db.taskDao().delete(id)

    suspend fun upsertHabit(row: HabitEntity) = db.habitDao().upsert(row)

    suspend fun deleteHabit(id: String) {
        db.habitDao().delete(id)
        db.habitLogDao().deleteHabit(id)
    }

    suspend fun toggleHabit(habitId: String, date: String) {
        val existing = db.habitLogDao().find(habitId, date)
        if (existing == null) db.habitLogDao().upsert(HabitLogEntity(habitId, date, true, null))
        else db.habitLogDao().upsert(existing.copy(done = !existing.done))
    }

    suspend fun saveHabitPhoto(habitId: String, date: String, bytes: ByteArray) {
        val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return
        val scaled = scale(bitmap)
        val name = "${habitId}_$date.jpg"
        val file = imageFile(name)
        FileOutputStream(file).use { scaled.compress(Bitmap.CompressFormat.JPEG, 80, it) }
        if (scaled !== bitmap) bitmap.recycle()
        val existing = db.habitLogDao().find(habitId, date)
        db.habitLogDao().upsert(HabitLogEntity(habitId, date, true, name).let { existing?.copy(done = true, imageName = name) ?: it })
    }

    suspend fun clearHabitPhoto(habitId: String, date: String) {
        val existing = db.habitLogDao().find(habitId, date) ?: return
        existing.imageName?.let { imageFile(it).delete() }
        db.habitLogDao().upsert(existing.copy(imageName = null))
    }

    fun imageFile(name: String): File {
        val dir = File(appContext.filesDir, "habits")
        if (!dir.exists()) dir.mkdirs()
        return File(dir, name)
    }

    suspend fun setMood(date: String, mood: Int) = db.moodDao().upsert(MoodEntity(date, mood))

    suspend fun upsertGrade(row: GradeEntity) = db.gradeDao().upsert(row)
    suspend fun deleteGrade(id: String) = db.gradeDao().delete(id)

    suspend fun upsertNote(row: NoteEntity) = db.noteDao().upsert(row)
    suspend fun deleteNote(id: String) = db.noteDao().delete(id)

    suspend fun upsertExam(row: ExamEntity) = db.examDao().upsert(row)
    suspend fun deleteExam(id: String) = db.examDao().delete(id)

    suspend fun setTimerMode(mode: String, minutes: Int) = lock.withLock {
        val current = db.timerDao().get() ?: TimerEntity()
        if (current.running) return@withLock
        val sec = minutes.coerceIn(1, 180) * 60
        db.timerDao().upsert(current.copy(mode = mode, durationSec = sec, remainingSec = sec, endsAt = null))
    }

    suspend fun setTimerSubject(subjectId: String?) = lock.withLock {
        val current = db.timerDao().get() ?: TimerEntity()
        db.timerDao().upsert(current.copy(subjectId = subjectId))
    }

    suspend fun startTimer() = lock.withLock {
        val current = db.timerDao().get() ?: TimerEntity()
        if (current.running || current.remainingSec <= 0) return@withLock
        db.timerDao().upsert(current.copy(running = true, endsAt = System.currentTimeMillis() + current.remainingSec * 1000L))
    }

    suspend fun pauseTimer() = lock.withLock {
        val current = db.timerDao().get() ?: return@withLock
        if (!current.running || current.endsAt == null) return@withLock
        val left = ((current.endsAt - System.currentTimeMillis()) / 1000L).toInt().coerceAtLeast(0)
        db.timerDao().upsert(current.copy(running = false, endsAt = null, remainingSec = left))
    }

    suspend fun finishEarly(): Boolean = lock.withLock {
        val current = db.timerDao().get() ?: return@withLock false
        val spent = if (current.running && current.endsAt != null) {
            current.durationSec - ((current.endsAt - System.currentTimeMillis()) / 1000L).toInt()
        } else {
            current.durationSec - current.remainingSec
        }
        if (spent < 30) {
            db.timerDao().upsert(current.copy(running = false, endsAt = null, remainingSec = current.durationSec))
            return@withLock false
        }
        writeSession(current, spent.coerceAtLeast(60) / 60)
        true
    }

    suspend fun completeIfDue(): Boolean = lock.withLock {
        val current = db.timerDao().get() ?: return@withLock false
        if (!current.running || current.endsAt == null || current.endsAt > System.currentTimeMillis()) return@withLock false
        writeSession(current, (current.durationSec / 60).coerceAtLeast(1))
        true
    }

    private suspend fun writeSession(current: TimerEntity, minutes: Int) {
        db.sessionDao().upsert(
            SessionEntity(uid(), current.subjectId, todayKey(), minutes.coerceAtLeast(1), current.mode),
        )
        db.timerDao().upsert(current.copy(running = false, endsAt = null, remainingSec = current.durationSec))
    }

    suspend fun reset() = db.withTransaction {
        db.profileDao().clear()
        db.subjectDao().clear()
        db.classDao().clear()
        db.attendanceDao().clear()
        db.taskDao().clear()
        db.sessionDao().clear()
        db.habitDao().clear()
        db.habitLogDao().clear()
        db.moodDao().clear()
        db.gradeDao().clear()
        db.noteDao().clear()
        db.examDao().clear()
        db.timerDao().clear()
        Seed.insert(db)
    }
}

private fun scale(src: Bitmap, maxSide: Int = 1280): Bitmap {
    val largest = max(src.width, src.height)
    if (largest <= maxSide) return src
    val ratio = maxSide.toFloat() / largest
    return Bitmap.createScaledBitmap(
        src,
        (src.width * ratio).toInt().coerceAtLeast(1),
        (src.height * ratio).toInt().coerceAtLeast(1),
        true,
    )
}
