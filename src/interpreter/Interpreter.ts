import { Position, VyError } from "../lexer/LexError";
import { lex } from "../lexer/Lexer";
import { Expr, Stmt } from "../parser/Ast";
import { parse, parseExpression } from "../parser/Parser";
import { BUILTINS, show, typeName, Value } from "./builtins";

const MAX_DEPTH = 500;

const fail = (type: string, message: string, at: Position): never => {
    throw new VyError("Runtime", type, message, at);
};

export class Scope {
    private values = new Map<string, Value>();
    constructor(private parent?: Scope) {}

    bind(name: string, value: Value, at: Position) {
        if (this.values.has(name)) fail("Duplicate Variable", `'${name}' is already bound. Use: change ${name} to ...`, at);
        this.values.set(name, value);
    }

    private owner(name: string, at: Position): Scope {
        if (this.values.has(name)) return this;
        if (this.parent) return this.parent.owner(name, at);
        return fail("Undefined Variable", `'${name}' has not been bound`, at);
    }

    get(name: string, at: Position): Value {
        return this.owner(name, at).values.get(name)!;
    }

    set(name: string, value: Value, at: Position) {
        const owner = this.owner(name, at);
        // the outermost scope holds the built-ins
        if (!owner.parent) fail("Invalid Assignment", `'${name}' is built in and can't be changed`, at);
        owner.values.set(name, value);
    }
}

class Give {
    constructor(public value: Value) {}
}

// One Interpreter is one program's state. The REPL keeps the same one between lines.
export class Interpreter {
    private globals: Scope;
    private depth = 0;

    constructor(private print: (text: string) => void = console.log, private random = Math.random) {
        const builtins = new Scope();
        const nowhere = { line: 0, column: 0, source: "" };
        for (const [name, builtin] of Object.entries(BUILTINS)) builtins.bind(name, builtin, nowhere);
        // user code gets its own scope, so it can reuse a built-in's name
        this.globals = new Scope(builtins);
    }

    run(program: Stmt[]) {
        this.depth = 0;
        this.execute(program, this.globals);
    }

    // For the REPL: runs statements, or returns the value of a lone expression
    feed(source: string): string | undefined {
        const tokens = lex(source);
        let program: Stmt[];
        try {
            program = parse(tokens);
        } catch (statementError) {
            let expression: Expr;
            try {
                expression = parseExpression(tokens);
            } catch {
                throw statementError;
            }
            this.depth = 0;
            return show(this.evaluate(expression, this.globals));
        }
        // a call on its own also shows what it gives back
        const [first] = program;
        if (program.length === 1 && first.kind === "call") {
            this.depth = 0;
            const value = this.evaluate(first.call, this.globals);
            return value === null ? undefined : show(value);
        }
        this.run(program);
        return undefined;
    }

    private number(value: Value, at: Position): number {
        return typeof value === "number" ? value : fail("Invalid Operation", `Expected a number, got ${typeName(value)}`, at);
    }

    private truth(value: Value, at: Position): boolean {
        return typeof value === "boolean" ? value : fail("Invalid Operation", `Expected yes or no, got ${typeName(value)}`, at);
    }

    private evaluate(expr: Expr, scope: Scope): Value {
        switch (expr.kind) {
            case "value": return expr.value;
            case "text":
                return expr.parts.map(p => (typeof p === "string" ? p : show(scope.get(p.name, p.at)))).join("");
            case "name": return scope.get(expr.name, expr.at);
            case "unary": {
                const right = this.evaluate(expr.right, scope);
                return expr.operator === "not" ? !this.truth(right, expr.at) : -this.number(right, expr.at);
            }
            case "call": return this.call(expr, scope);
            case "binary": {
                const { operator, at } = expr;
                const left = this.evaluate(expr.left, scope);
                if (operator === "and") return this.truth(left, at) && this.truth(this.evaluate(expr.right, scope), at);
                if (operator === "or") return this.truth(left, at) || this.truth(this.evaluate(expr.right, scope), at);
                const right = this.evaluate(expr.right, scope);
                if (operator === "==") return left === right;
                if (operator === "!=") return left !== right;
                if (operator === "+" && typeof left === "string" && typeof right === "string") return left + right;
                if (typeof left !== "number" || typeof right !== "number") {
                    return fail("Invalid Operation", `Can't use '${operator}' on ${typeName(left)} and ${typeName(right)}`, at);
                }
                if ((operator === "/" || operator === "%") && right === 0) fail("Division By Zero", "You can't divide by zero", at);
                const result = this.arithmetic(operator, left, right);
                if (typeof result === "number" && !Number.isFinite(result)) fail("Invalid Operation", "That number is too big", at);
                return result;
            }
        }
    }

