import type { FastifyPluginAsync } from "fastify";
import { drawsRouter } from "./routes/draws.router";

export const drawsModule: FastifyPluginAsync = async (app) => {
    await app.register(drawsRouter, { prefix: "/api" });
};
