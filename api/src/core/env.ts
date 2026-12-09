import "dotenv/config";
import { z } from "zod";

/**
 * Fonte única das variáveis de ambiente. Nada no runtime lê `process.env`
 * direto: lê daqui, já validado e tipado.
 *
 * Variável faltando derruba o processo no boot, com a lista do que falta.
 */

const optionalText = z
    .string()
    .trim()
    .optional()
    .transform((value) => value || undefined);

const DEFAULT_MAIL_FROM = "Sorteios <sorteios@felipepasc.com>";

const EnvSchema = z
    .object({
        NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
        PORT: z.coerce.number().int().min(1).max(65535).default(10010),
        PUBLIC_URL: z.string().trim().url().default("http://localhost:6550"),
        POSTGRES_URL: z.string().trim().min(1),
        AUTH_SECRET: z.string().trim().min(32),
        RESEND_API_KEY: optionalText,
        MAIL_FROM: optionalText,
        LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal", "silent"]).optional(),
    })
    .superRefine((value, ctx) => {
        if (value.NODE_ENV !== "production") {
            return;
        }

        for (const name of ["RESEND_API_KEY", "MAIL_FROM"] as const) {
            if (!value[name]) {
                ctx.addIssue({
                    code: "custom",
                    path: [name],
                    message: "obrigatória em produção",
                });
            }
        }
    })
    .transform((value) => ({
        ...value,
        MAIL_FROM: value.MAIL_FROM ?? DEFAULT_MAIL_FROM,
    }));

export function parseEnv(source: NodeJS.ProcessEnv = process.env) {
    const result = EnvSchema.safeParse(source);

    if (result.success) {
        return result.data;
    }

    const missing = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);

    throw new Error(`Variáveis de ambiente inválidas:\n${missing.join("\n")}`);
}

const parsed = parseEnv();

export const env = {
    ...parsed,
    isProduction: parsed.NODE_ENV === "production",
};
