export enum TokenType {
    IDENTIFIER, NUMBER, STRING,
    LET, FN, PRINT, IF, ELSE,
    PLUS, MINUS, STAR, SLASH,
    EQUALS, EQUALS_EQUALS, BANG, BANG_EQUALS,
    LESS, LESS_EQUALS, GREATER, GREATER_EQUALS,
    LEFT_PAREN, RIGHT_PAREN, LEFT_BRACE, RIGHT_BRACE, COMMA, DOT,
    EOF
}

export interface Token {
    type: TokenType;
    lexeme: string;
    literal: string | number | null;
    line: number;
    column: number;
}
