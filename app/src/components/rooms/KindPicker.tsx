import { Gift, Skull, Ticket, type LucideIcon } from "lucide-react";
import type { RoomKind } from "@sorteios/common";
import { cn } from "@/lib/utils";
import { KIND_ORDER, KINDS, roomTheme } from "@/lib/utils/rooms";

const ICONS: Record<RoomKind, LucideIcon> = {
    secret_friend: Gift,
    secret_enemy: Skull,
    raffle: Ticket,
};

const LOOK = {
    gift: {
        card: "bg-white text-ink",
        icon: "bg-cranberry text-gold",
        selected: "ring-4 ring-gold",
    },
    enemy: {
        card: "bg-graphite text-white",
        icon: "bg-lime text-graphite",
        selected: "ring-4 ring-lime",
    },
} as const;

interface KindPickerProps {
    value: RoomKind | null;
    onChange: (kind: RoomKind) => void;
}

/** Três cartões grandes, um por tipo de sorteio. */
export function KindPicker({ value, onChange }: KindPickerProps) {
    return (
        <div
            role="radiogroup"
            aria-label="Tipo de sorteio"
            className="flex flex-col gap-3"
        >
            {KIND_ORDER.map((kind) => {
                const Icon = ICONS[kind];
                const look = LOOK[roomTheme(kind)];
                const selected = value === kind;

                return (
                    <button
                        key={kind}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(kind)}
                        className={cn(
                            "flex min-h-24 items-center gap-4 rounded-[1.6rem] p-4 text-left transition-shadow",
                            look.card,
                            selected && look.selected,
                        )}
                    >
                        <span className={cn("inline-flex size-14 shrink-0 items-center justify-center rounded-2xl", look.icon)}>
                            <Icon
                                className="size-7"
                                aria-hidden
                            />
                        </span>

                        <span className="flex flex-col gap-0.5">
                            <b className="font-display text-2xl font-extrabold leading-tight">{KINDS[kind].label}</b>

                            <span className="text-sm opacity-80">{KINDS[kind].description}</span>
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
