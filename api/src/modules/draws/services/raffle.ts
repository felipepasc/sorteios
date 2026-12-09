import { randomInt as cryptoRandomInt } from "node:crypto";
import { shuffled, type RandomInt } from "@/modules/draws/services/assign";

/** Os vencedores, sem repetir, na ordem em que saíram. */
export function pickWinners(members: string[], count: number, randomInt: RandomInt = cryptoRandomInt): string[] {
    return shuffled(members, randomInt).slice(0, count);
}
