"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { mutate } from "swr";
import { CalendarDays, Users } from "lucide-react";
import type { RoomPreview, RoomStatus, RoomSummary } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { GiftCard } from "@/components/brand/GiftCard";
import { PageShell } from "@/components/brand/PageShell";
import { KindChip } from "@/components/rooms/RoomStatus";
import { postApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { useApi } from "@/lib/swr";
import { formatDrawAt, isDrawTimePassed, KINDS, pluralPeople, roomPath, roomTheme } from "@/lib/utils/rooms";

const TOO_MANY_ATTEMPTS = "Muitas tentativas de senha. Espere uns 10 minutos e tente de novo.";

const CLOSED_TEXT: Record<Exclude<RoomStatus, "open">, string> = {
    drawn: "O sorteio já aconteceu, então não dá mais para entrar.",
    failed: "O sorteio não rolou na hora marcada e quem organiza ainda não escolheu uma nova data.",
    canceled: "Quem organiza cancelou esse sorteio.",
};

function closedReason(preview: RoomPreview): string | null {
    if (preview.status !== "open") {
        return CLOSED_TEXT[preview.status];
    }

    return isDrawTimePassed(preview.drawAt) ? "A hora do sorteio chegou, então a sala não aceita mais gente." : null;
}

function BackToRooms({ children }: { children: ReactNode }) {
    return (
        <Link
            href="/sorteios"
            className={`${SECONDARY_BUTTON} inline-flex items-center justify-center`}
        >
            {children}
        </Link>
    );
}

function Unavailable() {
    return (
        <PageShell
            title="Convite não encontrado"
            back="/sorteios"
        >
            <GiftCard className="flex flex-col gap-4">
                <p>Esse link não leva a nenhum sorteio. Ele pode ter sido trocado por quem organiza: peça o link novo.</p>

                <BackToRooms>Ver meus sorteios</BackToRooms>
            </GiftCard>
        </PageShell>
    );
}

function PreviewSkeleton() {
    return (
        <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-40 rounded-full bg-white/20" />
            <Skeleton className="h-72 w-full rounded-[1.6rem] bg-white/20" />
        </div>
    );
}

interface PasswordFormProps {
    code: string;
    onClosed: () => void;
}

function PasswordForm({ code, onClosed }: PasswordFormProps) {
    const router = useRouter();
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function join(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");

        try {
            const joined = await postApi<{ id: string }>(`/join/${code}`, { password });

            await mutate("/rooms");
            router.replace(roomPath(joined.id));
        } catch (err) {
            const parsed = parseApiError(err, "Não deu para entrar agora. Tente de novo.");

            if (parsed.code === "room_closed") {
                onClosed();
            }

            setError(parsed.status === 429 ? TOO_MANY_ATTEMPTS : parsed.message);
            setBusy(false);
        }
    }

    return (
        <form
            onSubmit={join}
            className="flex flex-col gap-4"
        >
            <TextField
                label="Senha da sala"
                name="roomPassword"
                autoComplete="off"
                autoCapitalize="none"
                hint="Quem te convidou passou a senha junto com o link."
                required
                value={password}
                error={error}
                onChange={(event) => setPassword(event.target.value)}
            />

            <Button
                type="submit"
                disabled={busy || !password}
                className={PRIMARY_BUTTON}
            >
                Entrar no sorteio
            </Button>
        </form>
    );
}

function PreviewFacts({ preview }: { preview: RoomPreview }) {
    return (
        <div className="flex flex-col gap-1.5 text-faded">
            <p>
                Organizado por <b className="text-ink">{preview.ownerName}</b>
            </p>

            <p className="flex items-center gap-2">
                <CalendarDays
                    className="size-4"
                    aria-hidden
                />
                Sorteio em {formatDrawAt(preview.drawAt)}
            </p>

            <p className="flex items-center gap-2">
                <Users
                    className="size-4"
                    aria-hidden
                />
                {pluralPeople(preview.memberCount)} na sala
            </p>
        </div>
    );
}

function JoinCard({ preview, myRoom }: { preview: RoomPreview; myRoom: RoomSummary | undefined }) {
    const [closedNow, setClosedNow] = useState(false);
    const reason = closedReason(preview) ?? (closedNow ? "Essa sala não aceita mais gente." : null);

    return (
        <GiftCard className="animate-screen-in flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <KindChip kind={preview.kind} />

                <h2 className="font-display text-3xl font-extrabold leading-none">{preview.name}</h2>

                <p className="text-faded">{KINDS[preview.kind].description}</p>
            </div>

            <PreviewFacts preview={preview} />

            {myRoom && (
                <Link
                    href={roomPath(myRoom.id)}
                    className={`${PRIMARY_BUTTON} inline-flex items-center justify-center`}
                >
                    Você já está aqui: abrir a sala
                </Link>
            )}

            {!myRoom && reason && (
                <>
                    <p className="rounded-[1rem] bg-cranberry/10 p-3 font-medium text-cranberry">{reason}</p>

                    <BackToRooms>Ver meus sorteios</BackToRooms>
                </>
            )}

            {!myRoom && !reason && (
                <PasswordForm
                    code={preview.code}
                    onClosed={() => setClosedNow(true)}
                />
            )}
        </GiftCard>
    );
}

export default function Page() {
    const { code } = useParams<{ code: string }>();
    const { data: preview, error } = useApi<RoomPreview>(`/join/${code}`);
    const { data: rooms } = useApi<RoomSummary[]>("/rooms");

    const myRoom = rooms?.find((room) => room.code === preview?.code);

    if (error?.code === "room_not_found") {
        return <Unavailable />;
    }

    return (
        <PageShell
            title={preview ? "Você foi convidado!" : null}
            variant={preview ? roomTheme(preview.kind) : "gift"}
            back="/sorteios"
        >
            {!preview && !error && <PreviewSkeleton />}

            {error && <GiftCard>{error.message}</GiftCard>}

            {preview && (
                <JoinCard
                    preview={preview}
                    myRoom={myRoom}
                />
            )}
        </PageShell>
    );
}
