import { and, eq, inArray, or } from "drizzle-orm";
import { db, type Executor, type Tx } from "@/core/db";
import { verifySecret } from "@/core/secrets";
import { MemberNotFoundError, RoomClosedError, RoomNotFoundError, WishlistDisabledError, WrongRoomPasswordError } from "@/modules/rooms/errors";
import { roomExclusions, roomMembers, rooms, type RoomRow } from "@/modules/rooms/schema";
import { assertDrawPossible, loadExclusions, loadMemberIds } from "@/modules/rooms/services/exclusions";
import { assertJoinable, assertRoomHasSpace, getRoomAccess, lockJoinableRoom, requireOwnedRoom } from "@/modules/rooms/services/rooms";

/** Sala que ainda pode vir a ser sorteada: aberta, ou falha esperando data nova. */
const ACTIVE_STATUSES: RoomRow["status"][] = ["open", "failed"];

/** Tira a pessoa da lista e as restrições dela: restrição sem participante só atrapalharia o sorteio. */
async function removeFromRoom(tx: Tx, room: RoomRow, userId: string): Promise<void> {
    const members = await loadMemberIds(tx, room.id);
    const exclusions = await loadExclusions(tx, room.id);

    const remaining = members.filter((memberId) => memberId !== userId);
    const kept = exclusions.filter((pair) => pair.giverId !== userId && pair.receiverId !== userId);
    const needsPairing = room.kind !== "raffle";

    if (needsPairing) {
        assertDrawPossible(remaining, kept);
    }

    await tx.delete(roomMembers).where(and(eq(roomMembers.roomId, room.id), eq(roomMembers.userId, userId)));

    await tx
        .delete(roomExclusions)
        .where(
            and(
                eq(roomExclusions.roomId, room.id),
                or(eq(roomExclusions.giverId, userId), eq(roomExclusions.receiverId, userId)),
            ),
        );
}

async function isMemberOf(executor: Executor, roomId: string, userId: string): Promise<boolean> {
    const [row] = await executor
        .select({ userId: roomMembers.userId })
        .from(roomMembers)
        .where(and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, userId)));

    return row !== undefined;
}

async function addToRoom(roomId: string, userId: string): Promise<void> {
    await db.transaction(async (tx) => {
        await lockJoinableRoom(tx, roomId);
        await assertRoomHasSpace(tx, roomId);

        await tx
            .insert(roomMembers)
            .values({
                roomId,
                userId,
            })
            .onConflictDoNothing();
    });
}

/** Entra pelo código com a senha; quem já está na sala só recebe o id de volta. */
export async function joinRoom(code: string, userId: string, password: string): Promise<{ id: string }> {
    const [room] = await db.select().from(rooms).where(eq(rooms.code, code));

    if (!room) {
        throw new RoomNotFoundError();
    }

    assertJoinable(room);

    if (await isMemberOf(db, room.id, userId)) {
        return { id: room.id };
    }

    const correct = await verifySecret(password, room.passwordHash);

    if (!correct) {
        throw new WrongRoomPasswordError();
    }

    await addToRoom(room.id, userId);

    return { id: room.id };
}

export async function leaveRoom(roomId: string, userId: string): Promise<void> {
    const { room } = await getRoomAccess(roomId, userId);

    assertJoinable(room);

    await db.transaction(async (tx) => {
        await lockJoinableRoom(tx, roomId);

        await removeFromRoom(tx, room, userId);
    });
}

export async function removeMember(roomId: string, ownerId: string, targetId: string): Promise<void> {
    const room = await requireOwnedRoom(roomId, ownerId);

    assertJoinable(room);

    await db.transaction(async (tx) => {
        await lockJoinableRoom(tx, roomId);

        if (!(await isMemberOf(tx, roomId, targetId))) {
            throw new MemberNotFoundError();
        }

        await removeFromRoom(tx, room, targetId);
    });
}

/** O dono que saiu do sorteio volta a participar. */
export async function participate(roomId: string, ownerId: string): Promise<void> {
    const room = await requireOwnedRoom(roomId, ownerId);

    assertJoinable(room);

    await addToRoom(roomId, ownerId);
}

export async function setWishlist(roomId: string, userId: string, wishlist: string): Promise<void> {
    const { room } = await getRoomAccess(roomId, userId);

    if (room.status === "canceled") {
        throw new RoomClosedError();
    }

    if (room.wishlistVisibility === "disabled") {
        throw new WishlistDisabledError();
    }

    const updated = await db
        .update(roomMembers)
        .set({ wishlist })
        .where(and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, userId)))
        .returning({ userId: roomMembers.userId });

    if (updated.length === 0) {
        throw new MemberNotFoundError();
    }
}

/**
 * Sai das salas abertas ou falhas de quem apagou a conta e cancela as que ela organizava. Salas já sorteadas ficam como
 * estão: o par continua valendo, só que a pessoa aparece como "Conta apagada".
 */
export async function onUserDeleted(userId: string): Promise<void> {
    const activeRooms = db.select({ id: rooms.id }).from(rooms).where(inArray(rooms.status, ACTIVE_STATUSES));

    await db.transaction(async (tx) => {
        await tx.delete(roomMembers).where(and(eq(roomMembers.userId, userId), inArray(roomMembers.roomId, activeRooms)));

        await tx
            .delete(roomExclusions)
            .where(
                and(
                    inArray(roomExclusions.roomId, activeRooms),
                    or(eq(roomExclusions.giverId, userId), eq(roomExclusions.receiverId, userId)),
                ),
            );

        await tx
            .update(rooms)
            .set({
                status: "canceled",
                updatedAt: new Date(),
            })
            .where(and(eq(rooms.ownerId, userId), inArray(rooms.status, ACTIVE_STATUSES)));
    });
}
