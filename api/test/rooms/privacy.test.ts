import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { addMember, makeRoom } from "@test/support/rooms";
import { callAs, signedInUser, type SignedInUser } from "@test/support/users";

describe("privacidade da sala", () => {
    let app: FastifyInstance;
    let owner: SignedInUser;
    let guest: SignedInUser;
    let stranger: SignedInUser;

    beforeEach(async () => {
        await resetDatabase();
        useFakeMail();
        app = await makeTestApp();
        owner = await signedInUser(app);
        guest = await signedInUser(app);
        stranger = await signedInUser(app);
    });

    afterEach(async () => {
        await app.close();
    });

    it("responde 404 para quem não é da sala", async () => {
        const room = await makeRoom(owner);

        const response = await callAs(app, stranger, "GET", `/api/rooms/${room.id}`);

        expect(response.statusCode).toBe(404);
        expect(response.json().error.code).toBe("room_not_found");
    });

    it("esconde as listas de desejos em drawer_only", async () => {
        const room = await makeRoom(owner, { wishlistVisibility: "drawer_only" });

        await addMember(room.id, guest);
        await callAs(app, guest, "PUT", `/api/rooms/${room.id}/wishlist`, { wishlist: "um livro" });
        const response = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);
        const mine = await callAs(app, guest, "GET", `/api/rooms/${room.id}`);

        expect(JSON.stringify(response.json().data.members)).not.toContain("um livro");
        expect(mine.json().data.myWishlist).toBe("um livro");
    });

    it("mostra as listas de desejos quando todos podem ver", async () => {
        const room = await makeRoom(owner);

        await addMember(room.id, guest);
        await callAs(app, guest, "PUT", `/api/rooms/${room.id}/wishlist`, { wishlist: "um livro" });
        const response = await callAs(app, owner, "GET", `/api/rooms/${room.id}`);

        expect(response.json().data.members).toContainEqual(expect.objectContaining({ id: guest.id, wishlist: "um livro" }));
    });

    it("mostra restrições só para o dono", async () => {
        const room = await makeRoom(owner);

        await addMember(room.id, guest);
        const asGuest = await callAs(app, guest, "GET", `/api/rooms/${room.id}/exclusions`);
        const asOwner = await callAs(app, owner, "GET", `/api/rooms/${room.id}/exclusions`);

        expect(asGuest.statusCode).toBe(403);
        expect(asGuest.json().error.code).toBe("not_room_owner");
        expect(asOwner.statusCode).toBe(200);
    });
});
