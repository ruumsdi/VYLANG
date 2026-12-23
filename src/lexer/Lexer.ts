import { KEYWORDS, StringPart, Token, TokenType } from "./Token";
import { VyError } from "./LexError";

const ESCAPES = new Map([["n", "\n"], ["t", "\t"], ["r", "\r"], ['"', '"'], ["\\", "\\"], ["{", "{"]]);

// Order matters: comments first, two-character symbols before one-character ones
const PATTERN = /(\/\/[^\n]*)|(\s+)|(\d+(?:\.\d+)?)|([A-Za-z_]\w*)|("(?:\\.|[^"\\\n])*")|(==|!=|<=|>=|[-+*/%<>=(){},])/y;

function stringParts(body: string, line: number): StringPart[] {
    const parts: StringPart[] = [];
    let text = "";
    for (const match of body.matchAll(/\\(.)|\{([A-Za-z_]\w*)\}|([^\\{]+|\{)/g)) {
        const [, escape, name, plain] = match;
        if (escape !== undefined) {
            const value = ESCAPES.get(escape);
            if (value === undefined) throw new VyError(`Unknown escape \\${escape}`, line);
            text += value;
        } else if (name !== undefined) {
            parts.push(text, { name });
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
    let line = 1;
    let position = 0;

    while (position < source.length) {
        PATTERN.lastIndex = position;
        const match = PATTERN.exec(source);
        if (!match) {
            const bad = source[position];
            throw new VyError(bad === '"' ? "This string is missing its closing quote" : `Unexpected character '${bad}'`, line);
        }
        const [text, comment, space, number, word, str, symbol] = match;
        position = PATTERN.lastIndex;

        if (!comment && !space) {
            let type: TokenType = "symbol";
            if (number) type = "number";
            else if (word) type = KEYWORDS.includes(word) ? "keyword" : "name";
            else if (str) type = "string";
            else if (!symbol) throw new VyError("Unknown token", line);
            const token: Token = { type, text, line };
            if (str) token.parts = stringParts(str.slice(1, -1), line);
            tokens.push(token);
        }
        line += text.split("\n").length - 1;
    }

    tokens.push({ type: "end", text: "end of file", line });
    return tokens;
}
