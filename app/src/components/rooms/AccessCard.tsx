"use client";

import { useState, type FormEvent } from "react";
import type { RoomDetail } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { toast } from "sonner";
import { SECONDARY_BUTTON } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { ConfirmButton } from "@/components/rooms/ConfirmButton";
import { ShareRoom } from "@/components/rooms/ShareRoom";
import { patchApi, postApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";

interface AccessCardProps {
    room: RoomDetail;
    onChange: (room: RoomDetail) => Promise<unknown>;
}

/** Link e senha do convite: trocar o link derruba o antigo na hora; a senha antiga não dá para ver, só trocar. */
export function AccessCard({ room, onChange }: AccessCardProps) {
    const [password, setPassword] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [busy, setBusy] = useState(false);

    async function changePassword(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setPasswordError("");

        try {
            await onChange(await patchApi<RoomDetail>(`/rooms/${room.id}`, { password }));
            setPassword("");
            toast.success("Senha trocada. Avise a galera que ainda vai entrar.");
        } catch (err) {
            const parsed = parseApiError(err, "Não deu para trocar a senha agora. Tente de novo.");
            setPasswordError(parsed.fields.password ?? parsed.message);
        } finally {
            setBusy(false);
        }
    }

    async function rotateCode() {
        await onChange(await postApi<RoomDetail>(`/rooms/${room.id}/code`));
        toast.success("Link novo no ar. O antigo parou de valer.");
    }

    return (
        <div className="flex flex-col gap-5">
            <ShareRoom room={room} />

            <ConfirmButton
                label="Trocar o link"
                title="Trocar o link do convite?"
                description="O link atual para de funcionar na hora. Quem já está na sala continua nela."
                confirmLabel="Trocar o link"
                onConfirm={rotateCode}
                triggerClassName={SECONDARY_BUTTON}
            />

            <form
                onSubmit={changePassword}
                className="flex flex-col gap-3"
            >
                <TextField
                    label="Nova senha da sala"
                    name="newPassword"
                    minLength={4}
                    maxLength={40}
                    autoComplete="off"
                    hint="De 4 a 40 caracteres. Só vale para quem entrar daqui para frente."
                    value={password}
                    error={passwordError}
                    onChange={(event) => setPassword(event.target.value)}
                />

                <Button
                    type="submit"
                    variant="outline"
                    disabled={busy || password.length < 4}
                    className={SECONDARY_BUTTON}
                >
                    Trocar a senha
                </Button>
            </form>
        </div>
    );
}
