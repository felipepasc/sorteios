"use client";

import type { DrawReceiver } from "@sorteios/common";
import { BoxReveal } from "@/components/reveal/BoxReveal";
import { enemyLine } from "@/components/reveal/enemy-lines";
import { ReceiverCard } from "@/components/reveal/ReceiverCard";

interface EnemyRevealProps {
    roomId: string;
    receiver: DrawReceiver;
}

export function EnemyReveal({ roomId, receiver }: EnemyRevealProps) {
    const line = enemyLine(`${roomId}:${receiver.id}`, receiver.name);

    return (
        <BoxReveal
            roomId={roomId}
            variant="enemy"
            openLabel="Abrir a caixa"
            announcement={line}
            card={
                <ReceiverCard
                    receiver={receiver}
                    label="Seu inimigo secreto"
                />
            }
            after={<p className="font-display text-2xl font-extrabold leading-tight text-lime">{line}</p>}
        />
    );
}
