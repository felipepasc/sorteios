"use client";

import type { DrawResult, RoomDetail } from "@sorteios/common";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { GiftCard } from "@/components/brand/GiftCard";
import { EnemyReveal } from "@/components/reveal/EnemyReveal";
import { GiftReveal } from "@/components/reveal/GiftReveal";
import { RaffleReveal } from "@/components/reveal/RaffleReveal";
import { useApi } from "@/lib/swr";
import { hasWishlist } from "@/lib/utils/rooms";

function RevealSkeleton() {
    return (
        <div className="flex flex-col items-center gap-5">
            <Skeleton className="h-[310px] w-[240px] rounded-[1.6rem] bg-white/20" />
            <Skeleton className="h-12 w-48 rounded-[1rem] bg-white/20" />
        </div>
    );
}

function ResultResolved({ room, result }: { room: RoomDetail; result: DrawResult }) {
    if (result.kind === "raffle") {
        return (
            <RaffleReveal
                roomId={room.id}
                winners={result.winners}
            />
        );
    }

    if (result.kind === "secret_enemy") {
        return (
            <EnemyReveal
                roomId={room.id}
                receiver={result.receiver}
            />
        );
    }

    return (
        <GiftReveal
            roomId={room.id}
            receiver={result.receiver}
            showWishlist={hasWishlist(room)}
        />
    );
}

/** O resultado do sorteio na tela da sala: busca o que a pessoa tirou e toca a revelação do tipo da sala. */
export function RoomReveal({ room }: { room: RoomDetail }) {
    const { data: result, error } = useApi<DrawResult>(`/rooms/${room.id}/result`);

    if (error) {
        return (
            <GiftCard className="flex flex-col gap-2">
                <h2 className="font-display text-2xl font-extrabold leading-none">O sorteio já aconteceu</h2>

                <p className="text-faded">{error.message}</p>
            </GiftCard>
        );
    }

    if (!result) {
        return <RevealSkeleton />;
    }

    return (
        <ResultResolved
            room={room}
            result={result}
        />
    );
}
