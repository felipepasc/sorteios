import { z } from "zod";

export const ApiErrorBodySchema = z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
});

export const ApiErrorResponseSchema = z.object({
    data: z.null(),
    error: ApiErrorBodySchema,
});

export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
