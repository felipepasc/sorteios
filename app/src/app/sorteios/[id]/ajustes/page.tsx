"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { PRIMARY_BUTTON } from "@/components/account/styles";
import { GiftCard } from "@/components/brand/GiftCard";
import { LoadFailed } from "@/components/brand/LoadFailed";
import { PageShell } from "@/components/brand/PageShell";
import { RoomSettings } from "@/components/rooms/RoomSettings";
import { useProfile } from "@/lib/utils/account";
import { roomPath, roomTheme, useRoom } from "@/lib/utils/rooms";

function SettingsSkeleton() {
    return (
        <div className="flex flex-col gap-4">
            <Skeleton className="h-96 w-full rounded-[1.6rem] bg-white/20" />
            <Skeleton className="h-56 w-full rounded-[1.6rem] bg-white/20" />
        </div>
    );
}

function Blocked({ message, back }: { message: string; back: string }) {
    return (
        <PageShell
            title="Ajustes"
            back={back}
        >
            <GiftCard className="flex flex-col gap-4">
                <p>{message}</p>

                <Link
                    href={back}
                    className={`${PRIMARY_BUTTON} inline-flex items-center justify-center`}
                >
                    Voltar
                </Link>
            </GiftCard>
        </PageShell>
    );
}

export default function Page() {
    const { id } = useParams<{ id: string }>();
    const { data: room, error, mutate } = useRoom(id);
    const { profile } = useProfile();

    const missing = error?.status === 404 || error?.status === 403;

    if (missing) {
        return (
            <Blocked
                message="Essa sala não existe ou você não participa dela."
                back="/sorteios"
            />
        );
    }

    if (room && !room.isOwner) {
        return (
            <Blocked
                message="Só quem criou o sorteio pode mexer nos ajustes."
                back={roomPath(room.id)}
            />
        );
    }

    return (
        <PageShell
            title="Ajustes"
            variant={room ? roomTheme(room.kind) : "gift"}
            back={roomPath(id)}
        >
            {!room && !error && <SettingsSkeleton />}

            {error && (
                <LoadFailed
                    message={error.message}
                    onRetry={() => void mutate()}
                />
            )}

            {room && (
                <RoomSettings
                    room={room}
                    viewerId={profile?.id ?? null}
                    onChange={(next) => mutate(next, { revalidate: next === undefined })}
                />
            )}
        </PageShell>
    );
}
