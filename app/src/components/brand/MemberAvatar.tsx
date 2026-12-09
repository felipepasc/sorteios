import { cn } from "@/lib/utils";

const SIZES = {
    sm: "size-8 text-xs",
    md: "size-11 text-sm",
    lg: "size-20 text-2xl",
} as const;

/**
 * Cores de fundo do avatar sem foto: de tom médio, longe do pinho e do grafite, com pelo menos 4:1 contra o texto
 * branco e contra o cartão branco. O fio branco por dentro separa a cor do fundo listrado.
 */
const COLORS = [
    "bg-cranberry",
    "bg-[#2F7FD6]",
    "bg-[#C2570C]",
    "bg-[#8E4FD1]",
    "bg-[#C23B8E]",
    "bg-[#A8730A]",
] as const;

const FALLBACK_RING = "shadow-[inset_0_0_0_2px_rgba(255,255,255,0.55)]";

export type AvatarSize = keyof typeof SIZES;

interface MemberAvatarProps {
    name: string;
    avatarUrl: string | null;
    size?: AvatarSize;
    className?: string;
}

function initialsOf(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    const first = words[0]?.[0] ?? "?";
    const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";

    return (first + last).toUpperCase();
}

function colorOf(name: string): string {
    let hash = 0;

    for (const char of name) {
        hash = (hash * 31 + char.charCodeAt(0)) % COLORS.length;
    }

    return COLORS[hash] ?? COLORS[0];
}

export function MemberAvatar({ name, avatarUrl, size = "md", className }: MemberAvatarProps) {
    const shape = cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full", SIZES[size], className);

    if (avatarUrl) {
        return (
            <img
                src={avatarUrl}
                alt={name}
                className={cn(shape, "object-cover")}
            />
        );
    }

    return (
        <span
            role="img"
            aria-label={name}
            className={cn(shape, "font-bold text-white", FALLBACK_RING, colorOf(name))}
        >
            {initialsOf(name)}
        </span>
    );
}
