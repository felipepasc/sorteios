import { index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "@/modules/accounts/schema";

/** Os valores repetem os de `@sorteios/common`: o drizzle-kit carrega o schema em CJS e não importa o pacote ESM. */
export const roomKind = pgEnum("room_kind", ["secret_friend", "secret_enemy", "raffle"]);
export const roomStatus = pgEnum("room_status", ["open", "drawn", "failed", "canceled"]);
export const wishlistVisibility = pgEnum("wishlist_visibility", ["disabled", "everyone", "drawer_only"]);

export const rooms = pgTable(
    "rooms",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        code: text("code").notNull().unique(),
        ownerId: uuid("owner_id")
            .notNull()
            .references(() => users.id),
        name: text("name").notNull(),
        kind: roomKind("kind").notNull(),
        passwordHash: text("password_hash").notNull(),
        drawAt: timestamp("draw_at", { withTimezone: true }).notNull(),
        status: roomStatus("status").notNull().default("open"),
        budgetCents: integer("budget_cents"),
        message: text("message"),
        winnersCount: integer("winners_count"),
        wishlistVisibility: wishlistVisibility("wishlist_visibility").notNull().default("everyone"),
        failureReason: text("failure_reason"),
        drawnAt: timestamp("drawn_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        index("i_rooms_owner").on(table.ownerId),
        index("i_rooms_status_draw_at").on(table.status, table.drawAt),
    ],
);

export const roomMembers = pgTable(
    "room_members",
    {
        roomId: uuid("room_id")
            .notNull()
            .references(() => rooms.id, { onDelete: "cascade" }),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id),
        wishlist: text("wishlist").notNull().default(""),
        joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        primaryKey({ columns: [table.roomId, table.userId] }),
        index("i_room_members_user").on(table.userId),
    ],
);

export const roomExclusions = pgTable(
    "room_exclusions",
    {
        roomId: uuid("room_id")
            .notNull()
            .references(() => rooms.id, { onDelete: "cascade" }),
        giverId: uuid("giver_id")
            .notNull()
            .references(() => users.id),
        receiverId: uuid("receiver_id")
            .notNull()
            .references(() => users.id),
    },
    (table) => [primaryKey({ columns: [table.roomId, table.giverId, table.receiverId] })],
);

export type RoomRow = typeof rooms.$inferSelect;
