"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { AuthLayout } from "@/components/account/AuthLayout";
import { PRIMARY_BUTTON, TEXT_LINK } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/utils/account";

export default function Page() {
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [sent, setSent] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");

        const result = await authClient.requestPasswordReset({
            email,
            redirectTo: "/nova-senha",
        });

        setBusy(false);

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para mandar o e-mail agora. Tente de novo."));

            return;
        }

        setSent(true);
    }

    if (sent) {
        return (
            <AuthLayout title="Confira seu e-mail">
                <MailCheck className="size-12 text-pine" />

                <p>
                    Se existe uma conta com <strong>{email}</strong>, o link para escolher uma senha nova já está a caminho.
                </p>

                <Link
                    href="/entrar"
                    className={`${TEXT_LINK} self-start`}
                >
                    Voltar para entrar
                </Link>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Esqueci a senha"
            subtitle="Diga seu e-mail e mandamos um link para escolher outra."
        >
            <form
                onSubmit={submit}
                className="flex flex-col gap-4"
            >
                <TextField
                    label="E-mail"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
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
                    Mandar o link
                </Button>
            </form>

            <Link
                href="/entrar"
                className={`${TEXT_LINK} self-start`}
            >
                Voltar para entrar
            </Link>
        </AuthLayout>
    );
}
