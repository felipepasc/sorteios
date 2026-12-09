import type { RoomKind } from "@sorteios/common";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { Label } from "@sorteios/ui/components/label";
import { Textarea } from "@sorteios/ui/components/textarea";
import { TextField } from "@/components/account/TextField";
import { ChoiceList } from "@/components/rooms/ChoiceList";
import { MESSAGE_MAX, minDateInput, WISHLIST_OPTIONS, type RoomFormErrors, type RoomFormValues } from "@/lib/utils/rooms";

interface RoomFieldsProps {
    kind: RoomKind;
    values: RoomFormValues;
    errors: RoomFormErrors;
    onChange: (patch: Partial<RoomFormValues>) => void;
}

/** Os campos do sorteio, iguais ao criar e ao ajustar: valor e lista só aparecem onde fazem sentido. */
export function RoomFields({ kind, values, errors, onChange }: RoomFieldsProps) {
    const isRaffle = kind === "raffle";

    return (
        <div className="flex flex-col gap-4">
            <TextField
                label="Nome do sorteio"
                name="name"
                maxLength={60}
                placeholder="Firma 2026"
                autoComplete="off"
                value={values.name}
                error={errors.name}
                onChange={(event) => onChange({ name: event.target.value })}
            />

            <TextField
                label="Dia e hora do sorteio"
                name="drawAt"
                type="datetime-local"
                min={minDateInput()}
                hint="Horário de Brasília. A gente sorteia sozinho nessa hora."
                value={values.drawAt}
                error={errors.drawAt}
                onChange={(event) => onChange({ drawAt: event.target.value })}
            />

            {isRaffle ? (
                <TextField
                    label="Quantos vencedores"
                    name="winners"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={values.winners}
                    error={errors.winners}
                    onChange={(event) => onChange({ winners: event.target.value })}
                />
            ) : (
                <TextField
                    label="Valor do presente (opcional)"
                    name="budget"
                    inputMode="decimal"
                    placeholder="50"
                    hint="Em reais. Deixe em branco se não tiver limite."
                    value={values.budget}
                    error={errors.budget}
                    onChange={(event) => onChange({ budget: event.target.value })}
                />
            )}

            <div className="flex flex-col gap-1.5">
                <Label
                    htmlFor="message"
                    className="text-sm font-bold text-ink"
                >
                    Recado para a turma (opcional)
                </Label>

                <Textarea
                    id="message"
                    name="message"
                    maxLength={MESSAGE_MAX}
                    placeholder="Presente de até R$ 50, embrulhado!"
                    value={values.message}
                    aria-invalid={errors.message ? true : undefined}
                    onChange={(event) => onChange({ message: event.target.value })}
                    className="min-h-24 rounded-[1rem] border-2 border-ink/15 bg-white px-4 py-3 text-base text-ink"
                />

                <FieldMessage
                    message={errors.message}
                    className="text-sm"
                />
            </div>

            {kind === "secret_friend" && (
                <ChoiceList
                    legend="Lista de desejos"
                    name="wishlist"
                    value={values.wishlist}
                    choices={WISHLIST_OPTIONS}
                    onChange={(wishlist) => onChange({ wishlist })}
                />
            )}
        </div>
    );
}
