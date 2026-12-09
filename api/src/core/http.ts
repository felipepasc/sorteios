import type { FastifyReply } from "fastify";

/** Toda resposta de sucesso sai no formato `{ data, error: null }`. */
export function ok<T>(reply: FastifyReply, data: T, status = 200) {
    return reply.code(status).send({
        data,
        error: null,
    });
}

export function created<T>(reply: FastifyReply, data: T) {
    return ok(reply, data, 201);
}

export function noContent(reply: FastifyReply) {
    return reply.code(204).send();
}
