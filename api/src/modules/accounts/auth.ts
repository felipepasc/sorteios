import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq, ne } from "drizzle-orm";
import { haveIBeenPwned, jwt, magicLink } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { v7 as uuidv7 } from "uuid";
// Só para o tsc conseguir escrever o tipo de `auth` no .d.ts (composite): os tipos da passkey nascem neste pacote.
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/server";
import { db } from "@/core/db";
import { env } from "@/core/env";
import { Logger } from "@/core/logger";
import * as schema from "@/modules/accounts/schema";
import { magicLinkEmail, passwordChangedEmail, passwordResetEmail } from "@/modules/accounts/services/emails";
import { sendMail } from "@/modules/accounts/services/mail";
import { forgetLiveSessions } from "@/modules/accounts/services/live-sessions";
import { rateLimitStore } from "@/modules/accounts/services/rate-limit-store";

const SESSION_DAYS = 60;
const ONE_DAY_SECONDS = 24 * 60 * 60;
const HOUR_SECONDS = 60 * 60;
const MINUTE_SECONDS = 60;

function limit(window: number, max: number) {
    return {
        window,
        max,
    };
}

/** Limites por IP. */
const RATE_LIMIT_RULES = {
    "/reset-password": limit(MINUTE_SECONDS, 5),
    "/passkey/verify-authentication": limit(MINUTE_SECONDS, 10),
    "/sign-in/email": limit(MINUTE_SECONDS, 5),
    "/sign-up/email": limit(HOUR_SECONDS, 10),
    "/sign-in/magic-link": limit(HOUR_SECONDS, 10),
    "/request-password-reset": limit(HOUR_SECONDS, 10),
    "/forget-password": limit(HOUR_SECONDS, 10),
};

/** Quem entra sem nome (link único de e-mail novo) fica com a parte do e-mail antes do @. */
function nameFromEmail(email: string): string {
    return email.split("@")[0] ?? email;
}

/** Fire-and-forget: o aviso de senha trocada não pode atrasar nem derrubar a troca. */
function warnPasswordChanged(email: string): void {
    void sendMail({ to: email, ...passwordChangedEmail() }).catch((err) => {
        Logger.warn("[mail] aviso de senha trocada não saiu:", err);
    });
}

/**
 * E-mail confirmado pelo link único: a senha que alguém tenha posto nessa conta antes da confirmação não vale mais, e
 * as outras sessões também caem (a que o link acabou de abrir fica, quando o better-auth já a criou). Sem isso, quem
 * cadastrou o e-mail alheio com uma senha sua continuaria dentro.
 */
async function dropUnverifiedAccess(userId: string, keepSessionId: string | undefined): Promise<void> {
    const password = and(eq(schema.accounts.userId, userId), eq(schema.accounts.providerId, "credential"));

    await db.delete(schema.accounts).where(password);
    const others = keepSessionId
        ? and(eq(schema.sessions.userId, userId), ne(schema.sessions.id, keepSessionId))
        : eq(schema.sessions.userId, userId);

    await db.delete(schema.sessions).where(others);

    forgetLiveSessions();
}

function productionOnlyPlugins() {
    if (!env.isProduction) {
        return [];
    }

    return [
        haveIBeenPwned({
            customPasswordCompromisedMessage: "Essa senha apareceu em vazamentos de dados. Escolha outra.",
        }),
    ];
}

export const auth = betterAuth({
    baseURL: env.PUBLIC_URL,
    basePath: "/api/auth",
    secret: env.AUTH_SECRET,
    trustedOrigins: [env.PUBLIC_URL],

    database: drizzleAdapter(db, {
        provider: "pg",
        schema: {
            user: schema.users,
            session: schema.sessions,
            account: schema.accounts,
            verification: schema.verifications,
            jwks: schema.jwks,
            passkey: schema.passkeys,
        },
    }),

    plugins: [
        // O JWT de 15 min é conferido aqui mesmo, pelas chaves locais; o cookie de sessão é o "refresh".
        jwt({
            jwt: {
                expirationTime: "15m",
                definePayload: ({ user, session }) => ({
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    sessionId: session.id,
                }),
            },
            jwks: { keyPairConfig: { alg: "EdDSA", crv: "Ed25519" } },
        }),

        magicLink({
            expiresIn: 15 * MINUTE_SECONDS,
            sendMagicLink: async ({ email, url }) => {
                await sendMail({ to: email, ...magicLinkEmail(url) });
            },
        }),

        passkey({
            rpID: new URL(env.PUBLIC_URL).hostname,
            rpName: "Sorteios",
            origin: env.PUBLIC_URL,
        }),

        ...productionOnlyPlugins(),
    ],

    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        autoSignIn: true,
        requireEmailVerification: false,
        revokeSessionsOnPasswordReset: true,
        resetPasswordTokenExpiresIn: HOUR_SECONDS,
        sendResetPassword: async ({ user, url }) => {
            await sendMail({ to: user.email, ...passwordResetEmail(url) });
        },
        onPasswordReset: async ({ user }) => {
            warnPasswordChanged(user.email);
        },
    },

    rateLimit: {
        enabled: true,
        window: MINUTE_SECONDS,
        max: 100,
        customRules: RATE_LIMIT_RULES,
        customStorage: rateLimitStore,
    },

    session: {
        expiresIn: SESSION_DAYS * ONE_DAY_SECONDS,
        updateAge: ONE_DAY_SECONDS,
    },

    databaseHooks: {
        user: {
            update: {
                after: async (user, context) => {
                    const verifiedByMagicLink = user?.emailVerified && context?.path === "/magic-link/verify";

                    if (user && verifiedByMagicLink) {
                        await dropUnverifiedAccess(user.id, context?.context.newSession?.session.id);
                    }
                },
            },
            create: {
                before: async (user) => {
                    if (user.name) {
                        return { data: user };
                    }

                    return { data: { ...user, name: nameFromEmail(user.email) } };
                },
            },
        },
    },

    advanced: {
        cookiePrefix: "sorteios",
        // O `x-forwarded-for` que chega aqui é escrito por nós com o IP já validado (auth-routes.ts).
        ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
        database: { generateId: () => uuidv7() },
        defaultCookieAttributes: {
            secure: env.isProduction,
            sameSite: "lax",
        },
    },
});
