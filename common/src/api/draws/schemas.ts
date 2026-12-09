import { z } from "zod";

export const DrawReceiverSchema = z.object({
    id: z.string(),
    name: z.string(),
    avatarUrl: z.string().nullable(),
    wishlist: z.string(),
    deleted: z.boolean(),
});

export const DrawWinnerSchema = z.object({
    id: z.string(),
    name: z.string(),
    avatarUrl: z.string().nullable(),
    position: z.number(),
});

export const PairResultSchema = z.object({
    kind: z.enum(["secret_friend", "secret_enemy"]),
    receiver: DrawReceiverSchema,
});

export const RaffleResultSchema = z.object({
    kind: z.literal("raffle"),
    winners: z.array(DrawWinnerSchema),
});

export const DrawResultSchema = z.discriminatedUnion("kind", [PairResultSchema, RaffleResultSchema]);

export type DrawReceiver = z.infer<typeof DrawReceiverSchema>;
export type DrawWinner = z.infer<typeof DrawWinnerSchema>;
export type PairResult = z.infer<typeof PairResultSchema>;
export type RaffleResult = z.infer<typeof RaffleResultSchema>;
export type DrawResult = z.infer<typeof DrawResultSchema>;
