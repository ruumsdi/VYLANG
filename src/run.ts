import { readFileSync } from "node:fs";
import { lex } from "./lexer/Lexer";
import { parse } from "./parser/Parser";
import { interpret } from "./interpreter/Interpreter";

import { describe } from "./lexer/LexError";

const file = process.argv[2];
if (!file) {
    console.error("Usage: npm run vy -- <file.vy>");
    process.exit(1);
}

try {
    const source = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    interpret(parse(lex(source)));
} catch (error) {
    console.error(describe(error));
    process.exit(1);
}
