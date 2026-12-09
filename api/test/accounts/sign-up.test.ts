import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { credentialsWith, signUp } from "@test/support/accounts";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";

describe("cadastro e entrada com senha", () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        await resetDatabase();
        useFakeMail();
        app = await makeTestApp();
    });

    afterEach(async () => {
        await app.close();
    });

    it("cria a conta e já entra", async () => {
        const response = await signUp(app);

        const sessionCookie = response.cookies.find((cookie) => cookie.name === "sorteios.session_token");

        expect(response.statusCode).toBe(200);
        expect(sessionCookie).toBeDefined();
    });

    it("não devolve o token de sessão no corpo do cadastro", async () => {
        const response = await signUp(app);

        expect(response.json()).not.toHaveProperty("token");
        expect(response.json().user.email).toBe("ana@example.com");
    });

    it("não devolve o token de sessão no corpo da entrada", async () => {
        await signUp(app);

        const response = await app.inject({
            method: "POST",
            url: "/api/auth/sign-in/email",
            payload: {
                email: "ana@example.com",
                password: "senha-forte-123",
            },
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).not.toHaveProperty("token");
    });

    it("recusa senha com menos de 8 caracteres", async () => {
        const response = await signUp(app, credentialsWith({ password: "curta12" }));

        expect(response.statusCode).toBe(400);
        expect(response.json().code).toBe("PASSWORD_TOO_SHORT");
    });

    it("recusa e-mail já cadastrado", async () => {
        await signUp(app);

        const response = await signUp(app);

        expect(response.statusCode).toBe(422);
        expect(response.json().code).toBe("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL");
    });

    it("dá a mesma resposta para e-mail ou senha errados", async () => {
        await signUp(app);

        const wrongPassword = await app.inject({
            method: "POST",
            url: "/api/auth/sign-in/email",
            payload: {
                email: "ana@example.com",
                password: "senha-errada-123",
            },
        });
        const unknownEmail = await app.inject({
            method: "POST",
            url: "/api/auth/sign-in/email",
            payload: {
                email: "ninguem@example.com",
                password: "senha-forte-123",
            },
        });

        expect(wrongPassword.statusCode).toBe(401);
        expect(unknownEmail.statusCode).toBe(401);
        expect(wrongPassword.json().code).toBe(unknownEmail.json().code);
    });

    it("responde 429 depois de 5 entradas por minuto do mesmo IP", async () => {
        const attempt = () =>
            app.inject({
                method: "POST",
                url: "/api/auth/sign-in/email",
                headers: { "x-forwarded-for": "203.0.113.7" },
                payload: {
                    email: "ana@example.com",
                    password: "senha-errada-123",
                },
            });

        for (let i = 0; i < 5; i++) {
            await attempt();
        }

        const blocked = await attempt();

        expect(blocked.statusCode).toBe(429);
    });
});
