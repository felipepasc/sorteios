"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { mutate } from "swr";
import type { RoomDetail, RoomKind } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { GiftCard } from "@/components/brand/GiftCard";
import { PageShell } from "@/components/brand/PageShell";
import { KindPicker } from "@/components/rooms/KindPicker";
import { RoomFields } from "@/components/rooms/RoomFields";
import { KindChip } from "@/components/rooms/RoomStatus";
import { ShareRoom } from "@/components/rooms/ShareRoom";
import { postApi } from "@/lib/api";
import { parseApiError, type ApiError } from "@/lib/api-error";
import { EMPTY_FORM, formErrorsFromApi, KINDS, roomPath, roomTheme, toCreatePayload, validateRoomForm, type RoomFormErrors, type RoomFormValues } from "@/lib/utils/rooms";

type Step = "kind" | "details" | "password" | "done";

const STEP_TITLES: Record<Step, string> = {
    kind: "Que sorteio vai ser?",
    details: "Os detalhes",
    password: "Uma senha para entrar",
    done: "Tudo pronto!",
};

const STEP_NUMBERS: Record<Step, number> = {
    kind: 1,
    details: 2,
    password: 3,
    done: 3,
};

const TOTAL_STEPS = 3;

interface Created {
    room: RoomDetail;
    password: string;
}

export function CreateRoomSteps() {
    const [step, setStep] = useState<Step>("kind");
    const [kind, setKind] = useState<RoomKind | null>(null);
    const [values, setValues] = useState<RoomFormValues>(EMPTY_FORM);
    const [errors, setErrors] = useState<RoomFormErrors>({});
    const [password, setPassword] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [busy, setBusy] = useState(false);
    const [created, setCreated] = useState<Created | null>(null);

    const variant = kind ? roomTheme(kind) : "gift";
    const stepNumber = STEP_NUMBERS[step];

    function chooseKind(next: RoomKind) {
        setKind(next);
        setStep("details");
    }

    function goToPassword(event: FormEvent) {
        event.preventDefault();

        if (!kind) {
            return;
        }

        const found = validateRoomForm(values, kind);
        setErrors(found);

        if (Object.keys(found).length === 0) {
            setStep("password");
        }
    }

    async function create(event: FormEvent) {
        event.preventDefault();

        if (!kind) {
            return;
        }

        setBusy(true);
        setPasswordError("");

        try {
            const room = await postApi<RoomDetail>("/rooms", toCreatePayload(values, kind, password));

            await mutate("/rooms");
            setCreated({
                room,
                password,
            });
            setStep("done");
        } catch (err) {
            showCreateError(parseApiError(err, "Não deu para criar o sorteio agora. Tente de novo."));
        } finally {
            setBusy(false);
        }
    }

    function showCreateError(parsed: ApiError) {
        const formErrors = formErrorsFromApi(parsed.fields);
        const detailsFailed = Object.keys(formErrors).length > 0;

        if (detailsFailed) {
            setErrors(formErrors);
            setStep("details");

            return;
        }

        setPasswordError(parsed.fields.password ?? parsed.message);
    }

    return (
        <PageShell
            title={STEP_TITLES[step]}
            variant={variant}
            back="/sorteios"
            eyebrow={<p className="text-sm font-bold text-white/80">Passo {stepNumber} de {TOTAL_STEPS}</p>}
        >
            {step === "kind" && (
                <KindPicker
                    value={kind}
                    onChange={chooseKind}
                />
            )}

            {step === "details" && kind && (
                <GiftCard className="animate-screen-in">
                    <form
                        onSubmit={goToPassword}
                        noValidate
                        className="flex flex-col gap-5"
                    >
                        <KindChip kind={kind} />

                        <RoomFields
                            kind={kind}
                            values={values}
                            errors={errors}
                            onChange={(patch) => setValues({ ...values, ...patch })}
                        />

                        <div className="flex flex-col gap-3">
                            <Button
                                type="submit"
                                className={PRIMARY_BUTTON}
                            >
                                Continuar
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setStep("kind")}
                                className={SECONDARY_BUTTON}
                            >
                                Trocar o tipo
                            </Button>
                        </div>
                    </form>
                </GiftCard>
            )}

            {step === "password" && (
                <GiftCard className="animate-screen-in">
                    <form
                        onSubmit={create}
                        className="flex flex-col gap-5"
                    >
                        <p className="text-faded">
                            Quem abrir o link precisa dessa senha para entrar. Ela só aparece agora, então mande junto com o convite.
                        </p>

                        <TextField
                            label="Senha da sala"
                            name="roomPassword"
                            minLength={4}
                            maxLength={40}
                            autoComplete="off"
                            hint="De 4 a 40 caracteres."
                            required
                            value={password}
                            error={passwordError}
                            onChange={(event) => setPassword(event.target.value)}
                        />

                        <div className="flex flex-col gap-3">
                            <Button
                                type="submit"
                                disabled={busy || password.length < 4}
                                className={PRIMARY_BUTTON}
                            >
                                Criar sorteio
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setStep("details")}
                                className={SECONDARY_BUTTON}
                            >
                                Voltar
                            </Button>
                        </div>
                    </form>
                </GiftCard>
            )}

            {step === "done" && created && (
                <DoneStep created={created} />
            )}
        </PageShell>
    );
}

function DoneStep({ created }: { created: Created }) {
    const { room, password } = created;

    return (
        <GiftCard className="animate-screen-in flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <KindChip kind={room.kind} />

                <h2 className="font-display text-3xl font-extrabold leading-none">{room.name}</h2>

                <p className="text-faded">
                    {KINDS[room.kind].label} criado. Chame a galera agora: o convite já leva o link e a senha.
                </p>
            </div>

            <ShareRoom
                room={room}
                password={password}
            />

            <Link
                href={roomPath(room.id)}
                className="inline-flex h-12 items-center justify-center rounded-[1rem] border-2 border-ink/15 font-bold text-ink hover:bg-ink/5"
            >
                Ir para a sala
            </Link>
        </GiftCard>
    );
}
