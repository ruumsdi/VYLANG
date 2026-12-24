import { readFileSync } from "node:fs";
import { lex } from "./lexer/Lexer";

import { describe } from "./lexer/LexError";

const file = process.argv[2];
if (!file) {
    console.error("Usage: npm run tokens -- <file.vy>");
    process.exit(1);
}

try {
    const source = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    console.table(lex(source).map(({ type, text, at }) => ({ type, text, line: at.line, column: at.column })));
} catch (error) {
    console.error(describe(error));
    process.exit(1);
}
