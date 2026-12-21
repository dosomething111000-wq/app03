package com.mjh.studentlifetracker.timer

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.mjh.studentlifetracker.MainActivity
import com.mjh.studentlifetracker.R
import com.mjh.studentlifetracker.StudentApp
import com.mjh.studentlifetracker.alarm.Notifier
import com.mjh.studentlifetracker.util.formatClock
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class StudyTimerService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val app get() = application as StudentApp

    override fun onBind(intent: Intent?) = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Notifier.ensure(this)
        val notification = notification("Focus")
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTI_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTI_ID, notification)
        }
        if (intent?.action == ACTION_PAUSE) {
            scope.launch(Dispatchers.IO) {
                app.graph.repo.pauseTimer()
                stopSelf()
            }
            return START_NOT_STICKY
        }
        scope.launch(Dispatchers.IO) { loop() }
        return START_STICKY
    }

    private suspend fun loop() {
        while (scope.isActive) {
            val timer = app.graph.repo.currentTimer()
            if (!timer.running) {
                stopSelf()
                return
            }
            val left = timer.left()
            val manager = getSystemService(NotificationManager::class.java)
            manager.notify(NOTI_ID, notification(formatClock(left, "en")))
            if (left <= 0) {
                app.graph.repo.completeIfDue()
                Notifier.show(this, "Study session complete")
                stopSelf()
                return
            }
            delay(1000)
        }
    }

    private fun notification(text: String): Notification {
        val open = PendingIntent.getActivity(
            this,
            3,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val pause = PendingIntent.getService(
            this,
            4,
            Intent(this, StudyTimerService::class.java).setAction(ACTION_PAUSE),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(this, "timer")
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("Student Life Tracker")
            .setContentText(text)
            .setContentIntent(open)
            .setOngoing(true)
            .addAction(0, "Pause", pause)
            .setOnlyAlertOnce(true)
            .build()
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        private const val NOTI_ID = 77
        private const val ACTION_PAUSE = "com.mjh.studentlifetracker.PAUSE"

        fun start(context: Context) {
            val intent = Intent(context, StudyTimerService::class.java)
            try {
                ContextCompat.startForegroundService(context, intent)
            } catch (_: Exception) {
                // In-app timer still runs if the foreground service is blocked.
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, StudyTimerService::class.java))
        }
    }
}
