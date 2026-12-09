"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Fingerprint } from "lucide-react";
import type { Profile } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { AuthLayout } from "@/components/account/AuthLayout";
import { AvatarPicker } from "@/components/account/AvatarPicker";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { patchApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, useProfile } from "@/lib/utils/account";
import { consumeReturnTo } from "@/lib/utils/return-to";

function useCanUsePasskey(): boolean {
    const [supported, setSupported] = useState(false);

    useEffect(() => {
        setSupported(typeof PublicKeyCredential !== "undefined");
    }, []);

    return supported;
}

export default function Page() {
    const router = useRouter();
    const { profile, error: loadError, mutate } = useProfile();
    const canUsePasskey = useCanUsePasskey();

    const [name, setName] = useState<string | null>(null);
    const [passkeyDone, setPasskeyDone] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [nameError, setNameError] = useState("");

    useEffect(() => {
        if (profile?.onboarded) {
            router.replace(consumeReturnTo());
        }
    }, [profile, router]);

    async function addPasskey() {
        setBusy(true);
        setError("");

        const result = await authClient.passkey.addPasskey({ name: "Este aparelho" });

        setBusy(false);

        if (result?.error) {
            setError(authErrorMessage(result.error, "Não deu para criar a passkey agora. Você pode fazer isso depois, em Minha conta."));

            return;
        }

        setPasskeyDone(true);
    }

    async function finish(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");
        setNameError("");

        try {
            await patchApi<Profile>("/me", {
                name: (name ?? profile?.name ?? "").trim(),
                onboarded: true,
            });
        } catch (err) {
            const parsed = parseApiError(err, "Não deu para salvar agora. Tente de novo.");
            setNameError(parsed.fields.name ?? "");
            setError(parsed.fields.name ? "" : parsed.message);
            setBusy(false);

            return;
        }

        window.location.assign(consumeReturnTo());
    }

    if (loadError) {
        return (
            <AuthLayout title="Bem-vindo!">
                <p>{loadError.message}</p>

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => void mutate()}
                    className={SECONDARY_BUTTON}
                >
                    Tentar de novo
                </Button>
            </AuthLayout>
        );
    }

    if (!profile) {
        return (
            <AuthLayout title="Bem-vindo!">
                <Skeleton className="size-20 rounded-full" />
                <Skeleton className="h-12 w-full rounded-[1rem]" />
                <Skeleton className="h-12 w-full rounded-[1rem]" />
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Bem-vindo!"
            subtitle="Só mais um passo: como você quer aparecer para os amigos?"
        >
            <form
                onSubmit={finish}
                className="flex flex-col gap-5"
            >
                <AvatarPicker
                    profile={profile}
                    onChange={(next) => mutate(next, { revalidate: false })}
                />

                <TextField
                    label="Seu nome"
                    name="name"
                    autoComplete="name"
                    maxLength={60}
                    required
                    error={nameError}
                    value={name ?? profile.name}
                    onChange={(event) => setName(event.target.value)}
                />

                {canUsePasskey && (
                    <div className="flex flex-col gap-2 rounded-[1rem] bg-ink/5 p-4">
                        <p className="font-bold">Entre sem digitar nada</p>
                        <p className="text-sm text-faded">Crie uma passkey e da próxima vez basta o dedo ou o rosto.</p>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={busy || passkeyDone}
                            onClick={addPasskey}
                            className={SECONDARY_BUTTON}
                        >
                            <Fingerprint />
                            {passkeyDone ? "Passkey criada" : "Criar passkey"}
                        </Button>
                    </div>
                )}

                <FieldMessage
                    message={error}
                    className="text-sm"
                />

                <Button
                    type="submit"
                    disabled={busy}
                    className={PRIMARY_BUTTON}
                >
                    Continuar
                </Button>
            </form>
        </AuthLayout>
    );
}
