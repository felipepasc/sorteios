"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { RoomDetail } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { toast } from "sonner";
import { PRIMARY_BUTTON } from "@/components/account/styles";
import { RoomFields } from "@/components/rooms/RoomFields";
import { patchApi } from "@/lib/api";
import { parseApiError, type ApiError } from "@/lib/api-error";
import { formErrorsFromApi, formFromRoom, toUpdatePayload, validateRoomForm, type RoomFormErrors, type RoomFormValues } from "@/lib/utils/rooms";

interface DetailsFormProps {
    room: RoomDetail;
    onChange: (room: RoomDetail) => Promise<unknown>;
}

export function DetailsForm({ room, onChange }: DetailsFormProps) {
    const original = useMemo(() => formFromRoom(room), [room]);

    const [values, setValues] = useState<RoomFormValues>(original);
    const [errors, setErrors] = useState<RoomFormErrors>({});
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    async function save(event: FormEvent) {
        event.preventDefault();

        const found = validateRoomForm(values, room.kind, original.drawAt);
        setErrors(found);
        setMessage("");

        if (Object.keys(found).length > 0) {
            return;
        }

        setBusy(true);

        try {
            await onChange(await patchApi<RoomDetail>(`/rooms/${room.id}`, toUpdatePayload(values, room.kind, original)));
            toast.success("Ajustes salvos.");
        } catch (err) {
            showError(parseApiError(err, "Não deu para salvar agora. Tente de novo."));
        } finally {
            setBusy(false);
        }
    }

    function showError(parsed: ApiError) {
        const formErrors = formErrorsFromApi(parsed.fields);
        const fieldsPainted = Object.keys(formErrors).length > 0;

        setErrors(formErrors);
        setMessage(fieldsPainted ? "" : parsed.message);
    }

    return (
        <form
            onSubmit={save}
            noValidate
            className="flex flex-col gap-5"
        >
            <RoomFields
                kind={room.kind}
                values={values}
                errors={errors}
                onChange={(patch) => setValues({ ...values, ...patch })}
            />

            <FieldMessage
                message={message}
                className="text-sm"
            />

            <Button
                type="submit"
                disabled={busy}
                className={PRIMARY_BUTTON}
            >
                Salvar ajustes
            </Button>
        </form>
    );
}
