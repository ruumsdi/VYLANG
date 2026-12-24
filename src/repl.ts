import { createInterface } from "node:readline";
import { Interpreter } from "./interpreter/Interpreter";
import { describe } from "./lexer/LexError";
import { lex } from "./lexer/Lexer";

const interpreter = new Interpreter();
const readline = createInterface({ input: process.stdin, output: process.stdout, prompt: "vy> " });
let pending = "";

// true while a { or ( is still open, so more lines are needed
function unfinished(source: string): boolean {
    try {
        let open = 0;
        for (const token of lex(source)) {
            if (token.type !== "symbol") continue;
            if (token.text === "{" || token.text === "(") open++;
            if (token.text === "}" || token.text === ")") open--;
        }
        return open > 0;
    } catch {
        return false; // let feed() report it
    }
}

console.log("VYLANG 0.2.1\nInteractive Interpreter\n");
readline.prompt();

readline.on("line", line => {
    if (!pending && line.trim() === "exit") return readline.close();
    pending += (pending ? "\n" : "") + line;

    if (unfinished(pending)) {
        readline.setPrompt("... ");
    } else {
        try {
            const result = pending.trim() ? interpreter.feed(pending) : undefined;
            if (result !== undefined) console.log(result);
        } catch (error) {
            console.log(describe(error));
        }
        pending = "";
        readline.setPrompt("vy> ");
    }
    readline.prompt();
});

// Ctrl+C drops a half-typed block, or leaves if there isn't one
readline.on("SIGINT", () => {
    if (!pending) return readline.close();
    pending = "";
    console.log();
    readline.setPrompt("vy> ");
    readline.prompt();
});
