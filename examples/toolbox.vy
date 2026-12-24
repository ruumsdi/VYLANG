// compound assignment
bind score = 10
score += 5
score *= 2
n(score)

// built-ins
n(type(score))
n(num("2.5") + 1)
n(floor(7 / 2))
n("score is " + str(score))

// the right side is skipped, so no divide by zero
bind zero = 0
when zero != 0 and 10 / zero > 1 {
    n("never")
} otherwise {
    n("safe")
}
