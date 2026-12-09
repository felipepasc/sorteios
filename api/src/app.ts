import Fastify from "fastify";
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import { sql } from "drizzle-orm";
import { db } from "@/core/db";
import { env } from "@/core/env";
import { PRODUCTION_TRUSTED_PROXIES, preferCloudflareClient } from "@/core/client-ip";
import { accountsModule } from "@/modules/accounts";
import { drawsModule } from "@/modules/draws";
import { roomsModule } from "@/modules/rooms";
import { csrfGuard } from "@/core/plugins/csrf";
import { apiErrorHandler, notFoundHandler, rateLimitError } from "@/core/plugins/error-handler";

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

/**
 * Produção: Cloudflare, Traefik e a api. Confia na rede interna e nas faixas
 * oficiais da Cloudflare; fora de produção não confia em ninguém.
 */
function trustedProxies() {
    if (env.isProduction) {
        return PRODUCTION_TRUSTED_PROXIES;
    }

    return false;
}

/** A api inteira, sem escutar porta: o `main.ts` sobe e os testes usam por `inject`. */
export async function build() {
    const app = Fastify({
        bodyLimit: MAX_UPLOAD_BYTES + 1024 * 1024,
        trustProxy: trustedProxies(),
        logger: false,
        // No shutdown, derruba as conexões keep-alive ociosas: sem isso o close() pode esperar para sempre.
        forceCloseConnections: "idle",
    }).withTypeProvider<ZodTypeProvider>();

    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);
    app.setErrorHandler(apiErrorHandler);
    app.setNotFoundHandler(notFoundHandler);

    // Antes de qualquer outro gancho: o limite por IP lê o `req.ip`.
    if (env.isProduction) {
        app.addHook("onRequest", async (req) => preferCloudflareClient(req.raw));
    }

    app.addHook("onRequest", csrfGuard);

    await app.register(cookie);
    await app.register(rateLimit, {
        global: false,
        errorResponseBuilder: rateLimitError,
    });
    await app.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES } });

    app.get("/api/healthz", async (_req, reply) => {
        await db.execute(sql`select 1`);

        return reply.code(200).send({ ok: true });
    });

    await app.register(accountsModule);
    await app.register(roomsModule);
    await app.register(drawsModule);

    return app;
}
