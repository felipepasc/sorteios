import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/core/db";
import { NotFoundError } from "@/core/errors";
import { accounts, avatars, passkeys, sessions, users } from "@/modules/accounts/schema";
import { revokeUserTokens } from "@/modules/accounts/services/revoked-users";
import { onUserDeleted } from "@/modules/rooms/services/membership";
import type { Profile, UpdateProfile } from "@sorteios/common";

const DELETED_NAME = "Conta apagada";

export function avatarUrlOf(userId: string, version: string | null): string | null {
    if (!version) return null;

    return `/api/avatars/${userId}?v=${version}`;
}

export async function getProfile(userId: string): Promise<Profile> {
    const [row] = await db
        .select({
            id: users.id,
            email: users.email,
            name: users.name,
            onboardedAt: users.onboardedAt,
            avatarVersion: avatars.version,
        })
        .from(users)
        .leftJoin(avatars, eq(avatars.userId, users.id))
        .where(eq(users.id, userId));

    if (!row) {
        throw new NotFoundError("user_not_found", "Conta não encontrada.");
    }

    const [credential] = await db
        .select({ id: accounts.id })
        .from(accounts)
        .where(and(eq(accounts.userId, userId), eq(accounts.providerId, "credential"), isNotNull(accounts.password)));

    return {
        id: row.id,
        email: row.email,
        name: row.name,
        avatarUrl: avatarUrlOf(row.id, row.avatarVersion),
        onboarded: row.onboardedAt !== null,
        hasPassword: credential !== undefined,
    };
}

export async function updateProfile(userId: string, input: UpdateProfile): Promise<Profile> {
    if (input.name !== undefined) {
        await db
            .update(users)
            .set({
                name: input.name,
                updatedAt: new Date(),
            })
            .where(eq(users.id, userId));
    }

    if (input.onboarded) {
        // Só preenche se ainda estiver vazio: a data é a do primeiro acesso.
        await db
            .update(users)
            .set({ onboardedAt: new Date() })
            .where(and(eq(users.id, userId), isNull(users.onboardedAt)));
    }

    return getProfile(userId);
}

/**
 * Apaga a pessoa sem apagar a linha: o que ela organizou e sorteou continua existindo, só sem dados dela.
 * Sai das salas antes de anonimizar: se algo falhar no meio, a conta ainda existe e dá para repetir.
 */
export async function anonymizeUser(userId: string): Promise<void> {
    await onUserDeleted(userId);

    await db.transaction(async (tx) => {
        await tx
            .update(users)
            .set({
                name: DELETED_NAME,
                email: `deleted+${userId}@invalid`,
                image: null,
                deletedAt: new Date(),
                updatedAt: new Date(),
            })
            .where(eq(users.id, userId));

        await tx.delete(avatars).where(eq(avatars.userId, userId));
        await tx.delete(accounts).where(eq(accounts.userId, userId));
        await tx.delete(sessions).where(eq(sessions.userId, userId));
        await tx.delete(passkeys).where(eq(passkeys.userId, userId));
    });

    revokeUserTokens(userId);
}
