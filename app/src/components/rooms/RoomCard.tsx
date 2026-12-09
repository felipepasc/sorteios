import Link from "next/link";
import { CalendarDays, ChevronRight, Users } from "lucide-react";
import type { RoomSummary } from "@sorteios/common";
import { KindChip, RoomStatus } from "@/components/rooms/RoomStatus";
import { formatDrawAt, pluralPeople, roomPath, roomTheme } from "@/lib/utils/rooms";
import { cn } from "@/lib/utils";

const EDGE = {
    gift: "border-l-gold",
    enemy: "border-l-lime",
} as const;

export function RoomCard({ room }: { room: RoomSummary }) {
    return (
        <Link
            href={roomPath(room.id)}
            className={cn(
                "sheet sheet-hover flex min-h-11 items-center gap-3 border-l-8 p-4 text-ink",
                EDGE[roomTheme(room.kind)],
            )}
        >
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <KindChip kind={room.kind} />

                    <RoomStatus
                        status={room.status}
                        drawAt={room.drawAt}
                    />
                </div>

                <h2 className="break-words font-display text-2xl font-extrabold leading-tight">{room.name}</h2>

                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-faded">
                    <span className="inline-flex items-center gap-1.5">
                        <CalendarDays
                            className="size-4"
                            aria-hidden
                        />
                        {formatDrawAt(room.drawAt)}
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                        <Users
                            className="size-4"
                            aria-hidden
                        />
                        {pluralPeople(room.memberCount)}
                    </span>
                </p>
            </div>

            <ChevronRight
                className="size-6 shrink-0 text-faded"
                aria-hidden
            />
        </Link>
    );
}
