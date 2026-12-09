import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { requireUser } from "@/modules/accounts/plugins/authenticate";
import { SITE_ORIGIN, cookieHeaderOf, credentialsWith, signedUpCookie } from "@test/support/accounts";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";

describe("authenticate", () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        await resetDatabase();
        useFakeMail();
        app = await makeTestApp((instance) => {
            instance.get("/api/whoami", async (req) => requireUser(req));
        });
    });

    afterEach(async () => {
        await app.close();
    });

    it("aceita o JWT do cookie", async () => {
        const sessionCookie = await signedUpCookie(app);
        const jwt = await app.inject({
            method: "GET",
            url: "/api/auth-jwt",
            headers: { cookie: sessionCookie },
        });

        const response = await app.inject({
            method: "GET",
            url: "/api/whoami",
            headers: { cookie: cookieHeaderOf(jwt) },
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toMatchObject({
            email: credentialsWith().email,
            name: credentialsWith().name,
        });
    });

    it("aceita o cookie de sessão quando ainda não há JWT", async () => {
        const sessionCookie = await signedUpCookie(app);

        const response = await app.inject({
            method: "GET",
            url: "/api/whoami",
            headers: { cookie: sessionCookie },
        });

        expect(response.statusCode).toBe(200);
    });

    it("recusa rota protegida sem login com unauthorized", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/whoami",
        });

        expect(response.statusCode).toBe(401);
        expect(response.json().error.code).toBe("unauthorized");
    });

    describe("depois de sair", () => {
        async function signOut(sessionCookie: string, jwtCookie: string) {
            return app.inject({
                method: "POST",
                url: "/api/auth/sign-out",
                headers: {
                    cookie: `${sessionCookie}; ${jwtCookie}`,
                    origin: SITE_ORIGIN,
                },
            });
        }

        async function signedInWithJwt() {
            const sessionCookie = await signedUpCookie(app);
            const jwt = await app.inject({
                method: "GET",
                url: "/api/auth-jwt",
                headers: { cookie: sessionCookie },
            });

            return {
                sessionCookie,
                jwtCookie: cookieHeaderOf(jwt),
            };
        }

        function whoami(cookie: string) {
            return app.inject({
                method: "GET",
                url: "/api/whoami",
                headers: { cookie },
            });
        }

        it("o JWT antigo deixa de valer", async () => {
            const { sessionCookie, jwtCookie } = await signedInWithJwt();

            const before = await whoami(jwtCookie);
            await signOut(sessionCookie, jwtCookie);
            const after = await whoami(jwtCookie);

            expect(before.statusCode).toBe(200);
            expect(after.statusCode).toBe(401);
        });

        it("limpa os cookies do JWT no navegador", async () => {
            const { sessionCookie, jwtCookie } = await signedInWithJwt();

            const response = await signOut(sessionCookie, jwtCookie);
            const cleared = response.cookies.filter((cookie) => cookie.name.startsWith("sorteios_jwt"));

            expect(cleared.map((cookie) => cookie.name).sort()).toEqual(["sorteios_jwt", "sorteios_jwt_expires_at"]);
            expect(cleared.every((cookie) => cookie.value === "")).toBe(true);
        });

        it("o JWT de outra sessão da mesma pessoa continua valendo", async () => {
            const credentials = credentialsWith();
            const first = await signedInWithJwt();
            const secondSession = cookieHeaderOf(
                await app.inject({
                    method: "POST",
                    url: "/api/auth/sign-in/email",
                    headers: { origin: SITE_ORIGIN },
                    payload: {
                        email: credentials.email,
                        password: credentials.password,
                    },
                }),
            );
            const secondJwt = cookieHeaderOf(
                await app.inject({
                    method: "GET",
                    url: "/api/auth-jwt",
                    headers: { cookie: secondSession },
                }),
            );

            await signOut(first.sessionCookie, first.jwtCookie);
            const response = await whoami(secondJwt);

            expect(response.statusCode).toBe(200);
        });
    });
});
