import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { SITE_ORIGIN } from "@test/support/accounts";
import { makeTestApp, resetDatabase } from "@test/support/app";

const LEAVE_URL = "/api/rooms/018f0000-0000-7000-8000-000000000000/leave";

describe("proteção contra chamada de outro site", () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        await resetDatabase();
        app = await makeTestApp();
    });

    afterEach(async () => {
        await app.close();
    });

    function post(headers: Record<string, string>) {
        return app.inject({
            method: "POST",
            url: LEAVE_URL,
            headers,
        });
    }

    it("recusa POST vindo de outra origem", async () => {
        const response = await post({ origin: "https://pv-qualquer.felipepasc.com" });

        expect(response.statusCode).toBe(403);
        expect(response.json().error.code).toBe("forbidden_origin");
    });

    it("recusa POST que o navegador marca como de outro site", async () => {
        const response = await post({ "sec-fetch-site": "same-site" });

        expect(response.statusCode).toBe(403);
        expect(response.json().error.code).toBe("forbidden_origin");
    });

    it("recusa DELETE de outra origem em qualquer rota da api", async () => {
        const response = await app.inject({
            method: "DELETE",
            url: "/api/me",
            headers: { origin: "https://outro.exemplo.com" },
        });

        expect(response.statusCode).toBe(403);
    });

    it("deixa passar o POST da própria origem", async () => {
        const response = await post({
            origin: SITE_ORIGIN,
            "sec-fetch-site": "same-origin",
        });

        expect(response.statusCode).toBe(401);
    });

    it("deixa passar o POST sem Origin, como o de um cliente que não é navegador", async () => {
        const response = await post({});

        expect(response.statusCode).toBe(401);
    });

    it("não barra leitura vinda de outra origem", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/healthz",
            headers: { origin: "https://outro.exemplo.com" },
        });

        expect(response.statusCode).toBe(200);
    });
});
