import { RoomIdParamsSchema } from "@sorteios/common";
import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { ok } from "@/core/http";
import { requireUser } from "@/modules/accounts/plugins/authenticate";
import { getResult } from "@/modules/draws/services/results";
import { drawNow } from "@/modules/draws/services/run";
import { getRoomDetail } from "@/modules/rooms/services/rooms";

export const drawsRouter: FastifyPluginAsync = async (app) => {
    const r = app.withTypeProvider<ZodTypeProvider>();

    r.post("/rooms/:id/draw", { schema: { params: RoomIdParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        await drawNow(req.params.id, user.id);

        return ok(reply, await getRoomDetail(req.params.id, user.id));
    });

    r.get("/rooms/:id/result", { schema: { params: RoomIdParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        return ok(reply, await getResult(req.params.id, user.id));
    });
};
