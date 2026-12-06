package ru.dimon.alarm.data

data class Alarm(
    val id: Int,
    val hour: Int,
    val minute: Int,
    val label: String,
    val enabled: Boolean,
    val days: Set<Int>,
) {
    companion object {
        const val SNOOZE_MINUTES = 10
    }
}
