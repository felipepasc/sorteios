import { setMailTransport, type MailMessage, type MailTransport } from "@/modules/accounts/services/mail";

/** Guarda os e-mails em vez de mandar: o teste lê o que "saiu". */
export class FakeMailTransport implements MailTransport {
    readonly sent: MailMessage[] = [];

    async send(message: MailMessage): Promise<void> {
        this.sent.push(message);
    }

    to(email: string): MailMessage[] {
        return this.sent.filter((message) => message.to === email);
    }

    /** O primeiro endereço http do texto do último e-mail para a pessoa. */
    lastLinkTo(email: string): URL {
        const message = this.to(email).at(-1);
        const found = message?.text.match(/https?:\/\/\S+/);

        if (!found) {
            throw new Error(`Nenhum link no e-mail para ${email}`);
        }

        return new URL(found[0]);
    }
}

export function useFakeMail(): FakeMailTransport {
    const fake = new FakeMailTransport();

    setMailTransport(fake);

    return fake;
}
