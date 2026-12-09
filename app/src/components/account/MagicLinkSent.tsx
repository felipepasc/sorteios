"use client";

import { useEffect, useState } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@sorteios/ui/components/button";
import { SECONDARY_BUTTON, TEXT_LINK } from "@/components/account/styles";

const RESEND_AFTER_SECONDS = 60;

interface MagicLinkSentProps {
    email: string;
    onResend: () => Promise<void>;
    onChangeEmail: () => void;
}

export function MagicLinkSent({ email, onResend, onChangeEmail }: MagicLinkSentProps) {
    const [secondsLeft, setSecondsLeft] = useState(RESEND_AFTER_SECONDS);

    useEffect(() => {
        if (secondsLeft <= 0) {
            return;
        }

        const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);

        return () => clearTimeout(timer);
    }, [secondsLeft]);

    async function resend() {
        setSecondsLeft(RESEND_AFTER_SECONDS);
        await onResend();
    }

    return (
        <>
            <MailCheck className="size-12 text-pine" />

            <p>
                Mandamos um link para <strong>{email}</strong>. É só abrir no celular ou no computador e você já entra.
            </p>

            <p className="text-sm text-faded">O link vale por 15 minutos. Não chegou? Olhe também o spam.</p>

            <Button
                type="button"
                variant="outline"
                disabled={secondsLeft > 0}
                onClick={resend}
                className={SECONDARY_BUTTON}
            >
                {secondsLeft > 0 ? `Mandar de novo em ${secondsLeft} s` : "Mandar de novo"}
            </Button>

            <button
                type="button"
                onClick={onChangeEmail}
                className={`${TEXT_LINK} self-start`}
            >
                Usar outro e-mail
            </button>
        </>
    );
}
