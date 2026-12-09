"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Settings } from "lucide-react";
import { mutate } from "swr";
import type { RoomDetail } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { PRIMARY_BUTTON } from "@/components/account/styles";
import { AvatarStack } from "@/components/brand/AvatarStack";
import { Countdown } from "@/components/brand/Countdown";
import { GiftCard } from "@/components/brand/GiftCard";
import { ConfirmButton } from "@/components/rooms/ConfirmButton";
import { MembersList } from "@/components/rooms/MembersList";
import { RoomReveal } from "@/components/rooms/RoomReveal";
import { ShareRoom } from "@/components/rooms/ShareRoom";
import { WishlistEditor } from "@/components/rooms/WishlistEditor";
import { postApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { formatBudget, failureText, formatDrawAt, hasWishlist, isDrawTimePassed, pluralPeople, pluralWinners, roomTheme } from "@/lib/utils/rooms";

interface RoomOverviewProps {
    room: RoomDetail;
    viewerId: string | null;
    onChange: (room?: RoomDetail) => Promise<unknown>;
}

const GHOST_BUTTON = "h-12 w-full rounded-[1rem] border-2 border-white/40 bg-transparent px-5 text-base font-bold text-white hover:bg-white/10";

function metaOf(room: RoomDetail): string[] {
    const meta = [pluralPeople(room.memberCount)];

    if (room.kind === "raffle" && room.winnersCount) {
        meta.push(pluralWinners(room.winnersCount));
    }

    if (room.kind !== "raffle" && room.budgetCents !== null) {
        meta.push(`até ${formatBudget(room.budgetCents)}`);
    }

    return meta;
}

function MetaLine({ room }: { room: RoomDetail }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-medium">
            {metaOf(room).map((text) => (
                <span key={text}>{text}</span>
            ))}
        </div>
    );
}

function ClosedCard({ title, children }: { title: string; children: ReactNode }) {
    return (
        <GiftCard className="flex flex-col gap-3">
            <h2 className="font-display text-3xl font-extrabold leading-none">{title}</h2>

            {children}
        </GiftCard>
    );
}

function FailedCard({ room }: { room: RoomDetail }) {
    return (
        <ClosedCard title="O sorteio não rolou">
            <p>{failureText(room.failureReason)}</p>

            {room.isOwner ? (
                <>
                    <p className="text-faded">Escolha uma nova data nos ajustes e a sala abre de novo.</p>

                    <Link
                        href={`/sorteios/${room.id}/ajustes`}
                        className={`${PRIMARY_BUTTON} inline-flex items-center justify-center`}
                    >
                        Ir para os ajustes
                    </Link>
                </>
            ) : (
                <p className="text-faded">Quem organiza vai escolher uma nova data. Fique de olho aqui.</p>
            )}
        </ClosedCard>
    );
}

function BackIntoRoom({ room, onChange }: Pick<RoomOverviewProps, "room" | "onChange">) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function comeBack() {
        setBusy(true);
        setError("");

        try {
            await onChange(await postApi<RoomDetail>(`/rooms/${room.id}/participate`));
        } catch (err) {
            setError(parseApiError(err, "Não deu para voltar ao sorteio agora. Tente de novo.").message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <ClosedCard title="Você está fora do sorteio">
            <p className="text-faded">Você organiza a sala, mas não vai tirar nem ser tirado. Quer entrar na brincadeira?</p>

            <FieldMessage message={error} />

            <Button
                type="button"
                disabled={busy}
                onClick={comeBack}
                className={PRIMARY_BUTTON}
            >
                Voltar para o sorteio
            </Button>
        </ClosedCard>
    );
}

function OpenRoom({ room, viewerId, onChange }: RoomOverviewProps) {
    const isMember = room.members.some((member) => member.id === viewerId);
    const showWishlist = isMember && hasWishlist(room);
    const showWishlistsInList = hasWishlist(room) && room.wishlistVisibility === "everyone";
    const router = useRouter();
    const [reached, setReached] = useState(false);
    const waitingForDraw = reached || isDrawTimePassed(room.drawAt);

    function drawTimeReached() {
        setReached(true);
        void onChange();
    }

    async function leave() {
        await postApi(`/rooms/${room.id}/leave`);
        await mutate("/rooms");
        router.replace("/sorteios");
    }

    return (
        <div className="flex flex-col gap-5">
            <Countdown
                to={room.drawAt}
                variant={roomTheme(room.kind)}
                onZero={drawTimeReached}
            />

            <p className="text-center text-sm font-medium text-white/80">
                {waitingForDraw ? "Sorteando agora…" : `Sorteio em ${formatDrawAt(room.drawAt)}`}
            </p>

            <MetaLine room={room} />

            <AvatarStack
                members={room.members}
                max={6}
                variant={roomTheme(room.kind)}
            />

            {room.message && <p className="whitespace-pre-line rounded-[1.2rem] bg-white/10 p-4">{room.message}</p>}

            {room.isOwner && !isMember && (
                <BackIntoRoom
                    room={room}
                    onChange={onChange}
                />
            )}

            {showWishlist && (
                <WishlistEditor
                    room={room}
                    onSaved={onChange}
                />
            )}

            {!waitingForDraw && (
                <ShareRoom
                    room={room}
                    compact
                />
            )}

            <GiftCard>
                <h2 className="mb-1 font-display text-2xl font-extrabold leading-none">Quem está na sala</h2>

                <MembersList
                    members={room.members}
                    viewerId={viewerId}
                    showWishlists={showWishlistsInList}
                />
            </GiftCard>

            {room.isOwner && (
                <Link
                    href={`/sorteios/${room.id}/ajustes`}
                    className={`${GHOST_BUTTON} inline-flex items-center justify-center gap-2`}
                >
                    <Settings className="size-5" />
                    Ajustes do sorteio
                </Link>
            )}

            {!room.isOwner && isMember && !waitingForDraw && (
                <ConfirmButton
                    label="Sair do sorteio"
                    title="Sair do sorteio?"
                    description="Você sai da lista e deixa de participar. Para voltar, precisa do link e da senha de novo."
                    confirmLabel="Sair"
                    destructive
                    onConfirm={leave}
                    triggerClassName={GHOST_BUTTON}
                />
            )}
        </div>
    );
}

/** O corpo da tela da sala: muda conforme a situação (aberta, sorteada, falhou ou cancelada). */
export function RoomOverview(props: RoomOverviewProps) {
    const { room } = props;

    if (room.status === "drawn") {
        return (
            <div className="flex flex-col gap-5">
                <RoomReveal room={room} />

                <MetaLine room={room} />
            </div>
        );
    }

    if (room.status === "failed") {
        return <FailedCard room={room} />;
    }

    if (room.status === "canceled") {
        return (
            <ClosedCard title="Sorteio cancelado">
                <p className="text-faded">Quem organiza cancelou este sorteio. Nada mais acontece por aqui.</p>
            </ClosedCard>
        );
    }

    return <OpenRoom {...props} />;
}
