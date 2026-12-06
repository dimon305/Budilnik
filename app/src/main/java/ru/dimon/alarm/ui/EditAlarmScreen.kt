package ru.dimon.alarm.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.dimon.alarm.R
import ru.dimon.alarm.data.Alarm
import ru.dimon.alarm.logic.AlarmLogic
import ru.dimon.alarm.ui.theme.IosPalette

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EditAlarmScreen(
    alarms: List<Alarm>,
    alarmId: Int?,
    onBack: () -> Unit,
    onSave: (Alarm) -> Unit,
    onDelete: (Int) -> Unit,
) {
    val existing = alarmId?.let { id -> alarms.firstOrNull { it.id == id } }
    val pickerState = rememberTimePickerState(
        initialHour = existing?.hour ?: 7,
        initialMinute = existing?.minute ?: 30,
        is24Hour = true,
    )
    var label by remember { mutableStateOf(existing?.label ?: "") }
    var days by remember { mutableStateOf(existing?.days ?: emptySet()) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(IosPalette.white)
            .systemBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp),
    ) {
        Spacer(modifier = Modifier.height(8.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(
                    painter = painterResource(R.drawable.ic_arrow_back),
                    contentDescription = "Назад",
                    tint = IosPalette.blue,
                )
            }
            Text(
                text = if (existing == null) "Новый будильник" else "Редактирование",
                color = IosPalette.textDark,
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.weight(1f),
            )
            TextButton(onClick = {
                val newId = existing?.id ?: (System.currentTimeMillis() % Int.MAX_VALUE).toInt()
                onSave(
                    Alarm(
                        id = newId,
                        hour = pickerState.hour,
                        minute = pickerState.minute,
                        label = label.trim(),
                        enabled = true,
                        days = days,
                    )
                )
                onBack()
            }) {
                Text("Готово", color = IosPalette.blue, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
            }
        }
        Spacer(modifier = Modifier.height(8.dp))
        Surface(shape = RoundedCornerShape(20.dp), color = IosPalette.card, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(vertical = 8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                TimePicker(state = pickerState)
            }
        }
        Spacer(modifier = Modifier.height(16.dp))
        Surface(shape = RoundedCornerShape(20.dp), color = IosPalette.card, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Подпись", color = IosPalette.textSecondary, fontSize = 13.sp)
                Spacer(modifier = Modifier.height(4.dp))
                OutlinedTextField(
                    value = label,
                    onValueChange = { label = it },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    placeholder = { Text("Будильник", color = IosPalette.textSecondary) },
                    textStyle = TextStyle(color = IosPalette.textDark, fontSize = 16.sp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = IosPalette.blue,
                        unfocusedBorderColor = IosPalette.chip,
                        cursorColor = IosPalette.blue,
                        focusedTextColor = IosPalette.textDark,
                        unfocusedTextColor = IosPalette.textDark,
                    ),
                )
            }
        }
        Spacer(modifier = Modifier.height(16.dp))
        Surface(shape = RoundedCornerShape(20.dp), color = IosPalette.card, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Повтор", color = IosPalette.textSecondary, fontSize = 13.sp)
                Spacer(modifier = Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    (1..7).forEach { day ->
                        DayChip(
                            label = AlarmLogic.RU_SHORT_DAYS.getValue(day),
                            selected = day in days,
                            onToggle = {
                                days = if (day in days) days - day else days + day
                            },
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }
        }
        Spacer(modifier = Modifier.height(24.dp))
        if (existing != null) {
            Button(
                onClick = {
                    onDelete(existing.id)
                    onBack()
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = IosPalette.card,
                    contentColor = IosPalette.danger,
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Удалить будильник", fontSize = 16.sp, modifier = Modifier.padding(vertical = 4.dp))
            }
            Spacer(modifier = Modifier.height(24.dp))
        }
    }
}

@Composable
private fun DayChip(
    label: String,
    selected: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = if (selected) IosPalette.blue else IosPalette.chip,
        modifier = modifier.clickable(onClick = onToggle),
    ) {
        Text(
            text = label,
            color = if (selected) IosPalette.white else IosPalette.textSecondary,
            fontSize = 13.sp,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
            modifier = Modifier.padding(vertical = 10.dp),
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
        )
    }
}
