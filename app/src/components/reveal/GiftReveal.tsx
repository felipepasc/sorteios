"use client";

import type { DrawReceiver } from "@sorteios/common";
import { BoxReveal } from "@/components/reveal/BoxReveal";
import { ReceiverCard } from "@/components/reveal/ReceiverCard";

interface GiftRevealProps {
    roomId: string;
    receiver: DrawReceiver;
    showWishlist: boolean;
}

export function GiftReveal({ roomId, receiver, showWishlist }: GiftRevealProps) {
    const wishlist = receiver.wishlist.trim();
    const hasWishlist = showWishlist && wishlist !== "";

    return (
        <BoxReveal
            roomId={roomId}
            variant="gift"
            openLabel="Abrir presente"
            announcement={`Você tirou ${receiver.name}.`}
            card={
                <ReceiverCard
                    receiver={receiver}
                    label="Você tirou"
                />
            }
            after={
                hasWishlist && (
                    <div className="rounded-[1.2rem] bg-white/10 p-4 text-left">
                        <p className="mb-1 font-bold">O que {receiver.name} quer</p>

                        <p className="whitespace-pre-line leading-relaxed">{wishlist}</p>
                    </div>
                )
            }
        />
    );
}
