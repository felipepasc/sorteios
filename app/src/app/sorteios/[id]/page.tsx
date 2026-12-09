"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef } from "react";
import type { RoomDetail } from "@sorteios/common";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { PRIMARY_BUTTON } from "@/components/account/styles";
import { GiftCard } from "@/components/brand/GiftCard";
import { LoadFailed } from "@/components/brand/LoadFailed";
import { PageShell } from "@/components/brand/PageShell";
import { RoomOverview } from "@/components/rooms/RoomOverview";
import { KindChip } from "@/components/rooms/RoomStatus";
import { useProfile } from "@/lib/utils/account";
import { isDrawTimePassed, roomTheme, useRoom } from "@/lib/utils/rooms";

const POLL_MS = 3000;
const POLL_LIMIT_MS = 2 * 60 * 1000;

/** Passou da hora e a sala ainda está aberta: a api está sorteando, então a tela pergunta de novo, por até 2 minutos. */
function usePollWhileDrawing(room: RoomDetail | undefined, refresh: () => Promise<unknown>) {
    const waiting = room?.status === "open" && isDrawTimePassed(room.drawAt);
    const refreshRef = useRef(refresh);

    useEffect(() => {
        refreshRef.current = refresh;
    }, [refresh]);

    useEffect(() => {
        if (!waiting) {
            return;
        }

        const startedAt = Date.now();

        const timer = setInterval(() => {
            const expired = Date.now() - startedAt > POLL_LIMIT_MS;

            if (expired) {
                clearInterval(timer);

                return;
            }

            void refreshRef.current();
        }, POLL_MS);

        return () => clearInterval(timer);
    }, [waiting]);
}

function RoomSkeleton() {
    return (
        <div className="flex flex-col gap-5">
            <Skeleton className="h-28 w-full rounded-[1.6rem] bg-white/20" />
            <Skeleton className="h-6 w-2/3 rounded-xl bg-white/20" />
            <Skeleton className="h-12 w-48 rounded-full bg-white/20" />
            <Skeleton className="h-40 w-full rounded-[1.2rem] bg-white/20" />
        </div>
    );
}

function NotFound() {
    return (
        <PageShell
            title="Sala não encontrada"
            back="/sorteios"
        >
            <GiftCard className="flex flex-col gap-4">
                <p>Essa sala não existe ou você não participa dela. Se alguém te convidou, abra o link do convite.</p>

                <Link
                    href="/sorteios"
                    className={`${PRIMARY_BUTTON} inline-flex items-center justify-center`}
                >
                    Ver meus sorteios
                </Link>
            </GiftCard>
        </PageShell>
    );
}

export default function Page() {
    const { id } = useParams<{ id: string }>();
    const { data: room, error, mutate } = useRoom(id);
    const { profile } = useProfile();

    usePollWhileDrawing(room, () => mutate());

    if (error?.status === 404 || error?.status === 403) {
        return <NotFound />;
    }

    return (
        <PageShell
            title={room?.name ?? null}
            variant={room ? roomTheme(room.kind) : "gift"}
            back="/sorteios"
            eyebrow={room && <KindChip kind={room.kind} />}
        >
            {!room && !error && <RoomSkeleton />}

            {error && (
                <LoadFailed
                    message={error.message}
                    onRetry={() => void mutate()}
                />
            )}

            {room && (
                <RoomOverview
                    room={room}
                    viewerId={profile?.id ?? null}
                    onChange={(next) => mutate(next, { revalidate: next === undefined })}
                />
            )}
        </PageShell>
    );
}
