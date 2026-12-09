"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { AuthLayout } from "@/components/account/AuthLayout";
import { PRIMARY_BUTTON, TEXT_LINK } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/utils/account";

export function NewPasswordForm() {
    const router = useRouter();
    const params = useSearchParams();
    const token = params.get("token");
    const brokenLink = !token || params.get("error") !== null;

    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function submit(event: FormEvent) {
        event.preventDefault();

        if (!token) {
            return;
        }

        setBusy(true);
        setError("");

        const result = await authClient.resetPassword({
            newPassword: password,
            token,
        });

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para trocar a senha. Peça um link novo."));
            setBusy(false);

            return;
        }

        router.replace("/entrar");
    }

    if (brokenLink) {
        return (
            <AuthLayout title="Link vencido">
                <p>Esse link não funciona mais. Peça outro e use em até uma hora.</p>

                <Link
                    href="/esqueci-a-senha"
                    className={`${TEXT_LINK} self-start`}
                >
                    Pedir um link novo
                </Link>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Senha nova"
            subtitle="Escolha uma senha que você ainda não usou por aí."
        >
            <form
                onSubmit={submit}
                className="flex flex-col gap-4"
            >
                <TextField
                    label="Senha nova"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    hint="Pelo menos 8 caracteres."
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                />

                <FieldMessage
                    message={error}
                    className="text-sm"
                />

                <Button
                    type="submit"
                    disabled={busy}
                    className={PRIMARY_BUTTON}
                >
                    Salvar senha
                </Button>
            </form>
        </AuthLayout>
    );
}
