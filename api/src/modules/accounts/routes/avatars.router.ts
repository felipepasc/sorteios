import { z } from "zod";
import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { NotFoundError } from "@/core/errors";
import { findAvatar } from "@/modules/accounts/services/avatar";

const ParamsSchema = z.object({ userId: z.uuid() });

export const avatarsRouter: FastifyPluginAsync = async (app) => {
    const r = app.withTypeProvider<ZodTypeProvider>();

    /** Sem login: a foto aparece para quem está na mesma sala. A versão na URL deixa o cache durar um ano. */
    r.get("/avatars/:userId", { schema: { params: ParamsSchema } }, async (req, reply) => {
        const avatar = await findAvatar(req.params.userId);

        if (!avatar) {
            throw new NotFoundError("avatar_not_found", "Essa pessoa não tem foto.");
        }

        const etag = `"${avatar.version}"`;

        reply.header("cache-control", "public, max-age=31536000, immutable");
        reply.header("etag", etag);

        if (req.headers["if-none-match"] === etag) {
            return reply.code(304).send();
        }

        return reply.type("image/webp").send(avatar.data);
    });
};
