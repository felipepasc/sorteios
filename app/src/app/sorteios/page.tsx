"use client";

import Link from "next/link";
import { Gift, Plus } from "lucide-react";
import type { RoomSummary } from "@sorteios/common";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { PRIMARY_BUTTON } from "@/components/account/styles";
import { GiftCard } from "@/components/brand/GiftCard";
import { PageShell } from "@/components/brand/PageShell";
import { RoomCard } from "@/components/rooms/RoomCard";
import { useApi } from "@/lib/swr";

const ACTIVE_STATUSES: RoomSummary["status"][] = ["open", "failed"];

function CreateLink({ className }: { className?: string }) {
    return (
        <Link
            href="/sorteios/novo"
            className={`${PRIMARY_BUTTON} inline-flex items-center justify-center gap-2 ${className ?? ""}`}
        >
            <Plus className="size-5" />
            Criar sorteio
        </Link>
    );
}

function EmptyState() {
    return (
        <GiftCard className="flex flex-col items-center gap-4 py-8 text-center">
            <span className="inline-flex size-16 items-center justify-center rounded-2xl bg-cranberry text-gold">
                <Gift
                    className="size-8"
                    aria-hidden
                />
            </span>

            <h2 className="font-display text-3xl font-extrabold leading-none">Nenhum sorteio por aqui ainda</h2>

            <p className="text-faded">
                Crie o primeiro, mande o link para a galera e deixe o sorteio com a gente. Se alguém te convidou, abra o link que
                recebeu.
            </p>

            <CreateLink />
        </GiftCard>
    );
}

function ListSkeleton() {
    return (
        <div className="flex flex-col gap-3">
            <Skeleton className="h-32 w-full rounded-[1.6rem] bg-white/20" />
            <Skeleton className="h-32 w-full rounded-[1.6rem] bg-white/20" />
            <Skeleton className="h-32 w-full rounded-[1.6rem] bg-white/20" />
        </div>
    );
}

function RoomGroup({ title, rooms }: { title: string; rooms: RoomSummary[] }) {
    if (rooms.length === 0) {
        return null;
    }

    return (
        <section className="flex flex-col gap-3">
            <h2 className="font-bold text-white/80">{title}</h2>

            {rooms.map((room) => (
                <RoomCard
                    key={room.id}
                    room={room}
                />
            ))}
        </section>
    );
}

export default function Page() {
    const { data: rooms, error } = useApi<RoomSummary[]>("/rooms");

    const active = rooms?.filter((room) => ACTIVE_STATUSES.includes(room.status)) ?? [];
    const finished = rooms?.filter((room) => !ACTIVE_STATUSES.includes(room.status)) ?? [];

    return (
        <PageShell title="Meus sorteios">
            {!rooms && !error && <ListSkeleton />}

            {error && <GiftCard>{error.message}</GiftCard>}

            {rooms && rooms.length === 0 && <EmptyState />}

            {rooms && rooms.length > 0 && (
                <div className="flex flex-col gap-6">
                    <CreateLink />

                    <RoomGroup
                        title="Em andamento"
                        rooms={active}
                    />

                    <RoomGroup
                        title="Encerrados"
                        rooms={finished}
                    />
                </div>
            )}
        </PageShell>
    );
}
