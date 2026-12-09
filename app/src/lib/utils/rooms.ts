import type { CreateRoom, RoomDetail, RoomKind, RoomStatus, UpdateRoom, WishlistVisibility } from "@sorteios/common";
import type { BrandVariant } from "@/components/brand/StripedBackground";
import { useApi } from "@/lib/swr";

const TIME_ZONE = "America/Sao_Paulo";
const SAO_PAULO_OFFSET = "-03:00";
const MIN_DELAY_MS = 5 * 60 * 1000;
const CENTS_PER_REAL = 100;

export const MESSAGE_MAX = 280;
export const WISHLIST_MAX = 500;

interface KindInfo {
    label: string;
    description: string;
    invite: string;
}

export const KINDS: Record<RoomKind, KindInfo> = {
    secret_friend: {
        label: "Amigo secreto",
        description: "Cada pessoa tira alguém para presentear. Só você vê quem tirou.",
        invite: "Bora tirar o amigo secreto?",
    },
    secret_enemy: {
        label: "Inimigo secreto",
        description: "Mesmo sorteio, versão caprichosa: cada um tira o seu inimigo para infernizar com carinho.",
        invite: "Bora tirar o inimigo secreto?",
    },
    raffle: {
        label: "Sorteio",
        description: "Sorteia um ou mais vencedores entre quem entrou na sala.",
        invite: "Bora pro sorteio?",
    },
};

export const KIND_ORDER: RoomKind[] = [
    "secret_friend",
    "secret_enemy",
    "raffle",
];

export const STATUS_LABELS: Record<RoomStatus, string> = {
    open: "Aberto",
    drawn: "Sorteado",
    failed: "Não rolou",
    canceled: "Cancelado",
};

export const WISHLIST_OPTIONS: { value: WishlistVisibility; label: string; hint: string }[] = [
    {
        value: "disabled",
        label: "Sem lista",
        hint: "Ninguém escreve lista de desejos.",
    },
    {
        value: "everyone",
        label: "Todo mundo vê",
        hint: "As listas ficam abertas para a sala toda.",
    },
    {
        value: "drawer_only",
        label: "Só quem me tirar vê",
        hint: "Cada lista só aparece para quem tirou a pessoa.",
    },
];

export function roomTheme(kind: RoomKind): BrandVariant {
    return kind === "secret_enemy" ? "enemy" : "gift";
}

export function hasWishlist(room: Pick<RoomDetail, "kind" | "wishlistVisibility">): boolean {
    return room.kind === "secret_friend" && room.wishlistVisibility !== "disabled";
}

export function roomPath(id: string): string {
    return `/sorteios/${id}`;
}

export function roomLink(code: string): string {
    return `${window.location.origin}/s/${code}`;
}

export function shareMessage(kind: RoomKind, link: string, password?: string): string {
    const invite = `${KINDS[kind].invite} Entra aqui: ${link}`;

    return password ? `${invite}\nSenha: ${password}` : invite;
}

export function useRoom(id: string) {
    return useApi<RoomDetail>(`/rooms/${id}`);
}

export function isDrawTimePassed(drawAt: string): boolean {
    return new Date(drawAt).getTime() <= Date.now();
}

const DATE_FORMAT = new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
});

export function formatDrawAt(iso: string): string {
    return DATE_FORMAT.format(new Date(iso));
}

const INPUT_FORMAT = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

/** Valor para o campo `datetime-local`, sempre no horário de Brasília. */
export function toDateInput(iso: string): string {
    return INPUT_FORMAT.format(new Date(iso)).replace(" ", "T");
}

/** Brasília não tem horário de verão desde 2019, então o deslocamento é fixo. */
export function fromDateInput(value: string): string {
    return `${value}:00${SAO_PAULO_OFFSET}`;
}

export function minDateInput(): string {
    return toDateInput(new Date(Date.now() + MIN_DELAY_MS).toISOString());
}

const MONEY_FORMAT = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

const WHOLE_MONEY_FORMAT = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
});

export function formatBudget(cents: number): string {
    const whole = cents % CENTS_PER_REAL === 0;

    return whole ? WHOLE_MONEY_FORMAT.format(cents / CENTS_PER_REAL) : MONEY_FORMAT.format(cents / CENTS_PER_REAL);
}

export function pluralPeople(count: number): string {
    return count === 1 ? "1 pessoa" : `${count} pessoas`;
}

export function pluralWinners(count: number): string {
    return count === 1 ? "1 vencedor" : `${count} vencedores`;
}

export interface RoomFormValues {
    name: string;
    drawAt: string;
    budget: string;
    message: string;
    winners: string;
    wishlist: WishlistVisibility;
}

export type RoomFormErrors = Partial<Record<keyof RoomFormValues, string>>;

export const EMPTY_FORM: RoomFormValues = {
    name: "",
    drawAt: "",
    budget: "",
    message: "",
    winners: "1",
    wishlist: "everyone",
};

