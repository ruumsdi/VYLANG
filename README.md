# VYLANG

My own programming language. Yes, really.

I'm **ruumsdi**, and I built VYLANG in TypeScript: lexer, parser, interpreter, the whole thing. It's still small (v0.2.0), but it runs!

## Try it

Grab [Node.js](https://nodejs.org) 22.12 or newer, then:

```sh
npm install
npm run vy -- examples/hello.vy
```

## Show me some code

```
bind age = 13
n(age)

recipe cheer(who) {
    n("Go {who}!")
}

repeat 3 {
    cheer("VYLANG")
}
```

## What it can do

| Feature | Syntax |
|---|---|
| Make a variable | `bind x = 5` |
| Change it | `change x to x + 1` |
| Print | `n(x)` |
| Names inside text | `"I am {age}"` |
| Yes, no, empty | `yes` `no` `nothing` |
| Math | `+` `-` `*` `/` `%` |
| Compare | `==` `!=` `<` `<=` `>` `>=` |
| Logic | `and` `or` `not` |
| Decisions | `when` / `orwhen` / `otherwise` |
| Repeat a number of times | `repeat 3 { }` |
| Repeat while true | `keep x < 10 { }` |
| Functions | `recipe add(a, b) { give a + b }` |
| Swap two variables | `swap a, b` |
| Random luck | `chance 25 { } otherwise { }` |

`n` and the other VYLANG words can't be used as variable names. Comments start with `//`.

## Handy commands

| Command | What it does |
|---|---|
| `npm run vy -- <file>` | Run a program |
| `npm run tokens -- <file>` | Show the lexer's tokens |
| `npm run ast -- <file>` | Show the syntax tree |
| `npm test` | Run the tests |
| `npm run check` | Type-check the code |

## Open source

VYLANG is open source under the MIT License. Use it, change it, share it, just keep the copyright notice. See [LICENSE](LICENSE).

Found a bug or got a cool idea? Open an issue or send a pull request!
