"use client";

import { useState } from "react";
import { Button } from "@sorteios/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@sorteios/ui/components/dialog";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { SECONDARY_BUTTON } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { deleteApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { clearJwtState } from "@/lib/auth-jwt";

const CONFIRM_WORD = "apagar";

export function DeleteAccount() {
    const [open, setOpen] = useState(false);
    const [typed, setTyped] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const confirmed = typed.trim().toLowerCase() === CONFIRM_WORD;

    async function remove() {
        setBusy(true);
        setError("");

        try {
            await deleteApi("/me");
        } catch (err) {
            setError(parseApiError(err, "Não deu para apagar a conta agora. Tente de novo.").message);
            setBusy(false);

            return;
        }

        clearJwtState();
        window.location.assign("/");
    }

    return (
        <>
            <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(true)}
                className={`${SECONDARY_BUTTON} text-cranberry`}
            >
                Apagar minha conta
            </Button>

            <Dialog
                open={open}
                onOpenChange={setOpen}
            >
                <DialogContent className="rounded-[1.6rem]">
                    <DialogHeader>
                        <DialogTitle className="font-display text-2xl font-extrabold">Apagar a conta?</DialogTitle>

                        <DialogDescription>
                            Seu nome, foto e e-mail saem do site e você sai de todas as salas. Isso não dá para desfazer.
                        </DialogDescription>
                    </DialogHeader>

                    <TextField
                        label={`Digite "${CONFIRM_WORD}" para confirmar`}
                        name="confirm"
                        autoComplete="off"
                        value={typed}
                        onChange={(event) => setTyped(event.target.value)}
                    />

                    <FieldMessage message={error} />

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                            className="h-11 rounded-[1rem] font-bold"
                        >
                            Cancelar
                        </Button>

                        <Button
                            type="button"
                            disabled={!confirmed || busy}
                            onClick={remove}
                            className="h-11 rounded-[1rem] bg-cranberry font-bold text-white hover:bg-cranberry/90"
                        >
                            Apagar para sempre
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
