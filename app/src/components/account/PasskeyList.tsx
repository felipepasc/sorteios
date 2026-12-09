"use client";

import { useState } from "react";
import { Fingerprint, Trash2 } from "lucide-react";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { SECONDARY_BUTTON } from "@/components/account/styles";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/utils/account";

export function PasskeyList() {
    const { data: passkeys, isPending, refetch } = authClient.useListPasskeys();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function add() {
        setBusy(true);
        setError("");

        const result = await authClient.passkey.addPasskey({ name: "Este aparelho" });

        if (result?.error) {
            setError(authErrorMessage(result.error, "Não deu para criar a passkey neste aparelho."));
        }

        await refetch();
        setBusy(false);
    }

    async function remove(id: string) {
        setBusy(true);
        setError("");

        const result = await authClient.passkey.deletePasskey({ id });

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para remover a passkey."));
        }

        await refetch();
        setBusy(false);
    }

    if (isPending) {
        return <Skeleton className="h-14 w-full rounded-[1rem]" />;
    }

    return (
        <div className="flex flex-col gap-3">
            {passkeys?.map((item) => (
                <div
                    key={item.id}
                    className="flex min-h-14 items-center justify-between gap-3 rounded-[1rem] bg-ink/5 px-4"
                >
                    <span className="flex items-center gap-2 font-medium">
                        <Fingerprint className="size-5 text-pine" />
                        {item.name ?? "Passkey"}
                    </span>

                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-lg"
                        aria-label="Remover passkey"
                        disabled={busy}
                        onClick={() => remove(item.id)}
                        className="size-11"
                    >
                        <Trash2 />
                    </Button>
                </div>
            ))}

            {passkeys?.length === 0 && <p className="text-faded">Nenhuma passkey ainda. Com ela você entra só com o dedo ou o rosto.</p>}

            <FieldMessage message={error} />

            <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={add}
                className={SECONDARY_BUTTON}
            >
                <Fingerprint />
                Adicionar passkey
            </Button>
        </div>
    );
}
