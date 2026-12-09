import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GiftCardProps {
    className?: string;
    children: ReactNode;
}

/** O cartão branco do papel de presente. */
export function GiftCard({ className, children }: GiftCardProps) {
    return (
        <section className={cn("sheet p-5 text-ink", className)}>
            {children}
        </section>
    );
}
