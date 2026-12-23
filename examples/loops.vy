bind score = 0
repeat 3 {
    change score to score + 10
}
n("Score: {score}")

keep score > 0 {
    change score to score - 10
    n(score)
}
