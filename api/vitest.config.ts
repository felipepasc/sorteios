import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const DEFAULT_TEST_URL = "postgres://postgres:postgres@localhost:5432/inimigo_secreto_test";

export default defineConfig({
    resolve: {
        alias: {
            "@test": fileURLToPath(new URL("./test", import.meta.url)),
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
    test: {
        // Um banco de teste só: os arquivos rodam um depois do outro.
        fileParallelism: false,
        include: ["test/**/*.test.ts"],
        env: {
            NODE_ENV: "test",
            LOG_LEVEL: "silent",
            POSTGRES_URL: process.env.TEST_POSTGRES_URL ?? DEFAULT_TEST_URL,
            AUTH_SECRET: "segredo-so-dos-testes-com-32-caracteres-ou-mais",
        },
    },
});
