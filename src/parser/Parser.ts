import { Token } from "../lexer/Token";
import { Position, VyError } from "../lexer/LexError";
import { Expr, Stmt } from "./Ast";

// Lowest priority first
const LEVELS = [["or"], ["and"], ["==", "!="], ["<", "<=", ">", ">="], ["+", "-"], ["*", "/", "%"]];

export function parse(tokens: Token[]): Stmt[] {
    let position = 0;
    let insideRecipe = 0;

    const peek = () => tokens[position];
    const next = () => tokens[position++];
    const is = (text: string) => peek().type !== "string" && peek().text === text;
    const take = (text: string) => (is(text) ? (position++, true) : false);
    const fail = (wanted: string): never => {
        const found = peek().type === "end" ? "the end of the file" : `'${peek().text}'`;
        throw new VyError("Syntax", peek().type === "end" ? "Unfinished Code" : "Unexpected Token", `Expected ${wanted}, found ${found}`, peek().at);
    };
    const expect = (text: string) => { if (!take(text)) fail(`'${text}'`); };
    const name = () => (peek().type === "name" ? next().text : fail("a name"));

    const syntax = (message: string, at: Position) => new VyError("Syntax", "Invalid Code", message, at);

    function list<T>(item: () => T): T[] {
        expect("(");
        const items: T[] = [];
        if (take(")")) return items;
        do items.push(item()); while (take(","));
        expect(")");
        return items;
    }

    function block(): Stmt[] {
        expect("{");
        const body: Stmt[] = [];
        while (!is("}") && peek().type !== "end") body.push(statement());
        expect("}");
        return body;
    }

    function statement(): Stmt {
        const { at } = peek();
        if (take("bind")) {
            const target = name();
            expect("=");
            return { kind: "bind", name: target, value: expression(), at };
        }
        if (take("change")) {
            const target = name();
            expect("to");
            return { kind: "change", name: target, value: expression(), at };
        }
        if (take("n")) {
            expect("(");
            const value = expression();
            expect(")");
            return { kind: "print", value, at };
        }
        if (take("when")) {
            const branches = [{ test: expression(), body: block() }];
            while (take("orwhen")) branches.push({ test: expression(), body: block() });
            return { kind: "when", branches, otherwise: take("otherwise") ? block() : [], at };
        }
        if (take("repeat")) return { kind: "repeat", count: expression(), body: block(), at };
        if (take("keep")) return { kind: "keep", test: expression(), body: block(), at };
        if (take("chance")) {
            const percent = expression();
            const body = block();
            return { kind: "chance", percent, body, otherwise: take("otherwise") ? block() : [], at };
        }
        if (take("swap")) {
            const first = name();
            expect(",");
            return { kind: "swap", first, second: name(), at };
        }
        if (take("recipe")) {
            const recipe = name();
            const params = list(name);
            const repeated = params.find((param, i) => params.indexOf(param) !== i);
            if (repeated) throw syntax(`Recipe '${recipe}' lists '${repeated}' twice`, at);
            insideRecipe++;
            const body = block();
            insideRecipe--;
            return { kind: "recipe", name: recipe, params, body, at };
        }
        if (is("give")) {
            if (!insideRecipe) throw syntax("'give' only works inside a recipe", at);
            next();
            return { kind: "give", value: expression(), at };
        }
        if (peek().type === "name") {
            const following = tokens[position + 1];
            if (following.text === "(") return { kind: "call", call: primary(), at };
            if (["+=", "-=", "*=", "/="].includes(following.text)) {
                const target = next().text;
                const symbol = next();
                const left: Expr = { kind: "name", name: target, at };
                const value: Expr = { kind: "binary", operator: symbol.text[0], left, right: expression(), at: symbol.at };
                return { kind: "change", name: target, value, at };
            }
        }
        return fail("a statement");
    }

    function expression(level = 0): Expr {
        if (level === LEVELS.length) return unary();
        let left = expression(level + 1);
        while (peek().type !== "string" && LEVELS[level].includes(peek().text)) {
            const { text: operator, at } = next();
            left = { kind: "binary", operator, left, right: expression(level + 1), at };
        }
        return left;
    }

    function unary(): Expr {
        if (is("-") || is("not")) {
            const { text: operator, at } = next();
            return { kind: "unary", operator, right: unary(), at };
        }
        return primary();
    }

    function primary(): Expr {
        const token = peek();
        const { at } = token;
        if (token.type === "number") return next(), { kind: "value", value: Number(token.text), at };
        if (token.type === "string") return next(), { kind: "text", parts: token.parts!, at };
        if (take("yes")) return { kind: "value", value: true, at };
        if (take("no")) return { kind: "value", value: false, at };
        if (take("nothing")) return { kind: "value", value: null, at };
        if (take("(")) {
            const inner = expression();
            expect(")");
            return inner;
        }
        if (token.type === "name") {
            next();
            if (is("(")) return { kind: "call", name: token.text, args: list(() => expression()), at };
            return { kind: "name", name: token.text, at };
        }
        return fail("a value");
    }

    const program: Stmt[] = [];
    try {
        while (peek().type !== "end") program.push(statement());
    } catch (error) {
        // absurdly deep nesting overflows the JavaScript stack
        if (error instanceof RangeError) throw syntax("This code is nested too deeply", tokens[Math.min(position, tokens.length - 1)].at);
        throw error;
    }
    return program;
}

// Used by the REPL so that typing "1 + 2" shows 3
export function parseExpression(tokens: Token[]): Expr {
    const at = tokens[0].at;
    // parse it as n( ... ) and take the expression back out
    const open: Token[] = [{ type: "keyword", text: "n", at }, { type: "symbol", text: "(", at }];
    const end = tokens[tokens.length - 1];
    const [statement, extra] = parse([...open, ...tokens.slice(0, -1), { type: "symbol", text: ")", at: end.at }, end]);
    if (statement.kind !== "print" || extra) throw new VyError("Syntax", "Unexpected Token", "Expected one value", at);
    return statement.value;
}
