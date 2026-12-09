import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { runDraw } from "@/modules/draws/services/run";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { addMember, backdateDrawAt, makeRoom } from "@test/support/rooms";
import { callAs, signedInUser, type SignedInUser } from "@test/support/users";

describe("apagar a conta", () => {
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

    it("sai das salas abertas de outras pessoas", async () => {
        const room = await makeRoom(owner);

        await addMember(room.id, guest);
        await callAs(app, guest, "DELETE", "/api/me");
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);

        expect(detail.json().data.members).toMatchObject([{ id: owner.id }]);
    });

    it("cancela as salas abertas que a pessoa organizava", async () => {
        const room = await makeRoom(guest);

        await addMember(room.id, owner);
        await callAs(app, guest, "DELETE", "/api/me");
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);

        expect(detail.json().data.status).toBe("canceled");
    });

    it("cancela as salas que falharam e a pessoa organizava", async () => {
        const room = await makeRoom(guest);

        await addMember(room.id, owner);
        await backdateDrawAt(room.id);
        await runDraw(room.id);
        await callAs(app, guest, "DELETE", "/api/me");
        const detail = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);

        expect(detail.json().data.status).toBe("canceled");
    });
});
