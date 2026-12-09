import * as React from "react";
import { cn } from "../lib/utils";

/** A frase embaixo do campo em vermelho. Sem mensagem, não ocupa espaço. */
export function FieldMessage({ message, id, className }: { message?: string | null; id?: string; className?: string }) {
    if (!message) return null;

    return (
        <p id={id} role="alert" className={cn("text-destructive mt-1 text-xs font-medium", className)}>
            {message}
        </p>
    );
}
