import { and, desc, eq, gt, inArray, or, sql } from "drizzle-orm";
import { db, type Tx } from "@/core/db";
import { hashSecret } from "@/core/secrets";
import { avatars, users } from "@/modules/accounts/schema";
import { avatarUrlOf } from "@/modules/accounts/services/profile";
import {
    DrawTooSoonError,
    InvalidWinnersCountError,
    NotRoomOwnerError,
    RoomClosedError,
    RoomFullError,
    RoomNotFoundError,
} from "@/modules/rooms/errors";
import { roomMembers, rooms, type RoomRow } from "@/modules/rooms/schema";
import { countSeen } from "@/modules/draws/services/seen";
import { newUniqueCode } from "@/modules/rooms/services/codes";
import type { CreateRoom, RoomDetail, RoomMember, RoomPreview, RoomSummary, UpdateRoom } from "@sorteios/common";

export const MIN_DRAW_DELAY_MS = 5 * 60 * 1000;
export const MAX_MEMBERS = 100;

/** Em que situação a sala ainda aceita mudança de dados: aberta, ou falha esperando data nova. */
const MANAGEABLE_STATUSES: RoomRow["status"][] = ["open", "failed"];

/** Campos que passam do corpo para a linha do jeito que vieram (só quando foram enviados). */
const PLAIN_FIELDS = [
    "name",
    "budgetCents",
    "message",
    "winnersCount",
] as const;

export interface RoomAccess {
    room: RoomRow;
    isOwner: boolean;
    isMember: boolean;
}

export function assertDrawAtFar(drawAt: Date): void {
    const tooSoon = drawAt.getTime() < Date.now() + MIN_DRAW_DELAY_MS;

    if (tooSoon) {
        throw new DrawTooSoonError();
    }
}

function assertWinnersCountFits(kind: RoomRow["kind"], winnersCount: number | null | undefined): void {
    const misplaced = winnersCount !== undefined && winnersCount !== null && kind !== "raffle";

    if (misplaced) {
        throw new InvalidWinnersCountError();
    }
}

/** Entrar, sair e mudar participantes só vale com a sala aberta e antes da hora do sorteio. */
export function isJoinable(room: RoomRow): boolean {
    const beforeDraw = room.drawAt.getTime() > Date.now();

    return room.status === "open" && beforeDraw;
}

/** "Sortear agora" vale com a sala aberta mesmo antes da hora marcada. */
export function assertOpen(room: RoomRow): void {
    if (room.status !== "open") {
        throw new RoomClosedError();
    }
}

export function assertJoinable(room: RoomRow): void {
    if (!isJoinable(room)) {
        throw new RoomClosedError();
    }
}

/**
 * Trava a sala e confirma, na mesma instrução, que ela ainda aceita mudar participantes (aberta e antes da hora).
 * A trava segura o sorteio: ele só lê a lista de gente depois que esta transação termina.
 */
export async function lockJoinableRoom(tx: Tx, roomId: string): Promise<void> {
    const locked = await tx
        .update(rooms)
        .set({ updatedAt: new Date() })
        .where(and(eq(rooms.id, roomId), eq(rooms.status, "open"), gt(rooms.drawAt, sql`now()`)))
        .returning({ id: rooms.id });

    if (locked.length === 0) {
        throw new RoomClosedError();
    }
}

export async function assertRoomHasSpace(tx: Tx, roomId: string): Promise<void> {
    const [row] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(roomMembers)
        .where(eq(roomMembers.roomId, roomId));

    if (row && row.total >= MAX_MEMBERS) {
        throw new RoomFullError();
    }
}

/** Sala que a pessoa vê (dona ou participante); para qualquer outra, a sala "não existe". */
export async function getRoomAccess(roomId: string, userId: string): Promise<RoomAccess> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, roomId));

    if (!room) {
        throw new RoomNotFoundError();
    }

    const [member] = await db
        .select({ userId: roomMembers.userId })
        .from(roomMembers)
        .where(and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, userId)));

    const isOwner = room.ownerId === userId;
    const isMember = member !== undefined;

    if (!isOwner && !isMember) {
        throw new RoomNotFoundError();
    }

    return {
        room,
        isOwner,
        isMember,
    };
}

