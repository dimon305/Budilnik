package ru.dimon.alarm.logic

import kotlin.random.Random

data class MathChallenge(
    val text: String,
    val answer: Int,
)

object MathChallengeGenerator {

    fun generate(random: Random = Random.Default): MathChallenge = when (random.nextInt(3)) {
        0 -> addition(random)
        1 -> subtraction(random)
        else -> multiplication(random)
    }

    fun isCorrect(challenge: MathChallenge, input: String): Boolean =
        input.trim().toIntOrNull() == challenge.answer

    private fun addition(random: Random): MathChallenge {
        val a = random.nextInt(10, 90)
        val b = random.nextInt(10, 60)
        return MathChallenge("$a + $b", a + b)
    }

    private fun subtraction(random: Random): MathChallenge {
        val a = random.nextInt(20, 100)
        val b = random.nextInt(10, a - 5)
        return MathChallenge("$a − $b", a - b)
    }

    private fun multiplication(random: Random): MathChallenge {
        val a = random.nextInt(2, 10)
        val b = random.nextInt(2, 10)
        return MathChallenge("$a × $b", a * b)
    }
}
