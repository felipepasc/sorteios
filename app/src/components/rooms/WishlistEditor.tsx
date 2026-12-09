"use client";

import { useState, type FormEvent } from "react";
import type { RoomDetail } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { Textarea } from "@sorteios/ui/components/textarea";
import { putApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { WISHLIST_MAX } from "@/lib/utils/rooms";

interface WishlistEditorProps {
    room: RoomDetail;
    onSaved: (room: RoomDetail) => void;
}

const SAVE_BUTTON = "h-12 rounded-[1rem] border-2 border-white bg-white px-5 text-base font-bold text-pine hover:bg-white/90 disabled:opacity-60";

const WHO_SEES = {
    everyone: "Todo mundo na sala vê.",
    drawer_only: "Só quem te tirar vê.",
    disabled: "",
} as const;

/** A lista de desejos de quem está logado, em cima do fundo listrado. */
export function WishlistEditor({ room, onSaved }: WishlistEditorProps) {
    const [text, setText] = useState(room.myWishlist);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);

    const unchanged = text.trim() === room.myWishlist;

    async function save(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");
        setSaved(false);

        try {
            onSaved(await putApi<RoomDetail>(`/rooms/${room.id}/wishlist`, { wishlist: text.trim() }));
            setSaved(true);
        } catch (err) {
            const parsed = parseApiError(err, "Não deu para salvar sua lista agora. Tente de novo.");
            setError(parsed.fields.wishlist ?? parsed.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <form
            onSubmit={save}
            className="flex flex-col gap-3 rounded-[1.2rem] bg-white/10 p-4"
        >
            <div>
                <label
                    htmlFor="wishlist"
                    className="font-bold"
                >
                    Sua lista de desejos
                </label>

                <p className="text-sm text-white/75">{WHO_SEES[room.wishlistVisibility]}</p>
            </div>

            <Textarea
                id="wishlist"
                maxLength={WISHLIST_MAX}
                placeholder="Livro de mistério, meia divertida, caneca bem grande."
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="min-h-24 rounded-[1rem] border-0 bg-white px-4 py-3 text-base text-ink"
            />

            <FieldMessage
                message={error}
                className="rounded-lg bg-white px-3 py-2 text-sm"
            />

            {saved && <p className="text-sm font-bold text-gold">Lista salva.</p>}

            <Button
                type="submit"
                disabled={busy || unchanged}
                className={SAVE_BUTTON}
            >
                Salvar lista
            </Button>
        </form>
    );
}
