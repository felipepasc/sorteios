"use client";

import { useCallback, useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { SECONDARY_BUTTON } from "@/components/account/styles";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, describeDevice } from "@/lib/utils/account";

interface DeviceSession {
    id: string;
    token: string;
    userAgent?: string | null;
    createdAt: Date;
}

export function SessionList() {
    const { data: current } = authClient.useSession();
    const [sessions, setSessions] = useState<DeviceSession[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        const result = await authClient.listSessions();

        setSessions(result.data ?? []);
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function revoke(token: string) {
        setBusy(true);
        setError("");

        const result = await authClient.revokeSession({ token });

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para desconectar esse aparelho."));
        }

        await load();
        setBusy(false);
    }

    async function revokeOthers() {
        setBusy(true);
        setError("");

        const result = await authClient.revokeOtherSessions();

        if (result.error) {
            setError(authErrorMessage(result.error, "Não deu para desconectar os outros aparelhos."));
        }

        await load();
        setBusy(false);
    }

    if (!sessions) {
        return <Skeleton className="h-14 w-full rounded-[1rem]" />;
    }

    const currentId = current?.session.id;
    const hasOthers = sessions.some((item) => item.id !== currentId);

    return (
        <div className="flex flex-col gap-3">
            {sessions.map((item) => {
                const isCurrent = item.id === currentId;

                return (
                    <div
                        key={item.id}
                        className="flex min-h-14 items-center justify-between gap-3 rounded-[1rem] bg-ink/5 px-4 py-2"
                    >
                        <span className="flex min-w-0 items-center gap-2 font-medium">
                            <Smartphone className="size-5 shrink-0 text-pine" />

                            <span className="min-w-0">
                                <span className="block truncate">{describeDevice(item.userAgent)}</span>
                                {isCurrent && <span className="block text-xs text-faded">Este aparelho</span>}
                            </span>
                        </span>

                        {!isCurrent && (
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={busy}
                                onClick={() => revoke(item.token)}
                                className="h-11 rounded-[1rem] font-bold text-cranberry"
                            >
                                Desconectar
                            </Button>
                        )}
                    </div>
                );
            })}

            <FieldMessage message={error} />

            {hasOthers && (
                <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={revokeOthers}
                    className={SECONDARY_BUTTON}
                >
                    Sair de todos os outros aparelhos
                </Button>
            )}
        </div>
    );
}
