# VYLANG

My own programming language. Yes, really.

I'm **ruumsdi**, and I built VYLANG in TypeScript: lexer, parser, interpreter, the whole thing. It's still small (v0.1.0), but it runs!

## Try it

Grab [Node.js](https://nodejs.org) 22.12 or newer, then:

```sh
npm install
npm run vy -- examples/hello.vy
```

## Show me some code

```
// Comments start with two slashes
let name = "VYLANG"
print("Hello, " + name)

let score = 90

if score > 50 {
    print("You win!")
} else if score > 30 {
    print("So close")
} else {
    print("Try again")
}
```

## What it can do

| Feature | Syntax |
|---|---|
| Variables | `let x = 5` |
| Printing | `print(x)` |
| Math | `+` `-` `*` `/`, parentheses, negative numbers |
| Joining strings | `"Hello, " + "world"` |
| Comparisons | `==` `!=` `<` `<=` `>` `>=` |
| Conditions | `if`, `else if`, `else` |
| String escapes | `\n` `\t` `\r` `\"` `\\` |

The condition in an `if` must be true or false, such as a comparison.

## Handy commands

| Command | What it does |
|---|---|
| `npm run vy -- <file>` | Run a program |
| `npm run tokens -- <file>` | Show the lexer's tokens |
| `npm run ast -- <file>` | Show the syntax tree |
| `npm test` | Run the tests |
| `npm run check` | Type-check the code |

## What's where

```text
src/lexer/        chops your code into tokens
src/parser/       turns tokens into a syntax tree
src/interpreter/  actually runs it
src/run.ts        the "run my program" tool
src/tokens.ts     the "show me the tokens" tool
src/ast.ts        the "show me the tree" tool
examples/         programs to try
tests/            makes sure I didn't break stuff
```

## Coming soon (hopefully)

- Changing variables
- `while` loops
- Functions

## Open source

VYLANG is open source under the MIT License. Use it, change it, share it, just keep the copyright notice. See [LICENSE](LICENSE).

Found a bug or got a cool idea? Open an issue or send a pull request!
