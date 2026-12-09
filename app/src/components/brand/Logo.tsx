import { Gift } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
    className?: string;
}

export function Logo({ className }: LogoProps) {
    return (
        <span className={cn("inline-flex items-center gap-2 font-display text-xl font-extrabold text-white", className)}>
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-cranberry">
                <Gift
                    className="size-5 text-gold"
                    aria-hidden
                />
            </span>
            Sorteios
        </span>
    );
}
