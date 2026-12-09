import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import type { FastifyInstance } from "fastify";
import { build } from "@/app";
import { db } from "@/core/db";
import { resetRateLimits } from "@/modules/accounts/services/rate-limit-store";

const MIGRATIONS_FOLDER = resolve(process.cwd(), "drizzle");

/** A api inteira, pronta para `app.inject`. `addRoutes` registra rotas só do teste, antes de a app ficar pronta. */
export async function makeTestApp(addRoutes?: (app: FastifyInstance) => void): Promise<FastifyInstance> {
    const app = await build();

    addRoutes?.(app);

    await app.ready();

    return app;
}

/** Aplica as migrações, se já existirem, deixa todas as tabelas vazias e zera os limites de tentativas. */
export async function resetDatabase(): Promise<void> {
    resetRateLimits();

    if (existsSync(MIGRATIONS_FOLDER)) {
        await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    }

    const tables = await db.execute<{ name: string }>(sql`
        select quote_ident(tablename) as name
        from pg_tables
        where schemaname = 'public'
    `);

    if (tables.length === 0) {
        return;
    }

    const names = tables.map((table) => `public.${table.name}`).join(", ");

    await db.execute(sql.raw(`truncate table ${names} restart identity cascade`));
}
