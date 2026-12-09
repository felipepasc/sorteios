import { z } from "zod";
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { env } from "@/core/env";
import { auth } from "@/modules/accounts/auth";
import { JWT_COOKIE } from "@/modules/accounts/plugins/authenticate";
import { forgetLiveSessions } from "@/modules/accounts/services/live-sessions";

const AUTH_PATH = "/api/auth";
const AUTH_BODY_LIMIT = 100 * 1024;
const EMAIL_WINDOW = "1 hour";

/** Por e-mail, além do limite por IP do better-auth: com IPs trocando, ainda dá para travar a caixa de alguém. */
const EMAIL_LIMITS = [
    {
        path: "/sign-in/email",
        max: 10,
    },
    {
        path: "/sign-in/magic-link",
        max: 3,
    },
    {
        path: "/request-password-reset",
        max: 3,
    },
    {
        path: "/forget-password",
        max: 3,
    },
];

/** Cabeçalhos que o Fastify refaz sozinho ou que não valem para a resposta que ele monta. */
const SKIPPED_RESPONSE_HEADERS = new Set(["content-length", "content-encoding", "transfer-encoding", "connection", "set-cookie"]);

/** O IP do cliente é o que o Fastify validou (`req.ip`): estes cabeçalhos o cliente escreve como quiser. */
const SKIPPED_REQUEST_HEADERS = new Set([
    "content-length",
    "transfer-encoding",
    "connection",
    "x-forwarded-for",
    "cf-connecting-ip",
    "x-real-ip",
]);

/** O token de sessão cru só serve ao servidor: o cookie httpOnly já leva a sessão. */
const PATHS_WITHOUT_TOKEN = new Set([`${AUTH_PATH}/sign-up/email`, `${AUTH_PATH}/sign-in/email`]);

const SIGN_OUT_PATH = `${AUTH_PATH}/sign-out`;

const EmailBodySchema = z.object({ email: z.string() });

function pathOf(req: FastifyRequest): string {
    return req.url.split("?")[0] ?? req.url;
}

function parseJson(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        // Corpo que não é JSON: o better-auth responde o erro dele; aqui só não há e-mail para limitar.
        return null;
    }
}

function normalizedEmailOf(body: unknown): string | null {
    const text = typeof body === "string" ? body : "";
    const parsed = EmailBodySchema.safeParse(parseJson(text));

    if (!parsed.success) {
        return null;
    }

    return parsed.data.email.trim().toLowerCase();
}

function emailLimitKey(req: FastifyRequest): string {
    const email = normalizedEmailOf(req.body);

    return `${pathOf(req)}:${email ?? `ip:${req.ip}`}`;
}

function toWebRequest(req: FastifyRequest): Request {
    const headers = new Headers();

    for (const [name, value] of Object.entries(req.headers)) {
        const skipped = SKIPPED_REQUEST_HEADERS.has(name);

        if (!skipped && value !== undefined) {
            headers.set(name, Array.isArray(value) ? value.join(", ") : value);
        }
    }

    headers.set("x-forwarded-for", req.ip);

    const readsOnly = req.method === "GET" || req.method === "HEAD";
    const body = typeof req.body === "string" && !readsOnly ? req.body : undefined;

    return new Request(new URL(req.url, env.PUBLIC_URL), {
        method: req.method,
        headers,
        body,
    });
}

function copyHeaders(response: Response, reply: FastifyReply): void {
    for (const [name, value] of response.headers) {
        if (!SKIPPED_RESPONSE_HEADERS.has(name)) {
            reply.header(name, value);
        }
    }

    const cookies = response.headers.getSetCookie();

    if (cookies.length > 0) {
        reply.header("set-cookie", cookies);
    }
}

function withoutToken(text: string): string {
    const parsed = parseJson(text);
    const isObject = typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);

    if (!isObject || !("token" in parsed)) {
        return text;
    }

    const { token: _token, ...rest } = parsed;

    return JSON.stringify(rest);
}

async function bodyOf(response: Response, path: string): Promise<string | null> {
    const text = await response.text();

    if (text === "") {
        return null;
    }

    return PATHS_WITHOUT_TOKEN.has(path) ? withoutToken(text) : text;
}

function clearJwtCookies(reply: FastifyReply): void {
    reply.clearCookie(JWT_COOKIE, { path: "/" });
    reply.clearCookie(`${JWT_COOKIE}_expires_at`, { path: "/" });
}

async function forwardToAuth(req: FastifyRequest, reply: FastifyReply) {
    const path = pathOf(req);
    const response = await auth.handler(toWebRequest(req));

    reply.status(response.status);
    copyHeaders(response, reply);

    const changesSessions = req.method !== "GET" && response.status < 400;

    if (changesSessions) {
        forgetLiveSessions();
    }

    if (path === SIGN_OUT_PATH) {
        clearJwtCookies(reply);
    }

    return reply.send(await bodyOf(response, path));
}

/**
 * Entrega `/api/auth/*` ao better-auth. O corpo chega como texto: o limite por e-mail lê o e-mail dele e o
 * better-auth recebe o texto original.
 */
export const authRoutes: FastifyPluginAsync = async (app) => {
    app.addContentTypeParser("application/json", { parseAs: "string" }, (_req, text, done) => {
        done(null, text);
    });

    for (const { path, max } of EMAIL_LIMITS) {
        app.post(
            `${AUTH_PATH}${path}`,
            {
                bodyLimit: AUTH_BODY_LIMIT,
                config: {
                    rateLimit: {
                        max,
                        timeWindow: EMAIL_WINDOW,
                        hook: "preHandler",
                        keyGenerator: emailLimitKey,
                    },
                },
            },
            forwardToAuth,
        );
    }

    app.all(`${AUTH_PATH}/*`, { bodyLimit: AUTH_BODY_LIMIT }, forwardToAuth);
};
