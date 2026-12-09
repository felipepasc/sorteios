"use client";

import type { ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@sorteios/ui/components/button";
import type { BrandVariant } from "@/components/brand/StripedBackground";
import { cn } from "@/lib/utils";

const OPEN_STYLES: Record<BrandVariant, string> = {
    gift: "bg-cranberry text-white hover:bg-cranberry/90",
    enemy: "bg-lime text-graphite hover:bg-lime/90",
};

const BASE = "h-12 min-w-48 rounded-[1rem] px-6 text-base font-bold";

interface OpenButtonProps {
    variant: BrandVariant;
    onClick: () => void;
    children: ReactNode;
}

export function OpenButton({ variant, onClick, children }: OpenButtonProps) {
    return (
        <Button
            type="button"
            onClick={onClick}
            className={cn(BASE, OPEN_STYLES[variant])}
        >
            {children}
        </Button>
    );
}

export function ReplayButton({ onClick }: { onClick: () => void }) {
    return (
        <Button
            type="button"
            variant="ghost"
            onClick={onClick}
            className="h-11 gap-2 rounded-[1rem] border-2 border-white/40 px-5 font-bold text-white hover:bg-white/10 hover:text-white"
        >
            <RotateCcw
                className="size-4"
                aria-hidden
            />
            Ver de novo
        </Button>
    );
}
