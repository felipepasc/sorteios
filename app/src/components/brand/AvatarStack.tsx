import { MemberAvatar, type AvatarSize } from "@/components/brand/MemberAvatar";
import type { BrandVariant } from "@/components/brand/StripedBackground";

export interface StackMember {
    id: string;
    name: string;
    avatarUrl: string | null;
}

interface AvatarStackProps {
    members: StackMember[];
    max?: number;
    size?: AvatarSize;
    variant?: BrandVariant;
}

const RINGS = {
    gift: "ring-[3px] ring-pine",
    enemy: "ring-[3px] ring-graphite",
} as const;

/** Rostos sobrepostos; o que passa de `max` vira "+N". */
export function AvatarStack({ members, max = 5, size = "md", variant = "gift" }: AvatarStackProps) {
    const ring = RINGS[variant];
    const shown = members.slice(0, max);
    const hidden = members.length - shown.length;

    return (
        <div className="flex items-center -space-x-2.5">
            {shown.map((member) => (
                <MemberAvatar
                    key={member.id}
                    name={member.name}
                    avatarUrl={member.avatarUrl}
                    size={size}
                    className={ring}
                />
            ))}

            {hidden > 0 && (
                <span className={`inline-flex size-11 items-center justify-center rounded-full bg-gold text-sm font-bold text-ink ${ring}`}>
                    +{hidden}
                </span>
            )}
        </div>
    );
}
