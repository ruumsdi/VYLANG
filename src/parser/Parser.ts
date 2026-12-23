import { Token } from "../lexer/Token";
import { VyError } from "../lexer/LexError";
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
        throw new VyError(`Expected ${wanted}, found '${peek().text}'`, peek().line);
    };
    const expect = (text: string) => { if (!take(text)) fail(`'${text}'`); };
    const name = () => (peek().type === "name" ? next().text : fail("a name"));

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
        const { line } = peek();
        if (take("bind")) {
            const target = name();
            expect("=");
            return { kind: "bind", name: target, value: expression(), line };
        }
        if (take("change")) {
            const target = name();
            expect("to");
            return { kind: "change", name: target, value: expression(), line };
        }
        if (take("n")) {
            expect("(");
            const value = expression();
            expect(")");
            return { kind: "print", value };
        }
        if (take("when")) {
            const branches = [{ test: expression(), body: block() }];
            while (take("orwhen")) branches.push({ test: expression(), body: block() });
            return { kind: "when", branches, otherwise: take("otherwise") ? block() : [], line };
        }
        if (take("repeat")) return { kind: "repeat", count: expression(), body: block(), line };
        if (take("keep")) return { kind: "keep", test: expression(), body: block(), line };
        if (take("chance")) {
            const percent = expression();
            const body = block();
            return { kind: "chance", percent, body, otherwise: take("otherwise") ? block() : [], line };
        }
        if (take("swap")) {
            const first = name();
            expect(",");
            return { kind: "swap", first, second: name(), line };
        }
        if (take("recipe")) {
            const recipe = name();
            const params = list(name);
            insideRecipe++;
            const body = block();
            insideRecipe--;
            return { kind: "recipe", name: recipe, params, body, line };
        }
        if (is("give")) {
            if (!insideRecipe) throw new VyError("'give' only works inside a recipe", line);
            next();
            return { kind: "give", value: expression() };
        }
        if (peek().type === "name" && tokens[position + 1].text === "(") {
            return { kind: "call", call: primary() };
        }
        return fail("a statement");
    }

    function expression(level = 0): Expr {
        if (level === LEVELS.length) return unary();
        let left = expression(level + 1);
        while (peek().type !== "string" && LEVELS[level].includes(peek().text)) {
            const { text: operator, line } = next();
            left = { kind: "binary", operator, left, right: expression(level + 1), line };
        }
        return left;
    }

    function unary(): Expr {
        if (is("-") || is("not")) {
            const { text: operator, line } = next();
            return { kind: "unary", operator, right: unary(), line };
        }
        return primary();
    }

    function primary(): Expr {
        const token = peek();
        const { line } = token;
        if (token.type === "number") return next(), { kind: "value", value: Number(token.text) };
        if (token.type === "string") return next(), { kind: "text", parts: token.parts!, line };
        if (take("yes")) return { kind: "value", value: true };
        if (take("no")) return { kind: "value", value: false };
        if (take("nothing")) return { kind: "value", value: null };
        if (take("(")) {
            const inner = expression();
            expect(")");
            return inner;
        }
        if (token.type === "name") {
            next();
            if (is("(")) return { kind: "call", name: token.text, args: list(() => expression()), line };
            return { kind: "name", name: token.text, line };
        }
        return fail("a value");
    }

    const program: Stmt[] = [];
    while (peek().type !== "end") program.push(statement());
    return program;
}
