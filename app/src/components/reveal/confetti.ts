import type { BrandVariant } from "@/components/brand/StripedBackground";

const COLORS: Record<BrandVariant, string[]> = {
    gift: ["#D7263D", "#F2B134", "#FFFFFF", "#7FD1B9"],
    enemy: ["#B6F03C", "#3A2F57", "#FFFFFF"],
};

const BURST = {
    particleCount: 140,
    spread: 80,
    origin: { y: 0.55 },
} as const;

/** Solta o confete na cor do tema; o pacote só carrega quando alguém abre um presente. */
export async function burstConfetti(variant: BrandVariant): Promise<void> {
    const { default: confetti } = await import("canvas-confetti");

    await confetti({
        ...BURST,
        colors: COLORS[variant],
        disableForReducedMotion: true,
    });
}
