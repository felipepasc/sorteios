import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { makeRoom } from "@test/support/rooms";
import { callAs, signedInUser, type SignedInUser } from "@test/support/users";

describe("lista de desejos opcional", () => {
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

    it("sala de inimigo secreto não tem lista de desejos", async () => {
        const room = await makeRoom(owner, { kind: "secret_enemy", wishlistVisibility: "everyone" });

        expect(room.wishlistVisibility).toBe("disabled");
    });

    it("sorteio de vencedores não tem lista", async () => {
        const room = await makeRoom(owner, { kind: "raffle", winnersCount: 1, wishlistVisibility: "drawer_only" });

        expect(room.wishlistVisibility).toBe("disabled");
    });

    it("amigo secreto aceita criar sem lista", async () => {
        const room = await makeRoom(owner, { wishlistVisibility: "disabled" });

        expect(room.wishlistVisibility).toBe("disabled");
    });

    it("recusa editar lista quando a sala não tem lista", async () => {
        const room = await makeRoom(owner, { wishlistVisibility: "disabled" });

        const response = await callAs(app, owner, "PUT", `/api/rooms/${room.id}/wishlist`, { wishlist: "um livro" });

        expect(response.statusCode).toBe(409);
        expect(response.json().error.code).toBe("wishlist_disabled");
    });

    it("inimigo secreto continua sem lista mesmo se o dono tentar ligar", async () => {
        const room = await makeRoom(owner, { kind: "secret_enemy" });

        const response = await callAs(app, owner, "PATCH", `/api/rooms/${room.id}`, { wishlistVisibility: "everyone" });

        expect(response.json().data.wishlistVisibility).toBe("disabled");
    });

    it("amigo secreto troca a visibilidade da lista", async () => {
        const room = await makeRoom(owner);

        const response = await callAs(app, owner, "PATCH", `/api/rooms/${room.id}`, { wishlistVisibility: "disabled" });

        expect(response.json().data.wishlistVisibility).toBe("disabled");
    });
});
