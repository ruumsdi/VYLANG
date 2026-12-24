import { readFileSync } from "node:fs";
import { lex } from "./lexer/Lexer";
import { parse } from "./parser/Parser";

import { describe } from "./lexer/LexError";

const file = process.argv[2];
if (!file) {
    console.error("Usage: npm run ast -- <file.vy>");
    process.exit(1);
}

try {
    const source = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    console.log(JSON.stringify(parse(lex(source)), (key, value) => (key === "source" ? undefined : value), 2));
} catch (error) {
    console.error(describe(error));
    process.exit(1);
}
