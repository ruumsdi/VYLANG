import { readFileSync } from "node:fs";
import { LexError } from "./lexer/LexError";
import { Lexer } from "./lexer/Lexer";
import type { Expr, Stmt } from "./parser/Ast";
import { ParseError, Parser } from "./parser/Parser";

function show(expr: Expr, indent: string): void {
    const pad = indent + "  ";
    switch (expr.kind) {
        case "number":
        case "string":
            console.log(indent + JSON.stringify(expr.value));
            break;
        case "variable":
            console.log(indent + expr.name);
            break;
        case "unary":
            console.log(indent + expr.operator);
            show(expr.right, pad);
            break;
        case "binary":
            console.log(indent + expr.operator);
            show(expr.left, pad);
            show(expr.right, pad);
            break;
    }
}

function showAll(statements: Stmt[], indent: string): void {
    for (const stmt of statements) {
        if (stmt.kind === "if") {
            console.log(indent + "if");
            show(stmt.condition, indent + "  ");
            console.log(indent + "then");
            showAll(stmt.then, indent + "  ");
            console.log(indent + "else");
            showAll(stmt.otherwise, indent + "  ");
        } else {
            console.log(indent + (stmt.kind === "let" ? `let ${stmt.name}` : "print"));
            show(stmt.value, indent + "  ");
        }
    }
}

const file = process.argv[2];

if (!file) {
    console.error("Usage: npm run ast -- <file>");
    process.exit(1);
}

try {
    const source = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    showAll(new Parser(new Lexer(source).scanTokens()).parse(), "");
} catch (error) {
    if (!(error instanceof LexError || error instanceof ParseError)) throw error;
    console.error(error.message);
    process.exit(1);
}
