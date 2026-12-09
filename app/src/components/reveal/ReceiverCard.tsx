import type { DrawReceiver } from "@sorteios/common";
import { MemberAvatar } from "@/components/brand/MemberAvatar";

export function ReceiverCard({ receiver, label }: { receiver: DrawReceiver; label: string }) {
    return (
        <>
            <small className="font-medium text-faded">{label}</small>

            <MemberAvatar
                name={receiver.name}
                avatarUrl={receiver.avatarUrl}
                size="lg"
            />

            <strong
                title={receiver.name}
                className="max-w-full truncate font-display text-xl font-extrabold leading-tight"
            >
                {receiver.name}
            </strong>
        </>
    );
}
