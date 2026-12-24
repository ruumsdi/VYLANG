export interface Position {
    line: number;
    column: number;
    source: string; // the text of that line, so errors can show it
}

export type Stage = "Lexical" | "Syntax" | "Runtime";

export class VyError extends Error {
    constructor(public stage: Stage, public type: string, message: string, public at: Position) {
        super(message);
        this.name = "VyError";
    }

    format(): string {
        const { line, column, source } = this.at;
        // keep tabs so the caret lines up
        const pad = source.slice(0, column - 1).replace(/[^\t]/g, " ");
        return `VYLANG ${this.stage} Error\n\nType: ${this.type}\nLocation: line ${line}, column ${column}\n\n${this.message}\n\n  ${source}\n  ${pad}^`;
    }
}

export function describe(error: unknown): string {
    if (error instanceof VyError) return error.format();
    return error instanceof Error ? error.message : String(error);
}
