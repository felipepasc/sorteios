import type { FastifyPluginAsync } from "fastify";
import { joinRouter } from "./routes/join.router";
import { roomsRouter } from "./routes/rooms.router";

export const roomsModule: FastifyPluginAsync = async (app) => {
    await app.register(roomsRouter, { prefix: "/api" });
    await app.register(joinRouter, { prefix: "/api" });
};
