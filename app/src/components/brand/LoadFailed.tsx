"use client";

import { Button } from "@sorteios/ui/components/button";
import { SECONDARY_BUTTON } from "@/components/account/styles";
import { GiftCard } from "@/components/brand/GiftCard";

interface LoadFailedProps {
    message: string;
    onRetry: () => void;
}

/** A tela não conseguiu carregar: diz o motivo e deixa tentar de novo, em vez de ficar no esqueleto para sempre. */
export function LoadFailed({ message, onRetry }: LoadFailedProps) {
    return (
        <GiftCard className="flex flex-col gap-4">
            <p>{message}</p>

            <Button
                type="button"
                variant="outline"
                onClick={onRetry}
                className={SECONDARY_BUTTON}
            >
                Tentar de novo
            </Button>
        </GiftCard>
    );
}
