package ru.dimon.alarm.ring

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import ru.dimon.alarm.data.Alarm
import ru.dimon.alarm.data.AlarmRepository
import ru.dimon.alarm.logic.AlarmLogic
import ru.dimon.alarm.logic.AlarmScheduler
import java.time.ZonedDateTime

class AlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val alarmId = intent.getIntExtra(AlarmScheduler.EXTRA_ALARM_ID, -1)
        when (intent.action) {
            AlarmScheduler.ACTION_FIRE -> onFire(context, alarmId)
            AlarmScheduler.ACTION_DISMISS -> {
                AlarmService.stop(context)
                AlarmNotifier.cancel(context)
            }
            AlarmScheduler.ACTION_SNOOZE -> {
                AlarmService.stop(context)
                AlarmNotifier.cancel(context)
                snoozeFromActivity(context, alarmId)
            }
        }
    }

    private fun onFire(context: Context, alarmId: Int) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.Default).launch {
            try {
                val repository = AlarmRepository(context)
                val alarm = repository.alarmsOnce().firstOrNull { it.id == alarmId }
                val label = alarm?.label ?: ""
                if (alarm != null) {
                    if (alarm.days.isEmpty()) {
                        repository.setEnabled(alarm.id, false)
                    } else {
                        AlarmLogic.nextTrigger(alarm, ZonedDateTime.now())?.let {
                            AlarmScheduler.schedule(context, alarm, it)
                        }
                    }
                }
                AlarmService.start(context, alarmId, label)
                AlarmNotifier.show(context, alarmId, label)
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        fun snoozeFromActivity(context: Context, alarmId: Int) {
            val fireAt = ZonedDateTime.now().plusMinutes(Alarm.SNOOZE_MINUTES.toLong())
            AlarmScheduler.schedule(
                context,
                Alarm(alarmId, fireAt.hour, fireAt.minute, "Отложено", true, emptySet()),
                fireAt,
            )
        }
    }
}
