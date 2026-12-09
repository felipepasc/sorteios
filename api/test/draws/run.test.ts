import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { db } from "@/core/db";
import { drawPairs, raffleWinners } from "@/modules/draws/schema";
import { runDraw } from "@/modules/draws/services/run";
import { roomExclusions, rooms } from "@/modules/rooms/schema";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail } from "@test/support/mail";
import { makeFilledRoom } from "@test/support/rooms";
import { signedInUser, type SignedInUser } from "@test/support/users";

describe("runDraw", () => {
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

    async function roomRow(roomId: string) {
        const [row] = await db.select().from(rooms).where(eq(rooms.id, roomId));

        return row;
    }

    it("sorteia e marca a sala como sorteada", async () => {
        const { room } = await makeFilledRoom(app, owner, 3);

        const outcome = await runDraw(room.id);
        const row = await roomRow(room.id);

        expect(outcome).toBe("drawn");
        expect(row?.status).toBe("drawn");
        expect(row?.drawnAt).toBeInstanceOf(Date);
    });

    it("falha com poucos participantes", async () => {
        const { room } = await makeFilledRoom(app, owner, 1);

        const outcome = await runDraw(room.id);
        const row = await roomRow(room.id);

        expect(outcome).toBe("failed");
        expect(row).toMatchObject({
            status: "failed",
            failureReason: "not_enough_members",
        });
    });

    it("falha quando as restrições não deixam nenhum arranjo", async () => {
        const { room, guests } = await makeFilledRoom(app, owner, 2);

        await db.insert(roomExclusions).values([
            { roomId: room.id, giverId: owner.id, receiverId: guests[0]?.id as string },
            { roomId: room.id, giverId: owner.id, receiverId: guests[1]?.id as string },
        ]);
        const outcome = await runDraw(room.id);
        const row = await roomRow(room.id);

        expect(outcome).toBe("failed");
        expect(row?.failureReason).toBe("impossible_exclusions");
    });

    it("só um de dois sorteios simultâneos grava", async () => {
        const { room } = await makeFilledRoom(app, owner, 4);

        const outcomes = await Promise.all([runDraw(room.id), runDraw(room.id)]);
        const pairs = await db.select().from(drawPairs).where(eq(drawPairs.roomId, room.id));

        expect([...outcomes].sort()).toEqual(["drawn", "skipped"]);
        expect(pairs).toHaveLength(5);
    });

    it("não sorteia de novo uma sala já sorteada", async () => {
        const { room } = await makeFilledRoom(app, owner, 3);

        await runDraw(room.id);
        const outcome = await runDraw(room.id);

        expect(outcome).toBe("skipped");
    });

    it("sorteia os vencedores sem repetir", async () => {
        const { room } = await makeFilledRoom(app, owner, 5, {
            kind: "raffle",
            winnersCount: 3,
        });

        const outcome = await runDraw(room.id);
        const winners = await db.select().from(raffleWinners).where(eq(raffleWinners.roomId, room.id));

        expect(outcome).toBe("drawn");
        expect(new Set(winners.map((winner) => winner.userId)).size).toBe(3);
        expect(winners.map((winner) => winner.position).sort()).toEqual([1, 2, 3]);
    });
});
