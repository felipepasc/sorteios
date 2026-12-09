import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { db } from "@/core/db";
import { InvalidImageError } from "@/modules/accounts/errors";
import { avatars } from "@/modules/accounts/schema";

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const SIDE = 512;

/** Um PNG de poucos KB pode declarar centenas de megapixels e pedir GBs de memória ao abrir: acima disso o sharp recusa. */
export const MAX_INPUT_PIXELS = 24_000_000;

const DECODE_OPTIONS = {
    limitInputPixels: MAX_INPUT_PIXELS,
    failOn: "error",
} as const;
const ACCEPTED_FORMATS = ["jpeg", "png", "webp", "heif"];

export interface StoredAvatar {
    data: Buffer;
    version: string;
}

/** O sharp lança para o que não é imagem: aqui isso só quer dizer "formato desconhecido". */
async function formatOf(input: Buffer): Promise<string | undefined> {
    try {
        const metadata = await sharp(input, DECODE_OPTIONS).metadata();

        return metadata.format;
    } catch {
        return undefined;
    }
}

/** Quadrada, 512×512, em webp, já girada pela orientação da câmera. */
async function toSquareWebp(input: Buffer): Promise<Buffer> {
    const format = await formatOf(input);
    const accepted = format !== undefined && ACCEPTED_FORMATS.includes(format);

    if (!accepted) {
        throw new InvalidImageError();
    }

    try {
        return await sharp(input, DECODE_OPTIONS)
            .rotate()
            .resize(SIDE, SIDE, { fit: "cover" })
            .webp({ quality: 82 })
            .toBuffer();
    } catch {
        // Cabeçalho de imagem com o resto corrompido: para a pessoa é a mesma foto inválida.
        throw new InvalidImageError();
    }
}

function newVersion(): string {
    return randomBytes(4).toString("hex");
}

export async function saveAvatar(userId: string, input: Buffer): Promise<void> {
    const data = await toSquareWebp(input);
    const values = {
        data,
        version: newVersion(),
        updatedAt: new Date(),
    };

    await db
        .insert(avatars)
        .values({ userId, ...values })
        .onConflictDoUpdate({
            target: avatars.userId,
            set: values,
        });
}

export async function removeAvatar(userId: string): Promise<void> {
    await db.delete(avatars).where(eq(avatars.userId, userId));
}

export async function findAvatar(userId: string): Promise<StoredAvatar | null> {
    const [row] = await db
        .select({
            data: avatars.data,
            version: avatars.version,
        })
        .from(avatars)
        .where(eq(avatars.userId, userId));

    return row ?? null;
}
