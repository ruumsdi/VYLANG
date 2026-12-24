import { describe, expect, test } from "vitest";
import { lex } from "../src/lexer/Lexer";
import { VyError } from "../src/lexer/LexError";
import { parse } from "../src/parser/Parser";
import { Interpreter, interpret } from "../src/interpreter/Interpreter";

function run(source: string) {
    const output: string[] = [];
    interpret(parse(lex(source)), text => output.push(text), () => 0);
    return output;
}

function errorFrom(source: string): VyError {
    try {
        run(source);
    } catch (error) {
        if (error instanceof VyError) return error;
        throw error;
    }
    throw new Error("expected an error");
}

describe("0.2.1", () => {
    test.each([
        ["n(2 + 3 * 4)", "14"],
        ["n((2 + 3) * 4)", "20"],
        ["n(yes or no and no)", "yes"],
        ["n(not no and no)", "no"],
        ["n(no and missing)", "no"],
        ["n(yes or missing)", "yes"],
        ["bind s = 10 s += 5 s *= 2 s -= 6 s /= 4 n(s)", "6"],
        ['n("a\\t\\"b\\"\\\\")', 'a\t"b"\\'],
        ['n(type("x"))', "text"],
        ["n(type(nothing))", "nothing"],
        ['n(num(" -2.5 "))', "-2.5"],
        ['n(str(yes) + "!")', "yes!"],
        ["n(floor(2.7) + ceil(2.2) + abs(0 - 4) + round(2.5))", "12"],
        ["recipe d(x) { give x * 2 } n(d(d(abs(-3))))", "12"],
        ["bind type = 1 n(type)", "1"],
        ["recipe f() { } n(f())", "nothing"],
    ])("%s", (source, expected) => expect(run(source)).toEqual([expected]));

    test.each([
        ["n(missing)", "Undefined Variable"],
        ["bind a = 1 bind a = 2", "Duplicate Variable"],
        ["change abs to 1", "Invalid Assignment"],
        ["n(1 + yes)", "Invalid Operation"],
        ["n(1 / 0)", "Division By Zero"],
        ["n(1 % 0)", "Division By Zero"],
        ["n(abs(1, 2))", "Function Argument"],
        ['n(num("cat"))', "Function Argument"],
        ["recipe f(a) { } f()", "Function Argument"],
        ["recipe f() { f() } f()", "Recursion Limit"],
        ["repeat 1.5 { }", "Invalid Operation"],
        ["chance 101 { }", "Invalid Operation"],
        ["recipe f(a, a) { }", "Invalid Code"],
        ["n((1 + 2)", "Unfinished Code"],
        ["bind = 1", "Unexpected Token"],
        ['n("oops)', "Unterminated String"],
        ["bind x = 12abc", "Bad Number"],
        ["@", "Unexpected Character"],
    ])("%s fails", (source, type) => expect(errorFrom(source).type).toBe(type));

    test("errors point at the right place", () => {
        const error = errorFrom("bind a = 1\r\n  n(score + 10)");
        expect(error.at).toEqual({ line: 2, column: 5, source: "  n(score + 10)" });
        expect(error.format()).toContain("line 2, column 5");
        expect(errorFrom('n("hi {who}")').at.column).toBe(7);
    });

    test("REPL state is kept, even after an error", () => {
        const output: string[] = [];
        const vy = new Interpreter(text => output.push(text));
        vy.feed("bind x = 10");
        expect(() => vy.feed("n(nope)")).toThrow("has not been bound");
        vy.feed("x += 1");
        vy.feed("n(x)");
        expect(vy.feed("x * 2")).toBe("22");
        vy.feed("recipe d(a) { give a * 2 }");
        expect(vy.feed("d(x)")).toBe("22");
        expect(output).toEqual(["11"]);
    });

    test("separate programs don't share state", () => {
        run("bind x = 1");
        expect(() => run("n(x)")).toThrow("has not been bound");
    });
});
