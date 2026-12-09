import type { FastifyInstance } from "fastify";
import { resetRateLimits } from "@/modules/accounts/services/rate-limit-store";
import { SITE_ORIGIN, cookieHeaderOf, credentialsWith, signUp, type Credentials } from "@test/support/accounts";

export interface SignedInUser {
    id: string;
    name: string;
    email: string;
    cookie: string;
}

let counter = 0;

/**
 * Cadastra uma pessoa nova (e-mail único a cada chamada) e devolve quem ela é e o cookie de quem já entrou.
 * Zera o limite de cadastros por IP antes: o teste monta salas com mais gente do que 3 por hora.
 */
export async function signedInUser(app: FastifyInstance, overrides: Partial<Credentials> = {}): Promise<SignedInUser> {
    counter += 1;
    resetRateLimits();

    const credentials = credentialsWith({
        name: `Pessoa ${counter}`,
        email: `pessoa${counter}@example.com`,
        ...overrides,
    });

    const response = await signUp(app, credentials);

    return {
        id: response.json().user.id,
        name: credentials.name,
        email: credentials.email,
        cookie: cookieHeaderOf(response),
    };
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Chamada à api como essa pessoa, já com o cookie dela. */
export function callAs(app: FastifyInstance, user: SignedInUser, method: Method, url: string, payload?: object) {
    return app.inject({
        method,
        url,
        headers: {
            cookie: user.cookie,
            origin: SITE_ORIGIN,
        },
        payload,
    });
}
