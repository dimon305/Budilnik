package ru.dimon.alarm.logic

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import ru.dimon.alarm.MainActivity
import ru.dimon.alarm.data.Alarm
import ru.dimon.alarm.logic.AlarmLogic.nextTrigger
import ru.dimon.alarm.ring.AlarmReceiver
import java.time.ZonedDateTime

object AlarmScheduler {

    const val ACTION_FIRE = "ru.dimon.alarm.ACTION_FIRE"
    const val ACTION_DISMISS = "ru.dimon.alarm.ACTION_DISMISS"
    const val ACTION_SNOOZE = "ru.dimon.alarm.ACTION_SNOOZE"
    const val EXTRA_ALARM_ID = "alarm_id"

    private fun fireIntent(context: Context, alarmId: Int): Intent =
        Intent(context, AlarmReceiver::class.java)
            .setAction(ACTION_FIRE)
            .putExtra(EXTRA_ALARM_ID, alarmId)

    private fun firePendingIntent(context: Context, alarmId: Int): PendingIntent =
        PendingIntent.getBroadcast(
            context,
            alarmId,
            fireIntent(context, alarmId),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

    private fun showIntent(context: Context): PendingIntent =
        PendingIntent.getActivity(
            context,
            0,
            Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

    fun cancel(context: Context, alarmId: Int) {
        val alarmManager = context.getSystemService(AlarmManager::class.java) ?: return
        alarmManager.cancel(firePendingIntent(context, alarmId))
    }

    fun schedule(context: Context, alarm: Alarm, trigger: ZonedDateTime) {
        val alarmManager = context.getSystemService(AlarmManager::class.java) ?: return
        val operation = firePendingIntent(context, alarm.id)
        alarmManager.cancel(operation)
        alarmManager.setAlarmClock(
            AlarmManager.AlarmClockInfo(trigger.toInstant().toEpochMilli(), showIntent(context)),
            operation,
        )
    }

    fun rescheduleAll(context: Context, alarms: List<Alarm>) {
        val now = ZonedDateTime.now()
        alarms.forEach { alarm ->
            if (alarm.enabled) {
                nextTrigger(alarm, now)?.let { schedule(context, alarm, it) } ?: cancel(context, alarm.id)
            } else {
                cancel(context, alarm.id)
            }
        }
    }
}
