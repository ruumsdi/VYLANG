import { describe, expect, test } from "vitest";
import { Lexer } from "../src/lexer/Lexer";
import { TokenType } from "../src/lexer/Token";

const scan = (source: string) => new Lexer(source).scanTokens();
const types = (source: string) => scan(source).map((t) => t.type);

describe("VYLANG Lexer", () => {
    test("recognizes keywords", () => {
        expect(types("let fn print")).toEqual([TokenType.LET, TokenType.FN, TokenType.PRINT, TokenType.EOF]);
    });

    test("recognizes numbers", () => {
        expect(scan("123 45.6").map((t) => t.literal)).toEqual([123, 45.6, null]);
    });

    test("recognizes strings", () => {
        expect(scan('"Hello VYLANG"')[0]?.literal).toBe("Hello VYLANG");
    });

    test("recognizes operators", () => {
        expect(types("+ - * / = ==")).toEqual([
            TokenType.PLUS, TokenType.MINUS, TokenType.STAR, TokenType.SLASH,
            TokenType.EQUALS, TokenType.EQUALS_EQUALS, TokenType.EOF,
        ]);
    });

    test("treats built-in property names as identifiers", () => {
        expect(types("constructor toString")).toEqual([TokenType.IDENTIFIER, TokenType.IDENTIFIER, TokenType.EOF]);
    });

    test("interprets escape sequences", () => {
        expect(scan(String.raw`"a\n\t\"\\"`)[0]?.literal).toBe('a\n\t"\\');
    });

    test("rejects unknown escapes", () => {
        expect(() => scan(String.raw`"\q"`)).toThrow("Unknown escape '\\q' at line 1, column 2");
    });

    test("reports where an unterminated string starts", () => {
        expect(() => scan('x\n "abc\n')).toThrow("Unterminated string at line 2, column 2");
        expect(() => scan('"abc\\')).toThrow("Unterminated string at line 1, column 1");
    });

    test("reports unexpected characters", () => {
        expect(() => scan("let @")).toThrow("Unexpected character '@' at line 1, column 5");
    });

    test("skips comments and tracks lines", () => {
        const tokens = scan("// hi\nprint // bye");
        expect(tokens.map((t) => t.type)).toEqual([TokenType.PRINT, TokenType.EOF]);
        expect(tokens[0]?.line).toBe(2);
    });

    test("handles a trailing dot after a number", () => {
        expect(types("9.")).toEqual([TokenType.NUMBER, TokenType.DOT, TokenType.EOF]);
    });

    test("handles empty source", () => {
        expect(types("")).toEqual([TokenType.EOF]);
    });
});
