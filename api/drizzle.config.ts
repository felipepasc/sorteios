import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const url = process.env.POSTGRES_URL;

if (!url) {
    throw new Error("Defina POSTGRES_URL no api/.env para rodar o drizzle-kit.");
}

export default defineConfig({
    schema: ["./src/modules/*/schema.ts"],
    out: "./drizzle",
    dialect: "postgresql",
    dbCredentials: {
        url,
    },
    verbose: true,
    strict: true,
});
