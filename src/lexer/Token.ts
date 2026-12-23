export const KEYWORDS = [
    "bind", "change", "to", "n", "when", "orwhen", "otherwise", "repeat", "keep",
    "recipe", "give", "swap", "chance", "yes", "no", "nothing", "and", "or", "not",
];

export type TokenType = "number" | "string" | "name" | "keyword" | "symbol" | "end";

// A string is stored as pieces: plain text, or { name } for "{name}"
export type StringPart = string | { name: string };

export interface Token {
    type: TokenType;
    text: string;
    line: number;
    parts?: StringPart[];
}
