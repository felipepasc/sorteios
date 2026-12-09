import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { db } from "@/core/db";
import { startDrawScheduler } from "@/modules/draws/services/scheduler";
import { rooms } from "@/modules/rooms/schema";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { backdateDrawAt, makeFilledRoom } from "@test/support/rooms";
import { signedInUser, type SignedInUser } from "@test/support/users";

describe("agendador do sorteio", () => {
    let app: FastifyInstance;
    let owner: SignedInUser;
    let stop: () => void;

    beforeEach(async () => {
        await resetDatabase();
        useFakeMail();
        app = await makeTestApp();
        owner = await signedInUser(app);
    });

    afterEach(async () => {
        stop?.();
        await app.close();
    });

    async function statusOf(roomId: string) {
        const [row] = await db.select({ status: rooms.status }).from(rooms).where(eq(rooms.id, roomId));

        return row?.status;
    }

    it("sorteia as salas cuja hora chegou", async () => {
        const { room } = await makeFilledRoom(app, owner, 3);

        await backdateDrawAt(room.id);
        stop = startDrawScheduler(20);

        await vi.waitFor(async () => expect(await statusOf(room.id)).toBe("drawn"));
    });

    it("deixa em paz a sala cuja hora não chegou", async () => {
        const { room } = await makeFilledRoom(app, owner, 3);

        stop = startDrawScheduler(20);
        await new Promise((resolve) => setTimeout(resolve, 150));

        expect(await statusOf(room.id)).toBe("open");
    });
});
