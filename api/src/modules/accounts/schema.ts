import { boolean, customType, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({
    dataType() {
        return "bytea";
    },
});

/** Tabelas do better-auth. Os nomes dos campos são os que ele espera; os ids são uuid v7 gerados por ele. */

export const users = pgTable("users", {
    id: uuid("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
    "sessions",
    {
        id: uuid("id").primaryKey(),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        token: text("token").notNull().unique(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        ipAddress: text("ip_address"),
        userAgent: text("user_agent"),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [index("i_sessions_user").on(table.userId)],
);

/** Uma linha por jeito de entrar: a senha (`providerId = "credential"`) fica aqui, em hash. */
export const accounts = pgTable(
    "accounts",
    {
        id: uuid("id").primaryKey(),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        accountId: text("account_id").notNull(),
        providerId: text("provider_id").notNull(),
        accessToken: text("access_token"),
        refreshToken: text("refresh_token"),
        accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
        refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
        scope: text("scope"),
        idToken: text("id_token"),
        password: text("password"),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [index("i_accounts_user").on(table.userId)],
);

/** Link único, nova senha e afins: o token vai no `identifier` e some depois de usado. */
export const verifications = pgTable(
    "verifications",
    {
        id: uuid("id").primaryKey(),
        identifier: text("identifier").notNull(),
        value: text("value").notNull(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [index("i_verifications_identifier").on(table.identifier)],
);

/** Chaves que assinam o JWT de 15 minutos. */
export const jwks = pgTable("jwks", {
    id: uuid("id").primaryKey(),
    publicKey: text("public_key").notNull(),
    privateKey: text("private_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
});

/** Digital, rosto ou PIN do aparelho: a chave privada fica no aparelho, aqui só a pública e o contador. */
export const passkeys = pgTable(
    "passkeys",
    {
        id: uuid("id").primaryKey(),
        name: text("name"),
        publicKey: text("public_key").notNull(),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        credentialID: text("credential_id").notNull(),
        counter: integer("counter").notNull(),
        deviceType: text("device_type").notNull(),
        backedUp: boolean("backed_up").notNull(),
        transports: text("transports"),
        aaguid: text("aaguid"),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    },
    (table) => [
        index("i_passkeys_user").on(table.userId),
        uniqueIndex("ux_passkeys_credential").on(table.credentialID),
    ],
);

/** A foto de perfil mora aqui mesmo, no Postgres: uma linha por pessoa, trocar a foto sobrescreve. */
export const avatars = pgTable("avatars", {
    userId: uuid("user_id")
        .primaryKey()
        .references(() => users.id, { onDelete: "cascade" }),
    data: bytea("data").notNull(),
    /** Muda a cada troca: vai na URL (`?v=`) e no ETag, então o cache longo nunca mostra foto velha. */
    version: text("version").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
