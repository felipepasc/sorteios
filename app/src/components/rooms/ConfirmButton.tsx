"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@sorteios/ui/components/button";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@sorteios/ui/components/alert-dialog";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { parseApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";

interface ConfirmButtonProps {
    label: ReactNode;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
    triggerClassName: string;
    destructive?: boolean;
    disabled?: boolean;
    errorFallback?: string;
}

/** Botão que pede confirmação antes de agir; o erro da api aparece embaixo do botão, não some com o diálogo. */
export function ConfirmButton({
    label,
    title,
    description,
    confirmLabel,
    onConfirm,
    triggerClassName,
    destructive = false,
    disabled = false,
    errorFallback = "Não deu para fazer isso agora. Tente de novo.",
}: ConfirmButtonProps) {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function confirm() {
        setBusy(true);
        setError("");

        try {
            await onConfirm();
        } catch (err) {
            setError(parseApiError(err, errorFallback).message);
        } finally {
            setBusy(false);
            setOpen(false);
        }
    }

    const confirmColor = destructive ? "bg-cranberry hover:bg-cranberry/90" : "bg-pine hover:bg-pine/90";

    return (
        <div className="flex flex-col">
            <Button
                type="button"
                variant="outline"
                disabled={disabled || busy}
                onClick={() => setOpen(true)}
                className={triggerClassName}
            >
                {label}
            </Button>

            <FieldMessage
                message={error}
                className="text-sm"
            />

            <AlertDialog
                open={open}
                onOpenChange={setOpen}
            >
                <AlertDialogContent className="rounded-[1.6rem] border-0 bg-white text-ink">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="font-display text-2xl font-extrabold text-ink">{title}</AlertDialogTitle>

                        <AlertDialogDescription className="text-faded">{description}</AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel className="h-11 rounded-[1rem] border-2 border-ink/15 bg-white font-bold text-ink">Voltar</AlertDialogCancel>

                        <Button
                            type="button"
                            disabled={busy}
                            onClick={confirm}
                            className={cn("h-11 rounded-[1rem] font-bold text-white", confirmColor)}
                        >
                            {confirmLabel}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
