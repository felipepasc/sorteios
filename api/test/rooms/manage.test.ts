import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { runDraw } from "@/modules/draws/services/run";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { addMember, backdateDrawAt, fillWithStrangers, makeRoom } from "@test/support/rooms";
import { callAs, signedInUser, type SignedInUser } from "@test/support/users";

describe("administrar a sala", () => {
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

    it("só o dono muda a sala", async () => {
        const room = await makeRoom(owner);

        await addMember(room.id, guest);
        const response = await callAs(app, guest, "PATCH", `/api/rooms/${room.id}`, { name: "Outro nome" });

        expect(response.statusCode).toBe(403);
        expect(response.json().error.code).toBe("not_room_owner");
    });

    it("o dono sai do sorteio e continua administrando", async () => {
        const room = await makeRoom(owner);

        await callAs(app, owner, "POST", `/api/rooms/${room.id}/leave`);
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);
        const renamed = await callAs(app, owner, "PATCH", `/api/rooms/${room.id}`, { name: "Novo nome" });

        expect(detail.json().data).toMatchObject({
            isOwner: true,
            memberCount: 0,
        });
        expect(renamed.json().data.name).toBe("Novo nome");
    });

    it("o dono volta ao sorteio depois de sair", async () => {
        const room = await makeRoom(owner);

        await callAs(app, owner, "POST", `/api/rooms/${room.id}/leave`);
        const response = await callAs(app, owner, "POST", `/api/rooms/${room.id}/participate`);

        expect(response.json().data.members).toMatchObject([{ id: owner.id }]);
    });

    it("tira um participante", async () => {
        const room = await makeRoom(owner);

        await addMember(room.id, guest);
        const response = await callAs(app, owner, "DELETE", `/api/rooms/${room.id}/members/${guest.id}`);
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);

        expect(response.statusCode).toBe(204);
        expect(detail.json().data.memberCount).toBe(1);
    });

    it("recusa restrição que deixa o sorteio impossível", async () => {
        const third = await signedInUser(app);
        const room = await makeRoom(owner);

        await addMember(room.id, guest);
        await addMember(room.id, third);
        await callAs(app, owner, "POST", `/api/rooms/${room.id}/exclusions`, { userA: owner.id, userB: guest.id });
        const response = await callAs(app, owner, "POST", `/api/rooms/${room.id}/exclusions`, { userA: owner.id, userB: third.id });

        expect(response.statusCode).toBe(409);
        expect(response.json().error.code).toBe("draw_impossible");
    });

    it("cancela a sala", async () => {
        const room = await makeRoom(owner);

        const response = await callAs(app, owner, "DELETE", `/api/rooms/${room.id}`);
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);

        expect(response.statusCode).toBe(204);
        expect(detail.json().data.status).toBe("canceled");
    });

    describe("com restrições que só deixam um arranjo", () => {
        let third: SignedInUser;
        let fourth: SignedInUser;
        let roomId: string;

        /** Quatro pessoas na sala; quem as restrições deixam sem arranjo depende de quem sai. */
        beforeEach(async () => {
            third = await signedInUser(app);
            fourth = await signedInUser(app);

            const room = await makeRoom(owner);

            roomId = room.id;

            for (const person of [guest, third, fourth]) {
                await addMember(roomId, person);
            }
        });

        function restrict(userA: SignedInUser, userB: SignedInUser) {
            return callAs(app, owner, "POST", `/api/rooms/${roomId}/exclusions`, {
                userA: userA.id,
                userB: userB.id,
            });
        }

        it("recusa a saída que deixaria o sorteio impossível", async () => {
            await restrict(owner, guest);
            await restrict(owner, third);

            const response = await callAs(app, fourth, "POST", `/api/rooms/${roomId}/leave`);

            expect(response.statusCode).toBe(409);
            expect(response.json().error.code).toBe("draw_impossible");
        });

        it("mantém a pessoa na sala quando a saída é recusada", async () => {
            await restrict(owner, guest);
            await restrict(owner, third);

            await callAs(app, fourth, "POST", `/api/rooms/${roomId}/leave`);
            const detail = await callAs(app, owner, "GET", `/api/rooms/${roomId}`);

            expect(detail.json().data.memberCount).toBe(4);
        });

        it("recusa tirar o participante que deixaria o sorteio impossível", async () => {
            await restrict(owner, guest);
            await restrict(owner, third);

            const response = await callAs(app, owner, "DELETE", `/api/rooms/${roomId}/members/${fourth.id}`);

            expect(response.statusCode).toBe(409);
            expect(response.json().error.code).toBe("draw_impossible");
        });

        it("deixa sair quem tem restrição, quando o resto ainda fecha", async () => {
            await restrict(owner, guest);

            const response = await callAs(app, guest, "POST", `/api/rooms/${roomId}/leave`);

            expect(response.statusCode).toBe(204);
        });
    });

    it("não deixa sair depois da hora do sorteio", async () => {
        const room = await makeRoom(owner);

        await addMember(room.id, guest);
        await backdateDrawAt(room.id);
        const response = await callAs(app, guest, "POST", `/api/rooms/${room.id}/leave`);

        expect(response.statusCode).toBe(409);
        expect(response.json().error.code).toBe("room_closed");
    });

    it("não deixa tirar participante depois da hora do sorteio", async () => {
        const room = await makeRoom(owner);

        await addMember(room.id, guest);
        await backdateDrawAt(room.id);
        const response = await callAs(app, owner, "DELETE", `/api/rooms/${room.id}/members/${guest.id}`);

        expect(response.statusCode).toBe(409);
        expect(response.json().error.code).toBe("room_closed");
    });

    it("não cancela a sala que já foi sorteada", async () => {
        const room = await makeRoom(owner, { kind: "raffle" });

        await addMember(room.id, guest);
        await runDraw(room.id);
        const response = await callAs(app, owner, "DELETE", `/api/rooms/${room.id}`);
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);

        expect(response.statusCode).toBe(409);
        expect(detail.json().data.status).toBe("drawn");
    });

    it("recusa o dono voltar ao sorteio com a sala cheia", async () => {
        const room = await makeRoom(owner);

        await callAs(app, owner, "POST", `/api/rooms/${room.id}/leave`);
        await fillWithStrangers(room.id, 100);
        const response = await callAs(app, owner, "POST", `/api/rooms/${room.id}/participate`);

        expect(response.statusCode).toBe(409);
        expect(response.json().error.code).toBe("room_full");
    });
});
