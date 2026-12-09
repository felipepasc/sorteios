"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { mutate } from "swr";
import type { RoomDetail } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/account/styles";
import { ConfirmButton } from "@/components/rooms/ConfirmButton";
import { deleteApi, postApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { roomPath } from "@/lib/utils/rooms";

interface RoomActionsProps {
    room: RoomDetail;
    isMember: boolean;
    onChange: (room?: RoomDetail) => Promise<unknown>;
}

const DANGER_BUTTON = `${SECONDARY_BUTTON} text-cranberry`;

function ParticipationButton({ room, isMember, onChange }: RoomActionsProps) {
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

    if (isMember) {
        return (
            <ConfirmButton
                label="Sair do sorteio"
                title="Sair do sorteio?"
                description="Você continua organizando a sala, mas não tira nem é tirado. Dá para voltar até a hora do sorteio."
                confirmLabel="Sair do sorteio"
                onConfirm={async () => {
                    await postApi(`/rooms/${room.id}/leave`);
                    await onChange();
                }}
                triggerClassName={SECONDARY_BUTTON}
            />
        );
    }

    return (
        <div className="flex flex-col">
            <Button
                type="button"
                disabled={busy}
                onClick={comeBack}
                className={PRIMARY_BUTTON}
            >
                Voltar para o sorteio
            </Button>

            <FieldMessage
                message={error}
                className="text-sm"
            />
        </div>
    );
}

/** Sair ou voltar, sortear agora e cancelar: tudo que muda o rumo da sala, cada um com confirmação. */
export function RoomActions(props: RoomActionsProps) {
    const { room, onChange } = props;
    const router = useRouter();
    const isOpen = room.status === "open";

    async function drawNow() {
        await onChange(await postApi<RoomDetail>(`/rooms/${room.id}/draw`));
        router.push(roomPath(room.id));
    }

    async function cancel() {
        await deleteApi(`/rooms/${room.id}`);
        await mutate("/rooms");
        router.replace("/sorteios");
    }

    return (
        <div className="flex flex-col gap-3">
            {isOpen && <ParticipationButton {...props} />}

            {isOpen && (
                <ConfirmButton
                    label="Sortear agora"
                    title="Sortear agora?"
                    description="O sorteio acontece na hora, sem esperar a data. Depois disso ninguém entra nem sai, e não dá para desfazer."
                    confirmLabel="Sortear agora"
                    onConfirm={drawNow}
                    triggerClassName={SECONDARY_BUTTON}
                />
            )}

            <ConfirmButton
                label="Cancelar sorteio"
                title="Cancelar o sorteio?"
                description="A sala fecha para todo mundo e nada será sorteado. Isso não dá para desfazer."
                confirmLabel="Cancelar o sorteio"
                destructive
                onConfirm={cancel}
                triggerClassName={DANGER_BUTTON}
            />
        </div>
    );
}
