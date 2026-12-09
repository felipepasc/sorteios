import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { env } from "@/core/env";
import { Logger } from "@/core/logger";

/**
 * Aplica as migrações da pasta `drizzle` (rodando de dentro de `api/`). É o que o container faz ao subir, sem o
 * drizzle-kit: mesma tabela de controle que o `pnpm --filter api db:migrate` usa.
 */
async function main(): Promise<void> {
    // Os avisos "já existe, pulando" do Postgres a cada subida não dizem nada.
    const client = postgres(env.POSTGRES_URL, {
        max: 1,
        onnotice: () => {},
    });

    try {
        await migrate(drizzle(client), { migrationsFolder: path.resolve("drizzle") });
        Logger.info("[db] migrações aplicadas");
    } finally {
        await client.end();
    }
}

main().catch((err: unknown) => {
    Logger.error("[db] a migração falhou:", err);
    process.exit(1);
});
