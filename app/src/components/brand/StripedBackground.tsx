import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BrandVariant = "gift" | "enemy";

const STRIPES: Record<BrandVariant, { first: string; second: string }> = {
    gift: {
        first: "var(--pine)",
        second: "var(--pine-2)",
    },
    enemy: {
        first: "var(--graphite)",
        second: "var(--plum)",
    },
};

interface StripedBackgroundProps {
    variant?: BrandVariant;
    className?: string;
    children: ReactNode;
}

export function StripedBackground({ variant = "gift", className, children }: StripedBackgroundProps) {
    const { first, second } = STRIPES[variant];

    const style: CSSProperties = {
        backgroundImage: `repeating-linear-gradient(135deg, ${first} 0 26px, ${second} 26px 52px)`,
    };

    return (
        <div
            style={style}
            data-brand={variant}
            className={cn("min-h-dvh w-full overflow-x-hidden text-white", className)}
        >
            {children}
        </div>
    );
}
