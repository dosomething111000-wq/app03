package com.mjh.studentlifetracker.alarm

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.mjh.studentlifetracker.MainActivity
import com.mjh.studentlifetracker.R
import com.mjh.studentlifetracker.StudentApp
import com.mjh.studentlifetracker.util.todayKey
import com.mjh.studentlifetracker.util.tx
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.Calendar

object Notifier {
    const val CHANNEL = "study"

    fun ensure(context: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val manager = context.getSystemService(NotificationManager::class.java)
        val channel = NotificationChannel(CHANNEL, "Study", NotificationManager.IMPORTANCE_DEFAULT)
        manager.createNotificationChannel(channel)
        val timer = NotificationChannel("timer", "Timer", NotificationManager.IMPORTANCE_LOW)
        manager.createNotificationChannel(timer)
    }

    fun show(context: Context, text: String) {
        ensure(context)
        val open = PendingIntent.getActivity(
            context,
            7,
            Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("Student Life Tracker")
            .setContentText(text)
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        context.getSystemService(NotificationManager::class.java).notify(42, notification)
    }
}

object ReminderScheduler {
    private const val REQUEST = 41

    private fun pending(context: Context): PendingIntent {
        val intent = Intent(context, ReminderReceiver::class.java)
        return PendingIntent.getBroadcast(
            context,
            REQUEST,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    fun schedule(context: Context, hhmm: String) {
        val alarm = context.getSystemService(AlarmManager::class.java) ?: return
        val pi = pending(context)
        alarm.cancel(pi)
        if (!hhmm.contains(":")) return
        val parts = hhmm.split(":")
        val hour = parts.getOrNull(0)?.toIntOrNull() ?: return
        val minute = parts.getOrNull(1)?.toIntOrNull() ?: return
        val cal = Calendar.getInstance()
        cal.set(Calendar.HOUR_OF_DAY, hour)
        cal.set(Calendar.MINUTE, minute)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        if (cal.timeInMillis <= System.currentTimeMillis()) cal.add(Calendar.DAY_OF_YEAR, 1)
        try {
            if (Build.VERSION.SDK_INT >= 31 && !alarm.canScheduleExactAlarms()) {
                alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pi)
            } else {
                alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pi)
            }
        } catch (_: SecurityException) {
            alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pi)
        }
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val pending = goAsync()
        val app = context.applicationContext as StudentApp
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val profile = app.graph.repo.profileOnce()
                val today = todayKey()
                if (profile.lastReminderDate != today) {
                    Notifier.show(context, tx(profile.lang, "পড়ার সময় হয়েছে", "Time to study"))
                    app.graph.repo.updateProfile(profile.copy(lastReminderDate = today))
                }
                ReminderScheduler.schedule(context, profile.reminder)
            } finally {
                pending.finish()
            }
        }
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val pending = goAsync()
        val app = context.applicationContext as StudentApp
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val profile = app.graph.repo.profileOnce()
                ReminderScheduler.schedule(context, profile.reminder)
            } finally {
                pending.finish()
            }
        }
    }
}

class ReminderWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val repo = (applicationContext as StudentApp).graph.repo
        val profile = repo.profileOnce()
        if (!profile.reminder.contains(":")) return Result.success()
        val parts = profile.reminder.split(":")
        val hour = parts[0].toIntOrNull() ?: return Result.success()
        val minute = parts.getOrNull(1)?.toIntOrNull() ?: 0
        val now = Calendar.getInstance()
        val passed = now.get(Calendar.HOUR_OF_DAY) > hour ||
            (now.get(Calendar.HOUR_OF_DAY) == hour && now.get(Calendar.MINUTE) >= minute)
        val today = todayKey()
        if (passed && profile.lastReminderDate != today) {
            Notifier.show(applicationContext, tx(profile.lang, "পড়ার সময় হয়েছে", "Time to study"))
            repo.updateProfile(profile.copy(lastReminderDate = today))
        }
        return Result.success()
    }
}
