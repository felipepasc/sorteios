import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/core/env";

export const client = postgres(env.POSTGRES_URL, {
    max: 10,
    connection: {
        // Consulta ruim não pode prender a conexão até o fim dos tempos, e
        // transação esquecida aberta segura o VACUUM da tabela inteira.
        statement_timeout: 15_000,
        idle_in_transaction_session_timeout: 30_000,
    },
});

export const db = drizzle(client);

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Quem executa a consulta: o banco ou uma transação aberta. */
export type Executor = typeof db | Tx;
