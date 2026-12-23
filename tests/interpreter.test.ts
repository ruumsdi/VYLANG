import { describe, expect, test } from "vitest";
import { Interpreter } from "../src/interpreter/Interpreter";
import { Lexer } from "../src/lexer/Lexer";
import { Parser } from "../src/parser/Parser";

function run(source: string): string[] {
    const output: string[] = [];
    new Interpreter((text) => output.push(text)).run(new Parser(new Lexer(source).scanTokens()).parse());
    return output;
}

describe("VYLANG Interpreter", () => {
    test("does math in the right order", () => {
        expect(run("print(1 + 2 * 3) print((8 - 2) / -3)")).toEqual(["7", "-2"]);
    });

    test("remembers and updates variables", () => {
        expect(run("let x = 5 let x = x + 1 print(x)")).toEqual(["6"]);
    });

    test("joins strings", () => {
        expect(run('print("Hello, " + "VYLANG")')).toEqual(["Hello, VYLANG"]);
    });

    test("reports runtime mistakes", () => {
        expect(() => run("print(nope)")).toThrow("Unknown variable 'nope' at line 1");
        expect(() => run('print("a" + 1)')).toThrow("'+' needs two numbers or two strings at line 1");
        expect(() => run("\nprint(1 / 0)")).toThrow("Cannot divide by zero at line 2");
    });

    test("compares values", () => {
        expect(run('print(1 + 1 == 2) print(3 <= 2) print("a" != "b")')).toEqual(["true", "false", "true"]);
    });

    test("chooses a branch", () => {
        const source = 'let s = 40 if s > 50 { print("win") } else if s > 30 { print("close") } else { print("lose") }';
        expect(run(source)).toEqual(["close"]);
    });

    test("needs a comparison in if", () => {
        expect(() => run("if 1 { print(1) }")).toThrow("'if' needs a comparison at line 1");
    });
});
