package ru.dimon.alarm.data

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.json.JSONArray
import org.json.JSONObject

private val Context.dataStore by preferencesDataStore(name = "alarms")

class AlarmRepository(private val context: Context) {

    private val key = stringPreferencesKey("alarms_json")

    val alarms: Flow<List<Alarm>> = context.dataStore.data.map { prefs -> decode(prefs[key]) }

    suspend fun alarmsOnce(): List<Alarm> = alarms.first()

    suspend fun save(alarm: Alarm) {
        context.dataStore.edit { prefs ->
            val current = decode(prefs[key]).filterNot { it.id == alarm.id }
            prefs[key] = encode(current + alarm)
        }
    }

    suspend fun delete(alarmId: Int) {
        context.dataStore.edit { prefs ->
            prefs[key] = encode(decode(prefs[key]).filterNot { it.id == alarmId })
        }
    }

    suspend fun setEnabled(alarmId: Int, enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[key] = encode(
                decode(prefs[key]).map { if (it.id == alarmId) it.copy(enabled = enabled) else it }
            )
        }
    }

    fun newId(): Int = (System.currentTimeMillis() % Int.MAX_VALUE).toInt()

    companion object {
        fun decode(raw: String?): List<Alarm> {
            if (raw.isNullOrBlank()) return emptyList()
            return try {
                val array = JSONArray(raw)
                (0 until array.length()).mapNotNull { index ->
                    val item = array.optJSONObject(index) ?: return@mapNotNull null
                    Alarm(
                        id = item.optInt("id"),
                        hour = item.optInt("hour"),
                        minute = item.optInt("minute"),
                        label = item.optString("label"),
                        enabled = item.optBoolean("enabled", true),
                        days = decodeDays(item.optString("days")),
                    )
                }.sortedWith(compareBy({ it.hour }, { it.minute }))
            } catch (_: Exception) {
                emptyList()
            }
        }

        fun encode(alarms: List<Alarm>): String {
            val array = JSONArray()
            alarms.forEach { alarm ->
                array.put(
                    JSONObject()
                        .put("id", alarm.id)
                        .put("hour", alarm.hour)
                        .put("minute", alarm.minute)
                        .put("label", alarm.label)
                        .put("enabled", alarm.enabled)
                        .put("days", alarm.days.joinToString(","))
                )
            }
            return array.toString()
        }

        private fun decodeDays(raw: String): Set<Int> =
            raw.split(",").mapNotNull { it.trim().toIntOrNull() }.toSet()
    }
}
