import { describe, expect, it } from "vitest";
import { assignPairs, isDrawPossible, type Exclusion } from "@/modules/draws/services/assign";

function peopleOf(size: number): string[] {
    return Array.from({ length: size }, (_, index) => `pessoa-${index}`);
}

function bothWays(a: string, b: string): Exclusion[] {
    return [
        { giverId: a, receiverId: b },
        { giverId: b, receiverId: a },
    ];
}

describe("assignPairs", () => {
    it("ninguém tira a si mesmo", () => {
        for (let round = 0; round < 1000; round += 1) {
            const size = 3 + (round % 10);
            const members = peopleOf(size);

            const pairs = assignPairs(members, []);

            expect(pairs).not.toBeNull();
            for (const [giver, receiver] of pairs ?? []) {
                expect(receiver).not.toBe(giver);
            }
        }
    });

    it("forma um par para cada participante", () => {
        const members = peopleOf(8);

        const pairs = assignPairs(members, []);

        expect([...(pairs?.keys() ?? [])].sort()).toEqual(members);
        expect([...(pairs?.values() ?? [])].sort()).toEqual(members);
    });

    it("respeita as restrições", () => {
        const members = peopleOf(6);
        const exclusions = [...bothWays("pessoa-0", "pessoa-1"), ...bothWays("pessoa-2", "pessoa-3")];

        for (let round = 0; round < 200; round += 1) {
            const pairs = assignPairs(members, exclusions);

            expect(pairs?.get("pessoa-0")).not.toBe("pessoa-1");
            expect(pairs?.get("pessoa-1")).not.toBe("pessoa-0");
            expect(pairs?.get("pessoa-2")).not.toBe("pessoa-3");
            expect(pairs?.get("pessoa-3")).not.toBe("pessoa-2");
        }
    });

    it("devolve null quando é impossível", () => {
        const members = peopleOf(3);
        const exclusions = [
            { giverId: "pessoa-0", receiverId: "pessoa-1" },
            { giverId: "pessoa-0", receiverId: "pessoa-2" },
        ];

        expect(assignPairs(members, exclusions)).toBeNull();
        expect(isDrawPossible(members, exclusions)).toBe(false);
    });

    it("acha o sorteio quando só um arranjo serve", () => {
        const members = peopleOf(4);
        const exclusions = [
            { giverId: "pessoa-0", receiverId: "pessoa-2" },
            { giverId: "pessoa-0", receiverId: "pessoa-3" },
            { giverId: "pessoa-1", receiverId: "pessoa-0" },
            { giverId: "pessoa-1", receiverId: "pessoa-3" },
            { giverId: "pessoa-2", receiverId: "pessoa-0" },
            { giverId: "pessoa-2", receiverId: "pessoa-1" },
            { giverId: "pessoa-3", receiverId: "pessoa-1" },
            { giverId: "pessoa-3", receiverId: "pessoa-2" },
        ];

        const pairs = assignPairs(members, exclusions);

        expect(Object.fromEntries(pairs ?? [])).toEqual({
            "pessoa-0": "pessoa-1",
            "pessoa-1": "pessoa-2",
            "pessoa-2": "pessoa-3",
            "pessoa-3": "pessoa-0",
        });
    });

    it("acha o arranjo de 60 pessoas quando quase todo mundo está restrito, sem demorar", () => {
        const members = peopleOf(60);
        const exclusions = onlyNextTwoAllowed(members);

        const startedAt = Date.now();
        const pairs = assignPairs(members, exclusions);
        const elapsedMs = Date.now() - startedAt;

        expect(pairs?.size).toBe(60);
        expect(new Set(pairs?.values()).size).toBe(60);
        expect(elapsedMs).toBeLessThan(1000);
    });

    it("conclui que 60 pessoas não têm arranjo, sem demorar", () => {
        const members = peopleOf(60);
        const everyoneBlocked = members.slice(1).map((receiver) => ({ giverId: "pessoa-0", receiverId: receiver }));

        const startedAt = Date.now();
        const possible = isDrawPossible(members, everyoneBlocked);
        const elapsedMs = Date.now() - startedAt;

        expect(possible).toBe(false);
        expect(elapsedMs).toBeLessThan(1000);
    });
});

/** Cada pessoa só pode tirar uma das duas seguintes da lista: todas as outras ficam proibidas. */
function onlyNextTwoAllowed(members: string[]): Exclusion[] {
    const exclusions: Exclusion[] = [];

    members.forEach((giver, index) => {
        const allowed = [members[(index + 1) % members.length], members[(index + 2) % members.length]];

        for (const receiver of members) {
            if (!allowed.includes(receiver)) {
                exclusions.push({ giverId: giver, receiverId: receiver });
            }
        }
    });

    return exclusions;
}
