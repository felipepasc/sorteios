import { describe, expect, it } from "vitest";
import { magicLinkEmail, passwordChangedEmail, passwordResetEmail } from "@/modules/accounts/services/emails";

const URL_SAMPLE = "https://sorteios.felipepasc.com/entrar?token=abc123";

describe("e-mail do link para entrar", () => {
    it("tem o assunto certo e o link no html e no texto", () => {
        const email = magicLinkEmail(URL_SAMPLE);

        expect(email.subject).toBe("Seu link para entrar");
        expect(email.html).toContain(URL_SAMPLE);
        expect(email.text).toContain(URL_SAMPLE);
    });
});

describe("e-mail de nova senha", () => {
    it("tem o assunto certo e o link no html e no texto", () => {
        const email = passwordResetEmail(URL_SAMPLE);

        expect(email.subject).toBe("Crie uma nova senha");
        expect(email.html).toContain(URL_SAMPLE);
        expect(email.text).toContain(URL_SAMPLE);
    });
});

describe("e-mail de senha trocada", () => {
    it("tem o assunto certo e o aviso no html e no texto", () => {
        const email = passwordChangedEmail();

        expect(email.subject).toBe("Sua senha foi trocada");
        expect(email.html).toContain("acabou de ser trocada");
        expect(email.text).toContain("acabou de ser trocada");
    });
});

describe("nome com html", () => {
    it("aparece escapado no html", () => {
        const email = passwordChangedEmail("<script>alert(1)</script>");

        expect(email.html).not.toContain("<script>");
        expect(email.html).toContain("&lt;script&gt;");
    });
});
