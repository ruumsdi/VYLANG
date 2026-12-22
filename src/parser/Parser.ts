import { TokenType, type Token } from "../lexer/Token";
import type { Expr, Stmt } from "./Ast";

export class ParseError extends Error {
    constructor(message: string, token: Token) {
        const found = token.type === TokenType.EOF ? "end of file" : `'${token.lexeme}'`;
        super(`${message}, found ${found} at line ${token.line}, column ${token.column}`);
        this.name = "ParseError";
    }
}

export class Parser {
    private current = 0;

    constructor(private tokens: Token[]) {}

    parse(): Stmt[] {
        const statements: Stmt[] = [];
        while (this.peek().type !== TokenType.EOF) {
            statements.push(this.statement());
        }
        return statements;
    }

    private statement(): Stmt {
        const line = this.peek().line;
        if (this.match(TokenType.LET)) {
            const name = this.expect(TokenType.IDENTIFIER, "Expected a variable name");
            this.expect(TokenType.EQUALS, "Expected '='");
            return { kind: "let", name: name.lexeme, value: this.expression(), line };
        }
        if (this.match(TokenType.PRINT)) {
            this.expect(TokenType.LEFT_PAREN, "Expected '('");
            const value = this.expression();
            this.expect(TokenType.RIGHT_PAREN, "Expected ')'");
            return { kind: "print", value, line };
        }
        if (this.match(TokenType.IF)) return this.ifStatement(line);
        throw new ParseError("Expected 'let', 'print' or 'if'", this.peek());
    }

    private ifStatement(line: number): Stmt {
        const condition = this.expression();
        const then = this.block();
        let otherwise: Stmt[] = [];
        if (this.match(TokenType.ELSE)) {
            const nextLine = this.peek().line;
            otherwise = this.match(TokenType.IF) ? [this.ifStatement(nextLine)] : this.block();
        }
        return { kind: "if", condition, then, otherwise, line };
    }

    private block(): Stmt[] {
        this.expect(TokenType.LEFT_BRACE, "Expected '{'");
        const statements: Stmt[] = [];
        while (this.peek().type !== TokenType.RIGHT_BRACE && this.peek().type !== TokenType.EOF) {
            statements.push(this.statement());
        }
        this.expect(TokenType.RIGHT_BRACE, "Expected '}'");
        return statements;
    }

    // Lowest precedence: comparisons
    private expression(): Expr {
        let left = this.sum();
        let operator: Token | undefined;
        while ((operator = this.match(
            TokenType.EQUALS_EQUALS, TokenType.BANG_EQUALS,
            TokenType.LESS, TokenType.LESS_EQUALS,
            TokenType.GREATER, TokenType.GREATER_EQUALS,
        ))) {
            left = { kind: "binary", operator: operator.lexeme, left, right: this.sum() };
        }
        return left;
    }

    // Binds tighter: + and -
    private sum(): Expr {
        let left = this.term();
        let operator: Token | undefined;
        while ((operator = this.match(TokenType.PLUS, TokenType.MINUS))) {
            left = { kind: "binary", operator: operator.lexeme, left, right: this.term() };
        }
        return left;
    }

    // Tighter still: * and /
    private term(): Expr {
        let left = this.unary();
        let operator: Token | undefined;
        while ((operator = this.match(TokenType.STAR, TokenType.SLASH))) {
            left = { kind: "binary", operator: operator.lexeme, left, right: this.unary() };
        }
        return left;
    }

    private unary(): Expr {
        if (this.match(TokenType.MINUS)) {
            return { kind: "unary", operator: "-", right: this.unary() };
        }
        return this.primary();
    }

    private primary(): Expr {
        const token = this.peek();
        if (this.match(TokenType.NUMBER)) return { kind: "number", value: Number(token.literal) };
        if (this.match(TokenType.STRING)) return { kind: "string", value: String(token.literal) };
        if (this.match(TokenType.IDENTIFIER)) return { kind: "variable", name: token.lexeme };
        if (this.match(TokenType.LEFT_PAREN)) {
            const inner = this.expression();
            this.expect(TokenType.RIGHT_PAREN, "Expected ')'");
            return inner;
        }
        throw new ParseError("Expected a value", token);
    }

    private peek(): Token {
        // The lexer always ends the list with EOF, and we never move past it.
        return this.tokens[this.current]!;
    }

    private match(...types: TokenType[]): Token | undefined {
        const token = this.peek();
        if (!types.includes(token.type)) return undefined;
        this.current++;
        return token;
    }

    private expect(type: TokenType, message: string): Token {
        const token = this.match(type);
        if (!token) throw new ParseError(message, this.peek());
        return token;
    }
}
