import { mutate } from "swr";
import type { Profile } from "@sorteios/common";
import { getApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { refreshJwt } from "@/lib/auth-jwt";
import { useApi } from "@/lib/swr";
import { consumeReturnTo } from "@/lib/utils/return-to";

export const ONBOARDING_PATH = "/bem-vindo";

export function useProfile() {
    const { data, error, mutate } = useApi<Profile>("/me");

    return {
        profile: data ?? null,
        error,
        mutate,
    };
}

const STEP_TIMEOUT_MS = 15_000;

export class SlowResponseError extends Error {
    constructor() {
        super("Demorou demais para responder. Confira a internet e tente de novo.");
    }
}

/** Corta a espera de uma chamada que não volta, para o botão nunca ficar girando para sempre. */
export async function withTimeout<T>(promise: Promise<T>, ms = STEP_TIMEOUT_MS): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const timeout = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new SlowResponseError()), ms);
    });

    try {
        return await Promise.race([promise, timeout]);
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Depois de entrar: prepara a sessão e abre a próxima página com navegação completa, para o navegador já chegar lá
 * com os cookies novos (a navegação do cliente às vezes ficava parada no celular).
 */
export async function enterAccount(): Promise<void> {
    const path = await withTimeout(resolveAfterSignIn());

    window.location.assign(path);
}

/** Frase para quando a conta entrou mas a página seguinte não abriu. */
export function enterAccountErrorMessage(error: unknown): string {
    if (error instanceof SlowResponseError) {
        return error.message;
    }

    const parsed = parseApiError(error, "Não deu para abrir sua conta.");

    return `${parsed.message} Toque em Entrar de novo.`;
}

/** Depois de entrar: garante o JWT e diz para onde ir (bem-vindo para conta nova, senão para onde a pessoa queria). */
export async function resolveAfterSignIn(): Promise<string> {
    await refreshJwt();

    const profile = await getApi<Profile>("/me");

    await mutate("/me", profile, { revalidate: false });

    return profile.onboarded ? consumeReturnTo() : ONBOARDING_PATH;
}

interface AuthClientError {
    code?: string;
    message?: string;
    status?: number;
}

const AUTH_MESSAGES: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha não conferem.",
    INVALID_PASSWORD: "A senha atual não confere.",
    USER_ALREADY_EXISTS: "Já existe uma conta com esse e-mail. Que tal entrar?",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com esse e-mail. Que tal entrar?",
    PASSWORD_TOO_SHORT: "A senha precisa ter pelo menos 8 caracteres.",
    PASSWORD_TOO_LONG: "A senha é longa demais.",
    INVALID_EMAIL: "Esse e-mail não parece certo.",
    INVALID_TOKEN: "Esse link venceu. Peça um novo.",
    PASSWORD_COMPROMISED: "Essa senha apareceu em vazamentos de dados. Escolha outra.",
    AUTH_CANCELLED: "Tudo bem, ficou para depois.",
};

const TOO_MANY_REQUESTS = 429;

/** Traduz o erro do cliente de login (que não passa pela api do axios) para uma frase da tela. */
export function authErrorMessage(error: AuthClientError | null | undefined, fallback: string): string {
    if (!error) {
        return fallback;
    }

    if (error.status === TOO_MANY_REQUESTS) {
        return "Muitas tentativas seguidas. Espere um pouco e tente de novo.";
    }

    const known = error.code ? AUTH_MESSAGES[error.code] : undefined;

    return known ?? fallback;
}

export function describeDevice(userAgent: string | null | undefined): string {
    if (!userAgent) {
        return "Aparelho desconhecido";
    }

    const system = ["Android", "iPhone", "iPad", "Windows", "Mac OS", "Linux"].find((name) => userAgent.includes(name));
    const browser = ["Edg", "Firefox", "Chrome", "Safari"].find((name) => userAgent.includes(name));

    const browserName = browser === "Edg" ? "Edge" : browser;
    const parts = [browserName, system].filter(Boolean);

    return parts.length > 0 ? parts.join(" em ") : "Aparelho desconhecido";
}

