import { randomInt as cryptoRandomInt } from "node:crypto";

export interface Exclusion {
    giverId: string;
    receiverId: string;
}

export type RandomInt = (maxExclusive: number) => number;

const SHUFFLE_ATTEMPTS = 200;

/** Fisher–Yates com o sorteador recebido, sem mexer na lista original. */
export function shuffled<T>(items: T[], randomInt: RandomInt): T[] {
    const copy = [...items];

    for (let index = copy.length - 1; index > 0; index -= 1) {
        const other = randomInt(index + 1);
        const held = copy[index];

        copy[index] = copy[other] as T;
        copy[other] = held as T;
    }

    return copy;
}

function forbiddenKeys(exclusions: Exclusion[]): Set<string> {
    return new Set(exclusions.map((exclusion) => `${exclusion.giverId}>${exclusion.receiverId}`));
}

function isAllowed(forbidden: Set<string>, giver: string, receiver: string): boolean {
    const toSelf = giver === receiver;

    return !toSelf && !forbidden.has(`${giver}>${receiver}`);
}

function assignedBy(members: string[], receivers: string[]): Map<string, string> {
    return new Map(members.map((giver, index) => [giver, receivers[index] as string]));
}

/** Embaralha os recebedores e confere; barato e resolve quase todo caso. */
function tryShuffles(members: string[], forbidden: Set<string>, randomInt: RandomInt): Map<string, string> | null {
    for (let attempt = 0; attempt < SHUFFLE_ATTEMPTS; attempt += 1) {
        const receivers = shuffled(members, randomInt);
        const valid = members.every((giver, index) => isAllowed(forbidden, giver, receivers[index] as string));

        if (valid) {
            return assignedBy(members, receivers);
        }
    }

    return null;
}

/** Para cada pessoa, quem ela pode tirar, em ordem embaralhada: é daí que vem o acaso do arranjo. */
function candidatesOf(members: string[], forbidden: Set<string>, randomInt: RandomInt): Map<string, string[]> {
    const candidates = new Map<string, string[]>();

    for (const giver of members) {
        const allowed = shuffled(members, randomInt).filter((receiver) => isAllowed(forbidden, giver, receiver));

        candidates.set(giver, allowed);
    }

    return candidates;
}

/**
 * Emparelhamento bipartido (Kuhn): cada quem-tira ocupa um recebedor livre ou, se estiver ocupado, empurra o dono dele
 * para outro. É polinomial e acha um arranjo sempre que existe um; sem arranjo, devolve `null`.
 */
function matchAll(members: string[], forbidden: Set<string>, randomInt: RandomInt): Map<string, string> | null {
    const candidates = candidatesOf(members, forbidden, randomInt);
    const giverOf = new Map<string, string>();

    const place = (giver: string, visited: Set<string>): boolean => {
        for (const receiver of candidates.get(giver) ?? []) {
            if (visited.has(receiver)) continue;

            visited.add(receiver);

            const holder = giverOf.get(receiver);
            const freed = holder === undefined || place(holder, visited);

            if (freed) {
                giverOf.set(receiver, giver);

                return true;
            }
        }

        return false;
    };

    for (const giver of shuffled(members, randomInt)) {
        if (!place(giver, new Set())) {
            return null;
        }
    }

    return new Map([...giverOf].map(([receiver, giver]) => [giver, receiver]));
}

/** Quem tira quem: ninguém a si mesmo, nenhuma restrição quebrada. `null` quando não existe arranjo. */
export function assignPairs(
    members: string[],
    exclusions: Exclusion[],
    randomInt: RandomInt = cryptoRandomInt,
): Map<string, string> | null {
    if (members.length < 2) {
        return null;
    }

    const forbidden = forbiddenKeys(exclusions);

    return tryShuffles(members, forbidden, randomInt) ?? matchAll(members, forbidden, randomInt);
}

export function isDrawPossible(members: string[], exclusions: Exclusion[]): boolean {
    return assignPairs(members, exclusions) !== null;
}
