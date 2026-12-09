import { describe, expect, it } from "vitest";
import { parseEnv } from "@/core/env";

const BASE = {
    POSTGRES_URL: "postgres://localhost/teste",
    AUTH_SECRET: "segredo-so-dos-testes-com-32-caracteres-ou-mais",
};

describe("parseEnv", () => {
    it("em produção exige a chave do Resend", () => {
        const production = {
            ...BASE,
            NODE_ENV: "production",
            MAIL_FROM: "Sorteios <oi@exemplo.com>",
        };

        expect(() => parseEnv(production)).toThrow(/RESEND_API_KEY/);
    });

    it("em produção exige o remetente dos e-mails", () => {
        const production = {
            ...BASE,
            NODE_ENV: "production",
            RESEND_API_KEY: "re_chave",
        };

        expect(() => parseEnv(production)).toThrow(/MAIL_FROM/);
    });

    it("fora de produção dispensa a chave e usa o remetente padrão", () => {
        const development = {
            ...BASE,
            NODE_ENV: "development",
        };

        expect(parseEnv(development)).toMatchObject({ MAIL_FROM: "Sorteios <sorteios@felipepasc.com>" });
    });
});
