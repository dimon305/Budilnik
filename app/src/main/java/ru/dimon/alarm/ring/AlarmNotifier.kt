package ru.dimon.alarm.ring

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import ru.dimon.alarm.MainActivity
import ru.dimon.alarm.R
import ru.dimon.alarm.logic.AlarmScheduler

object AlarmNotifier {

    private const val CHANNEL_ID = "alarm_channel"
    private const val NOTIFICATION_ID = 1001
    private const val SERVICE_NOTIFICATION_ID = 1002

    fun ensureChannel(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        val channel = NotificationChannel(
            CHANNEL_ID,
            context.getString(R.string.channel_alarm),
            NotificationManager.IMPORTANCE_HIGH,
        )
        channel.setBypassDnd(true)
        manager.createNotificationChannel(channel)
    }

    fun buildServiceNotification(context: Context): Notification {
        ensureChannel(context)
        val stopPending = PendingIntent.getBroadcast(
            context,
            30_000,
            Intent(context, AlarmReceiver::class.java)
                .setAction(AlarmScheduler.ACTION_DISMISS),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_alarm_notification)
            .setContentTitle(context.getString(R.string.app_name))
            .setContentText("Будильник звонит")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .addAction(0, context.getString(R.string.action_stop), stopPending)
            .build()
    }

    fun show(context: Context, alarmId: Int, label: String) {
        ensureChannel(context)
        val fullScreenIntent = Intent(context, AlarmRingActivity::class.java)
            .putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarmId)
        val fullScreenPending = PendingIntent.getActivity(
            context,
            alarmId,
            fullScreenIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val stopPending = PendingIntent.getBroadcast(
            context,
            alarmId + 10_000,
            Intent(context, AlarmReceiver::class.java)
                .setAction(AlarmScheduler.ACTION_DISMISS)
                .putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarmId),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val snoozePending = PendingIntent.getBroadcast(
            context,
            alarmId + 20_000,
            Intent(context, AlarmReceiver::class.java)
                .setAction(AlarmScheduler.ACTION_SNOOZE)
                .putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarmId),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val title = if (label.isBlank()) "Будильник" else label
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_alarm_notification)
            .setContentTitle(title)
            .setContentText("Пора вставать")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .setFullScreenIntent(fullScreenPending, true)
            .addAction(0, context.getString(R.string.action_stop), stopPending)
            .addAction(0, context.getString(R.string.action_snooze), snoozePending)
            .build()

        context.getSystemService(NotificationManager::class.java)
            ?.notify(NOTIFICATION_ID, notification)
    }

    fun cancel(context: Context) {
        context.getSystemService(NotificationManager::class.java)?.cancel(NOTIFICATION_ID)
    }
}
