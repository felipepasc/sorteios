"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function keyOf(roomId: string): string {
    return `sorteios:revealed:${roomId}`;
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    window.addEventListener("storage", listener);

    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
    };
}

function readPlayed(roomId: string): boolean {
    try {
        return localStorage.getItem(keyOf(roomId)) !== null;
    } catch {
        // Navegação privada pode bloquear o armazenamento: sem ele, a animação toca de novo, o que não faz mal.
        return false;
    }
}

function writePlayed(roomId: string): void {
    try {
        localStorage.setItem(keyOf(roomId), "1");
    } catch {
        // Mesmo motivo de `readPlayed`.
    }

    listeners.forEach((listener) => listener());
}

/** Lembra, neste aparelho, se a animação da revelação dessa sala já tocou. */
export function useRevealOnce(roomId: string) {
    const played = useSyncExternalStore(
        subscribe,
        () => readPlayed(roomId),
        () => false,
    );

    const markPlayed = useCallback(() => writePlayed(roomId), [roomId]);

    return {
        played,
        markPlayed,
    };
}
