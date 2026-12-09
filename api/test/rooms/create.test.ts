import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { roomInputWith } from "@test/support/rooms";
import { callAs, signedInUser, type SignedInUser } from "@test/support/users";

const ALLOWED_CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;

describe("criar sala", () => {
    let app: FastifyInstance;
    let owner: SignedInUser;

    beforeEach(async () => {
        await resetDatabase();
        useFakeMail();
        app = await makeTestApp();
        owner = await signedInUser(app);
    });

    afterEach(async () => {
        await app.close();
    });

    it("cria a sala com o dono como participante", async () => {
        const response = await callAs(app, owner, "POST", "/api/rooms", roomInputWith());

        expect(response.statusCode).toBe(201);
        expect(response.json().data).toMatchObject({
            name: "Natal da família",
            status: "open",
            isOwner: true,
            memberCount: 1,
            members: [{ id: owner.id }],
        });
    });

    it("recusa data a menos de 5 minutos", async () => {
        const drawAt = new Date(Date.now() + 2 * 60 * 1000).toISOString();

        const response = await callAs(app, owner, "POST", "/api/rooms", roomInputWith({ drawAt }));

        expect(response.statusCode).toBe(400);
        expect(response.json().error.code).toBe("draw_too_soon");
        expect(response.json().error.fields).toHaveProperty("drawAt");
    });

    it("gera código de 8 caracteres sem letras ambíguas", async () => {
        const response = await callAs(app, owner, "POST", "/api/rooms", roomInputWith());

        expect(response.json().data.code).toMatch(ALLOWED_CODE);
    });

    it("guarda a senha da sala só em hash", async () => {
        const response = await callAs(app, owner, "POST", "/api/rooms", roomInputWith());

        expect(JSON.stringify(response.json())).not.toContain(roomInputWith().password);
    });
});
