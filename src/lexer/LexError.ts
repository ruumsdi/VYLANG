export class VyError extends Error {
    constructor(message: string, public line: number) {
        super(`Line ${line}: ${message}`);
        this.name = "VyError";
    }
}
