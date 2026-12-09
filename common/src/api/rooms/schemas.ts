import { z } from "zod";

export const ROOM_KINDS = ["secret_friend", "secret_enemy", "raffle"] as const;
export const ROOM_STATUSES = ["open", "drawn", "failed", "canceled"] as const;
export const WISHLIST_VISIBILITIES = ["disabled", "everyone", "drawer_only"] as const;

export const RoomKindSchema = z.enum(ROOM_KINDS);
export const RoomStatusSchema = z.enum(ROOM_STATUSES);
export const WishlistVisibilitySchema = z.enum(WISHLIST_VISIBILITIES);

const nameField = z.string().trim().min(1).max(60);
const passwordField = z.string().min(4).max(40);
const messageField = z.string().trim().max(280);
const winnersCountField = z.number().int().min(1);
const budgetField = z.number().int().min(0);

export const CreateRoomSchema = z.object({
    name: nameField,
    kind: RoomKindSchema,
    password: passwordField,
    drawAt: z.iso.datetime({ offset: true }),
    budgetCents: budgetField.optional(),
    message: messageField.optional(),
    winnersCount: winnersCountField.optional(),
    wishlistVisibility: WishlistVisibilitySchema.default("everyone"),
});

export const UpdateRoomSchema = z.object({
    name: nameField.optional(),
    password: passwordField.optional(),
    drawAt: z.iso.datetime({ offset: true }).optional(),
    budgetCents: budgetField.nullable().optional(),
    message: messageField.nullable().optional(),
    winnersCount: winnersCountField.optional(),
    wishlistVisibility: WishlistVisibilitySchema.optional(),
});

export const JoinRoomSchema = z.object({
    password: z.string().min(1).max(40),
});

export const UpdateWishlistSchema = z.object({
    wishlist: z.string().trim().max(500),
});

export const SetExclusionSchema = z.object({
    userA: z.uuid(),
    userB: z.uuid(),
});

export const RoomIdParamsSchema = z.object({
    id: z.uuid(),
});

export const RoomMemberParamsSchema = z.object({
    id: z.uuid(),
    userId: z.uuid(),
});

export const RoomCodeParamsSchema = z.object({
    code: z.string().trim().toUpperCase().length(8),
});

export const RoomSummarySchema = z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    kind: RoomKindSchema,
    status: RoomStatusSchema,
    drawAt: z.string(),
    isOwner: z.boolean(),
    memberCount: z.number(),
});

export const RoomMemberSchema = z.object({
    id: z.string(),
    name: z.string(),
    avatarUrl: z.string().nullable(),
    wishlist: z.string().optional(),
});

export const RoomDetailSchema = RoomSummarySchema.extend({
    budgetCents: z.number().nullable(),
    message: z.string().nullable(),
    winnersCount: z.number().nullable(),
    wishlistVisibility: WishlistVisibilitySchema,
    failureReason: z.string().nullable(),
    members: z.array(RoomMemberSchema),
    myWishlist: z.string(),
    seenCount: z.number().optional(),
});

export const RoomPreviewSchema = z.object({
    code: z.string(),
    name: z.string(),
    kind: RoomKindSchema,
    drawAt: z.string(),
    ownerName: z.string(),
    memberCount: z.number(),
    status: RoomStatusSchema,
});

export const ExclusionPairSchema = SetExclusionSchema;

export type RoomKind = z.infer<typeof RoomKindSchema>;
export type RoomStatus = z.infer<typeof RoomStatusSchema>;
export type WishlistVisibility = z.infer<typeof WishlistVisibilitySchema>;
export type CreateRoom = z.infer<typeof CreateRoomSchema>;
export type UpdateRoom = z.infer<typeof UpdateRoomSchema>;
export type RoomSummary = z.infer<typeof RoomSummarySchema>;
export type RoomMember = z.infer<typeof RoomMemberSchema>;
export type RoomDetail = z.infer<typeof RoomDetailSchema>;
export type RoomPreview = z.infer<typeof RoomPreviewSchema>;
export type ExclusionPair = z.infer<typeof ExclusionPairSchema>;
