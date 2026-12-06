package ru.dimon.alarm

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.core.content.ContextCompat
import kotlinx.coroutines.launch
import ru.dimon.alarm.data.AlarmRepository
import ru.dimon.alarm.logic.AlarmScheduler
import ru.dimon.alarm.ui.AppRoot
import ru.dimon.alarm.ui.theme.AlarmTheme

class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            AlarmTheme {
                val repository = remember { AlarmRepository(applicationContext) }
                val alarms by repository.alarms.collectAsState(initial = emptyList())
                val scope = rememberCoroutineScope()
                var screen by remember { mutableStateOf<Screen>(Screen.List) }

                val permissionLauncher = rememberLauncherForActivityResult(
                    ActivityResultContracts.RequestPermission()
                ) { }

                androidx.compose.runtime.LaunchedEffect(Unit) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                        ContextCompat.checkSelfPermission(
                            applicationContext,
                            Manifest.permission.POST_NOTIFICATIONS
                        ) != PackageManager.PERMISSION_GRANTED
                    ) {
                        permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    }
                }

                val onAction: (suspend () -> Unit) -> Unit = { block ->
                    scope.launch {
                        block()
                        AlarmScheduler.rescheduleAll(applicationContext, repository.alarmsOnce())
                    }
                }

                AppRoot(
                    repository = repository,
                    alarms = alarms,
                    screen = screen,
                    onScreenChange = { screen = it },
                    onAction = onAction,
                )
            }
        }
    }
}

sealed interface Screen {
    data object List : Screen
    data class Edit(val alarmId: Int?) : Screen
}