export function formFromRoom(room: RoomDetail): RoomFormValues {
    const budget = room.budgetCents === null ? "" : String(room.budgetCents / CENTS_PER_REAL).replace(".", ",");

    return {
        name: room.name,
        drawAt: toDateInput(room.drawAt),
        budget,
        message: room.message ?? "",
        winners: String(room.winnersCount ?? 1),
        wishlist: room.wishlistVisibility,
    };
}

/** Texto em reais ("50", "49,90") para centavos; vazio vira `null` e texto que não é valor vira `NaN`. */
export function parseBudget(text: string): number | null {
    const clean = text.trim().replace(/^R\$\s*/, "").replace(/\./g, "").replace(",", ".");

    if (clean === "") {
        return null;
    }

    const reais = Number(clean);
    const invalid = !Number.isFinite(reais) || reais < 0;

    return invalid ? Number.NaN : Math.round(reais * CENTS_PER_REAL);
}

function drawAtError(value: string): string {
    if (!value) {
        return "Escolha o dia e a hora do sorteio.";
    }

    const tooSoon = new Date(fromDateInput(value)).getTime() < Date.now() + MIN_DELAY_MS;

    return tooSoon ? "Escolha uma data pelo menos 5 minutos à frente." : "";
}

function winnersError(winners: string): string {
    const count = Number(winners);
    const valid = Number.isInteger(count) && count >= 1;

    return valid ? "" : "Escreva quantos vencedores serão sorteados (1 ou mais).";
}

/**
 * Confere na tela o que a api também confere. `original` é a data que a sala já tem: se ela não mudou, não reclama de
 * data próxima (quem só troca o nome na véspera não pode ser barrado).
 */
export function validateRoomForm(values: RoomFormValues, kind: RoomKind, original?: string): RoomFormErrors {
    const errors: RoomFormErrors = {};

    if (!values.name.trim()) {
        errors.name = "Dê um nome para o sorteio.";
    }

    const dateChanged = values.drawAt !== original;
    const dateError = dateChanged ? drawAtError(values.drawAt) : "";

    if (dateError) {
        errors.drawAt = dateError;
    }

    if (Number.isNaN(parseBudget(values.budget))) {
        errors.budget = "Escreva só o valor, por exemplo 50 ou 49,90.";
    }

    if (kind === "raffle" && winnersError(values.winners)) {
        errors.winners = winnersError(values.winners);
    }

    return errors;
}

export function toCreatePayload(values: RoomFormValues, kind: RoomKind, password: string): CreateRoom {
    const budget = parseBudget(values.budget);
    const message = values.message.trim();

    return {
        name: values.name.trim(),
        kind,
        password,
        drawAt: fromDateInput(values.drawAt),
        budgetCents: kind === "raffle" || budget === null ? undefined : budget,
        message: message || undefined,
        winnersCount: kind === "raffle" ? Number(values.winners) : undefined,
        wishlistVisibility: kind === "secret_friend" ? values.wishlist : "disabled",
    };
}

export function toUpdatePayload(values: RoomFormValues, kind: RoomKind, original: RoomFormValues): UpdateRoom {
    const payload: UpdateRoom = {
        name: values.name.trim(),
        message: values.message.trim() || null,
    };

    if (values.drawAt !== original.drawAt) {
        payload.drawAt = fromDateInput(values.drawAt);
    }

    if (kind === "raffle") {
        payload.winnersCount = Number(values.winners);
    } else {
        payload.budgetCents = parseBudget(values.budget);
    }

    if (kind === "secret_friend") {
        payload.wishlistVisibility = values.wishlist;
    }

    return payload;
}

const FORM_FIELDS: string[] = Object.keys(EMPTY_FORM);
const API_FIELD_TO_FORM: Record<string, keyof RoomFormValues> = {
    budgetCents: "budget",
    winnersCount: "winners",
    wishlistVisibility: "wishlist",
};

function isFormField(name: string): name is keyof RoomFormValues {
    return FORM_FIELDS.includes(name);
}

/** Traduz os campos que a api recusou para os campos da tela. */
export function formErrorsFromApi(fields: Record<string, string>): RoomFormErrors {
    const errors: RoomFormErrors = {};

    for (const [apiField, message] of Object.entries(fields)) {
        const formField = API_FIELD_TO_FORM[apiField] ?? apiField;

        if (isFormField(formField)) {
            errors[formField] = message;
        }
    }

    return errors;
}

const FAILURE_TEXTS: Record<string, string> = {
    not_enough_members:
        "Na hora do sorteio não havia gente suficiente na sala. " +
        "O amigo e o inimigo secreto pedem pelo menos 3 pessoas; o sorteio pede mais gente do que vencedores.",
    impossible_exclusions: "Com as restrições de quem não tira quem, ninguém conseguiu sortear. Tire alguma restrição.",
};

export function failureText(reason: string | null): string {
    const known = reason ? FAILURE_TEXTS[reason] : undefined;

    return known ?? "Algo impediu o sorteio na hora marcada.";
}
