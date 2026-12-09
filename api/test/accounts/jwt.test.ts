import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { signedUpCookie } from "@test/support/accounts";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";

describe("GET /api/auth-jwt", () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        await resetDatabase();
        useFakeMail();
        app = await makeTestApp();
    });

    afterEach(async () => {
        await app.close();
    });

    it("emite o JWT em cookie httpOnly para a sessão", async () => {
        const cookie = await signedUpCookie(app);

        const response = await app.inject({
            method: "GET",
            url: "/api/auth-jwt",
            headers: { cookie },
        });

        const jwtCookie = response.cookies.find((item) => item.name === "sorteios_jwt");

        expect(response.statusCode).toBe(200);
        expect(jwtCookie?.httpOnly).toBe(true);
        expect(response.json().data.token).toBe(jwtCookie?.value);
    });

    it("recusa quem não tem sessão", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/auth-jwt",
        });

        expect(response.statusCode).toBe(401);
        expect(response.json().error.code).toBe("unauthorized");
    });
});
