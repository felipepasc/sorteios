import { format } from "node:util";
import pino from "pino";
import pretty from "pino-pretty";
import { env } from "@/core/env";

const SECRET_KEYS = [
    "password",
    "token",
    "accessToken",
    "refreshToken",
    "apiKey",
    "secret",
    "authorization",
];

/**
 * Legível também em produção: quem lê esses logs é uma pessoa no Coolify. O pino-pretty roda como stream na thread
 * principal: a api vai empacotada num arquivo só, e o transporte em worker do pino precisa achar o pacote no disco.
 */
const prettyStream = pretty({
    colorize: true,
    translateTime: "HH:MM:ss",
    ignore: "pid,hostname",
});

export const rootLogger = pino(
    {
        level: env.LOG_LEVEL ?? (env.isProduction ? "info" : "debug"),
        base: undefined,
        redact: {
            paths: [
                "req.headers.authorization",
                "req.headers.cookie",
                ...SECRET_KEYS.flatMap((key) => [`ctx.${key}`, `ctx.*.${key}`]),
            ],
            censor: "[redacted]",
        },
    },
    prettyStream,
);

type LogLevel = "info" | "warn" | "error" | "debug";

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Error);
}

function write(level: LogLevel, message: unknown, args: unknown[]): void {
    const err = message instanceof Error ? message : args.find((arg): arg is Error => arg instanceof Error);
    const rest = args.filter((arg) => arg !== err);

    // Objeto vira campo `ctx`, nunca interpolado: o redact do pino não alcança texto já formatado.
    const objects = rest.filter(isPlainObject);
    const primitives = rest.filter((arg) => !isPlainObject(arg));
    const text = message instanceof Error ? message.message : format(message, ...primitives);

    const merge: Record<string, unknown> = {};

    if (err) {
        merge.err = err;
    }

    if (objects.length) {
        merge.ctx = Object.assign({}, ...objects);
    }

    if (Object.keys(merge).length) {
        rootLogger[level](merge, text);
    } else {
        rootLogger[level](text);
    }
}

export class Logger {
    static info(message: unknown, ...args: unknown[]): void {
        write("info", message, args);
    }

    static warn(message: unknown, ...args: unknown[]): void {
        write("warn", message, args);
    }

    static error(message: unknown, ...args: unknown[]): void {
        write("error", message, args);
    }

    static debug(message: unknown, ...args: unknown[]): void {
        write("debug", message, args);
    }
}
