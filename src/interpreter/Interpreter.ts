import type { Expr, Stmt } from "../parser/Ast";

export type Value = number | string | boolean;

export class RuntimeError extends Error {
    constructor(message: string, line: number) {
        super(`${message} at line ${line}`);
        this.name = "RuntimeError";
    }
}

export class Interpreter {
    private variables = new Map<string, Value>();

    constructor(private write: (text: string) => void = console.log) {}

    run(statements: Stmt[]): void {
        for (const stmt of statements) {
            switch (stmt.kind) {
                case "let":
                    this.variables.set(stmt.name, this.evaluate(stmt.value, stmt.line));
                    break;
                case "print":
                    this.write(String(this.evaluate(stmt.value, stmt.line)));
                    break;
                case "if": {
                    const condition = this.evaluate(stmt.condition, stmt.line);
                    if (typeof condition !== "boolean") {
                        throw new RuntimeError("'if' needs a comparison", stmt.line);
                    }
                    this.run(condition ? stmt.then : stmt.otherwise);
                    break;
                }
            }
        }
    }

    private evaluate(expr: Expr, line: number): Value {
        switch (expr.kind) {
            case "number":
            case "string":
                return expr.value;
            case "variable": {
                const value = this.variables.get(expr.name);
                if (value === undefined) {
                    throw new RuntimeError(`Unknown variable '${expr.name}'`, line);
                }
                return value;
            }
            case "unary": {
                const right = this.evaluate(expr.right, line);
                if (typeof right !== "number") {
                    throw new RuntimeError("'-' needs a number", line);
                }
                return -right;
            }
            case "binary": {
                const left = this.evaluate(expr.left, line);
                const right = this.evaluate(expr.right, line);
                if (expr.operator === "==") return left === right;
                if (expr.operator === "!=") return left !== right;
                if (expr.operator === "+" && typeof left === "string" && typeof right === "string") {
                    return left + right;
                }
                if (typeof left !== "number" || typeof right !== "number") {
                    const needs = expr.operator === "+" ? "two numbers or two strings" : "two numbers";
                    throw new RuntimeError(`'${expr.operator}' needs ${needs}`, line);
                }
                if (expr.operator === "<") return left < right;
                if (expr.operator === "<=") return left <= right;
                if (expr.operator === ">") return left > right;
                if (expr.operator === ">=") return left >= right;
                if (expr.operator === "+") return left + right;
                if (expr.operator === "-") return left - right;
                if (expr.operator === "*") return left * right;
                if (right === 0) throw new RuntimeError("Cannot divide by zero", line);
                return left / right;
            }
        }
    }
}
