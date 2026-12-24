import { Position } from "../lexer/LexError";
import { StringPart } from "../lexer/Token";

export type Expr =
    | { kind: "value"; value: number | boolean | null; at: Position }
    | { kind: "text"; parts: StringPart[]; at: Position }
    | { kind: "name"; name: string; at: Position }
    | { kind: "unary"; operator: string; right: Expr; at: Position }
    | { kind: "binary"; operator: string; left: Expr; right: Expr; at: Position }
    | { kind: "call"; name: string; args: Expr[]; at: Position };

export type Stmt =
    | { kind: "bind"; name: string; value: Expr; at: Position }
    | { kind: "change"; name: string; value: Expr; at: Position }
    | { kind: "print"; value: Expr; at: Position }
    | { kind: "when"; branches: { test: Expr; body: Stmt[] }[]; otherwise: Stmt[]; at: Position }
    | { kind: "repeat"; count: Expr; body: Stmt[]; at: Position }
    | { kind: "keep"; test: Expr; body: Stmt[]; at: Position }
    | { kind: "chance"; percent: Expr; body: Stmt[]; otherwise: Stmt[]; at: Position }
    | { kind: "swap"; first: string; second: string; at: Position }
    | { kind: "recipe"; name: string; params: string[]; body: Stmt[]; at: Position }
    | { kind: "give"; value: Expr; at: Position }
    | { kind: "call"; call: Expr; at: Position };
