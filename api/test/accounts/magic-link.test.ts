import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { db } from "@/core/db";
import { accounts, users } from "@/modules/accounts/schema";
import { resetRateLimits } from "@/modules/accounts/services/rate-limit-store";
import { cookieHeaderOf, credentialsWith, signUp } from "@test/support/accounts";
import { makeTestApp, resetDatabase } from "@test/support/app";
import { useFakeMail, type FakeMailTransport } from "@test/support/mail";

const EMAIL = "bia@example.com";

describe("link único", () => {
    let app: FastifyInstance;
    let mail: FakeMailTransport;

    beforeEach(async () => {
        await resetDatabase();
        mail = useFakeMail();
        app = await makeTestApp();
    });

    afterEach(async () => {
        await app.close();
    });

    function requestLink(email = EMAIL) {
        return app.inject({
            method: "POST",
            url: "/api/auth/sign-in/magic-link",
            payload: { email },
        });
    }

    function openLink(email = EMAIL) {
        const link = mail.lastLinkTo(email);

        return app.inject({
            method: "GET",
            url: `${link.pathname}${link.search}`,
        });
    }

    it("manda o link para o e-mail", async () => {
        await requestLink();

        const link = mail.lastLinkTo(EMAIL);

        expect(link.searchParams.get("token")).toBeTruthy();
    });

    it("entra pelo link uma vez só", async () => {
        await requestLink();

        const first = await openLink();
        const second = await openLink();

        const firstEnters = first.cookies.some((cookie) => cookie.name === "sorteios.session_token");
        const secondEnters = second.cookies.some((cookie) => cookie.name === "sorteios.session_token");

        expect(firstEnters).toBe(true);
        expect(secondEnters).toBe(false);
    });

    it("cria a conta de e-mail novo pelo link", async () => {
        await requestLink();
        await openLink();

        const rows = await db.select({ email: users.email }).from(users);

        expect(rows).toEqual([{ email: EMAIL }]);
    });

    it("limita a 3 links por hora para o mesmo e-mail, mesmo zerando o limite por IP", async () => {
        for (let attempt = 0; attempt < 3; attempt += 1) {
            await requestLink();
        }

        resetRateLimits();
        const blocked = await requestLink();

        expect(blocked.statusCode).toBe(429);
        expect(blocked.json().error.code).toBe("rate_limited");
    });

    it("conta o e-mail igual com maiúsculas e espaços", async () => {
        for (const email of ["bia@example.com", "BIA@example.com", " Bia@Example.com "]) {
            await requestLink(email);
        }

        resetRateLimits();
        const blocked = await requestLink("bia@EXAMPLE.com");

        expect(blocked.statusCode).toBe(429);
    });
});

describe("link único em e-mail cadastrado com senha por outra pessoa", () => {
    let app: FastifyInstance;
    let mail: FakeMailTransport;

    beforeEach(async () => {
        await resetDatabase();
        mail = useFakeMail();
        app = await makeTestApp();
    });

    afterEach(async () => {
        await app.close();
    });

    async function enterByLink(email: string) {
        await app.inject({
            method: "POST",
            url: "/api/auth/sign-in/magic-link",
            payload: { email },
        });

        const link = mail.lastLinkTo(email);

        return app.inject({
            method: "GET",
            url: `${link.pathname}${link.search}`,
        });
    }

    function passwordRowsOf(email: string) {
        return db
            .select({ id: accounts.id })
            .from(accounts)
            .innerJoin(users, eq(users.id, accounts.userId))
            .where(and(eq(users.email, email), eq(accounts.providerId, "credential")));
    }

    it("apaga a senha de e-mail que ainda não estava confirmado", async () => {
        const attacker = credentialsWith({ email: EMAIL });

        await signUp(app, attacker);
        await enterByLink(EMAIL);

        expect(await passwordRowsOf(EMAIL)).toEqual([]);
    });

    it("derruba as sessões que existiam antes do link", async () => {
        const attackerSession = cookieHeaderOf(await signUp(app, credentialsWith({ email: EMAIL })));

        await enterByLink(EMAIL);
        const response = await app.inject({
            method: "GET",
            url: "/api/me",
            headers: { cookie: attackerSession },
        });

        expect(response.statusCode).toBe(401);
    });

    it("deixa a pessoa do link entrar com a sessão nova", async () => {
        await signUp(app, credentialsWith({ email: EMAIL }));

        const entered = await enterByLink(EMAIL);
        const response = await app.inject({
            method: "GET",
            url: "/api/me",
            headers: { cookie: cookieHeaderOf(entered) },
        });

        expect(response.statusCode).toBe(200);
    });

    it("não aceita mais a senha do cadastro antigo", async () => {
        const attacker = credentialsWith({ email: EMAIL });

        await signUp(app, attacker);
        await enterByLink(EMAIL);
        const response = await app.inject({
            method: "POST",
            url: "/api/auth/sign-in/email",
            payload: {
                email: attacker.email,
                password: attacker.password,
            },
        });

        expect(response.statusCode).toBe(401);
    });

    it("mantém a senha de e-mail que já estava confirmado", async () => {
        await signUp(app, credentialsWith({ email: EMAIL }));
        await db.update(users).set({ emailVerified: true }).where(eq(users.email, EMAIL));

        await enterByLink(EMAIL);

        expect(await passwordRowsOf(EMAIL)).toHaveLength(1);
    });
});