export async function requireOwnedRoom(roomId: string, userId: string): Promise<RoomRow> {
    const access = await getRoomAccess(roomId, userId);

    if (!access.isOwner) {
        throw new NotRoomOwnerError();
    }

    return access.room;
}

/** A sala só muda enquanto está aberta ou falhou (falhou volta a abrir com data nova). */
async function requireManageableRoom(roomId: string, userId: string): Promise<RoomRow> {
    const room = await requireOwnedRoom(roomId, userId);
    const manageable = MANAGEABLE_STATUSES.includes(room.status);

    if (!manageable) {
        throw new RoomClosedError();
    }

    return room;
}

/**
 * Grava só se a sala ainda está aberta ou falha: se o sorteio (ou outro pedido) mudou a situação depois da leitura,
 * nenhuma linha muda e a pessoa recebe "sala fechada" em vez de desfazer o sorteio.
 */
async function updateManageable(roomId: string, patch: Partial<RoomRow>): Promise<void> {
    const updated = await db
        .update(rooms)
        .set(patch)
        .where(and(eq(rooms.id, roomId), inArray(rooms.status, MANAGEABLE_STATUSES)))
        .returning({ id: rooms.id });

    if (updated.length === 0) {
        throw new RoomClosedError();
    }
}

async function memberCounts(roomIds: string[]): Promise<Map<string, number>> {
    if (roomIds.length === 0) {
        return new Map();
    }

    const rows = await db
        .select({
            roomId: roomMembers.roomId,
            total: sql<number>`count(*)::int`,
        })
        .from(roomMembers)
        .where(inArray(roomMembers.roomId, roomIds))
        .groupBy(roomMembers.roomId);

    return new Map(rows.map((row) => [row.roomId, row.total]));
}

function summaryOf(room: RoomRow, viewerId: string, memberCount: number): RoomSummary {
    return {
        id: room.id,
        code: room.code,
        name: room.name,
        kind: room.kind,
        status: room.status,
        drawAt: room.drawAt.toISOString(),
        isOwner: room.ownerId === viewerId,
        memberCount,
    };
}

async function loadMembers(room: RoomRow): Promise<RoomMember[]> {
    const rows = await db
        .select({
            id: users.id,
            name: users.name,
            wishlist: roomMembers.wishlist,
            avatarVersion: avatars.version,
        })
        .from(roomMembers)
        .innerJoin(users, eq(users.id, roomMembers.userId))
        .leftJoin(avatars, eq(avatars.userId, users.id))
        .where(eq(roomMembers.roomId, room.id))
        .orderBy(roomMembers.joinedAt);

    const showWishlists = room.wishlistVisibility === "everyone";

    return rows.map((row) => {
        const member: RoomMember = {
            id: row.id,
            name: row.name,
            avatarUrl: avatarUrlOf(row.id, row.avatarVersion),
        };

        if (showWishlists) {
            member.wishlist = row.wishlist;
        }

        return member;
    });
}

export async function getRoomDetail(roomId: string, viewerId: string): Promise<RoomDetail> {
    const { room, isOwner } = await getRoomAccess(roomId, viewerId);
    const members = await loadMembers(room);
    const mine = await db
        .select({ wishlist: roomMembers.wishlist })
        .from(roomMembers)
        .where(and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, viewerId)));

    const detail: RoomDetail = {
        ...summaryOf(room, viewerId, members.length),
        budgetCents: room.budgetCents,
        message: room.message,
        winnersCount: room.winnersCount,
        wishlistVisibility: room.wishlistVisibility,
        failureReason: room.failureReason,
        members,
        myWishlist: mine[0]?.wishlist ?? "",
    };

    const countsSeen = isOwner && room.status === "drawn" && room.kind !== "raffle";

    if (countsSeen) {
        detail.seenCount = await countSeen(room.id);
    }

    return detail;
}

