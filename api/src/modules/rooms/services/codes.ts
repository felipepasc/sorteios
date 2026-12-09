import { randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/core/db";
import { rooms } from "@/modules/rooms/schema";

/** Sem 0/O, 1/I/L: o código se lê e se digita sem dúvida. */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 8;

const MAX_ATTEMPTS = 10;

export function randomCode(): string {
    let code = "";

    for (let index = 0; index < CODE_LENGTH; index += 1) {
        code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    }

    return code;
}

/** Um código que nenhuma sala usa. O índice único segura a corrida rara entre dois pedidos iguais. */
export async function newUniqueCode(): Promise<string> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
        const code = randomCode();
        const [taken] = await db.select({ id: rooms.id }).from(rooms).where(eq(rooms.code, code));

        if (!taken) {
            return code;
        }
    }

    throw new Error("Não foi possível gerar um código de sala livre.");
}

/** O código como o schema o normaliza (sem espaços, em maiúsculas): `abcd1234`, ` ABCD1234` e `ABCD1234 ` são o mesmo. */
export function normalizeCode(code: string): string {
    return code.trim().toUpperCase();
}

export async function findRoomIdByCode(code: string): Promise<string | null> {
    const [room] = await db.select({ id: rooms.id }).from(rooms).where(eq(rooms.code, normalizeCode(code)));

    return room?.id ?? null;
}
