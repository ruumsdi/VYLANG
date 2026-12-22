export class LexError extends Error {
    constructor(message: string, public line: number, public column: number) {
        super(`${message} at line ${line}, column ${column}`);
        this.name = "LexError";
    }
}
