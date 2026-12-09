import fp from "fastify-plugin";
import type { FastifyPluginAsync } from "fastify";
import { authRoutes } from "@/modules/accounts/plugins/auth-routes";
import { authenticatePlugin } from "@/modules/accounts/plugins/authenticate";
import { avatarsRouter } from "./routes/avatars.router";
import { jwtRouter } from "./routes/jwt.router";
import { meRouter } from "./routes/me.router";

/** Sem o `fp`, o `req.user` só existiria dentro deste módulo, e as rotas dos outros módulos não o veriam. */
const plugin: FastifyPluginAsync = async (app) => {
    await app.register(authRoutes);
    await app.register(authenticatePlugin);

    await app.register(jwtRouter, { prefix: "/api" });
    await app.register(meRouter, { prefix: "/api" });
    await app.register(avatarsRouter, { prefix: "/api" });
};

export const accountsModule = fp(plugin, { name: "accounts" });
