import { describe, expect, test } from "vitest";
import { Lexer } from "../src/lexer/Lexer";
import { Parser } from "../src/parser/Parser";

const parse = (source: string) => new Parser(new Lexer(source).scanTokens()).parse();
const num = (value: number) => ({ kind: "number", value });
const bin = (operator: string, left: object, right: object) => ({ kind: "binary", operator, left, right });
const value = (source: string) => {
    const stmt = parse(`print(${source})`)[0];
    return stmt?.kind === "print" ? stmt.value : undefined;
};

describe("VYLANG Parser", () => {
    test("parses let and print", () => {
        expect(parse('let name = "Vy" print(name)')).toMatchObject([
            { kind: "let", name: "name", value: { kind: "string", value: "Vy" } },
            { kind: "print", value: { kind: "variable", name: "name" } },
        ]);
    });

    test("multiplies before adding", () => {
        expect(value("1 + 2 * 3")).toEqual(bin("+", num(1), bin("*", num(2), num(3))));
    });

    test("lets parentheses change the order", () => {
        expect(value("(1 + 2) * 3")).toEqual(bin("*", bin("+", num(1), num(2)), num(3)));
    });

    test("works left to right", () => {
        expect(value("8 - 3 - 1")).toEqual(bin("-", bin("-", num(8), num(3)), num(1)));
    });

    test("parses negative values", () => {
        expect(value("-5")).toEqual({ kind: "unary", operator: "-", right: num(5) });
    });

    test("reports mistakes", () => {
        expect(() => parse("let = 1")).toThrow("Expected a variable name, found '=' at line 1, column 5");
        expect(() => parse("print(1")).toThrow("Expected ')', found end of file");
    });
});
