import { and, eq, lte, sql } from "drizzle-orm";
import { db, type Tx } from "@/core/db";
import { drawPairs, raffleWinners } from "@/modules/draws/schema";
import { assignPairs } from "@/modules/draws/services/assign";
import { pickWinners } from "@/modules/draws/services/raffle";
import { RoomClosedError } from "@/modules/rooms/errors";
import { rooms, type RoomRow } from "@/modules/rooms/schema";
import { loadExclusions, loadMemberIds } from "@/modules/rooms/services/exclusions";
import { assertOpen, requireOwnedRoom } from "@/modules/rooms/services/rooms";

export type DrawOutcome = "drawn" | "failed" | "skipped";

type FailureReason = "not_enough_members" | "impossible_exclusions";

const MIN_MEMBERS_FOR_PAIRS = 3;
const MIN_MEMBERS_FOR_RAFFLE = 2;
const DEFAULT_WINNERS = 1;

async function markFailed(tx: Tx, roomId: string, reason: FailureReason): Promise<DrawOutcome> {
    await tx
        .update(rooms)
        .set({
            status: "failed",
            failureReason: reason,
            updatedAt: new Date(),
        })
        .where(eq(rooms.id, roomId));

    return "failed";
}

async function markDrawn(tx: Tx, roomId: string): Promise<DrawOutcome> {
    const now = new Date();

    await tx
        .update(rooms)
        .set({
            status: "drawn",
            drawnAt: now,
            failureReason: null,
            updatedAt: now,
        })
        .where(eq(rooms.id, roomId));

    return "drawn";
}

async function drawSecretPairs(tx: Tx, room: RoomRow): Promise<DrawOutcome> {
    const members = await loadMemberIds(tx, room.id);

    if (members.length < MIN_MEMBERS_FOR_PAIRS) {
        return markFailed(tx, room.id, "not_enough_members");
    }

    const pairs = assignPairs(members, await loadExclusions(tx, room.id));

    if (!pairs) {
        return markFailed(tx, room.id, "impossible_exclusions");
    }

    const rows = [...pairs].map(([giverId, receiverId]) => ({
        roomId: room.id,
        giverId,
        receiverId,
    }));

    await tx.insert(drawPairs).values(rows);

    return markDrawn(tx, room.id);
}

async function drawRaffle(tx: Tx, room: RoomRow): Promise<DrawOutcome> {
    const members = await loadMemberIds(tx, room.id);
    const count = room.winnersCount ?? DEFAULT_WINNERS;

    const tooFew = members.length < MIN_MEMBERS_FOR_RAFFLE || count >= members.length;

    if (tooFew) {
        return markFailed(tx, room.id, "not_enough_members");
    }

    const rows = pickWinners(members, count).map((userId, index) => ({
        roomId: room.id,
        userId,
        position: index + 1,
    }));

    await tx.insert(raffleWinners).values(rows);

    return markDrawn(tx, room.id);
}

function drawWithin(tx: Tx, room: RoomRow): Promise<DrawOutcome> {
    if (room.kind === "raffle") {
        return drawRaffle(tx, room);
    }

    return drawSecretPairs(tx, room);
}

/**
 * Sorteia a sala dentro de uma transação que trava a linha dela: dois pedidos ao mesmo tempo (o dono e o agendador)
 * esperam um ao outro, e o segundo já encontra a sala sorteada e pula.
 */
export async function runDraw(roomId: string): Promise<DrawOutcome> {
    return db.transaction(async (tx) => {
        const [room] = await tx.select().from(rooms).where(eq(rooms.id, roomId)).for("update");

        if (!room || room.status !== "open") {
            return "skipped";
        }

        return drawWithin(tx, room);
    });
}

/** Como `runDraw`, mas só se a hora chegou e ninguém mais está com a sala: outra instância já cuida dela. */
export async function runDrawIfDue(roomId: string): Promise<DrawOutcome> {
    return db.transaction(async (tx) => {
        const due = and(eq(rooms.id, roomId), eq(rooms.status, "open"), lte(rooms.drawAt, sql`now()`));
        const [room] = await tx.select().from(rooms).where(due).for("update", { skipLocked: true });

        if (!room) {
            return "skipped";
        }

        return drawWithin(tx, room);
    });
}

/** "Sortear agora": só o dono, só com a sala aberta. */
export async function drawNow(roomId: string, ownerId: string): Promise<void> {
    const room = await requireOwnedRoom(roomId, ownerId);

    assertOpen(room);

    const outcome = await runDraw(roomId);

    if (outcome === "skipped") {
        throw new RoomClosedError();
    }
}
