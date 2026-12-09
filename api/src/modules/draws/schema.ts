import { index, integer, pgTable, primaryKey, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "@/modules/accounts/schema";
import { rooms } from "@/modules/rooms/schema";

/** Quem tirou quem. Nenhuma rota devolve esta tabela inteira: cada pessoa lê só a própria linha. */
export const drawPairs = pgTable(
    "draw_pairs",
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
        seenAt: timestamp("seen_at", { withTimezone: true }),
    },
    (table) => [primaryKey({ columns: [table.roomId, table.giverId] })],
);

export const raffleWinners = pgTable(
    "raffle_winners",
    {
        roomId: uuid("room_id")
            .notNull()
            .references(() => rooms.id, { onDelete: "cascade" }),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id),
        position: integer("position").notNull(),
    },
    (table) => [
        primaryKey({ columns: [table.roomId, table.userId] }),
        index("i_raffle_winners_room").on(table.roomId, table.position),
    ],
);
