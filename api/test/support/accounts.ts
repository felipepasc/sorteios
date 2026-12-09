import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import { env } from "@/core/env";

/** A origem do site: o navegador manda isto em toda chamada que muda dados. */
export const SITE_ORIGIN = new URL(env.PUBLIC_URL).origin;

export interface Credentials {
    name: string;
    email: string;
    password: string;
}

export function credentialsWith(overrides: Partial<Credentials> = {}): Credentials {
    return {
        name: "Ana Souza",
        email: "ana@example.com",
        password: "senha-forte-123",
        ...overrides,
    };
}

export function signUp(app: FastifyInstance, credentials: Credentials = credentialsWith()) {
    return app.inject({
        method: "POST",
        url: "/api/auth/sign-up/email",
        headers: { origin: SITE_ORIGIN },
        payload: credentials,
    });
}

/** Os cookies da resposta no formato do cabeçalho `cookie`, só nome=valor. */
export function cookieHeaderOf(response: LightMyRequestResponse): string {
    return response.cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
}

/** Cadastra e devolve o cabeçalho `cookie` de quem já entrou. */
export async function signedUpCookie(app: FastifyInstance, credentials: Credentials = credentialsWith()): Promise<string> {
    const response = await signUp(app, credentials);

    return cookieHeaderOf(response);
}
