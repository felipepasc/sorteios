import { and, eq, lte, sql } from "drizzle-orm";
import { db } from "@/core/db";
import { Logger } from "@/core/logger";
import { runDrawIfDue } from "@/modules/draws/services/run";
import { rooms } from "@/modules/rooms/schema";

const DEFAULT_INTERVAL_MS = 30_000;

async function dueRoomIds(): Promise<string[]> {
    const rows = await db
        .select({ id: rooms.id })
        .from(rooms)
        .where(and(eq(rooms.status, "open"), lte(rooms.drawAt, sql`now()`)));

    return rows.map((row) => row.id);
}

/** Uma sala com problema não pode travar as outras: o erro é registrado e a fila segue. */
async function drawOne(roomId: string): Promise<void> {
    try {
        const outcome = await runDrawIfDue(roomId);

        if (outcome !== "skipped") {
            Logger.info(`[draws] sala ${roomId} sorteada: ${outcome}`);
        }
    } catch (err) {
        Logger.error(`[draws] falha ao sortear a sala ${roomId}:`, err);
    }
}

async function drawDueRooms(): Promise<void> {
    try {
        const ids = await dueRoomIds();

        for (const id of ids) {
            await drawOne(id);
        }
    } catch (err) {
        Logger.error("[draws] falha ao buscar as salas que chegaram na hora:", err);
    }
}

/** Sorteia sozinho as salas cuja hora chegou. Devolve a função que para o agendador. */
export function startDrawScheduler(intervalMs = DEFAULT_INTERVAL_MS): () => void {
    let running = false;

    const tick = async () => {
        if (running) {
            return;
        }

        running = true;

        try {
            await drawDueRooms();
        } finally {
            running = false;
        }
    };

    void tick();

    const timer = setInterval(() => void tick(), intervalMs);

    return () => clearInterval(timer);
}
