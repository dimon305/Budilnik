package ru.dimon.alarm

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.dimon.alarm.logic.MathChallengeGenerator
import kotlin.random.Random

class MathChallengeTest {

    @Test
    fun generatedAnswerMatchesExpression() {
        repeat(200) {
            val challenge = MathChallengeGenerator.generate()
            val (a, rest) = challenge.text.split(" + ", " − ", " × ", limit = 2).let { it[0] to it[1] }
            val expected = when {
                " + " in challenge.text -> a.toInt() + rest.toInt()
                " − " in challenge.text -> a.toInt() - rest.toInt()
                else -> a.toInt() * rest.toInt()
            }
            assertEquals(challenge.text, expected, challenge.answer)
        }
    }

    @Test
    fun subtractionIsNeverNegative() {
        repeat(200) {
            val challenge = MathChallengeGenerator.generate(Random(42 + it))
            assertTrue(challenge.answer >= 0)
        }
    }

    @Test
    fun correctAnswerAccepted() {
        val challenge = MathChallengeGenerator.generate(Random(1))
        assertTrue(MathChallengeGenerator.isCorrect(challenge, challenge.answer.toString()))
        assertTrue(MathChallengeGenerator.isCorrect(challenge, " ${challenge.answer} "))
    }

    @Test
    fun wrongAnswerRejected() {
        val challenge = MathChallengeGenerator.generate(Random(1))
        val wrong = (challenge.answer + 1).toString()
        assertFalse(MathChallengeGenerator.isCorrect(challenge, wrong))
        assertFalse(MathChallengeGenerator.isCorrect(challenge, ""))
        assertFalse(MathChallengeGenerator.isCorrect(challenge, "abc"))
    }

    @Test
    fun generatorProducesVariety() {
        val texts = (0 until 50).map { MathChallengeGenerator.generate(Random(it)).text }.toSet()
        assertTrue(texts.size > 1)
        assertNotEquals(texts.first(), texts.last())
    }
}
