import { KEYWORDS, StringPart, Token, TokenType } from "./Token";
import { Position, VyError } from "./LexError";

const ESCAPES = new Map([["n", "\n"], ["t", "\t"], ["r", "\r"], ['"', '"'], ["\\", "\\"], ["{", "{"]]);

// Order matters: comments first, two-character symbols before one-character ones
const PATTERN = /(\/\/[^\r\n]*)|(\s+)|(\d+(?:\.\d+)?\w*)|([A-Za-z_]\w*)|("(?:\\.|[^"\\\r\n])*")|(==|!=|<=|>=|\+=|-=|\*=|\/=|[-+*/%<>=(){},])/y;

const lexical = (type: string, message: string, at: Position) => new VyError("Lexical", type, message, at);

// "at" is the position of the opening quote
function stringParts(body: string, at: Position): StringPart[] {
    const parts: StringPart[] = [];
    let text = "";
    for (const match of body.matchAll(/\\(.)|\{([A-Za-z_]\w*)\}|([^\\{]+|\{)/g)) {
        const [, escape, name, plain] = match;
        const here = { ...at, column: at.column + 1 + match.index };
        if (escape !== undefined) {
            const value = ESCAPES.get(escape);
            if (value === undefined) throw lexical("Unknown Escape", `Unknown escape \\${escape}`, here);
            text += value;
        } else if (name !== undefined) {
            parts.push(text, { name, at: here });
            text = "";
        } else {
            text += plain;
        }
    }
    parts.push(text);
    return parts;
}

export function lex(source: string): Token[] {
    const tokens: Token[] = [];
    const lines = source.split(/\r?\n/);
    let line = 1;
    let lineStart = 0;
    let position = 0;
    const here = (): Position => ({ line, column: position - lineStart + 1, source: lines[line - 1] });

    while (position < source.length) {
        PATTERN.lastIndex = position;
        const match = PATTERN.exec(source);
        const at = here();
        if (!match) {
            const bad = source[position];
            if (bad === '"') throw lexical("Unterminated String", "This string is missing its closing quote", at);
            throw lexical("Unexpected Character", `Unexpected character '${bad}'`, at);
        }
        const [text, comment, space, number, word, str] = match;

        if (!comment && !space) {
            let type: TokenType = "symbol";
            if (number) {
                if (!/^\d+(\.\d+)?$/.test(number) || !Number.isFinite(Number(number))) {
                    throw lexical("Bad Number", `'${number}' is not a valid number`, at);
                }
                type = "number";
            } else if (word) type = KEYWORDS.includes(word) ? "keyword" : "name";
            else if (str) type = "string";
            const token: Token = { type, text, at };
            if (str) token.parts = stringParts(str.slice(1, -1), at);
            tokens.push(token);
        }

        for (let i = 0; i < text.length; i++) {
            if (text[i] === "\n") {
                line++;
                lineStart = position + i + 1;
            }
        }
        position += text.length;
    }

    tokens.push({ type: "end", text: "end of file", at: here() });
    return tokens;
}
