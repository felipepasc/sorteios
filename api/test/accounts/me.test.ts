import { afterEach, beforeEach, describe, expect, it } from "vitest";
import sharp from "sharp";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { db } from "@/core/db";
import { users } from "@/modules/accounts/schema";
import { cookieHeaderOf, credentialsWith, signedUpCookie } from "@test/support/accounts";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { makeHugeFile, makePhoto, makePhotoOf, makeTextFile, multipartOf, type Upload } from "@test/support/images";
import { useFakeMail } from "@test/support/mail";

describe("perfil", () => {
    let app: FastifyInstance;
    let cookie: string;

    beforeEach(async () => {
        await resetDatabase();
        useFakeMail();
        app = await makeTestApp();
        cookie = await signedUpCookie(app);
    });

    afterEach(async () => {
        await app.close();
    });

    function getMe() {
        return app.inject({
            method: "GET",
            url: "/api/me",
            headers: { cookie },
        });
    }

    function patchMe(payload: object) {
        return app.inject({
            method: "PATCH",
            url: "/api/me",
            headers: { cookie },
            payload,
        });
    }

    function putAvatar(upload: Upload) {
        const { payload, headers } = multipartOf(upload);

        return app.inject({
            method: "PUT",
            url: "/api/me/avatar",
            headers: { cookie, ...headers },
            payload,
        });
    }

    it("devolve o perfil de quem entrou", async () => {
        const response = await getMe();

        expect(response.statusCode).toBe(200);
        expect(response.json().data).toMatchObject({
            email: credentialsWith().email,
            name: credentialsWith().name,
            avatarUrl: null,
            onboarded: false,
            hasPassword: true,
        });
    });

    it("recusa foto que declara pixels demais, mesmo pesando poucos KB", async () => {
        const upload = await makePhotoOf(5000, 5000);

        const response = await putAvatar(upload);

        expect(upload.content.length).toBeLessThan(1024 * 1024);
        expect(response.statusCode).toBe(400);
        expect(response.json().error.code).toBe("invalid_image");
    });

    it("aceita foto grande dentro do limite de pixels", async () => {
        const response = await putAvatar(await makePhotoOf(4000, 4000));

        expect(response.statusCode).toBe(200);
    });

    it("recusa quem não entrou", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/me",
        });

        expect(response.statusCode).toBe(401);
        expect(response.json().error.code).toBe("unauthorized");
    });

    it("marca o primeiro acesso como feito", async () => {
        const response = await patchMe({ onboarded: true });

        expect(response.statusCode).toBe(200);
        expect(response.json().data.onboarded).toBe(true);
    });

    it("troca o nome", async () => {
        const response = await patchMe({ name: "  Ana Maria  " });

        expect(response.json().data.name).toBe("Ana Maria");
    });

    it("guarda a foto quadrada em webp", async () => {
        const photo = await makePhoto();

        const saved = await putAvatar(photo);
        const avatarUrl: string = saved.json().data.avatarUrl;
        const served = await app.inject({
            method: "GET",
            url: avatarUrl,
        });
        const metadata = await sharp(served.rawPayload).metadata();

        expect(avatarUrl).toMatch(/^\/api\/avatars\/[\w-]+\?v=\w{8}$/);
        expect(served.headers["content-type"]).toBe("image/webp");
        expect(served.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
        expect(metadata).toMatchObject({
            width: 512,
            height: 512,
        });
    });

    it("recusa arquivo que não é imagem", async () => {
        const response = await putAvatar(makeTextFile());

        expect(response.statusCode).toBe(400);
        expect(response.json().error.code).toBe("invalid_image");
        expect(response.json().error.fields).toHaveProperty("file");
    });

    it("recusa imagem maior que 5 MB", async () => {
        const response = await putAvatar(makeHugeFile(5 * 1024 * 1024 + 1));

        expect(response.statusCode).toBe(400);
        expect(response.json().error.code).toBe("image_too_large");
    });

    it("tira a foto", async () => {
        await putAvatar(await makePhoto());

        const response = await app.inject({
            method: "DELETE",
            url: "/api/me/avatar",
            headers: { cookie },
        });

        expect(response.statusCode).toBe(200);
        expect(response.json().data.avatarUrl).toBeNull();
    });

    it("responde 404 para quem não tem foto", async () => {
        const profile = await getMe();

        const response = await app.inject({
            method: "GET",
            url: `/api/avatars/${profile.json().data.id}`,
        });

        expect(response.statusCode).toBe(404);
    });

    it("apaga a conta e encerra as sessões", async () => {
        const response = await app.inject({
            method: "DELETE",
            url: "/api/me",
            headers: { cookie },
        });

        const afterwards = await getMe();
        const [row] = await db.select({ name: users.name }).from(users);

        expect(response.statusCode).toBe(204);
        expect(afterwards.statusCode).toBe(401);
        expect(row?.name).toBe("Conta apagada");
    });

    it("derruba também o JWT que ainda não venceu", async () => {
        const jwt = await app.inject({
            method: "GET",
            url: "/api/auth-jwt",
            headers: { cookie },
        });
        const jwtCookie = cookieHeaderOf(jwt);

        await app.inject({
            method: "DELETE",
            url: "/api/me",
            headers: { cookie },
        });

        const afterwards = await app.inject({
            method: "GET",
            url: "/api/me",
            headers: { cookie: jwtCookie },
        });

        expect(afterwards.statusCode).toBe(401);
    });

    it("tira o e-mail e a foto da conta apagada", async () => {
        await putAvatar(await makePhoto());

        const profile = await getMe();
        const { id } = profile.json().data;

        await app.inject({
            method: "DELETE",
            url: "/api/me",
            headers: { cookie },
        });

        const [row] = await db.select().from(users).where(eq(users.id, id));
        const avatar = await app.inject({
            method: "GET",
            url: `/api/avatars/${id}`,
        });

        expect(row?.email).toBe(`deleted+${id}@invalid`);
        expect(row?.deletedAt).toBeInstanceOf(Date);
        expect(avatar.statusCode).toBe(404);
    });
});
