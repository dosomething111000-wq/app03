package com.mjh.studentlifetracker

import android.app.Application
import android.content.Context
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.mjh.studentlifetracker.alarm.ReminderScheduler
import com.mjh.studentlifetracker.alarm.ReminderWorker
import com.mjh.studentlifetracker.data.AppDatabase
import com.mjh.studentlifetracker.data.TrackerRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.concurrent.TimeUnit

class StudentApp : Application() {
    lateinit var graph: AppGraph
        private set

    override fun onCreate() {
        super.onCreate()
        graph = AppGraph(this)
        CoroutineScope(Dispatchers.IO).launch {
            graph.repo.seedIfEmpty()
            val profile = graph.repo.profileOnce()
            ReminderScheduler.schedule(this@StudentApp, profile.reminder)
            val request = PeriodicWorkRequestBuilder<ReminderWorker>(12, TimeUnit.HOURS).build()
            WorkManager.getInstance(this@StudentApp).enqueueUniquePeriodicWork(
                "study-reminder-backup",
                ExistingPeriodicWorkPolicy.KEEP,
                request,
            )
        }
    }
}

class AppGraph(context: Context) {
    private val appContext = context.applicationContext
    val db: AppDatabase = AppDatabase.build(appContext)
    val repo: TrackerRepository = TrackerRepository(db, appContext)
}
