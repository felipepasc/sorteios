"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/utils/account";

interface PasswordFormProps {
    email: string;
    hasPassword: boolean;
}

/** Com senha: troca pedindo a atual. Sem senha (entrou por link ou passkey): manda um link para criar uma. */
export function PasswordForm({ email, hasPassword }: PasswordFormProps) {
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [done, setDone] = useState("");

    async function change(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");
        setDone("");

        const result = await authClient.changePassword({
            currentPassword: current,
            newPassword: next,
            revokeOtherSessions: true,
        });

        setBusy(false);

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para trocar a senha agora."));

            return;
        }

        setCurrent("");
        setNext("");
        setDone("Senha trocada. Os outros aparelhos foram desconectados.");
    }

    async function sendCreateLink() {
        setBusy(true);
        setError("");
        setDone("");

        const result = await authClient.requestPasswordReset({
            email,
            redirectTo: "/nova-senha",
        });

        setBusy(false);

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para mandar o e-mail agora."));

            return;
        }

        setDone(`Mandamos para ${email} um link para você criar a senha.`);
    }

    if (!hasPassword) {
        return (
            <div className="flex flex-col gap-3">
                <p className="text-faded">Você entra por link ou passkey. Se quiser, pode criar uma senha também.</p>

                <FieldMessage message={error} />
                {done && <p className="font-medium text-pine">{done}</p>}

                <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={sendCreateLink}
                    className={SECONDARY_BUTTON}
                >
                    Criar uma senha
                </Button>
            </div>
        );
    }

    return (
        <form
            onSubmit={change}
            className="flex flex-col gap-4"
        >
            <TextField
                label="Senha atual"
                name="current"
                type="password"
                autoComplete="current-password"
                required
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
            />

            <TextField
                label="Senha nova"
                name="next"
                type="password"
                autoComplete="new-password"
                minLength={8}
                hint="Pelo menos 8 caracteres."
                required
                value={next}
                onChange={(event) => setNext(event.target.value)}
            />

            <FieldMessage
                message={error}
                className="text-sm"
            />
            {done && <p className="font-medium text-pine">{done}</p>}

            <Button
                type="submit"
                disabled={busy}
                className={PRIMARY_BUTTON}
            >
                Trocar senha
            </Button>
        </form>
    );
}
