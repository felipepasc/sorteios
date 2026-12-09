import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import type { CreateRoom, RoomDetail } from "@sorteios/common";
import { db } from "@/core/db";
import { users } from "@/modules/accounts/schema";
import { roomMembers, rooms } from "@/modules/rooms/schema";
import { createRoom } from "@/modules/rooms/services/rooms";
import { signedInUser, type SignedInUser } from "@test/support/users";

export const ROOM_PASSWORD = "senha-da-sala";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function roomInputWith(overrides: Partial<CreateRoom> = {}): CreateRoom {
    return {
        name: "Natal da família",
        kind: "secret_friend",
        password: ROOM_PASSWORD,
        drawAt: new Date(Date.now() + ONE_DAY_MS).toISOString(),
        wishlistVisibility: "everyone",
        ...overrides,
    };
}

/** Sala aberta, criada pelo dono (que já entra como participante). */
export function makeRoom(owner: SignedInUser, overrides: Partial<CreateRoom> = {}): Promise<RoomDetail> {
    return createRoom(owner.id, roomInputWith(overrides));
}

/** Põe a pessoa na sala direto no banco, sem passar pela senha. */
export async function addMember(roomId: string, user: SignedInUser): Promise<void> {
    await db.insert(roomMembers).values({
        roomId,
        userId: user.id,
    });
}

/** Faz a hora do sorteio já ter passado: a api não aceita data assim, então grava direto. */
export async function backdateDrawAt(roomId: string): Promise<void> {
    await db
        .update(rooms)
        .set({ drawAt: new Date(Date.now() - 60_000) })
        .where(eq(rooms.id, roomId));
}

/** Põe `count` contas de mentira na sala, direto no banco: serve para encher a sala sem cadastrar uma a uma. */
export async function fillWithStrangers(roomId: string, count: number): Promise<void> {
    const ids = Array.from({ length: count }, () => randomUUID());

    await db.insert(users).values(
        ids.map((id) => ({
            id,
            name: `Estranho ${id.slice(0, 4)}`,
            email: `${id}@example.com`,
        })),
    );

    await db.insert(roomMembers).values(ids.map((userId) => ({ roomId, userId })));
}

export interface FilledRoom {
    room: RoomDetail;
    guests: SignedInUser[];
}

/** Sala do dono com `guestCount` convidados já dentro (o dono também participa). */
export async function makeFilledRoom(
    app: FastifyInstance,
    owner: SignedInUser,
    guestCount: number,
    overrides: Partial<CreateRoom> = {},
): Promise<FilledRoom> {
    const room = await makeRoom(owner, overrides);
    const guests: SignedInUser[] = [];

    for (let index = 0; index < guestCount; index += 1) {
        const guest = await signedInUser(app);

        await addMember(room.id, guest);
        guests.push(guest);
    }

    return {
        room,
        guests,
    };
}
