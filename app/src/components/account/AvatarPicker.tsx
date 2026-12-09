"use client";

import { useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import type { Profile } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { ImageCropDialog } from "@/components/account/ImageCropDialog";
import { MemberAvatar } from "@/components/brand/MemberAvatar";
import { deleteApi, putApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";

interface AvatarPickerProps {
    profile: Profile;
    onChange: (profile: Profile) => void;
}

export function AvatarPicker({ profile, onChange }: AvatarPickerProps) {
    const [cropOpen, setCropOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function upload(image: Blob) {
        setBusy(true);
        setError("");

        try {
            const form = new FormData();
            form.append("file", image, "avatar.jpg");

            onChange(await putApi<Profile>("/me/avatar", form));
        } catch (err) {
            const parsed = parseApiError(err, "Não deu para enviar a foto. Tente de novo.");
            setError(parsed.fields.file ?? parsed.message);
        } finally {
            setBusy(false);
        }
    }

    async function remove() {
        setBusy(true);
        setError("");

        try {
            onChange(await deleteApi<Profile>("/me/avatar"));
        } catch (err) {
            setError(parseApiError(err, "Não deu para tirar a foto. Tente de novo.").message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
                <MemberAvatar
                    name={profile.name}
                    avatarUrl={profile.avatarUrl}
                    size="lg"
                />

                <div className="flex flex-col gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => setCropOpen(true)}
                        className="h-11 rounded-[1rem] border-2 border-ink/15 font-bold"
                    >
                        <Camera />
                        {profile.avatarUrl ? "Trocar foto" : "Escolher foto"}
                    </Button>

                    {profile.avatarUrl && (
                        <Button
                            type="button"
                            variant="ghost"
                            disabled={busy}
                            onClick={remove}
                            className="h-11 rounded-[1rem] font-bold text-faded"
                        >
                            <Trash2 />
                            Tirar foto
                        </Button>
                    )}
                </div>
            </div>

            <FieldMessage message={error} />

            <ImageCropDialog
                open={cropOpen}
                onOpenChange={setCropOpen}
                onImageCropped={upload}
                title="Sua foto"
                description="Escolha uma imagem e ajuste o recorte quadrado."
            />
        </div>
    );
}
