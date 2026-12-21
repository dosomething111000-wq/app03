package com.mjh.studentlifetracker.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface ProfileDao {
    @Query("SELECT * FROM profile WHERE id = 1")
    fun observe(): Flow<ProfileEntity?>

    @Query("SELECT * FROM profile WHERE id = 1")
    suspend fun get(): ProfileEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: ProfileEntity)

    @Query("DELETE FROM profile")
    suspend fun clear()
}

@Dao
interface SubjectDao {
    @Query("SELECT * FROM subjects")
    fun observe(): Flow<List<SubjectEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: SubjectEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<SubjectEntity>)

    @Query("DELETE FROM subjects WHERE id = :id")
    suspend fun delete(id: String)

    @Query("DELETE FROM subjects")
    suspend fun clear()
}

@Dao
interface ClassDao {
    @Query("SELECT * FROM classes ORDER BY day, start")
    fun observe(): Flow<List<ClassSlotEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: ClassSlotEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<ClassSlotEntity>)

    @Query("DELETE FROM classes WHERE id = :id")
    suspend fun delete(id: String)

    @Query("DELETE FROM classes WHERE subjectId = :subjectId")
    suspend fun deleteBySubject(subjectId: String)

    @Query("DELETE FROM classes")
    suspend fun clear()
}

@Dao
interface AttendanceDao {
    @Query("SELECT * FROM attendance")
    fun observe(): Flow<List<AttendanceEntity>>

    @Query("SELECT * FROM attendance WHERE subjectId = :subjectId AND date = :date LIMIT 1")
    suspend fun find(subjectId: String, date: String): AttendanceEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: AttendanceEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<AttendanceEntity>)

    @Query("DELETE FROM attendance WHERE id = :id")
    suspend fun delete(id: String)

    @Query("DELETE FROM attendance WHERE date = :date")
    suspend fun deleteDate(date: String)

    @Query("DELETE FROM attendance")
    suspend fun clear()
}

@Dao
interface TaskDao {
    @Query("SELECT * FROM tasks")
    fun observe(): Flow<List<TaskEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: TaskEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<TaskEntity>)

    @Query("DELETE FROM tasks WHERE id = :id")
    suspend fun delete(id: String)

    @Query("UPDATE tasks SET subjectId = NULL WHERE subjectId = :subjectId")
    suspend fun clearSubject(subjectId: String)

    @Query("DELETE FROM tasks")
    suspend fun clear()
}

@Dao
interface SessionDao {
    @Query("SELECT * FROM sessions")
    fun observe(): Flow<List<SessionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: SessionEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<SessionEntity>)

    @Query("DELETE FROM sessions")
    suspend fun clear()
}

@Dao
interface HabitDao {
    @Query("SELECT * FROM habits")
    fun observe(): Flow<List<HabitEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: HabitEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<HabitEntity>)

    @Query("DELETE FROM habits WHERE id = :id")
    suspend fun delete(id: String)

    @Query("DELETE FROM habits")
    suspend fun clear()
}

@Dao
interface HabitLogDao {
    @Query("SELECT * FROM habit_logs")
    fun observe(): Flow<List<HabitLogEntity>>

    @Query("SELECT * FROM habit_logs WHERE habitId = :habitId AND date = :date LIMIT 1")
    suspend fun find(habitId: String, date: String): HabitLogEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: HabitLogEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<HabitLogEntity>)

    @Query("DELETE FROM habit_logs WHERE habitId = :habitId")
    suspend fun deleteHabit(habitId: String)

    @Query("DELETE FROM habit_logs")
    suspend fun clear()
}

@Dao
interface MoodDao {
    @Query("SELECT * FROM moods")
    fun observe(): Flow<List<MoodEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: MoodEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<MoodEntity>)

    @Query("DELETE FROM moods")
    suspend fun clear()
}

@Dao
interface GradeDao {
    @Query("SELECT * FROM grades")
    fun observe(): Flow<List<GradeEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: GradeEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<GradeEntity>)

    @Query("DELETE FROM grades WHERE id = :id")
    suspend fun delete(id: String)

    @Query("DELETE FROM grades")
    suspend fun clear()
}

@Dao
interface NoteDao {
    @Query("SELECT * FROM notes ORDER BY date DESC")
    fun observe(): Flow<List<NoteEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: NoteEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<NoteEntity>)

    @Query("DELETE FROM notes WHERE id = :id")
    suspend fun delete(id: String)

    @Query("DELETE FROM notes")
    suspend fun clear()
}

@Dao
interface ExamDao {
    @Query("SELECT * FROM exams ORDER BY date")
    fun observe(): Flow<List<ExamEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: ExamEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<ExamEntity>)

    @Query("DELETE FROM exams WHERE id = :id")
    suspend fun delete(id: String)

    @Query("DELETE FROM exams")
    suspend fun clear()
}

@Dao
interface TimerDao {
    @Query("SELECT * FROM timer WHERE id = 1")
    fun observe(): Flow<TimerEntity?>

    @Query("SELECT * FROM timer WHERE id = 1")
    suspend fun get(): TimerEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(row: TimerEntity)

    @Query("DELETE FROM timer")
    suspend fun clear()
}
