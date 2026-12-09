import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/core/db";
import { drawPairs } from "@/modules/draws/schema";

/** Quantos já abriram o resultado deles. Só o número: quem abriu fica de fora. */
export async function countSeen(roomId: string): Promise<number> {
    const [row] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(drawPairs)
        .where(and(eq(drawPairs.roomId, roomId), isNotNull(drawPairs.seenAt)));

    return row?.total ?? 0;
}
