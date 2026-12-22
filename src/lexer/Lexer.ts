import { LexError } from "./LexError";
import { TokenType, type Token } from "./Token";

export class Lexer {
    private tokens: Token[] = [];
    private start = 0;
    private current = 0;
    private line = 1;
    private column = 1;
    private startLine = 1;
    private startColumn = 1;

    private keywords = new Map<string, TokenType>([
        ["let", TokenType.LET],
        ["fn", TokenType.FN],
        ["print", TokenType.PRINT],
        ["if", TokenType.IF],
        ["else", TokenType.ELSE],
    ]);

    private escapes = new Map<string, string>([
        ["n", "\n"],
        ["t", "\t"],
        ["r", "\r"],
        ['"', '"'],
        ["\\", "\\"],
    ]);

    constructor(private source: string) {}

    scanTokens(): Token[] {
        while (!this.isAtEnd()) {
            this.start = this.current;
            this.startLine = this.line;
            this.startColumn = this.column;
            this.scanToken();
        }
        this.tokens.push({ type: TokenType.EOF, lexeme: "", literal: null, line: this.line, column: this.column });
        return this.tokens;
    }

    private scanToken(): void {
        const char = this.advance();
        switch (char) {
            case "(": this.addToken(TokenType.LEFT_PAREN); break;
            case ")": this.addToken(TokenType.RIGHT_PAREN); break;
            case "{": this.addToken(TokenType.LEFT_BRACE); break;
            case "}": this.addToken(TokenType.RIGHT_BRACE); break;
            case ",": this.addToken(TokenType.COMMA); break;
            case ".": this.addToken(TokenType.DOT); break;
            case "+": this.addToken(TokenType.PLUS); break;
            case "-": this.addToken(TokenType.MINUS); break;
            case "*": this.addToken(TokenType.STAR); break;
            case "!": this.addToken(this.match("=") ? TokenType.BANG_EQUALS : TokenType.BANG); break;
            case "=": this.addToken(this.match("=") ? TokenType.EQUALS_EQUALS : TokenType.EQUALS); break;
            case "<": this.addToken(this.match("=") ? TokenType.LESS_EQUALS : TokenType.LESS); break;
            case ">": this.addToken(this.match("=") ? TokenType.GREATER_EQUALS : TokenType.GREATER); break;
            case "/":
                if (this.match("/")) {
                    while (this.peek() !== "\n" && !this.isAtEnd()) this.advance();
                } else {
                    this.addToken(TokenType.SLASH);
                }
                break;
            case " ":
            case "\r":
            case "\t":
            case "\n":
                break;
            case '"':
                this.string();
                break;
            default:
                if (this.isDigit(char)) this.number();
                else if (this.isAlpha(char)) this.identifier();
                else throw new LexError(`Unexpected character '${char}'`, this.startLine, this.startColumn);
        }
    }

    private string(): void {
        let value = "";
        while (!this.isAtEnd() && this.peek() !== '"') {
            const line = this.line;
            const column = this.column;
            const char = this.advance();
            if (char !== "\\") {
                value += char;
                continue;
            }
            if (this.isAtEnd()) break;
            const code = this.advance();
            const escaped = this.escapes.get(code);
            if (escaped === undefined) {
                throw new LexError(`Unknown escape '\\${code}'`, line, column);
            }
            value += escaped;
        }
        if (this.isAtEnd()) {
            throw new LexError("Unterminated string", this.startLine, this.startColumn);
        }
        this.advance();
        this.addToken(TokenType.STRING, value);
    }

    private number(): void {
        while (this.isDigit(this.peek())) this.advance();
        if (this.peek() === "." && this.isDigit(this.peekNext())) {
            this.advance();
            while (this.isDigit(this.peek())) this.advance();
        }
        this.addToken(TokenType.NUMBER, Number(this.source.substring(this.start, this.current)));
    }

    private identifier(): void {
        while (this.isAlpha(this.peek()) || this.isDigit(this.peek())) this.advance();
        const text = this.source.substring(this.start, this.current);
        this.addToken(this.keywords.get(text) ?? TokenType.IDENTIFIER);
    }

    private addToken(type: TokenType, literal: string | number | null = null): void {
        const lexeme = this.source.substring(this.start, this.current);
        this.tokens.push({ type, lexeme, literal, line: this.startLine, column: this.startColumn });
    }

    private advance(): string {
        const char = this.source.charAt(this.current++);
        if (char === "\n") {
            this.line++;
            this.column = 1;
        } else {
            this.column++;
        }
        return char;
    }

    private match(expected: string): boolean {
        if (this.peek() !== expected) return false;
        this.advance();
        return true;
    }

    private peek(): string { return this.source.charAt(this.current); }
    private peekNext(): string { return this.source.charAt(this.current + 1); }
    private isAtEnd(): boolean { return this.current >= this.source.length; }
    private isDigit(c: string): boolean { return c >= "0" && c <= "9"; }
    private isAlpha(c: string): boolean { return /^[A-Za-z_]$/.test(c); }
}
