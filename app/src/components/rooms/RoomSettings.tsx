"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { RoomDetail, RoomMember } from "@sorteios/common";
import { SECONDARY_BUTTON } from "@/components/account/styles";
import { GiftCard } from "@/components/brand/GiftCard";
import { AccessCard } from "@/components/rooms/AccessCard";
import { DetailsForm } from "@/components/rooms/DetailsForm";
import { ExclusionsEditor } from "@/components/rooms/ExclusionsEditor";
import { MembersList } from "@/components/rooms/MembersList";
import { RoomActions } from "@/components/rooms/RoomActions";
import { deleteApi } from "@/lib/api";
import { failureText, roomPath } from "@/lib/utils/rooms";

interface RoomSettingsProps {
    room: RoomDetail;
    viewerId: string | null;
    onChange: (room?: RoomDetail) => Promise<unknown>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <GiftCard className="flex flex-col gap-4">
            <h2 className="font-display text-2xl font-extrabold leading-none">{title}</h2>

            {children}
        </GiftCard>
    );
}

function Locked({ room }: { room: RoomDetail }) {
    return (
        <GiftCard className="flex flex-col gap-4">
            <p>Esse sorteio já foi encerrado e não aceita mais ajustes.</p>

            <Link
                href={roomPath(room.id)}
                className={`${SECONDARY_BUTTON} inline-flex items-center justify-center`}
            >
                Voltar para a sala
            </Link>
        </GiftCard>
    );
}

/** Tudo que só o dono mexe. Sala que falhou só aceita nova data, senha, link e cancelamento. */
export function RoomSettings({ room, viewerId, onChange }: RoomSettingsProps) {
    const isOpen = room.status === "open";
    const isFailed = room.status === "failed";
    const isMember = room.members.some((member) => member.id === viewerId);
    const canPair = isOpen && room.kind !== "raffle";

    async function removeMember(member: RoomMember) {
        await deleteApi(`/rooms/${room.id}/members/${member.id}`);
        await onChange();
    }

    if (!isOpen && !isFailed) {
        return <Locked room={room} />;
    }

    return (
        <div className="flex flex-col gap-4">
            {isFailed && (
                <Section title="O sorteio não rolou">
                    <p>{failureText(room.failureReason)}</p>

                    <p className="text-faded">Escolha uma nova data abaixo e salve: a sala abre de novo.</p>
                </Section>
            )}

            <Section title="Dados do sorteio">
                <DetailsForm
                    key={room.id}
                    room={room}
                    onChange={onChange}
                />
            </Section>

            <Section title="Link e senha">
                <AccessCard
                    room={room}
                    onChange={onChange}
                />
            </Section>

            <Section title={`Participantes (${room.members.length})`}>
                <MembersList
                    members={room.members}
                    viewerId={viewerId}
                    onRemove={isOpen ? removeMember : undefined}
                />
            </Section>

            {canPair && (
                <Section title="Quem não tira quem">
                    <ExclusionsEditor
                        key={room.members.map((member) => member.id).join()}
                        roomId={room.id}
                        members={room.members}
                    />
                </Section>
            )}

            <Section title="Sorteio">
                <RoomActions
                    room={room}
                    isMember={isMember}
                    onChange={onChange}
                />
            </Section>
        </div>
    );
}
