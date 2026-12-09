"use client";

import { useEffect, useRef, useState } from "react";
import { Ribbon } from "@/components/brand/Ribbon";
import type { BrandVariant } from "@/components/brand/StripedBackground";
import { cn } from "@/lib/utils";

const SECOND_MS = 1000;
const MINUTE_S = 60;
const HOUR_S = 60 * MINUTE_S;
const DAY_S = 24 * HOUR_S;

const DIGIT_COLORS: Record<BrandVariant, string> = {
    gift: "text-pine",
    enemy: "text-plum",
};

interface CountdownProps {
    to: string | Date;
    onZero?: () => void;
    variant?: BrandVariant;
}

interface Remaining {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
}

function remainingUntil(target: Date): Remaining {
    const total = Math.max(0, Math.floor((target.getTime() - Date.now()) / SECOND_MS));

    return {
        days: Math.floor(total / DAY_S),
        hours: Math.floor((total % DAY_S) / HOUR_S),
        minutes: Math.floor((total % HOUR_S) / MINUTE_S),
        seconds: total % MINUTE_S,
    };
}

function isZero(remaining: Remaining): boolean {
    return remaining.days + remaining.hours + remaining.minutes + remaining.seconds === 0;
}

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

/**
 * Dias, horas, minutos e segundos até `to`, com a fita cortando o cartão. O servidor não sabe a hora do aparelho, então
 * começa em branco.
 */
export function Countdown({ to, onZero, variant = "gift" }: CountdownProps) {
    const [remaining, setRemaining] = useState<Remaining | null>(null);
    const onZeroRef = useRef(onZero);

    useEffect(() => {
        onZeroRef.current = onZero;
    }, [onZero]);

    useEffect(() => {
        const target = new Date(to);
        let notified = false;

        function tick() {
            const next = remainingUntil(target);

            setRemaining(next);

            if (isZero(next) && !notified) {
                notified = true;
                onZeroRef.current?.();
            }
        }

        tick();

        const timer = setInterval(tick, SECOND_MS);

        return () => clearInterval(timer);
    }, [to]);

    const cells = [
        { label: "dias", value: remaining?.days },
        { label: "horas", value: remaining?.hours },
        { label: "min", value: remaining?.minutes },
        { label: "seg", value: remaining?.seconds },
    ];

    return (
        <div
            role="timer"
            className={cn("relative grid grid-cols-4 rounded-[1.6rem] bg-white p-4 text-center", DIGIT_COLORS[variant])}
        >
            <Ribbon variant={variant} />

            {cells.map((cell) => (
                <div
                    key={cell.label}
                    className="relative z-10 mx-0.5 rounded-xl bg-white"
                >
                    <b className="block font-display text-3xl font-extrabold tabular-nums">
                        {cell.value === undefined ? "--" : pad(cell.value)}
                    </b>
                    <small className="text-xs text-faded">{cell.label}</small>
                </div>
            ))}
        </div>
    );
}
