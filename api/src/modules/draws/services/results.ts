import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/core/db";
import { avatars, users } from "@/modules/accounts/schema";
import { avatarUrlOf } from "@/modules/accounts/services/profile";
import { NotInDrawError, ResultNotReadyError } from "@/modules/draws/errors";
import { drawPairs, raffleWinners } from "@/modules/draws/schema";
import { roomMembers, type RoomRow } from "@/modules/rooms/schema";
import { getRoomAccess } from "@/modules/rooms/services/rooms";
import type { DrawReceiver, DrawResult, DrawWinner } from "@sorteios/common";

const DELETED_NAME = "Conta apagada";

async function loadWinners(roomId: string): Promise<DrawWinner[]> {
    const rows = await db
        .select({
            id: users.id,
            name: users.name,
            position: raffleWinners.position,
            avatarVersion: avatars.version,
        })
        .from(raffleWinners)
        .innerJoin(users, eq(users.id, raffleWinners.userId))
        .leftJoin(avatars, eq(avatars.userId, users.id))
        .where(eq(raffleWinners.roomId, roomId))
        .orderBy(asc(raffleWinners.position));

    return rows.map((row) => ({
        id: row.id,
        name: row.name,
        avatarUrl: avatarUrlOf(row.id, row.avatarVersion),
        position: row.position,
    }));
}

async function loadReceiver(room: RoomRow, giverId: string): Promise<DrawReceiver> {
    const [row] = await db
        .select({
            id: users.id,
            name: users.name,
            deletedAt: users.deletedAt,
            wishlist: roomMembers.wishlist,
            avatarVersion: avatars.version,
        })
        .from(drawPairs)
        .innerJoin(users, eq(users.id, drawPairs.receiverId))
        .innerJoin(roomMembers, and(eq(roomMembers.roomId, drawPairs.roomId), eq(roomMembers.userId, drawPairs.receiverId)))
        .leftJoin(avatars, eq(avatars.userId, users.id))
        .where(and(eq(drawPairs.roomId, room.id), eq(drawPairs.giverId, giverId)));

    if (!row) {
        throw new NotInDrawError();
    }

    if (row.deletedAt) {
        return {
            id: row.id,
            name: DELETED_NAME,
            avatarUrl: null,
            wishlist: "",
            deleted: true,
        };
    }

    const hasWishlist = room.wishlistVisibility !== "disabled";

    return {
        id: row.id,
        name: row.name,
        avatarUrl: avatarUrlOf(row.id, row.avatarVersion),
        wishlist: hasWishlist ? row.wishlist : "",
        deleted: false,
    };
}

async function markSeen(roomId: string, giverId: string): Promise<void> {
    await db
        .update(drawPairs)
        .set({ seenAt: new Date() })
        .where(and(eq(drawPairs.roomId, roomId), eq(drawPairs.giverId, giverId), isNull(drawPairs.seenAt)));
}

/** O resultado de quem pergunta: o próprio par, ou os vencedores da rifa. Nunca o par de outra pessoa. */
export async function getResult(roomId: string, userId: string): Promise<DrawResult> {
    const { room } = await getRoomAccess(roomId, userId);

    if (room.status !== "drawn") {
        throw new ResultNotReadyError();
    }

    if (room.kind === "raffle") {
        return {
            kind: "raffle",
            winners: await loadWinners(roomId),
        };
    }

    const receiver = await loadReceiver(room, userId);

    await markSeen(roomId, userId);

    return {
        kind: room.kind,
        receiver,
    };
}