    private arithmetic(operator: string, a: number, b: number): number | boolean {
        switch (operator) {
            case "+": return a + b;
            case "-": return a - b;
            case "*": return a * b;
            case "/": return a / b;
            case "%": return a % b;
            case "<": return a < b;
            case "<=": return a <= b;
            case ">": return a > b;
            default: return a >= b;
        }
    }

    private call(expr: Extract<Expr, { kind: "call" }>, scope: Scope): Value {
        const { name, args, at } = expr;
        const target = scope.get(name, at);
        if (typeof target !== "object" || target === null) return fail("Invalid Operation", `'${name}' is not a recipe`, at);

        const wanted = target.kind === "builtin" ? 1 : target.params.length;
        if (args.length !== wanted) fail("Function Argument", `'${name}' needs ${wanted} value(s), got ${args.length}`, at);
        const values = args.map(arg => this.evaluate(arg, scope));

        if (target.kind === "builtin") {
            return target.run(values[0], message => fail("Function Argument", `${name}: ${message}`, at));
        }

        if (this.depth >= MAX_DEPTH) fail("Recursion Limit", "Too many recipes inside each other", at);
        const inner = new Scope(target.scope);
        values.forEach((value, i) => inner.bind(target.params[i], value, at));
        this.depth++;
        try {
            this.execute(target.body, inner);
            return null;
        } catch (signal) {
            if (signal instanceof Give) return signal.value;
            // the JavaScript stack can run out before MAX_DEPTH does
            if (signal instanceof RangeError) return fail("Recursion Limit", "Too many recipes inside each other", at);
            throw signal;
        } finally {
            this.depth--;
        }
    }

    // Every { } block gets its own scope
    private block(body: Stmt[], scope: Scope) {
        this.execute(body, new Scope(scope));
    }

    private execute(body: Stmt[], scope: Scope) {
        for (const stmt of body) {
            switch (stmt.kind) {
                case "bind": scope.bind(stmt.name, this.evaluate(stmt.value, scope), stmt.at); break;
                case "change": scope.set(stmt.name, this.evaluate(stmt.value, scope), stmt.at); break;
                case "print": this.print(show(this.evaluate(stmt.value, scope))); break;
                case "when": {
                    const hit = stmt.branches.find(b => this.truth(this.evaluate(b.test, scope), b.test.at));
                    this.block(hit ? hit.body : stmt.otherwise, scope);
                    break;
                }
                case "repeat": {
                    const count = this.number(this.evaluate(stmt.count, scope), stmt.count.at);
                    if (!Number.isInteger(count) || count < 0) {
                        fail("Invalid Operation", `repeat needs a whole number, 0 or more, got ${count}`, stmt.count.at);
                    }
                    for (let i = 0; i < count; i++) this.block(stmt.body, scope);
                    break;
                }
                case "keep":
                    while (this.truth(this.evaluate(stmt.test, scope), stmt.test.at)) this.block(stmt.body, scope);
                    break;
                case "chance": {
                    const percent = this.number(this.evaluate(stmt.percent, scope), stmt.percent.at);
                    if (percent < 0 || percent > 100) fail("Invalid Operation", `chance needs 0 to 100, got ${percent}`, stmt.percent.at);
                    this.block(this.random() * 100 < percent ? stmt.body : stmt.otherwise, scope);
                    break;
                }
                case "swap": {
                    const first = scope.get(stmt.first, stmt.at);
                    scope.set(stmt.first, scope.get(stmt.second, stmt.at), stmt.at);
                    scope.set(stmt.second, first, stmt.at);
                    break;
                }
                case "recipe":
                    scope.bind(stmt.name, { kind: "recipe", params: stmt.params, body: stmt.body, scope }, stmt.at);
                    break;
                case "give": throw new Give(this.evaluate(stmt.value, scope));
                case "call": this.evaluate(stmt.call, scope); break;
            }
        }
    }
}

export function interpret(program: Stmt[], print?: (text: string) => void, random?: () => number) {
    new Interpreter(print, random).run(program);
}
