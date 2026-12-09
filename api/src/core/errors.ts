export type FieldErrors = Record<string, string>;

/** Erro que a pessoa vê: o tratador global responde com o status e a mensagem dele. */
export class AppError extends Error {
    constructor(
        readonly code: string,
        message: string,
        readonly status: number,
        readonly fields?: FieldErrors,
    ) {
        super(message);
    }
}

export class InvalidInputError extends AppError {
    constructor(code: string, fields: FieldErrors, message = "Confira os campos em vermelho.") {
        super(code, message, 400, fields);
    }
}

export class UnauthorizedError extends AppError {
    constructor() {
        super("unauthorized", "Entre na sua conta para continuar.", 401);
    }
}

export class ForbiddenError extends AppError {
    constructor(code: string, message: string) {
        super(code, message, 403);
    }
}

export class NotFoundError extends AppError {
    constructor(code: string, message: string) {
        super(code, message, 404);
    }
}

export class ConflictError extends AppError {
    constructor(code: string, message: string) {
        super(code, message, 409);
    }
}

export class TooManyRequestsError extends AppError {
    constructor() {
        super("rate_limited", "Muitas tentativas. Espere um pouco e tente de novo.", 429);
    }
}

export class ForbiddenOriginError extends ForbiddenError {
    constructor() {
        super("forbidden_origin", "Essa chamada veio de outro site e foi recusada.");
    }
}
