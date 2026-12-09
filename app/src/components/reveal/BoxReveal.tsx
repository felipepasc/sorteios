"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import type { BrandVariant } from "@/components/brand/StripedBackground";
import { burstConfetti } from "@/components/reveal/confetti";
import { RevealBox } from "@/components/reveal/RevealBox";
import { OpenButton, ReplayButton } from "@/components/reveal/RevealControls";
import { useReveal } from "@/components/reveal/useReveal";

interface BoxRevealProps {
    roomId: string;
    variant: BrandVariant;
    openLabel: string;
    announcement: string;
    card: ReactNode;
    after?: ReactNode;
}

/** A cena completa de uma caixa: abrir, ver o cartão, ler o que vem depois e poder ver de novo. */
export function BoxReveal({ roomId, variant, openLabel, announcement, card, after }: BoxRevealProps) {
    const reveal = useReveal(roomId);
    const closed = reveal.phase === "closed";
    const done = reveal.phase === "done";

    return (
        <div className="flex flex-col items-center gap-5 text-center">
            <RevealBox
                key={reveal.run}
                variant={variant}
                open={!closed}
                instant={reveal.reduced}
                onBurst={() => void burstConfetti(variant)}
                onDone={reveal.finish}
            >
                {card}
            </RevealBox>

            <p
                className="sr-only"
                aria-live="polite"
            >
                {closed ? "" : announcement}
            </p>

            {closed && (
                <OpenButton
                    variant={variant}
                    onClick={reveal.start}
                >
                    {openLabel}
                </OpenButton>
            )}

            {!closed && after && (
                <motion.div
                    className="w-full"
                    initial={false}
                    animate={{ opacity: done ? 1 : 0 }}
                    transition={{ duration: 0.5 }}
                >
                    {after}
                </motion.div>
            )}

            {reveal.canReplay && <ReplayButton onClick={reveal.replay} />}
        </div>
    );
}
