"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Fingerprint, Mail } from "lucide-react";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { AuthLayout } from "@/components/account/AuthLayout";
import { MagicLinkSent } from "@/components/account/MagicLinkSent";
import { PRIMARY_BUTTON, SECONDARY_BUTTON, TEXT_LINK } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, enterAccount, enterAccountErrorMessage, useProfile, withTimeout } from "@/lib/utils/account";
import { clearReturnTo, isInternalPath, peekReturnTo, saveReturnTo } from "@/lib/utils/return-to";

const LINK_ERROR = "Esse link não funcionou ou já venceu. Peça um novo abaixo.";

function usePasskeyAutoFill(onSignedIn: () => Promise<void>) {
    useEffect(() => {
        const supported = typeof PublicKeyCredential !== "undefined";

        if (!supported) {
            return;
        }

        void (async () => {
            const available = await PublicKeyCredential.isConditionalMediationAvailable?.();

            if (!available) {
                return;
            }

            const result = await authClient.signIn.passkey({ autoFill: true });

            if (!result?.error) {
                await onSignedIn();
            }
        })();
    }, []);
}

export function EntrarForm() {
    const router = useRouter();
    const params = useSearchParams();
    const { profile } = useProfile();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(params.get("erro") === "link" ? LINK_ERROR : "");
    const [sentTo, setSentTo] = useState("");

    useEffect(() => {
        const returnPath = params.get("volta");

        if (isInternalPath(returnPath)) {
            saveReturnTo(returnPath);
        } else if (!params.get("erro")) {
            clearReturnTo();
        }
    }, [params]);

    useEffect(() => {
        if (profile) {
            router.replace(profile.onboarded ? peekReturnTo() : "/bem-vindo");
        }
    }, [profile, router]);

    async function goNext() {
        try {
            await enterAccount();
        } catch (failure) {
            setError(enterAccountErrorMessage(failure));
            setBusy(false);
        }
    }

    usePasskeyAutoFill(goNext);

    async function signInWithPassword(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");

        const result = await withTimeout(authClient.signIn.email({
            email,
            password,
        })).catch((failure: unknown) => ({ error: null, failure }));

        if ("failure" in result) {
            setError(enterAccountErrorMessage(result.failure));
            setBusy(false);

            return;
        }

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para entrar agora. Tente de novo."));
            setBusy(false);

            return;
        }

        await goNext();
    }

    async function signInWithPasskey() {
        setBusy(true);
        setError("");

        const result = await authClient.signIn.passkey();

        if (result?.error) {
            setError(authErrorMessage(result.error, "Não deu para entrar com a passkey."));
            setBusy(false);

            return;
        }

        await goNext();
    }

    async function sendMagicLink() {
        const missingEmail = !email.includes("@");

        if (missingEmail) {
            setError("Escreva seu e-mail para a gente mandar o link.");

            return;
        }

        setBusy(true);
        setError("");

        const returnPath = peekReturnTo();
        const result = await authClient.signIn.magicLink({
            email,
            callbackURL: returnPath,
            newUserCallbackURL: "/bem-vindo",
            errorCallbackURL: "/entrar?erro=link",
        });

        setBusy(false);

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para mandar o link agora. Tente de novo."));

            return;
        }

        setSentTo(email);
    }

    if (sentTo) {
        return (
            <AuthLayout title="Confira seu e-mail">
                <MagicLinkSent
                    email={sentTo}
                    onResend={sendMagicLink}
                    onChangeEmail={() => setSentTo("")}
                />
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Entrar"
            subtitle="Que bom te ver de novo."
        >
            <form
                onSubmit={signInWithPassword}
                className="flex flex-col gap-4"
            >
                <TextField
                    label="E-mail"
                    name="email"
                    type="email"
                    autoComplete="username webauthn"
                    inputMode="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                />

                <TextField
                    label="Senha"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                />

                <FieldMessage
                    message={error}
                    className="text-sm"
                />

                <Button
                    type="submit"
                    disabled={busy || !password}
                    className={PRIMARY_BUTTON}
                >
                    Entrar
                </Button>

                <Link
                    href="/esqueci-a-senha"
                    className={`${TEXT_LINK} self-start`}
                >
                    Esqueci a senha
                </Link>
            </form>

            <p className="text-center text-sm font-bold text-faded">ou</p>

            <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={sendMagicLink}
                className={SECONDARY_BUTTON}
            >
                <Mail />
                Me manda um link por e-mail
            </Button>

            <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={signInWithPasskey}
                className={SECONDARY_BUTTON}
            >
                <Fingerprint />
                Entrar com passkey
            </Button>

            <p className="text-center text-faded">
                Primeira vez por aqui?{" "}
                <Link
                    href="/criar-conta"
                    className={TEXT_LINK}
                >
                    Criar conta
                </Link>
            </p>
        </AuthLayout>
    );
}
