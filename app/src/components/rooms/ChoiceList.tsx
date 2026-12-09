import { cn } from "@/lib/utils";

interface Choice<T extends string> {
    value: T;
    label: string;
    hint: string;
}

interface ChoiceListProps<T extends string> {
    legend: string;
    name: string;
    value: T;
    choices: Choice<T>[];
    onChange: (value: T) => void;
}

/** Escolha de uma opção entre poucas, com a explicação de cada uma. */
export function ChoiceList<T extends string>({ legend, name, value, choices, onChange }: ChoiceListProps<T>) {
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-bold text-ink">{legend}</legend>

            {choices.map((choice) => (
                <label
                    key={choice.value}
                    className={cn(
                        "flex min-h-12 cursor-pointer flex-col justify-center rounded-[1rem] border-2 px-4 py-2",
                        "has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-gold",
                        value === choice.value ? "border-cranberry bg-cranberry/5" : "border-ink/15",
                    )}
                >
                    <input
                        type="radio"
                        name={name}
                        value={choice.value}
                        checked={value === choice.value}
                        onChange={() => onChange(choice.value)}
                        className="sr-only"
                    />

                    <b className="text-base text-ink">{choice.label}</b>

                    <span className="text-sm text-faded">{choice.hint}</span>
                </label>
            ))}
        </fieldset>
    );
}
