import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { db } from "@/core/db";
import { drawPairs } from "@/modules/draws/schema";
import { runDraw } from "@/modules/draws/services/run";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { makeFilledRoom } from "@test/support/rooms";
import { callAs, signedInUser, type SignedInUser } from "@test/support/users";

describe("resultado do sorteio", () => {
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

    async function receiverOf(roomId: string, giverId: string): Promise<string | undefined> {
        const pairs = await db.select().from(drawPairs).where(eq(drawPairs.roomId, roomId));

        return pairs.find((pair) => pair.giverId === giverId)?.receiverId;
    }

    it("mostra só o próprio par", async () => {
        const { room, guests } = await makeFilledRoom(app, owner, 3);
        const guest = guests[0] as SignedInUser;

        await runDraw(room.id);
        const response = await callAs(app, guest, "GET", `/api/rooms/${room.id}/result`);

        expect(response.statusCode).toBe(200);
        expect(response.json().data.kind).toBe("secret_friend");
        expect(response.json().data.receiver.id).toBe(await receiverOf(room.id, guest.id));
        expect(response.json().data).not.toHaveProperty("pairs");
    });

    it("não deixa o dono listar os pares", async () => {
        const { room } = await makeFilledRoom(app, owner, 3);

        await runDraw(room.id);
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);
        const result = await callAs(app, owner, "GET", `/api/rooms/${room.id}/result`);

        expect(detail.json().data).not.toHaveProperty("pairs");
        expect(result.json().data.receiver.id).toBe(await receiverOf(room.id, owner.id));
    });

    it("conta quem já viu sem dizer quem", async () => {
        const { room, guests } = await makeFilledRoom(app, owner, 3);

        await runDraw(room.id);
        await callAs(app, guests[0] as SignedInUser, "GET", `/api/rooms/${room.id}/result`);
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);

        expect(detail.json().data.seenCount).toBe(1);
        expect(JSON.stringify(detail.json().data)).not.toContain("seenAt");
    });

    it("não mostra a contagem de quem viu para os outros", async () => {
        const { room, guests } = await makeFilledRoom(app, owner, 3);

        await runDraw(room.id);
        const detail = await callAs(app, guests[0] as SignedInUser, "GET", `/api/rooms/${room.id}`);

        expect(detail.json().data).not.toHaveProperty("seenCount");
    });

    it("mostra Conta apagada quando o tirado apagou a conta", async () => {
        const { room, guests } = await makeFilledRoom(app, owner, 3);
        const giver = guests[0] as SignedInUser;
        const receiverId = await (async () => {
            await runDraw(room.id);

            return receiverOf(room.id, giver.id);
        })();
        const receiver = [owner, ...guests].find((user) => user.id === receiverId) as SignedInUser;

        await callAs(app, receiver, "DELETE", "/api/me");
        const response = await callAs(app, giver, "GET", `/api/rooms/${room.id}/result`);

        expect(response.json().data.receiver).toMatchObject({
            name: "Conta apagada",
            avatarUrl: null,
            deleted: true,
        });
    });

    it("responde result_not_ready antes do sorteio", async () => {
        const { room } = await makeFilledRoom(app, owner, 3);

        const response = await callAs(app, owner, "GET", `/api/rooms/${room.id}/result`);

        expect(response.statusCode).toBe(409);
        expect(response.json().error.code).toBe("result_not_ready");
    });

    it("mostra os vencedores da rifa em ordem", async () => {
        const { room, guests } = await makeFilledRoom(app, owner, 4, {
            kind: "raffle",
            winnersCount: 2,
        });

        await runDraw(room.id);
        const response = await callAs(app, guests[0] as SignedInUser, "GET", `/api/rooms/${room.id}/result`);

        expect(response.json().data.kind).toBe("raffle");
        expect(response.json().data.winners.map((winner: { position: number }) => winner.position)).toEqual([1, 2]);
    });

    it("sorteia agora quando o dono pede", async () => {
        const { room } = await makeFilledRoom(app, owner, 3);

        const response = await callAs(app, owner, "POST", `/api/rooms/${room.id}/draw`);

        expect(response.statusCode).toBe(200);
        expect(response.json().data.status).toBe("drawn");
    });

    it("só o dono sorteia agora", async () => {
        const { room, guests } = await makeFilledRoom(app, owner, 3);

        const response = await callAs(app, guests[0] as SignedInUser, "POST", `/api/rooms/${room.id}/draw`);

        expect(response.statusCode).toBe(403);
        expect(response.json().error.code).toBe("not_room_owner");
    });
});
