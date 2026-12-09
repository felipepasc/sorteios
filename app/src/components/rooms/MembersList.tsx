import { UserMinus } from "lucide-react";
import type { RoomMember } from "@sorteios/common";
import { MemberAvatar } from "@/components/brand/MemberAvatar";
import { ConfirmButton } from "@/components/rooms/ConfirmButton";

interface MembersListProps {
    members: RoomMember[];
    viewerId: string | null;
    showWishlists?: boolean;
    onRemove?: (member: RoomMember) => Promise<void>;
}

/** Quem está na sala, com a lista de desejos só quando a tela pede (sala que mostra para todos); o dono pode tirar gente. */
export function MembersList({ members, viewerId, showWishlists = false, onRemove }: MembersListProps) {
    return (
        <ul className="flex flex-col divide-y divide-ink/10">
            {members.map((member) => {
                const isMe = member.id === viewerId;

                return (
                    <li
                        key={member.id}
                        className="flex items-start gap-3 py-3"
                    >
                        <MemberAvatar
                            name={member.name}
                            avatarUrl={member.avatarUrl}
                        />

                        <div className="min-w-0 flex-1">
                            <p className="font-bold">
                                {member.name}
                                {isMe && <span className="font-normal text-faded"> (você)</span>}
                            </p>

                            {showWishlists && member.wishlist && (
                                <p className="whitespace-pre-line break-words text-sm text-faded">{member.wishlist}</p>
                            )}
                        </div>

                        {onRemove && !isMe && (
                            <ConfirmButton
                                label={<UserMinus aria-label={`Tirar ${member.name}`} />}
                                title={`Tirar ${member.name}?`}
                                description="A pessoa sai da sala e das restrições. Ela pode voltar pelo link, se tiver a senha."
                                confirmLabel="Tirar da sala"
                                destructive
                                onConfirm={() => onRemove(member)}
                                triggerClassName="size-11 rounded-full border-0 bg-transparent p-0 text-cranberry hover:bg-cranberry/10"
                            />
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
