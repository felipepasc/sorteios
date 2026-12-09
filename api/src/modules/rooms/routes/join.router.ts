import { JoinRoomSchema, RoomCodeParamsSchema } from "@sorteios/common";
import { z } from "zod";
import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { ok } from "@/core/http";
import { requireUser } from "@/modules/accounts/plugins/authenticate";
import { findRoomIdByCode, normalizeCode } from "@/modules/rooms/services/codes";
import { joinRoom } from "@/modules/rooms/services/membership";
import { getRoomPreview } from "@/modules/rooms/services/rooms";

const JOIN_ATTEMPTS = 5;
const JOIN_WINDOW = "10 minutes";

const CodeParamSchema = z.object({ code: z.string() });

/**
 * Cada pessoa tem 5 tentativas por sala a cada 10 minutos: não dá para adivinhar a senha. A chave usa a sala, não o
 * texto do código, para que variações de maiúscula, espaço ou %20 caiam no mesmo contador.
 */
async function joinLimitKey(req: FastifyRequest): Promise<string> {
    const { code } = CodeParamSchema.parse(req.params);
    const roomId = await findRoomIdByCode(code);

    return `join:${req.user?.id ?? req.ip}:${roomId ?? normalizeCode(code)}`;
}

export const joinRouter: FastifyPluginAsync = async (app) => {
    const r = app.withTypeProvider<ZodTypeProvider>();

    r.get("/join/:code", { schema: { params: RoomCodeParamsSchema } }, async (req, reply) => {
        requireUser(req);

        return ok(reply, await getRoomPreview(req.params.code));
    });

    r.post(
        "/join/:code",
        {
            schema: { params: RoomCodeParamsSchema, body: JoinRoomSchema },
            config: {
                rateLimit: {
                    max: JOIN_ATTEMPTS,
                    timeWindow: JOIN_WINDOW,
                    keyGenerator: joinLimitKey,
                },
            },
        },
        async (req, reply) => {
            const user = requireUser(req);
            const room = await joinRoom(req.params.code, user.id, req.body.password);

            return ok(reply, room);
        },
    );
};
