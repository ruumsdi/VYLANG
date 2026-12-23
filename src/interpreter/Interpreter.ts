import { VyError } from "../lexer/LexError";
import { Expr, Stmt } from "../parser/Ast";

type Recipe = { kind: "recipe"; params: string[]; body: Stmt[]; scope: Scope };
type Value = number | string | boolean | null | Recipe;

class Scope {
    private values = new Map<string, Value>();
    constructor(private parent?: Scope) {}

    bind(name: string, value: Value, line: number) {
        if (this.values.has(name)) throw new VyError(`'${name}' is already bound. Use: change ${name} to ...`, line);
        this.values.set(name, value);
    }

    private owner(name: string, line: number): Map<string, Value> {
        if (this.values.has(name)) return this.values;
        if (this.parent) return this.parent.owner(name, line);
        throw new VyError(`'${name}' has not been bound`, line);
    }

    get(name: string, line: number): Value { return this.owner(name, line).get(name)!; }
    set(name: string, value: Value, line: number) { this.owner(name, line).set(name, value); }
}

class Give {
    constructor(public value: Value) {}
}

function show(value: Value): string {
    if (value === true) return "yes";
    if (value === false) return "no";
    if (value === null) return "nothing";
    if (typeof value === "object") return "<recipe>";
    return String(value);
}

export function interpret(program: Stmt[], print: (text: string) => void = console.log, random = Math.random) {
    let depth = 0;

    function number(value: Value, line: number): number {
        if (typeof value !== "number") throw new VyError(`Expected a number, got ${show(value)}`, line);
        return value;
    }

    function truth(value: Value, line: number): boolean {
        if (typeof value !== "boolean") throw new VyError(`Expected yes or no, got ${show(value)}`, line);
        return value;
    }

    function evaluate(expr: Expr, scope: Scope): Value {
        switch (expr.kind) {
            case "value": return expr.value;
            case "text":
                return expr.parts.map(p => (typeof p === "string" ? p : show(scope.get(p.name, expr.line)))).join("");
            case "name": return scope.get(expr.name, expr.line);
            case "unary": {
                const right = evaluate(expr.right, scope);
                return expr.operator === "not" ? !truth(right, expr.line) : -number(right, expr.line);
            }
            case "call": {
                const recipe = scope.get(expr.name, expr.line);
                if (typeof recipe !== "object" || recipe === null) throw new VyError(`'${expr.name}' is not a recipe`, expr.line);
                if (expr.args.length !== recipe.params.length) {
                    throw new VyError(`'${expr.name}' needs ${recipe.params.length} value(s), got ${expr.args.length}`, expr.line);
                }
                const inner = new Scope(recipe.scope);
                expr.args.forEach((arg, i) => inner.bind(recipe.params[i], evaluate(arg, scope), expr.line));
                if (++depth > 500) throw new VyError("Too many recipes inside each other", expr.line);
                try {
                    run(recipe.body, inner);
                    return null;
                } catch (signal) {
                    if (signal instanceof Give) return signal.value;
                    throw signal;
                } finally {
                    depth--;
                }
            }
            case "binary": {
                const { operator, line } = expr;
                const left = evaluate(expr.left, scope);
                if (operator === "and") return truth(left, line) && truth(evaluate(expr.right, scope), line);
                if (operator === "or") return truth(left, line) || truth(evaluate(expr.right, scope), line);
                const right = evaluate(expr.right, scope);
                if (operator === "==") return left === right;
                if (operator === "!=") return left !== right;
                if (operator === "+" && typeof left === "string" && typeof right === "string") return left + right;
                const a = number(left, line);
                const b = number(right, line);
                if ((operator === "/" || operator === "%") && b === 0) throw new VyError("You can't divide by zero", line);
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
        }
    }

    // Every { } block gets its own scope
    const block = (body: Stmt[], scope: Scope) => run(body, new Scope(scope));

    function run(body: Stmt[], scope: Scope) {
        for (const stmt of body) {
            switch (stmt.kind) {
                case "bind": scope.bind(stmt.name, evaluate(stmt.value, scope), stmt.line); break;
                case "change": scope.set(stmt.name, evaluate(stmt.value, scope), stmt.line); break;
                case "print": print(show(evaluate(stmt.value, scope))); break;
                case "when": {
                    const hit = stmt.branches.find(b => truth(evaluate(b.test, scope), stmt.line));
                    block(hit ? hit.body : stmt.otherwise, scope);
                    break;
                }
                case "repeat": {
                    const count = number(evaluate(stmt.count, scope), stmt.line);
                    for (let i = 0; i < count; i++) block(stmt.body, scope);
                    break;
                }
                case "keep":
                    while (truth(evaluate(stmt.test, scope), stmt.line)) block(stmt.body, scope);
                    break;
                case "chance": {
                    const percent = number(evaluate(stmt.percent, scope), stmt.line);
                    block(random() * 100 < percent ? stmt.body : stmt.otherwise, scope);
                    break;
                }
                case "swap": {
                    const first = scope.get(stmt.first, stmt.line);
                    scope.set(stmt.first, scope.get(stmt.second, stmt.line), stmt.line);
                    scope.set(stmt.second, first, stmt.line);
                    break;
                }
                case "recipe":
                    scope.bind(stmt.name, { kind: "recipe", params: stmt.params, body: stmt.body, scope }, stmt.line);
                    break;
                case "give": throw new Give(evaluate(stmt.value, scope));
                case "call": evaluate(stmt.call, scope); break;
            }
        }
    }

    run(program, new Scope());
}
