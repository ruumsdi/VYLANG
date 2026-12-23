import { StringPart } from "../lexer/Token";

export type Expr =
    | { kind: "value"; value: number | boolean | null }
    | { kind: "text"; parts: StringPart[]; line: number }
    | { kind: "name"; name: string; line: number }
    | { kind: "unary"; operator: string; right: Expr; line: number }
    | { kind: "binary"; operator: string; left: Expr; right: Expr; line: number }
    | { kind: "call"; name: string; args: Expr[]; line: number };

export type Stmt =
    | { kind: "bind"; name: string; value: Expr; line: number }
    | { kind: "change"; name: string; value: Expr; line: number }
    | { kind: "print"; value: Expr }
    | { kind: "when"; branches: { test: Expr; body: Stmt[] }[]; otherwise: Stmt[]; line: number }
    | { kind: "repeat"; count: Expr; body: Stmt[]; line: number }
    | { kind: "keep"; test: Expr; body: Stmt[]; line: number }
    | { kind: "chance"; percent: Expr; body: Stmt[]; otherwise: Stmt[]; line: number }
    | { kind: "swap"; first: string; second: string; line: number }
    | { kind: "recipe"; name: string; params: string[]; body: Stmt[]; line: number }
    | { kind: "give"; value: Expr }
    | { kind: "call"; call: Expr };
