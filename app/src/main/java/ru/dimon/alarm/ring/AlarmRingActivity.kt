package ru.dimon.alarm.ring

import android.content.Context
import android.media.AudioManager
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.dimon.alarm.data.AlarmRepository
import ru.dimon.alarm.logic.AlarmLogic
import ru.dimon.alarm.logic.AlarmScheduler
import ru.dimon.alarm.logic.MathChallenge
import ru.dimon.alarm.logic.MathChallengeGenerator
import ru.dimon.alarm.ui.theme.AlarmTheme
import ru.dimon.alarm.ui.theme.IosPalette
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.time.LocalTime
import java.time.format.DateTimeFormatter

class AlarmRingActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        window.addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        )
        super.onCreate(savedInstanceState)
        val alarmId = intent.getIntExtra(AlarmScheduler.EXTRA_ALARM_ID, -1)

        setContent {
            AlarmTheme {
                var currentTime by remember { mutableStateOf(LocalTime.now()) }
                var challenge by remember { mutableStateOf(MathChallengeGenerator.generate()) }
                var showChallenge by remember { mutableStateOf(false) }
                var answer by remember { mutableStateOf("") }
                var wrongAnswer by remember { mutableStateOf(false) }
                androidx.compose.runtime.LaunchedEffect(Unit) {
                    while (true) {
                        currentTime = LocalTime.now()
                        kotlinx.coroutines.delay(1_000L)
                    }
                }

                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(IosPalette.white),
                ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Text(
                        text = currentTime.format(DateTimeFormatter.ofPattern("HH:mm")),
                        color = IosPalette.textDark,
                        fontSize = 72.sp,
                        fontWeight = FontWeight.Light,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Будильник",
                        color = IosPalette.textSecondary,
                        fontSize = 18.sp,
                    )
                    Spacer(modifier = Modifier.height(48.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                        RingButton(
                            text = "Стоп",
                            container = IosPalette.card,
                            content = IosPalette.textDark,
                            modifier = Modifier.weight(1f),
                        ) {
                            showChallenge = true
                            wrongAnswer = false
                            answer = ""
                            challenge = MathChallengeGenerator.generate()
                        }
                        RingButton(
                            text = "Отложить",
                            container = IosPalette.blue,
                            content = IosPalette.white,
                            modifier = Modifier.weight(1f),
                        ) {
                            AlarmService.stop(applicationContext)
                            AlarmNotifier.cancel(applicationContext)
                            AlarmReceiver.snoozeFromActivity(applicationContext, alarmId)
                            finish()
                        }
                    }
                }
                if (showChallenge) {
                    MathChallengeOverlay(
                        challenge = challenge,
                        answer = answer,
                        wrongAnswer = wrongAnswer,
                        onAnswerChange = { value ->
                            answer = value
                            wrongAnswer = false
                        },
                        onSubmit = {
                            if (MathChallengeGenerator.isCorrect(challenge, answer)) {
                                AlarmService.stop(applicationContext)
                                AlarmNotifier.cancel(applicationContext)
                                finish()
                            } else {
                                wrongAnswer = true
                                answer = ""
                                challenge = MathChallengeGenerator.generate()
                            }
                        },
                    )
                }
                }
            }
        }
    }
}

@Composable
private fun MathChallengeOverlay(
    challenge: MathChallenge,
    answer: String,
    wrongAnswer: Boolean,
    onAnswerChange: (String) -> Unit,
    onSubmit: () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.45f))
            .padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(IosPalette.card, RoundedCornerShape(24.dp))
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                text = "Решите пример, чтобы отключить",
                color = IosPalette.textSecondary,
                fontSize = 15.sp,
            )
            Spacer(modifier = Modifier.height(16.dp))
            Text(
                text = challenge.text,
                color = IosPalette.textDark,
                fontSize = 44.sp,
                fontWeight = FontWeight.SemiBold,
            )
            Spacer(modifier = Modifier.height(16.dp))
            OutlinedTextField(
                value = answer,
                onValueChange = { value -> onAnswerChange(value.filter { it.isDigit() || it == '-' }) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                singleLine = true,
                isError = wrongAnswer,
                modifier = Modifier.fillMaxWidth(),
            )
            if (wrongAnswer) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Неверно — попробуйте ещё раз",
                    color = Color(0xFFE53935),
                    fontSize = 14.sp,
                )
            }
            Spacer(modifier = Modifier.height(16.dp))
            RingButton(
                text = "Ответить",
                container = IosPalette.blue,
                content = IosPalette.white,
                modifier = Modifier.fillMaxWidth(),
                onClick = onSubmit,
            )
        }
    }
}

@Composable
private fun RingButton(
    text: String,
    container: Color,
    content: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Button(
        onClick = onClick,
        colors = ButtonDefaults.buttonColors(containerColor = container, contentColor = content),
        shape = RoundedCornerShape(18.dp),
        modifier = modifier.height(64.dp),
    ) {
        Text(text, fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
    }
}
