import type { BrandVariant } from "@/components/brand/StripedBackground";
import { cn } from "@/lib/utils";

const COLORS: Record<BrandVariant, string> = {
    gift: "bg-cranberry",
    enemy: "bg-lime",
};

interface RibbonProps {
    variant?: BrandVariant;
    className?: string;
}

/** Fita vertical que corta o cartão ao meio; o conteúdo do cartão passa por cima dela. */
export function Ribbon({ variant = "gift", className }: RibbonProps) {
    return (
        <span
            aria-hidden
            className={cn("pointer-events-none absolute -top-3.5 -bottom-3.5 left-1/2 w-[18px] -translate-x-1/2 rounded", COLORS[variant], className)}
        />
    );
}
