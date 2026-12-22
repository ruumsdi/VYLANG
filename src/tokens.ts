import { readFileSync } from "node:fs";
import { LexError } from "./lexer/LexError";
import { Lexer } from "./lexer/Lexer";
import { TokenType } from "./lexer/Token";

const file = process.argv[2];

if (!file) {
    console.error("Usage: npm run tokens -- <file>");
    process.exit(1);
}

try {
    // Strip the invisible byte-order mark some Windows editors add.
    const source = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    for (const t of new Lexer(source).scanTokens()) {
        const value = t.literal === null ? t.lexeme : JSON.stringify(t.literal);
        console.log(`${t.line}:${t.column}\t${TokenType[t.type]}\t${value}`);
    }
} catch (error) {
    if (!(error instanceof LexError)) throw error;
    console.error(error.message);
    process.exit(1);
}
