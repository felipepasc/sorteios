"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { DrawWinner } from "@sorteios/common";
import { MemberAvatar } from "@/components/brand/MemberAvatar";
import { burstConfetti } from "@/components/reveal/confetti";
import { OpenButton, ReplayButton } from "@/components/reveal/RevealControls";
import { useReveal } from "@/components/reveal/useReveal";
import { cn } from "@/lib/utils";

const PODIUM_SIZE = 3;
const STEP_MS = 900;
const FIRST_STEP_MS = 350;

/** Da esquerda para a direita: 2º, 1º e 3º, com o primeiro mais alto no meio. */
const PODIUM_ORDER = [2, 1, 3];

const BLOCK_HEIGHTS: Record<number, string> = {
    1: "h-28",
    2: "h-20",
    3: "h-14",
};

interface RaffleRevealProps {
    roomId: string;
    winners: DrawWinner[];
}

function ordinal(position: number): string {
    return `${position}º`;
}

function MiniBox({ open, instant }: { open: boolean; instant: boolean }) {
    const transition = instant ? { duration: 0 } : { duration: 0.6, ease: [0.3, 1.6, 0.5, 1] as const };

    return (
        <div
            aria-hidden
            className="relative h-14 w-[4.5rem]"
        >
            <span className="absolute inset-x-1 bottom-0 top-5 rounded-lg bg-cranberry">
                <span className="absolute inset-y-0 left-1/2 w-4 -translate-x-1/2 bg-gold" />
            </span>

            <motion.span
                className="absolute inset-x-0 top-2 h-5 rounded-lg bg-[#E8394E]"
                initial={false}
                animate={open ? { x: 24, y: -70, rotate: 26, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
                transition={transition}
            >
                <span className="absolute inset-y-0 left-1/2 w-4 -translate-x-1/2 bg-gold" />
            </motion.span>
        </div>
    );
}

interface PodiumColumnProps {
    winner: DrawWinner;
    open: boolean;
    instant: boolean;
}

function PodiumColumn({ winner, open, instant }: PodiumColumnProps) {
    const first = winner.position === 1;
    const transition = instant ? { duration: 0 } : { type: "spring" as const, stiffness: 260, damping: 14, delay: 0.25 };

    return (
        <li className="flex min-w-0 max-w-40 flex-1 basis-1/3 flex-col items-center justify-end">
            <motion.div
                className="flex min-h-[7.5rem] w-full flex-col items-center justify-end gap-1 pb-2 text-center"
                initial={false}
                animate={open ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 24, scale: 0.5 }}
                transition={transition}
            >
                <MemberAvatar
                    name={winner.name}
                    avatarUrl={winner.avatarUrl}
                    size="lg"
                    className={cn("ring-4", first ? "ring-gold" : "ring-white")}
                />

                <span className="w-full break-words text-sm font-bold leading-tight">{winner.name}</span>
            </motion.div>

            <MiniBox
                open={open}
                instant={instant}
            />

            <div
                className={cn(
                    "flex w-full items-start justify-center rounded-t-xl pt-2 font-display text-2xl font-extrabold",
                    BLOCK_HEIGHTS[winner.position],
                    first ? "bg-gold text-[#3B2A00]" : "bg-white text-pine",
                )}
            >
                {ordinal(winner.position)}
            </div>
        </li>
    );
}

interface PodiumProps {
    winners: DrawWinner[];
    playing: boolean;
    instant: boolean;
    startsOpen: boolean;
    onDone: () => void;
}

/** Abre uma caixa por vez, da última colocada do pódio para a primeira, e solta o confete no fim. */
function Podium({ winners, playing, instant, startsOpen, onDone }: PodiumProps) {
    const podium = winners.filter((winner) => winner.position <= PODIUM_SIZE);
    const [opened, setOpened] = useState(startsOpen ? podium.length : 0);
    const finished = opened >= podium.length;

    useEffect(() => {
        if (!playing || finished) {
            return;
        }

        const wait = opened === 0 ? FIRST_STEP_MS : STEP_MS;
        const timer = setTimeout(() => setOpened((current) => current + 1), wait);

        return () => clearTimeout(timer);
    }, [playing, finished, opened]);

    useEffect(() => {
        if (!playing || !finished) {
            return;
        }

        void burstConfetti("gift");

        const timer = setTimeout(onDone, STEP_MS);

        return () => clearTimeout(timer);
    }, [playing, finished, onDone]);

    function isOpen(position: number): boolean {
        const turn = podium.length - position;

        return turn < opened;
    }

    return (
        <ol className="flex w-full items-end justify-center gap-2">
            {PODIUM_ORDER.map((position) => {
                const winner = podium.find((item) => item.position === position);

                return winner && (
                    <PodiumColumn
                        key={winner.id}
                        winner={winner}
                        open={isOpen(winner.position)}
                        instant={instant}
                    />
                );
            })}
        </ol>
    );
}

function RestOfWinners({ winners }: { winners: DrawWinner[] }) {
    if (winners.length === 0) {
        return null;
    }

    return (
        <ol className="flex w-full flex-col gap-2 text-left">
            {winners.map((winner) => (
                <li
                    key={winner.id}
                    className="flex items-center gap-3 rounded-[1.2rem] bg-white p-3 text-ink"
                >
                    <span className="w-8 text-center font-display text-xl font-extrabold text-pine">{ordinal(winner.position)}</span>

                    <MemberAvatar
                        name={winner.name}
                        avatarUrl={winner.avatarUrl}
                        size="sm"
                    />

                    <span className="min-w-0 break-words font-bold">{winner.name}</span>
                </li>
            ))}
        </ol>
    );
}

export function RaffleReveal({ roomId, winners }: RaffleRevealProps) {
    const reveal = useReveal(roomId);
    const sorted = [...winners].sort((a, b) => a.position - b.position);
    const rest = sorted.filter((winner) => winner.position > PODIUM_SIZE);
    const closed = reveal.phase === "closed";
    const done = reveal.phase === "done";
    const names = sorted.map((winner) => winner.name).join(", ");

    return (
        <div className="flex flex-col items-center gap-5">
            <Podium
                key={reveal.run}
                winners={sorted}
                playing={reveal.phase === "playing"}
                instant={reveal.reduced}
                startsOpen={done}
                onDone={reveal.finish}
            />

            <p
                className="sr-only"
                aria-live="polite"
            >
                {closed ? "" : `Vencedores: ${names}.`}
            </p>

            {closed && (
                <OpenButton
                    variant="gift"
                    onClick={reveal.start}
                >
                    Abrir os presentes
                </OpenButton>
            )}

            {done && <RestOfWinners winners={rest} />}

            {reveal.canReplay && <ReplayButton onClick={reveal.replay} />}
        </div>
    );
}
