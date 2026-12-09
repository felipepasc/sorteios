"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { AuthLayout } from "@/components/account/AuthLayout";
import { PRIMARY_BUTTON, TEXT_LINK } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, enterAccount, enterAccountErrorMessage, ONBOARDING_PATH, useProfile, withTimeout } from "@/lib/utils/account";
import { peekReturnTo, saveReturnTo } from "@/lib/utils/return-to";

export default function Page() {
    const router = useRouter();
    const { profile } = useProfile();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        saveReturnTo(new URLSearchParams(window.location.search).get("volta"));
    }, []);

    useEffect(() => {
        if (profile) {
            router.replace(profile.onboarded ? peekReturnTo() : ONBOARDING_PATH);
        }
    }, [profile, router]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");

        try {
            const result = await withTimeout(authClient.signUp.email({
                name,
                email,
                password,
            }));

            if (result.error) {
                setError(authErrorMessage(result.error, "Não deu para criar a conta agora. Tente de novo."));
                setBusy(false);

                return;
            }

            await enterAccount();
        } catch (failure) {
            setError(enterAccountErrorMessage(failure));
            setBusy(false);
        }
    }

    return (
        <AuthLayout
            title="Criar conta"
            subtitle="Leva um minuto e já dá para entrar numa sala."
        >
            <form
                onSubmit={submit}
                className="flex flex-col gap-4"
            >
                <TextField
                    label="Seu nome"
                    name="name"
                    autoComplete="name"
                    maxLength={60}
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                />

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

                <TextField
                    label="Senha"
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
                    Criar conta
                </Button>
            </form>

            <p className="text-center text-faded">
                Já tem conta?{" "}
                <Link
                    href="/entrar"
                    className={TEXT_LINK}
                >
                    Entrar
                </Link>
            </p>
        </AuthLayout>
    );
}
