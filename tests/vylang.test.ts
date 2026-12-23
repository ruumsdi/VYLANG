import { describe, expect, test } from "vitest";
import { lex } from "../src/lexer/Lexer";
import { parse } from "../src/parser/Parser";
import { interpret } from "../src/interpreter/Interpreter";

function run(source: string, random = () => 0) {
    const output: string[] = [];
    interpret(parse(lex(source)), text => output.push(text), random);
    return output;
}

describe("VYLANG", () => {
    test("bind and n", () => expect(run("bind age = 13 n(age)")).toEqual(["13"]));
    test("text with names inside", () => expect(run('bind a = 2 n("a={a} \\{a}")')).toEqual(["a=2 {a}"]));
    test("change and keep", () => expect(run("bind i = 0 keep i < 3 { change i to i + 1 } n(i)")).toEqual(["3"]));
    test("recipes", () => expect(run("recipe f(x) { when x < 2 { give 1 } give x * f(x - 1) } n(f(5))")).toEqual(["120"]));
    test("swap", () => expect(run("bind a = 1 bind b = 2 swap a, b n(a) n(b)")).toEqual(["2", "1"]));
    test("chance", () => expect(run("chance 50 { n(yes) } otherwise { n(no) }", () => 0.9)).toEqual(["no"]));
    test("blocks keep their own names", () => expect(() => run("repeat 1 { bind y = 1 } n(y)")).toThrow("has not been bound"));
    test("binding twice fails", () => expect(() => run("bind a = 1 bind a = 2")).toThrow("already bound"));
    test("endless recipes stop", () => expect(() => run("recipe f() { f() } f()")).toThrow("Too many"));
});
