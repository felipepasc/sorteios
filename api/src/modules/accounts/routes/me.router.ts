import { UpdateProfileSchema } from "@sorteios/common";
import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { noContent, ok } from "@/core/http";
import { ImageTooLargeError, InvalidImageError } from "@/modules/accounts/errors";
import { JWT_COOKIE, requireUser } from "@/modules/accounts/plugins/authenticate";
import { MAX_AVATAR_BYTES, removeAvatar, saveAvatar } from "@/modules/accounts/services/avatar";
import { anonymizeUser, getProfile, updateProfile } from "@/modules/accounts/services/profile";

const COOKIES_TO_CLEAR = [
    "sorteios.session_token",
    "__Secure-sorteios.session_token",
    JWT_COOKIE,
    `${JWT_COOKIE}_expires_at`,
];

/** O arquivo do campo `file`, inteiro na memória; sem arquivo ou grande demais é erro de foto. */
async function readUpload(req: FastifyRequest): Promise<Buffer> {
    if (!req.isMultipart()) {
        throw new InvalidImageError();
    }

    const file = await req.file({
        limits: { fileSize: MAX_AVATAR_BYTES },
        throwFileSizeLimit: false,
    });

    if (!file || file.fieldname !== "file") {
        throw new InvalidImageError();
    }

    const content = await file.toBuffer();

    if (file.file.truncated) {
        throw new ImageTooLargeError();
    }

    return content;
}

export const meRouter: FastifyPluginAsync = async (app) => {
    const r = app.withTypeProvider<ZodTypeProvider>();

    r.get("/me", async (req, reply) => {
        const user = requireUser(req);

        return ok(reply, await getProfile(user.id));
    });

    r.patch("/me", { schema: { body: UpdateProfileSchema } }, async (req, reply) => {
        const user = requireUser(req);
        const profile = await updateProfile(user.id, req.body);

        return ok(reply, profile);
    });

    r.put("/me/avatar", async (req, reply) => {
        const user = requireUser(req);
        const content = await readUpload(req);

        await saveAvatar(user.id, content);

        return ok(reply, await getProfile(user.id));
    });

    r.delete("/me/avatar", async (req, reply) => {
        const user = requireUser(req);

        await removeAvatar(user.id);

        return ok(reply, await getProfile(user.id));
    });

    r.delete("/me", async (req, reply) => {
        const user = requireUser(req);

        await anonymizeUser(user.id);

        for (const name of COOKIES_TO_CLEAR) {
            reply.clearCookie(name, { path: "/" });
        }

        return noContent(reply);
    });
};
