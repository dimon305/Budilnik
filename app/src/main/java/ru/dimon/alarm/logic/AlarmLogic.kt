package ru.dimon.alarm.logic

import ru.dimon.alarm.data.Alarm
import java.time.DayOfWeek
import java.time.ZonedDateTime

object AlarmLogic {

    val RU_SHORT_DAYS: Map<Int, String> = mapOf(
        DayOfWeek.MONDAY.value to "Пн",
        DayOfWeek.TUESDAY.value to "Вт",
        DayOfWeek.WEDNESDAY.value to "Ср",
        DayOfWeek.THURSDAY.value to "Чт",
        DayOfWeek.FRIDAY.value to "Пт",
        DayOfWeek.SATURDAY.value to "Сб",
        DayOfWeek.SUNDAY.value to "Вс",
    )

    fun repeatLabel(days: Set<Int>): String = when {
        days.isEmpty() -> "Один раз"
        days.size == 7 -> "Каждый день"
        days == setOf(1, 2, 3, 4, 5) -> "Будни"
        days == setOf(6, 7) -> "Выходные"
        else -> days.sorted().joinToString(", ") { RU_SHORT_DAYS.getValue(it) }
    }

    fun formatTime(hour: Int, minute: Int): String =
        "%02d:%02d".format(hour, minute)

    fun nextTrigger(alarm: Alarm, now: ZonedDateTime): ZonedDateTime? {
        if (!alarm.enabled) return null
        val todayAtTime = now.toLocalDate().atTime(alarm.hour, alarm.minute).atZone(now.zone)
        if (alarm.days.isEmpty()) {
            return if (todayAtTime.isAfter(now)) todayAtTime else todayAtTime.plusDays(1)
        }
        var candidate = todayAtTime
        if (!candidate.isAfter(now)) candidate = candidate.plusDays(1)
        var guard = 0
        while (candidate.dayOfWeek.value !in alarm.days) {
            candidate = candidate.plusDays(1)
            guard += 1
            if (guard > 8) return null
        }
        return candidate
    }
}
