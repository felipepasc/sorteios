"use client";

import { useEffect, useState } from "react";
import { Copy, Share2 } from "lucide-react";
import type { RoomSummary } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { toast } from "sonner";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/account/styles";
import { copyToClipboard, shareText } from "@/lib/share";
import { KINDS, roomLink, shareMessage } from "@/lib/utils/rooms";

interface ShareRoomProps {
    room: Pick<RoomSummary, "code" | "kind" | "name">;
    password?: string;
    compact?: boolean;
}

/** Convite da sala: menu do aparelho quando existe, senão copia. A senha só entra logo depois de criar. */
export function ShareRoom({ room, password, compact = false }: ShareRoomProps) {
    const [link, setLink] = useState("");
    const [manualCopy, setManualCopy] = useState(false);

    useEffect(() => {
        setLink(roomLink(room.code));
    }, [room.code]);

    async function share() {
        const message = shareMessage(room.kind, link, password);
        const result = await shareText(KINDS[room.kind].label, message);

        setManualCopy(result === "failed");

        if (result === "copied") {
            toast.success("Convite copiado. Agora é só colar na conversa.");
        }
    }

    async function copyLink() {
        const result = await copyToClipboard(link);

        setManualCopy(result === "failed");

        if (result === "copied") {
            toast.success("Link copiado.");
        }
    }

    if (compact) {
        return (
            <Button
                type="button"
                disabled={!link}
                onClick={share}
                className={PRIMARY_BUTTON}
            >
                <Share2 />
                Chamar mais gente
            </Button>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="rounded-[1rem] bg-ink/5 p-3">
                <p className="text-xs font-bold text-faded">Link do convite</p>

                <p className="break-all font-bold text-ink">{link || "…"}</p>

                {password && (
                    <p className="mt-1 text-ink">
                        <span className="text-xs font-bold text-faded">Senha </span>
                        <b>{password}</b>
                    </p>
                )}
            </div>

            {manualCopy && <p className="text-sm font-medium text-cranberry">Não deu para copiar sozinho. Copie o link acima à mão.</p>}

            <Button
                type="button"
                disabled={!link}
                onClick={share}
                className={PRIMARY_BUTTON}
            >
                <Share2 />
                Chamar mais gente
            </Button>

            <Button
                type="button"
                variant="outline"
                disabled={!link}
                onClick={copyLink}
                className={SECONDARY_BUTTON}
            >
                <Copy />
                Copiar só o link
            </Button>
        </div>
    );
}
