import { eq } from "drizzle-orm";
import { auth } from "@/modules/accounts/auth";
import { client, db } from "@/core/db";
import { env } from "@/core/env";
import { users } from "@/modules/accounts/schema";
import { rooms } from "@/modules/rooms/schema";
import { joinRoom } from "@/modules/rooms/services/membership";
import { createRoom } from "@/modules/rooms/services/rooms";
import type { CreateRoom } from "@sorteios/common";

const PASSWORD = "sorteio123";
const ROOM_PASSWORD = "amigos";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const PEOPLE = [
    {
        name: "Ana",
        email: "ana@sorteios.dev",
    },
    {
        name: "Bruno",
        email: "bruno@sorteios.dev",
    },
    {
        name: "Carla",
        email: "carla@sorteios.dev",
    },
];

const ROOMS: Pick<CreateRoom, "name" | "kind">[] = [
    {
        name: "Amigo secreto da turma",
        kind: "secret_friend",
    },
    {
        name: "Amigo oculto do mal",
        kind: "secret_enemy",
    },
    {
        name: "Sorteio de fim de ano",
        kind: "raffle",
    },
];

function assertLocalDatabase(): void {
    const host = new URL(env.POSTGRES_URL).hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1";

    if (!isLocal) {
        throw new Error(`O seed só roda em banco local (POSTGRES_URL aponta para ${host}).`);
    }
}

async function findUserId(email: string): Promise<string | undefined> {
    const [row] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));

    return row?.id;
}

async function ensureUser(person: (typeof PEOPLE)[number]): Promise<string> {
    const existing = await findUserId(person.email);

    if (existing) {
        return existing;
    }

    const created = await auth.api.signUpEmail({
        body: {
            name: person.name,
            email: person.email,
            password: PASSWORD,
        },
    });

    await db.update(users).set({ onboardedAt: new Date() }).where(eq(users.id, created.user.id));

    return created.user.id;
}

async function findRoomCode(ownerId: string, name: string): Promise<string | undefined> {
    const owned = await db.select().from(rooms).where(eq(rooms.ownerId, ownerId));

    return owned.find((room) => room.name === name)?.code;
}

async function ensureRoom(ownerId: string, memberIds: string[], template: (typeof ROOMS)[number]): Promise<string> {
    const existing = await findRoomCode(ownerId, template.name);

    if (existing) {
        return existing;
    }

    const room = await createRoom(ownerId, {
        ...template,
        password: ROOM_PASSWORD,
        drawAt: new Date(Date.now() + ONE_DAY_MS).toISOString(),
        wishlistVisibility: "everyone",
    });

    for (const memberId of memberIds) {
        await joinRoom(room.code, memberId, ROOM_PASSWORD);
    }

    return room.code;
}

async function main(): Promise<void> {
    assertLocalDatabase();

    const ids: string[] = [];

    for (const person of PEOPLE) {
        ids.push(await ensureUser(person));
    }

    const [ownerId, ...others] = ids as [string, ...string[]];

    for (const template of ROOMS) {
        const code = await ensureRoom(ownerId, others, template);

        console.log(`${template.kind}: ${code} (senha ${ROOM_PASSWORD})`);
    }

    console.log(`Logins: ${PEOPLE.map((person) => person.email).join(", ")} (senha ${PASSWORD})`);
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => client.end());
