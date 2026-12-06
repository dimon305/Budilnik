package ru.dimon.alarm

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.dimon.alarm.data.Alarm
import ru.dimon.alarm.data.AlarmRepository
import ru.dimon.alarm.logic.AlarmLogic
import java.time.DayOfWeek
import java.time.ZoneId
import java.time.ZonedDateTime

class AlarmLogicTest {

    private val zone: ZoneId = ZoneId.of("Europe/Moscow")
    private val now: ZonedDateTime =
        ZonedDateTime.of(2024, 11, 18, 10, 0, 0, 0, zone) // понедельник

    @Test
    fun oneTimeAlarmFiresTodayIfTimeAhead() {
        val alarm = Alarm(1, 12, 30, "", true, emptySet())
        val trigger = AlarmLogic.nextTrigger(alarm, now)
        assertEquals(12, trigger!!.hour)
        assertEquals(30, trigger.minute)
        assertEquals(now.dayOfMonth, trigger.dayOfMonth)
    }

    @Test
    fun oneTimeAlarmFiresTomorrowIfTimePassed() {
        val alarm = Alarm(1, 8, 0, "", true, emptySet())
        val trigger = AlarmLogic.nextTrigger(alarm, now)
        assertEquals(now.plusDays(1).dayOfMonth, trigger!!.dayOfMonth)
        assertEquals(8, trigger.hour)
    }

    @Test
    fun weekdayAlarmSkipsWeekend() {
        val alarm = Alarm(1, 7, 0, "", true, setOf(1, 2, 3, 4, 5))
        val trigger = AlarmLogic.nextTrigger(alarm, now) // понедельник 10:00 -> вторник 07:00
        assertEquals(DayOfWeek.TUESDAY, trigger!!.dayOfWeek)
        assertEquals(7, trigger.hour)
    }

    @Test
    fun fridayAlarmGoesToMonday() {
        val friday = ZonedDateTime.of(2024, 11, 22, 9, 0, 0, 0, zone)
        val alarm = Alarm(1, 7, 30, "", true, setOf(1, 2, 3, 4, 5))
        val trigger = AlarmLogic.nextTrigger(alarm, friday)
        assertEquals(DayOfWeek.MONDAY, trigger!!.dayOfWeek)
        assertEquals(25, trigger.dayOfMonth)
    }

    @Test
    fun disabledAlarmHasNoTrigger() {
        val alarm = Alarm(1, 7, 0, "", false, setOf(1, 2, 3, 4, 5))
        assertNull(AlarmLogic.nextTrigger(alarm, now))
    }

    @Test
    fun repeatLabels() {
        assertEquals("Один раз", AlarmLogic.repeatLabel(emptySet()))
        assertEquals("Каждый день", AlarmLogic.repeatLabel((1..7).toSet()))
        assertEquals("Будни", AlarmLogic.repeatLabel(setOf(1, 2, 3, 4, 5)))
        assertEquals("Выходные", AlarmLogic.repeatLabel(setOf(6, 7)))
        assertTrue(AlarmLogic.repeatLabel(setOf(2, 4)).contains("Вт"))
    }

    @Test
    fun repositoryJsonRoundTrip() {
        val alarms = listOf(
            Alarm(1, 7, 30, "Работа", true, setOf(1, 3, 5)),
            Alarm(2, 9, 0, "", false, emptySet()),
        )
        val decoded = AlarmRepository.decode(AlarmRepository.encode(alarms))
        assertEquals(alarms, decoded)
    }
}
