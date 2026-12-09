import {
    CreateRoomSchema,
    RoomIdParamsSchema,
    RoomMemberParamsSchema,
    SetExclusionSchema,
    UpdateRoomSchema,
    UpdateWishlistSchema,
} from "@sorteios/common";
import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { created, noContent, ok } from "@/core/http";
import { requireUser } from "@/modules/accounts/plugins/authenticate";
import { addExclusion, listExclusions, removeExclusion } from "@/modules/rooms/services/exclusions";
import { leaveRoom, participate, removeMember, setWishlist } from "@/modules/rooms/services/membership";
import { cancelRoom, createRoom, getRoomDetail, listMyRooms, rotateCode, updateRoom } from "@/modules/rooms/services/rooms";

export const roomsRouter: FastifyPluginAsync = async (app) => {
    const r = app.withTypeProvider<ZodTypeProvider>();

    r.get("/rooms", async (req, reply) => {
        const user = requireUser(req);

        return ok(reply, await listMyRooms(user.id));
    });

    r.post("/rooms", { schema: { body: CreateRoomSchema } }, async (req, reply) => {
        const user = requireUser(req);
        const room = await createRoom(user.id, req.body);

        return created(reply, room);
    });

    r.get("/rooms/:id", { schema: { params: RoomIdParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        return ok(reply, await getRoomDetail(req.params.id, user.id));
    });

    r.patch("/rooms/:id", { schema: { params: RoomIdParamsSchema, body: UpdateRoomSchema } }, async (req, reply) => {
        const user = requireUser(req);
        const room = await updateRoom(req.params.id, user.id, req.body);

        return ok(reply, room);
    });

    r.delete("/rooms/:id", { schema: { params: RoomIdParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        await cancelRoom(req.params.id, user.id);

        return noContent(reply);
    });

    r.post("/rooms/:id/code", { schema: { params: RoomIdParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        return ok(reply, await rotateCode(req.params.id, user.id));
    });

    r.post("/rooms/:id/leave", { schema: { params: RoomIdParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        await leaveRoom(req.params.id, user.id);

        return noContent(reply);
    });

    r.post("/rooms/:id/participate", { schema: { params: RoomIdParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        await participate(req.params.id, user.id);

        return ok(reply, await getRoomDetail(req.params.id, user.id));
    });

    r.delete("/rooms/:id/members/:userId", { schema: { params: RoomMemberParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        await removeMember(req.params.id, user.id, req.params.userId);

        return noContent(reply);
    });

    r.put("/rooms/:id/wishlist", { schema: { params: RoomIdParamsSchema, body: UpdateWishlistSchema } }, async (req, reply) => {
        const user = requireUser(req);

        await setWishlist(req.params.id, user.id, req.body.wishlist);

        return ok(reply, await getRoomDetail(req.params.id, user.id));
    });

    r.get("/rooms/:id/exclusions", { schema: { params: RoomIdParamsSchema } }, async (req, reply) => {
        const user = requireUser(req);

        return ok(reply, await listExclusions(req.params.id, user.id));
    });

    r.post("/rooms/:id/exclusions", { schema: { params: RoomIdParamsSchema, body: SetExclusionSchema } }, async (req, reply) => {
        const user = requireUser(req);

        await addExclusion(req.params.id, user.id, req.body);

        return ok(reply, await listExclusions(req.params.id, user.id));
    });

    r.delete("/rooms/:id/exclusions", { schema: { params: RoomIdParamsSchema, body: SetExclusionSchema } }, async (req, reply) => {
        const user = requireUser(req);

        await removeExclusion(req.params.id, user.id, req.body);

        return ok(reply, await listExclusions(req.params.id, user.id));
    });
};
