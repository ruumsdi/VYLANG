bind hp = 30
bind turn = 0

keep hp > 0 {
    change turn to turn + 1
    chance 25 {
        n("Turn {turn}: critical hit!")
        change hp to hp - 20
    } otherwise {
        change hp to hp - 10
        n("Turn {turn}: hit")
    }
}

bind winner = "you"
bind loser = "boss"
swap winner, loser
when turn <= 2 and not (hp > 0) {
    n("Fast win!")
} orwhen turn == 3 {
    n("Good fight")
} otherwise {
    n("Winner after swap: {winner}")
}
