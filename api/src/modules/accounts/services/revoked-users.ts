const JWT_LIFETIME_MS = 15 * 60 * 1000;

const revokedUntil = new Map<string, number>();

/**
 * Quem apagou a conta perde o JWT na hora, sem esperar os 15 minutos dele. Fica na memória: com mais de uma
 * instância da api isto precisa ir para o banco.
 */
export function revokeUserTokens(userId: string): void {
    revokedUntil.set(userId, Date.now() + JWT_LIFETIME_MS);
}

export function isUserRevoked(userId: string): boolean {
    const until = revokedUntil.get(userId);

    if (until === undefined) return false;

    if (until < Date.now()) {
        revokedUntil.delete(userId);

        return false;
    }

    return true;
}
