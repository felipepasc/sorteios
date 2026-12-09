"use client";

import { useCallback, useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useRevealOnce } from "@/components/reveal/useRevealOnce";

export type RevealPhase = "closed" | "playing" | "done";

const AUTO_START_MS = 450;

/**
 * Controla a vez de uma revelação: fechada, tocando ou aberta. Quem já viu (ou prefere sem movimento) entra aberta;
 * `replay` fecha de novo e abre sozinha, trocando `run` para a caixa nascer fechada.
 */
export function useReveal(roomId: string) {
    const { played, markPlayed } = useRevealOnce(roomId);
    const reduced = useReducedMotion() === true;
    const [phase, setPhase] = useState<RevealPhase>(played || reduced ? "done" : "closed");
    const [run, setRun] = useState(0);
    const [armed, setArmed] = useState(false);

    const start = useCallback(() => {
        setPhase("playing");
        markPlayed();
    }, [markPlayed]);

    const finish = useCallback(() => setPhase("done"), []);

    const replay = useCallback(() => {
        setPhase("closed");
        setRun((current) => current + 1);
        setArmed(true);
    }, []);

    useEffect(() => {
        if (!armed) {
            return;
        }

        const timer = setTimeout(() => {
            setArmed(false);
            start();
        }, AUTO_START_MS);

        return () => clearTimeout(timer);
    }, [armed, start]);

    return {
        phase,
        run,
        reduced,
        start,
        finish,
        replay,
        canReplay: phase === "done" && !reduced,
    };
}