export async function listMyRooms(userId: string): Promise<RoomSummary[]> {
    const memberOf = db.select({ id: roomMembers.roomId }).from(roomMembers).where(eq(roomMembers.userId, userId));

    const found = await db
        .select()
        .from(rooms)
        .where(or(eq(rooms.ownerId, userId), inArray(rooms.id, memberOf)))
        .orderBy(desc(rooms.drawAt));

    const counts = await memberCounts(found.map((room) => room.id));

    return found.map((room) => summaryOf(room, userId, counts.get(room.id) ?? 0));
}

export async function getRoomPreview(code: string): Promise<RoomPreview> {
    const [room] = await db.select().from(rooms).where(eq(rooms.code, code));

    if (!room) {
        throw new RoomNotFoundError();
    }

    const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, room.ownerId));
    const counts = await memberCounts([room.id]);

    return {
        code: room.code,
        name: room.name,
        kind: room.kind,
        drawAt: room.drawAt.toISOString(),
        ownerName: owner?.name ?? "",
        memberCount: counts.get(room.id) ?? 0,
        status: room.status,
    };
}

export async function createRoom(ownerId: string, input: CreateRoom): Promise<RoomDetail> {
    const drawAt = new Date(input.drawAt);

    assertDrawAtFar(drawAt);
    assertWinnersCountFits(input.kind, input.winnersCount);

    const code = await newUniqueCode();
    const passwordHash = await hashSecret(input.password);

    const roomId = await db.transaction(async (tx) => {
        const [room] = await tx
            .insert(rooms)
            .values({
                code,
                ownerId,
                name: input.name,
                kind: input.kind,
                passwordHash,
                drawAt,
                budgetCents: input.budgetCents,
                message: input.message,
                winnersCount: input.winnersCount,
                wishlistVisibility: input.kind === "secret_friend" ? input.wishlistVisibility : "disabled",
            })
            .returning({ id: rooms.id });

        const created = room as { id: string };

        await tx.insert(roomMembers).values({
            roomId: created.id,
            userId: ownerId,
        });

        return created.id;
    });

    return getRoomDetail(roomId, ownerId);
}

async function buildPatch(room: RoomRow, input: UpdateRoom): Promise<Partial<RoomRow>> {
    const patch: Partial<RoomRow> = {
        updatedAt: new Date(),
    };

    for (const field of PLAIN_FIELDS) {
        if (input[field] !== undefined) {
            Object.assign(patch, { [field]: input[field] });
        }
    }

    const changesWishlist = input.wishlistVisibility !== undefined && room.kind === "secret_friend";

    if (changesWishlist) {
        patch.wishlistVisibility = input.wishlistVisibility;
    }

    if (input.password !== undefined) {
        patch.passwordHash = await hashSecret(input.password);
    }

    if (input.drawAt !== undefined) {
        patch.drawAt = new Date(input.drawAt);
    }

    const reopens = room.status === "failed" && input.drawAt !== undefined;

    if (reopens) {
        patch.status = "open";
        patch.failureReason = null;
    }

    return patch;
}

export async function updateRoom(roomId: string, userId: string, input: UpdateRoom): Promise<RoomDetail> {
    const room = await requireManageableRoom(roomId, userId);

    if (input.drawAt !== undefined) {
        assertDrawAtFar(new Date(input.drawAt));
    }

    assertWinnersCountFits(room.kind, input.winnersCount);

    const patch = await buildPatch(room, input);

    await updateManageable(roomId, patch);

    return getRoomDetail(roomId, userId);
}

export async function cancelRoom(roomId: string, userId: string): Promise<void> {
    await requireManageableRoom(roomId, userId);

    await updateManageable(roomId, {
        status: "canceled",
        updatedAt: new Date(),
    });
}

/** O código antigo para de valer na hora: quem tinha o link velho não entra mais. */
export async function rotateCode(roomId: string, userId: string): Promise<RoomDetail> {
    await requireManageableRoom(roomId, userId);

    const code = await newUniqueCode();

    await updateManageable(roomId, {
        code,
        updatedAt: new Date(),
    });

    return getRoomDetail(roomId, userId);
}
