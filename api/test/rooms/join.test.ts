import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { ROOM_PASSWORD, backdateDrawAt, fillWithStrangers, makeRoom } from "@test/support/rooms";
import { callAs, signedInUser, type SignedInUser } from "@test/support/users";

describe("entrar na sala", () => {
    let app: FastifyInstance;
    let owner: SignedInUser;
    let guest: SignedInUser;

    beforeEach(async () => {
        await resetDatabase();
        useFakeMail();
        app = await makeTestApp();
        owner = await signedInUser(app);
        guest = await signedInUser(app);
    });

    afterEach(async () => {
        await app.close();
    });

    function joinWith(code: string, password: string) {
        return callAs(app, guest, "POST", `/api/join/${code}`, { password });
    }

    it("mostra a prévia da sala pelo código", async () => {
        const room = await makeRoom(owner);

        const response = await callAs(app, guest, "GET", `/api/join/${room.code}`);

        expect(response.statusCode).toBe(200);
        expect(response.json().data).toMatchObject({
            code: room.code,
            name: room.name,
            ownerName: owner.name,
            memberCount: 1,
            status: "open",
        });
    });

    it("entra com a senha certa", async () => {
        const room = await makeRoom(owner);

        const response = await joinWith(room.code, ROOM_PASSWORD);
        const detail = await callAs(app, guest, "GET", `/api/rooms/${room.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.json().data).toEqual({ id: room.id });
        expect(detail.json().data.memberCount).toBe(2);
    });

    it("recusa a senha errada", async () => {
        const room = await makeRoom(owner);

        const response = await joinWith(room.code, "senha-errada");

        expect(response.statusCode).toBe(403);
        expect(response.json().error.code).toBe("wrong_room_password");
    });

    it("bloqueia depois de 5 senhas erradas", async () => {
        const room = await makeRoom(owner);

        for (let attempt = 0; attempt < 5; attempt += 1) {
            await joinWith(room.code, "senha-errada");
        }

        const response = await joinWith(room.code, ROOM_PASSWORD);

        expect(response.statusCode).toBe(429);
        expect(response.json().error.code).toBe("rate_limited");
    });

    it("conta as senhas erradas juntas mesmo escrevendo o código de outro jeito", async () => {
        const room = await makeRoom(owner);
        const spellings = [room.code.toLowerCase(), `${room.code}%20`, `%20${room.code}`, room.code, room.code.toLowerCase()];

        for (const spelling of spellings) {
            await joinWith(spelling, "senha-errada");
        }

        const response = await joinWith(room.code, ROOM_PASSWORD);

        expect(response.statusCode).toBe(429);
    });

    it("não entra depois da hora do sorteio", async () => {
        const room = await makeRoom(owner);

        await backdateDrawAt(room.id);

        const response = await joinWith(room.code, ROOM_PASSWORD);

        expect(response.statusCode).toBe(409);
        expect(response.json().error.code).toBe("room_closed");
    });

    it("recusa a pessoa de número 101", async () => {
        const room = await makeRoom(owner);

        await fillWithStrangers(room.id, 99);
        const response = await joinWith(room.code, ROOM_PASSWORD);

        expect(response.statusCode).toBe(409);
        expect(response.json().error.code).toBe("room_full");
    });

    it("aceita a pessoa de número 100", async () => {
        const room = await makeRoom(owner);

        await fillWithStrangers(room.id, 98);
        const response = await joinWith(room.code, ROOM_PASSWORD);

        expect(response.statusCode).toBe(200);
    });

    it("não entra pelo código antigo depois da troca", async () => {
        const room = await makeRoom(owner);

        await callAs(app, owner, "POST", `/api/rooms/${room.id}/code`);
        const response = await joinWith(room.code, ROOM_PASSWORD);

        expect(response.statusCode).toBe(404);
        expect(response.json().error.code).toBe("room_not_found");
    });
});
