import { z } from "zod";

export const ProfileSchema = z.object({
    id: z.string(),
    email: z.string(),
    name: z.string(),
    avatarUrl: z.string().nullable(),
    onboarded: z.boolean(),
    hasPassword: z.boolean(),
});

export const UpdateProfileSchema = z.object({
    name: z.string().trim().min(1).max(60).optional(),
    onboarded: z.literal(true).optional(),
});

export type Profile = z.infer<typeof ProfileSchema>;
export type UpdateProfile = z.infer<typeof UpdateProfileSchema>;
