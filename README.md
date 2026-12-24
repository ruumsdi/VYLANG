# vylang

a small programming language i made. it's written in typescript and runs on node.

version 0.2.1. by ruumsdi.

## running it

you need node 22.12 or newer.

```sh
npm install
npm run vy -- examples/hello.vy
npm run repl
```

## variables

```
bind age = 13       // make one
change age to 14    // change it
age += 1            // also -= *= /=
n(age)              // print it

bind a = 1
bind b = 2
swap a, b
```

a variable made inside `{ }` stays inside it.

## values

numbers, text, `yes`, `no` and `nothing`.

text can hold variables: `"i am {age}"`. escapes are `\n` `\t` `\r` `\"` `\\` and `\{`.

## operators

from first to last:

1. `( )`
2. `-x` `not`
3. `*` `/` `%`
4. `+` `-`
5. `<` `<=` `>` `>=`
6. `==` `!=`
7. `and`
8. `or`

`and` and `or` stop as soon as the answer is known. `+` joins two numbers or two pieces of text, not one of each.

## conditions

```
when age > 12 and age < 20 {
    n("teen")
} orwhen age < 13 {
    n("kid")
} otherwise {
    n("adult")
}

chance 25 {
    n("lucky")
}
```

## loops

```
repeat 3 {
    n("hi")
}

bind left = 3
keep left > 0 {
    n(left)
    left -= 1
}
```

## recipes

functions are called recipes.

```
recipe add(a, b) {
    give a + b
}

n(add(2, 3))
```

## built in

| name | does |
|---|---|
| `type(x)` | says what x is: number, text, boolean, nothing or recipe |
| `str(x)` | turns x into text |
| `num(x)` | turns text like `"2.5"` into a number |
| `floor(x)` | rounds down |
| `ceil(x)` | rounds up |
| `round(x)` | rounds to the nearest whole number |
| `abs(x)` | drops the minus sign |

## errors

errors say what went wrong and point at the spot.

```
VYLANG Runtime Error

Type: Undefined Variable
Location: line 1, column 3

'score' has not been bound

  n(score)
    ^
```

## repl

```
vy> bind x = 10
vy> x * 3
30
vy> exit
```

variables stay until you leave. blocks can go over several lines. ctrl+c drops a half typed block.

## limits

- only the first error is shown
- recipes can only go 500 calls deep
- a `keep` that never ends has to be stopped with ctrl+c
- no lists, files or input yet
- `n` and words like `bind` or `keep` can't be used as names

## other commands

| command | does |
|---|---|
| `npm run tokens -- <file>` | shows the tokens |
| `npm run ast -- <file>` | shows the syntax tree |
| `npm test` | runs the tests |
| `npm run check` | checks the types |

## license

mit. see [LICENSE](LICENSE). use it, change it, share it, keep the copyright notice.
