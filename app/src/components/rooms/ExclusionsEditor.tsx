"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { ExclusionPair, RoomMember } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { FIELD_INPUT, PRIMARY_BUTTON } from "@/components/account/styles";
import { deleteWithBodyApi, postApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { useApi } from "@/lib/swr";
import { cn } from "@/lib/utils";

interface ExclusionsEditorProps {
    roomId: string;
    members: RoomMember[];
}

const SELECT = cn(FIELD_INPUT, "w-full");

function MemberSelect({ label, value, options, onChange }: {
    label: string;
    value: string;
    options: RoomMember[];
    onChange: (id: string) => void;
}) {
    return (
        <label className="flex flex-col gap-1.5 text-sm font-bold text-ink">
            {label}

            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={SELECT}
            >
                <option value="">Escolha…</option>

                {options.map((member) => (
                    <option
                        key={member.id}
                        value={member.id}
                    >
                        {member.name}
                    </option>
                ))}
            </select>
        </label>
    );
}

/** Pares que não se tiram: o dono escolhe duas pessoas e a api recusa o que deixaria o sorteio impossível. */
export function ExclusionsEditor({ roomId, members }: ExclusionsEditorProps) {
    const path = `/rooms/${roomId}/exclusions`;
    const { data: pairs, mutate } = useApi<ExclusionPair[]>(path);

    const [first, setFirst] = useState("");
    const [second, setSecond] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const nameOf = (id: string) => members.find((member) => member.id === id)?.name ?? "Alguém";
    const samePerson = first !== "" && first === second;
    const canAdd = first !== "" && second !== "" && !samePerson && !busy;

    async function change(run: () => Promise<ExclusionPair[]>) {
        setBusy(true);
        setError("");

        try {
            await mutate(await run(), { revalidate: false });

            return true;
        } catch (err) {
            setError(parseApiError(err, "Não deu para mudar as restrições agora. Tente de novo.").message);

            return false;
        } finally {
            setBusy(false);
        }
    }

    async function add() {
        const body = {
            userA: first,
            userB: second,
        };
        const added = await change(() => postApi<ExclusionPair[]>(path, body));

        if (added) {
            setFirst("");
            setSecond("");
        }
    }

    async function remove(pair: ExclusionPair) {
        await change(() => deleteWithBodyApi<ExclusionPair[]>(path, pair));
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
                <MemberSelect
                    label="Uma pessoa"
                    value={first}
                    options={members}
                    onChange={setFirst}
                />

                <MemberSelect
                    label="Outra pessoa"
                    value={second}
                    options={members.filter((member) => member.id !== first)}
                    onChange={setSecond}
                />
            </div>

            <Button
                type="button"
                disabled={!canAdd}
                onClick={add}
                className={PRIMARY_BUTTON}
            >
                Elas não tiram uma à outra
            </Button>

            <FieldMessage
                message={error}
                className="text-sm"
            />

            {pairs && pairs.length === 0 && <p className="text-faded">Nenhuma restrição. Qualquer pessoa pode tirar qualquer outra.</p>}

            <ul className="flex flex-col gap-2">
                {pairs?.map((pair) => (
                    <li
                        key={`${pair.userA}-${pair.userB}`}
                        className="flex items-center justify-between gap-2 rounded-[1rem] bg-ink/5 py-1 pl-4 pr-1"
                    >
                        <span>
                            <b>{nameOf(pair.userA)}</b> e <b>{nameOf(pair.userB)}</b> não se tiram
                        </span>

                        <Button
                            type="button"
                            variant="ghost"
                            disabled={busy}
                            aria-label={`Tirar a restrição entre ${nameOf(pair.userA)} e ${nameOf(pair.userB)}`}
                            onClick={() => remove(pair)}
                            className="size-11 shrink-0 rounded-full p-0"
                        >
                            <X />
                        </Button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
