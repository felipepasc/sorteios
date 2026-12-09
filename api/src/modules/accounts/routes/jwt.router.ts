import { fromNodeHeaders } from "better-auth/node";
import { decodeJwt } from "jose";
import type { FastifyPluginAsync, FastifyReply } from "fastify";
import { env } from "@/core/env";
import { UnauthorizedError } from "@/core/errors";
import { ok } from "@/core/http";
import { auth } from "@/modules/accounts/auth";
import { JWT_COOKIE } from "@/modules/accounts/plugins/authenticate";

const JWT_COOKIE_MAX_AGE_SECONDS = 15 * 60;

function setJwtCookies(reply: FastifyReply, token: string, expiresAt: number): void {
    const shared = {
        secure: env.isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: JWT_COOKIE_MAX_AGE_SECONDS,
    } as const;

    reply.setCookie(JWT_COOKIE, token, {
        ...shared,
        httpOnly: true,
    });

    // Legível pelo front: ele sabe quando renovar sem decodificar o JWT.
    reply.setCookie(`${JWT_COOKIE}_expires_at`, String(expiresAt), {
        ...shared,
        httpOnly: false,
    });
}

/**
 * Troca o cookie de sessão (60 dias, o "refresh") por um JWT de 15 minutos. Sempre confere a sessão no banco:
 * é aqui que quem foi desligado deixa de renovar.
 */
export const jwtRouter: FastifyPluginAsync = async (app) => {
    app.get("/auth-jwt", async (req, reply) => {
        const headers = fromNodeHeaders(req.headers);
        const session = await auth.api.getSession({ headers });

        if (!session) {
            throw new UnauthorizedError();
        }

        const { token } = await auth.api.getToken({ headers });
        const expiresAt = (decodeJwt(token).exp ?? 0) * 1000;

        setJwtCookies(reply, token, expiresAt);

        return ok(reply, {
            token,
            expiresAt,
        });
    });
};
