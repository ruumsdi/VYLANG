import { Stmt } from "../parser/Ast";
import type { Scope } from "./Interpreter";

export type Recipe = { kind: "recipe"; params: string[]; body: Stmt[]; scope: Scope };
export type Builtin = { kind: "builtin"; run: (value: Value, fail: (message: string) => never) => Value };
export type Value = number | string | boolean | null | Recipe | Builtin;

export function show(value: Value): string {
    if (value === true) return "yes";
    if (value === false) return "no";
    if (value === null) return "nothing";
    if (typeof value === "object") return "<recipe>";
    return String(value);
}

export function typeName(value: Value): string {
    if (value === null) return "nothing";
    if (typeof value === "object") return "recipe";
    return typeof value === "string" ? "text" : typeof value;
}

const math = (operation: (n: number) => number): Builtin => ({
    kind: "builtin",
    run: (value, fail) => (typeof value === "number" ? operation(value) : fail(`Expected a number, got ${typeName(value)}`)),
});

export const BUILTINS: Record<string, Builtin> = {
    type: { kind: "builtin", run: typeName },
    str: { kind: "builtin", run: show },
    num: {
        kind: "builtin",
        run: (value, fail) => {
            if (typeof value === "number") return value;
            if (typeof value === "string" && /^\s*-?\d+(\.\d+)?\s*$/.test(value) && Number.isFinite(Number(value))) {
                return Number(value);
            }
            return fail(`Can't turn ${typeof value === "string" ? `"${value}"` : typeName(value)} into a number`);
        },
    },
    floor: math(Math.floor),
    ceil: math(Math.ceil),
    abs: math(Math.abs),
    round: math(Math.round),
};
