import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt) as (secret: string, salt: Buffer, length: number) => Promise<Buffer>;

const SALT_BYTES = 16;
const KEY_BYTES = 64;

/** Hash com sal aleatório, no formato `sal:hash` em hexadecimal. */
export async function hashSecret(secret: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES);
    const key = await derive(secret, salt, KEY_BYTES);

    return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifySecret(secret: string, stored: string): Promise<boolean> {
    const [saltHex, keyHex] = stored.split(":");

    if (!saltHex || !keyHex) {
        return false;
    }

    const expected = Buffer.from(keyHex, "hex");
    const actual = await derive(secret, Buffer.from(saltHex, "hex"), expected.length);

    return timingSafeEqual(actual, expected);
}
