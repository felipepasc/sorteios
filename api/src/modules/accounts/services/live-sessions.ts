import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/core/db";
import { sessions } from "@/modules/accounts/schema";

const CACHE_MS = 30 * 1000;
const PRUNE_ABOVE = 10_000;

const confirmedAt = new Map<string, number>();

function prune(now: number): void {
    for (const [sessionId, at] of confirmedAt) {
        if (now - at >= CACHE_MS) {
            confirmedAt.delete(sessionId);
        }
    }
}

/**
 * O JWT dura 15 minutos, mas a sessão que o gerou pode ter acabado (sair, sair de todos os aparelhos, trocar a senha).
 * Só "sessão viva" fica no cache, por 30 segundos; quem muda sessões chama `forgetLiveSessions`.
 */
export async function isSessionLive(sessionId: string): Promise<boolean> {
    const now = Date.now();
    const checked = confirmedAt.get(sessionId);

    if (checked !== undefined && now - checked < CACHE_MS) {
        return true;
    }

    const [row] = await db
        .select({ id: sessions.id })
        .from(sessions)
        .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, sql`now()`)));

    if (!row) {
        confirmedAt.delete(sessionId);

        return false;
    }

    if (confirmedAt.size > PRUNE_ABOVE) {
        prune(now);
    }

    confirmedAt.set(sessionId, now);

    return true;
}

export function forgetLiveSessions(): void {
    confirmedAt.clear();
}
