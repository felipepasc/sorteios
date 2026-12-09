import fp from "fastify-plugin";
import { createLocalJWKSet, errors, jwtVerify, type JSONWebKeySet } from "jose";
import { fromNodeHeaders } from "better-auth/node";
import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import { env } from "@/core/env";
import { UnauthorizedError } from "@/core/errors";
import { auth } from "@/modules/accounts/auth";
import { isSessionLive } from "@/modules/accounts/services/live-sessions";
import { isUserRevoked } from "@/modules/accounts/services/revoked-users";

export interface AuthUser {
    id: string;
    email: string;
    name: string;
}

declare module "fastify" {
    interface FastifyRequest {
        user: AuthUser | null;
    }
}

export const JWT_COOKIE = "sorteios_jwt";

const JWKS_TTL_MS = 10 * 60 * 1000;

type KeySet = ReturnType<typeof createLocalJWKSet>;

let cachedKeys: { set: KeySet; loadedAt: number } | null = null;

async function loadKeys(): Promise<KeySet> {
    const jwks: JSONWebKeySet = await auth.api.getJwks();
    const set = createLocalJWKSet(jwks);

    cachedKeys = {
        set,
        loadedAt: Date.now(),
    };

    return set;
}

async function currentKeys(): Promise<KeySet> {
    const fresh = cachedKeys && Date.now() - cachedKeys.loadedAt < JWKS_TTL_MS;

    if (cachedKeys && fresh) {
        return cachedKeys.set;
    }

    return loadKeys();
}

async function verifyToken(token: string, keys: KeySet) {
    return jwtVerify(token, keys, {
        issuer: env.PUBLIC_URL,
        audience: env.PUBLIC_URL,
    });
}

/** Chave desconhecida: pode ter sido girada, então busca de novo uma vez antes de desistir. */
async function verifyWithRefresh(token: string) {
    try {
        return await verifyToken(token, await currentKeys());
    } catch (err) {
        if (!(err instanceof errors.JWSSignatureVerificationFailed || err instanceof errors.JWKSNoMatchingKey)) {
            throw err;
        }

        return verifyToken(token, await loadKeys());
    }
}

function bearerOf(req: FastifyRequest): string | null {
    const header = req.headers.authorization;
    const found = header?.match(/^Bearer\s+(.+)$/i);

    return found?.[1]?.trim() ?? null;
}

async function userFromJwt(req: FastifyRequest): Promise<AuthUser | null> {
    const token = bearerOf(req) ?? req.cookies[JWT_COOKIE];

    if (!token) return null;

    try {
        const { payload } = await verifyWithRefresh(token);
        const id = String(payload.id);

        if (isUserRevoked(id)) return null;

        if (!(await isSessionLive(String(payload.sessionId)))) return null;

        return {
            id,
            email: String(payload.email),
            name: String(payload.name),
        };
    } catch {
        // JWT vencido ou de outra chave: cai no cookie de sessão, que é quem renova o JWT.
        return null;
    }
}

async function userFromSession(req: FastifyRequest): Promise<AuthUser | null> {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

    if (!session) return null;

    return {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
    };
}

const plugin: FastifyPluginAsync = async (app) => {
    app.decorateRequest("user", null);

    app.addHook("onRequest", async (req) => {
        req.user = (await userFromJwt(req)) ?? (await userFromSession(req));
    });
};

export const authenticatePlugin = fp(plugin, { name: "authenticate" });

export function requireUser(req: FastifyRequest): AuthUser {
    if (!req.user) {
        throw new UnauthorizedError();
    }

    return req.user;
}
