import { readFileSync } from "node:fs";
import { lex } from "./lexer/Lexer";

const file = process.argv[2];
if (!file) {
    console.error("Usage: npm run tokens -- <file.vy>");
    process.exit(1);
}

try {
    const source = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    console.table(lex(source).map(({ type, text, line }) => ({ type, text, line })));
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
