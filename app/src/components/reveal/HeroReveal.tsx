"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import type { DrawReceiver } from "@sorteios/common";
import { burstConfetti } from "@/components/reveal/confetti";
import { ReceiverCard } from "@/components/reveal/ReceiverCard";
import { RevealBox } from "@/components/reveal/RevealBox";

const OPEN_AFTER_MS = 900;

const SAMPLE: DrawReceiver = {
    id: "sample",
    name: "Carla",
    avatarUrl: null,
    wishlist: "",
    deleted: false,
};

/** A caixa da página inicial: abre sozinha uma vez, com um nome de exemplo. */
export function HeroReveal() {
    const reduced = useReducedMotion() === true;
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setOpen(true), reduced ? 0 : OPEN_AFTER_MS);

        return () => clearTimeout(timer);
    }, [reduced]);

    return (
        <div className="flex flex-col items-center gap-3">
            <RevealBox
                variant="gift"
                open={open}
                instant={reduced}
                onBurst={() => void burstConfetti("gift")}
            >
                <ReceiverCard
                    receiver={SAMPLE}
                    label="Você tirou"
                />
            </RevealBox>

            <p className="text-sm font-medium text-white/80">Assim é a hora de abrir o seu presente.</p>
        </div>
    );
}
