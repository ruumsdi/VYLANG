import { readFileSync } from "node:fs";
import { lex } from "./lexer/Lexer";
import { parse } from "./parser/Parser";

const file = process.argv[2];
if (!file) {
    console.error("Usage: npm run ast -- <file.vy>");
    process.exit(1);
}

try {
    const source = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    console.log(JSON.stringify(parse(lex(source)), null, 2));
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
