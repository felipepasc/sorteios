import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ConflictError } from "@/core/errors";
import { Logger } from "@/core/logger";
import { makeTestApp } from "@test/support/app";

describe("tratador de erros", () => {
    let app: FastifyInstance;

    afterEach(async () => {
        vi.restoreAllMocks();
        await app.close();
    });

    it("responde o status e o code do AppError", async () => {
        app = await makeTestApp((instance) => {
            instance.get("/conflict", async () => {
                throw new ConflictError("room_closed", "A sala já foi sorteada.");
            });
        });

        const response = await app.inject({
            method: "GET",
            url: "/conflict",
        });

        expect(response.statusCode).toBe(409);
        expect(response.json()).toEqual({
            data: null,
            error: {
                code: "room_closed",
                message: "A sala já foi sorteada.",
            },
        });
    });

    it("devolve os campos do corpo inválido em fields", async () => {
        app = await makeTestApp((instance) => {
            instance.post("/people", { schema: { body: z.object({ name: z.string().min(1) }) } }, async () => "ok");
        });

        const response = await app.inject({
            method: "POST",
            url: "/people",
            payload: { name: "" },
        });

        expect(response.statusCode).toBe(400);
        expect(response.json().error.code).toBe("validation_error");
        expect(response.json().error.fields).toHaveProperty("name");
    });

    it("esconde o erro inesperado atrás de 500 genérico", async () => {
        const logged = vi.spyOn(Logger, "error").mockImplementation(() => undefined);
        app = await makeTestApp((instance) => {
            instance.get("/boom", async () => {
                throw new Error("senha do banco: 1234");
            });
        });

        const response = await app.inject({
            method: "GET",
            url: "/boom",
        });

        expect(logged).toHaveBeenCalledOnce();
        expect(response.statusCode).toBe(500);
        expect(response.json()).toEqual({
            data: null,
            error: {
                code: "server_error",
                message: "Erro interno.",
            },
        });
    });

    it("responde 404 no padrão quando o endereço não existe", async () => {
        app = await makeTestApp();

        const response = await app.inject({
            method: "GET",
            url: "/nada",
        });

        expect(response.statusCode).toBe(404);
        expect(response.json().error.code).toBe("not_found");
    });

    it("responde 429 com rate_limited quando passa do limite", async () => {
        app = await makeTestApp((instance) => {
            instance.get("/limited", { config: { rateLimit: { max: 1, timeWindow: 60000 } } }, async () => "ok");
        });

        await app.inject({
            method: "GET",
            url: "/limited",
        });
        const response = await app.inject({
            method: "GET",
            url: "/limited",
        });

        expect(response.statusCode).toBe(429);
        expect(response.json().error.code).toBe("rate_limited");
    });
});
