import type { ComponentProps } from "react";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { Input } from "@sorteios/ui/components/input";
import { Label } from "@sorteios/ui/components/label";
import { FIELD_INPUT } from "@/components/account/styles";
import { cn } from "@/lib/utils";

interface TextFieldProps extends ComponentProps<"input"> {
    label: string;
    error?: string;
    hint?: string;
}

export function TextField({ label, error, hint, id, className, ...inputProps }: TextFieldProps) {
    const fieldId = id ?? inputProps.name ?? label;
    const messageId = `${fieldId}-message`;

    return (
        <div className="flex flex-col gap-1.5">
            <Label
                htmlFor={fieldId}
                className="text-sm font-bold text-ink"
            >
                {label}
            </Label>

            <Input
                id={fieldId}
                aria-invalid={error ? true : undefined}
                aria-describedby={error || hint ? messageId : undefined}
                className={cn(FIELD_INPUT, className)}
                {...inputProps}
            />

            {hint && !error && (
                <p
                    id={messageId}
                    className="text-xs text-faded"
                >
                    {hint}
                </p>
            )}

            <FieldMessage
                id={messageId}
                message={error}
                className="text-sm"
            />
        </div>
    );
}
