"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { motion, type Transition } from "motion/react";
import type { BrandVariant } from "@/components/brand/StripedBackground";

interface BoxPalette {
    base: string;
    lid: string;
    tie: string;
    outline: string;
}

const PALETTES: Record<BrandVariant, BoxPalette> = {
    gift: {
        base: "#D7263D",
        lid: "#E8394E",
        tie: "#F2B134",
        outline: "transparent",
    },
    enemy: {
        base: "#23212B",
        lid: "#2E2B3A",
        tie: "#B6F03C",
        outline: "rgba(255,255,255,.22)",
    },
};

interface Timing {
    lid: Transition;
    card: Transition;
    burstDelayMs: number;
}

const TIMINGS: Record<BrandVariant, Timing> = {
    gift: {
        lid: { duration: 0.9, ease: [0.3, 1.6, 0.5, 1] },
        card: { duration: 1, delay: 0.35, ease: [0.2, 1.3, 0.4, 1] },
        burstDelayMs: 700,
    },
    enemy: {
        lid: { duration: 0.35, ease: "easeOut" },
        card: { type: "spring", stiffness: 320, damping: 8, mass: 0.8, delay: 0.1 },
        burstDelayMs: 350,
    },
};

const INSTANT: Transition = { duration: 0 };

const LID_AWAY = { x: 40, y: -260, rotate: 28, opacity: 0 };
const LID_ON = { x: 0, y: 0, rotate: 0, opacity: 1 };
const CARD_RISEN = { y: -80, scale: 1 };
const CARD_HIDDEN = { y: 0, scale: 0.6 };

const TEASE = {
    x: [0, -7, 7, -7, 7, -5, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    rotate: [0, -3, 3, -3, 3, -2, 2, 0, 0, 0, 0, 0, 0, 0, 0],
    y: [0, 0, 0, 0, 0, 0, 0, 0, -34, 0, -34, 0, -46, 0, 0],
};
const TEASE_TRANSITION: Transition = { duration: 1.9, ease: "easeInOut" };
const AT_REST = { x: 0, y: 0, rotate: 0 };

interface RevealBoxProps {
    variant: BrandVariant;
    open: boolean;
    instant: boolean;
    onBurst?: () => void;
    onDone?: () => void;
    children: ReactNode;
}

function Bow() {
    const loop = "absolute top-0 h-[30px] w-[34px] rounded-[50%_50%_10%_50%] border-8 border-(--tie)";

    return (
        <span
            aria-hidden
            className="absolute -top-3.5 left-1/2 h-[34px] w-[70px] -translate-x-1/2"
        >
            <span className={`${loop} left-0 -rotate-20`} />
            <span className={`${loop} right-0 rotate-20 -scale-x-100`} />
        </span>
    );
}

function Stripe() {
    return <span className="absolute inset-y-0 left-1/2 w-[26px] -translate-x-1/2 bg-(--tie)" />;
}

/** Quando o presente abre depois de montado: avisa o confete e o fim do movimento. */
function useOpenSignals(lifted: boolean, startedOpen: boolean, burstDelayMs: number, onBurst?: () => void) {
    useEffect(() => {
        if (!lifted || startedOpen) {
            return;
        }

        const timer = setTimeout(() => onBurst?.(), burstDelayMs);

        return () => clearTimeout(timer);
    }, [lifted, startedOpen, burstDelayMs, onBurst]);
}

/**
 * A caixa de presente: a tampa voa e o cartão sobe de dentro dela. No inimigo, antes disso a caixa treme e dá pulinhos
 * e o cartão sai como boneco de mola. Se já nasce aberta (ou sem movimento), não anima nada.
 */
export function RevealBox({ variant, open, instant, onBurst, onDone, children }: RevealBoxProps) {
    const [startedOpen] = useState(open);
    const [teasing, setTeasing] = useState(false);
    const [lifted, setLifted] = useState(open);
    const shouldTease = variant === "enemy" && !instant;
    const timing = TIMINGS[variant];
    const palette = PALETTES[variant];

    useOpenSignals(lifted, startedOpen, timing.burstDelayMs, onBurst);

    useEffect(() => {
        if (!open || lifted) {
            return;
        }

        if (shouldTease) {
            setTeasing(true);
        } else {
            setLifted(true);
        }
    }, [open, lifted, shouldTease]);

    function teaseEnded() {
        if (!teasing) {
            return;
        }

        setTeasing(false);
        setLifted(true);
    }

    function cardEnded() {
        if (lifted && !startedOpen) {
            onDone?.();
        }
    }

    const style = {
        "--box": palette.base,
        "--lid": palette.lid,
        "--tie": palette.tie,
        "--outline": palette.outline,
    } as CSSProperties;

    return (
        <div
            style={style}
            className="relative mx-auto mt-2 h-[310px] w-[240px]"
        >
            <motion.div
                className="absolute inset-x-0 bottom-0 h-[170px]"
                animate={teasing ? { ...TEASE, transition: TEASE_TRANSITION } : { ...AT_REST, transition: INSTANT }}
                onAnimationComplete={teaseEnded}
            >
                <motion.div
                    aria-hidden={!lifted}
                    className="absolute inset-x-[14px] bottom-5 z-10 flex h-[200px] origin-bottom flex-col items-center justify-center gap-1 rounded-2xl bg-white p-3 text-center text-pine shadow-lg in-data-[brand=enemy]:text-plum"
                    initial={false}
                    animate={lifted ? CARD_RISEN : CARD_HIDDEN}
                    transition={instant ? INSTANT : timing.card}
                    onAnimationComplete={cardEnded}
                >
                    {children}
                </motion.div>

                <div
                    aria-hidden
                    className="absolute inset-x-2.5 bottom-0 top-10 z-20 overflow-hidden rounded-[10px] bg-(--box) shadow-[inset_0_0_0_2px_var(--outline)]"
                >
                    <Stripe />
                </div>

                <motion.div
                    aria-hidden
                    className="absolute inset-x-0 top-[18px] z-30 h-10 rounded-[10px] bg-(--lid) shadow-[inset_0_0_0_2px_var(--outline)]"
                    initial={false}
                    animate={lifted ? LID_AWAY : LID_ON}
                    transition={instant ? INSTANT : timing.lid}
                >
                    <Stripe />

                    <Bow />
                </motion.div>
            </motion.div>
        </div>
    );
}
