import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { AppError, TooManyRequestsError, type FieldErrors } from "@/core/errors";
import { Logger } from "@/core/logger";

/** Corpo padrão de erro: o front lê `code`, mostra `message` e pinta `fields`. */
function errorBody(code: string, message: string, fields?: FieldErrors) {
    return {
        data: null,
        error: {
            code,
            message,
            fields,
        },
    };
}

/** O erro de cada campo do corpo (`fields`), que o front pinta de vermelho. */
function fieldsOf(err: FastifyError): FieldErrors {
    const fields: FieldErrors = {};

    for (const issue of err.validation ?? []) {
        const key = issue.instancePath.replace(/^\//, "").replace(/\//g, ".");

        if (!(key in fields)) {
            fields[key] = issue.message ?? "valor inválido";
        }
    }

    return fields;
}

function validationReply(err: FastifyError, reply: FastifyReply) {
    const isBody = err.validationContext === "body";

    if (isBody) {
        return reply.code(400).send(errorBody("validation_error", "Confira os campos em vermelho.", fieldsOf(err)));
    }

    return reply.code(400).send(errorBody("validation_error", err.message));
}

/** Erro 4xx do próprio Fastify (corpo grande, tipo não aceito): mantém o status. */
function isClientError(err: FastifyError): boolean {
    return err.statusCode !== undefined && err.statusCode >= 400 && err.statusCode < 500;
}

/** O único lugar que traduz erro em resposta: AppError, validação, erro do Fastify e o resto como 500 genérico. */
export function apiErrorHandler(err: FastifyError, req: FastifyRequest, reply: FastifyReply) {
    if (err instanceof AppError) {
        return reply.code(err.status).send(errorBody(err.code, err.message, err.fields));
    }

    if (err.validation) {
        return validationReply(err, reply);
    }

    if (isClientError(err)) {
        return reply.code(err.statusCode ?? 400).send(errorBody("request_error", err.message));
    }

    Logger.error(`[http] ${req.method} ${req.url} falhou:`, err);

    return reply.code(500).send(errorBody("server_error", "Erro interno."));
}

export function notFoundHandler(_req: FastifyRequest, reply: FastifyReply) {
    return reply.code(404).send(errorBody("not_found", "Endereço não encontrado."));
}

/** O plugin lança o que este builder devolve: cai no tratador e sai no corpo padrão. */
export function rateLimitError() {
    return new TooManyRequestsError();
}
