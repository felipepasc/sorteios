import { and, eq, lt, or } from "drizzle-orm";
import { db, type Executor, type Tx } from "@/core/db";
import { isDrawPossible, type Exclusion } from "@/modules/draws/services/assign";
import { DrawImpossibleError, ExclusionNotAllowedError } from "@/modules/rooms/errors";
import { roomExclusions, roomMembers, type RoomRow } from "@/modules/rooms/schema";
import { assertJoinable, lockJoinableRoom, requireOwnedRoom } from "@/modules/rooms/services/rooms";
import type { ExclusionPair } from "@sorteios/common";

/** Com menos gente que o mínimo o sorteio ainda não pode acontecer, então a restrição não é julgada ainda. */
const MIN_MEMBERS_TO_JUDGE = 3;

export async function listExclusions(roomId: string, ownerId: string): Promise<ExclusionPair[]> {
    await requireOwnedRoom(roomId, ownerId);

    const rows = await db
        .select({
            userA: roomExclusions.giverId,
            userB: roomExclusions.receiverId,
        })
        .from(roomExclusions)
        .where(and(eq(roomExclusions.roomId, roomId), lt(roomExclusions.giverId, roomExclusions.receiverId)));

    return rows;
}

export async function loadExclusions(executor: Executor, roomId: string): Promise<Exclusion[]> {
    return executor
        .select({
            giverId: roomExclusions.giverId,
            receiverId: roomExclusions.receiverId,
        })
        .from(roomExclusions)
        .where(eq(roomExclusions.roomId, roomId));
}

export async function loadMemberIds(executor: Executor, roomId: string): Promise<string[]> {
    const rows = await executor.select({ userId: roomMembers.userId }).from(roomMembers).where(eq(roomMembers.roomId, roomId));

    return rows.map((row) => row.userId);
}

/** Recusa o conjunto de pessoas e restrições em que o sorteio não teria nenhum arranjo possível. */
export function assertDrawPossible(members: string[], exclusions: Exclusion[]): void {
    const tooFewToJudge = members.length < MIN_MEMBERS_TO_JUDGE;

    if (tooFewToJudge) {
        return;
    }

    if (!isDrawPossible(members, exclusions)) {
        throw new DrawImpossibleError();
    }
}

async function requireExclusionRoom(roomId: string, ownerId: string): Promise<RoomRow> {
    const room = await requireOwnedRoom(roomId, ownerId);

    assertJoinable(room);

    if (room.kind === "raffle") {
        throw new ExclusionNotAllowedError();
    }

    return room;
}

export async function addExclusion(roomId: string, ownerId: string, pair: ExclusionPair): Promise<void> {
    await requireExclusionRoom(roomId, ownerId);

    const added: Exclusion[] = [
        { giverId: pair.userA, receiverId: pair.userB },
        { giverId: pair.userB, receiverId: pair.userA },
    ];

    await db.transaction(async (tx) => {
        await lockJoinableRoom(tx, roomId);

        const members = await loadMemberIds(tx, roomId);
        const bothInRoom = members.includes(pair.userA) && members.includes(pair.userB);
        const samePerson = pair.userA === pair.userB;

        if (samePerson || !bothInRoom) {
            throw new ExclusionNotAllowedError();
        }

        const current = await loadExclusions(tx, roomId);

        assertDrawPossible(members, [...current, ...added]);

        await tx
            .insert(roomExclusions)
            .values(added.map((exclusion) => ({ roomId, ...exclusion })))
            .onConflictDoNothing();
    });
}

export async function removeExclusion(roomId: string, ownerId: string, pair: ExclusionPair): Promise<void> {
    await requireExclusionRoom(roomId, ownerId);

    await db.transaction(async (tx) => {
        await lockJoinableRoom(tx, roomId);

        await removePair(tx, roomId, pair);
    });
}

async function removePair(tx: Tx, roomId: string, pair: ExclusionPair): Promise<void> {
    const forward = and(eq(roomExclusions.giverId, pair.userA), eq(roomExclusions.receiverId, pair.userB));
    const backward = and(eq(roomExclusions.giverId, pair.userB), eq(roomExclusions.receiverId, pair.userA));

    await tx.delete(roomExclusions).where(and(eq(roomExclusions.roomId, roomId), or(forward, backward)));
}
