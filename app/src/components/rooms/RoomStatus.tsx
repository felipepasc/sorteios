import type { RoomKind, RoomStatus as Status } from "@sorteios/common";
import { cn } from "@/lib/utils";
import { isDrawTimePassed, KINDS, roomTheme, STATUS_LABELS } from "@/lib/utils/rooms";

const KIND_COLORS = {
    gift: "bg-gold text-[#3B2A00]",
    enemy: "bg-lime text-graphite",
} as const;

const STATUS_COLORS: Record<Status, string> = {
    open: "bg-pine/10 text-pine",
    drawn: "bg-pine text-white",
    failed: "bg-cranberry/10 text-cranberry",
    canceled: "bg-ink/10 text-faded",
};

const CHIP = "inline-flex items-center self-start rounded-full px-3 py-1 text-sm font-bold";

export function KindChip({ kind, className }: { kind: RoomKind; className?: string }) {
    return <span className={cn(CHIP, KIND_COLORS[roomTheme(kind)], className)}>{KINDS[kind].label}</span>;
}

interface RoomStatusProps {
    status: Status;
    drawAt: string;
}

/** Situação da sala em uma pílula; aberta com a hora vencida é "Sorteando", porque a api já vai sortear. */
export function RoomStatus({ status, drawAt }: RoomStatusProps) {
    const drawing = status === "open" && isDrawTimePassed(drawAt);
    const label = drawing ? "Sorteando" : STATUS_LABELS[status];

    return <span className={cn(CHIP, "py-0.5", STATUS_COLORS[status])}>{label}</span>;
}
