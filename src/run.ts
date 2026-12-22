import { readFileSync } from "node:fs";
import { Interpreter, RuntimeError } from "./interpreter/Interpreter";
import { LexError } from "./lexer/LexError";
import { Lexer } from "./lexer/Lexer";
import { ParseError, Parser } from "./parser/Parser";

const file = process.argv[2];

if (!file) {
    console.error("Usage: npm run vy -- <file>");
    process.exit(1);
}

try {
    const source = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    const program = new Parser(new Lexer(source).scanTokens()).parse();
    new Interpreter().run(program);
} catch (error) {
    const known = error instanceof LexError || error instanceof ParseError || error instanceof RuntimeError;
    if (!known) throw error;
    console.error(error.message);
    process.exit(1);
}
