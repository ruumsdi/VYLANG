export type Expr =
    | { kind: "number"; value: number }
    | { kind: "string"; value: string }
    | { kind: "variable"; name: string }
    | { kind: "unary"; operator: "-"; right: Expr }
    | { kind: "binary"; operator: string; left: Expr; right: Expr };

export type Stmt =
    | { kind: "let"; name: string; value: Expr; line: number }
    | { kind: "print"; value: Expr; line: number }
    | { kind: "if"; condition: Expr; then: Stmt[]; otherwise: Stmt[]; line: number };
