import "dotenv/config";
import { format } from "node:util";
import { build } from "@/app";
import { client } from "@/core/db";
import { env } from "@/core/env";
import { closeHttpClient } from "@/core/http-client";
import { Logger } from "@/core/logger";
import { startDrawScheduler } from "@/modules/draws/services/scheduler";

const SHUTDOWN_LIMIT_MS = 10_000;

async function main() {
    const app = await build();

    process.on("unhandledRejection", (reason) => {
        const err = reason instanceof Error ? reason : new Error(format("unhandledRejection: %o", reason));

        Logger.error("[process] unhandledRejection:", err);
    });

    process.on("uncaughtException", (err) => {
        Logger.error("[process] uncaughtException:", err);
    });

    let shuttingDown = false;
    let stopScheduler = () => {};

    const shutdown = async (signal: string) => {
        if (shuttingDown) {
            return;
        }

        shuttingDown = true;
        Logger.info(`[process] ${signal} recebido, encerrando...`);

        const force = setTimeout(() => {
            Logger.error("[process] o encerramento passou de 10s, saindo à força.");
            process.exit(1);
        }, SHUTDOWN_LIMIT_MS);
        force.unref();

        stopScheduler();
        await app.close();
        await closeHttpClient();
        await client.end({ timeout: 5 });

        Logger.info("[process] encerrado limpo.");
        process.exit(0);
    };

    process.on("SIGTERM", () => void shutdown("SIGTERM"));
    process.on("SIGINT", () => void shutdown("SIGINT"));

    await app.listen({
        port: env.PORT,
        host: "0.0.0.0",
    });

    stopScheduler = startDrawScheduler();

    Logger.info(`[server] no ar em http://0.0.0.0:${env.PORT} (NODE_ENV=${env.NODE_ENV})`);
}

main().catch((err) => {
    Logger.error("[process] falha ao subir:", err);
    process.exit(1);
});
