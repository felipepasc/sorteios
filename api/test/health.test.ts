import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { makeTestApp } from "@test/support/app";

describe("GET /api/healthz", () => {
    let app: FastifyInstance;

    beforeAll(async () => {
        app = await makeTestApp();
    });

    afterAll(async () => {
        await app.close();
    });

    it("responde que está no ar com o banco alcançável", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/healthz",
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ ok: true });
    });
});
