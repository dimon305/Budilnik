package ru.dimon.alarm.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.dimon.alarm.R
import ru.dimon.alarm.data.Alarm
import ru.dimon.alarm.logic.AlarmLogic
import ru.dimon.alarm.ui.theme.IosPalette

@Composable
fun AlarmsScreen(
    alarms: List<Alarm>,
    onAdd: () -> Unit,
    onEdit: (Alarm) -> Unit,
    onToggle: (Alarm, Boolean) -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(IosPalette.white)
            .systemBarsPadding()
    ) {
        Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
            Spacer(modifier = Modifier.height(16.dp))
            Text(
                text = "Будильник",
                color = IosPalette.textDark,
                fontSize = 34.sp,
                fontWeight = FontWeight.Bold,
            )
            Spacer(modifier = Modifier.height(16.dp))
            if (alarms.isEmpty()) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text(
                        text = "Нет будильников\nНажмите +, чтобы добавить",
                        color = IosPalette.textSecondary,
                        fontSize = 15.sp,
                        lineHeight = 22.sp,
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                    )
                }
            } else {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(alarms.size) { index ->
                        AlarmCard(
                            alarm = alarms[index],
                            onEdit = { onEdit(alarms[index]) },
                            onToggle = { enabled -> onToggle(alarms[index], enabled) },
                        )
                    }
                    item { Spacer(modifier = Modifier.height(96.dp)) }
                }
            }
        }
        FloatingActionButton(
            onClick = onAdd,
            containerColor = IosPalette.blue,
            contentColor = IosPalette.white,
            shape = CircleShape,
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(24.dp)
                .size(56.dp),
        ) {
            Icon(
                painter = painterResource(R.drawable.ic_add),
                contentDescription = "Добавить будильник",
            )
        }
    }
}

@Composable
private fun AlarmCard(alarm: Alarm, onEdit: () -> Unit, onToggle: (Boolean) -> Unit) {
    Surface(
        shape = RoundedCornerShape(20.dp),
        color = if (alarm.enabled) MaterialTheme.colorScheme.surface else IosPalette.card.copy(alpha = 0.55f),
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onEdit),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = AlarmLogic.formatTime(alarm.hour, alarm.minute),
                    color = if (alarm.enabled) IosPalette.textDark else IosPalette.textSecondary,
                    fontSize = 34.sp,
                    fontWeight = FontWeight.Light,
                )
                Text(
                    text = listOfNotNull(
                        alarm.label.ifBlank { null },
                        AlarmLogic.repeatLabel(alarm.days),
                    ).joinToString(" · "),
                    color = IosPalette.textSecondary,
                    fontSize = 13.sp,
                )
            }
            Switch(
                checked = alarm.enabled,
                onCheckedChange = onToggle,
                colors = SwitchDefaults.colors(
                    checkedTrackColor = IosPalette.blue,
                    checkedThumbColor = IosPalette.white,
                    checkedBorderColor = IosPalette.blue,
                    uncheckedTrackColor = IosPalette.chip,
                    uncheckedThumbColor = IosPalette.white,
                    uncheckedBorderColor = IosPalette.textSecondary,
                ),
            )
        }
    }
}
