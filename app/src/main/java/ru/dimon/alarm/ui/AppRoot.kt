package ru.dimon.alarm.ui

import androidx.compose.runtime.Composable
import ru.dimon.alarm.Screen
import ru.dimon.alarm.data.Alarm
import ru.dimon.alarm.data.AlarmRepository

@Composable
fun AppRoot(
    repository: AlarmRepository,
    alarms: List<Alarm>,
    screen: Screen,
    onScreenChange: (Screen) -> Unit,
    onAction: (suspend () -> Unit) -> Unit,
) {
    when (screen) {
        Screen.List -> AlarmsScreen(
            alarms = alarms,
            onAdd = { onScreenChange(Screen.Edit(null)) },
            onEdit = { alarm -> onScreenChange(Screen.Edit(alarm.id)) },
            onToggle = { alarm, enabled ->
                onAction { repository.setEnabled(alarm.id, enabled) }
            },
        )
        is Screen.Edit -> EditAlarmScreen(
            alarms = alarms,
            alarmId = screen.alarmId,
            onBack = { onScreenChange(Screen.List) },
            onSave = { alarm -> onAction { repository.save(alarm) } },
            onDelete = { alarmId -> onAction { repository.delete(alarmId) } },
        )
    }
}
