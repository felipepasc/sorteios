const KEEP_MS = 60 * 60 * 1000;

export interface Counter {
    key: string;
    count: number;
    lastRequest: number;
}

const counters = new Map<string, { counter: Counter; expiresAt: number }>();

/**
 * Contadores do limite de tentativas, na memória (uma instância só). É nosso, e não o do better-auth, para os
 * testes poderem zerar. O limite confere `lastRequest` contra a janela de cada regra; aqui só se descarta o velho.
 */
export const rateLimitStore = {
    async get(key: string): Promise<Counter | null> {
        const entry = counters.get(key);

        if (!entry) return null;

        if (entry.expiresAt < Date.now()) {
            counters.delete(key);

            return null;
        }

        return entry.counter;
    },

    async set(key: string, counter: Counter): Promise<void> {
        counters.set(key, {
            counter,
            expiresAt: Date.now() + KEEP_MS,
        });
    },
};

export function resetRateLimits(): void {
    counters.clear();
}
