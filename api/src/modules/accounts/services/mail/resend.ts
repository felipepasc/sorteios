import { httpRequest } from "@/core/http-client";
import type { MailMessage, MailTransport } from "@/modules/accounts/services/mail";

const RESEND_URL = "https://api.resend.com/emails";

export class ResendMailTransport implements MailTransport {
    constructor(
        private readonly apiKey: string,
        private readonly from: string,
    ) {}

    async send(message: MailMessage): Promise<void> {
        await httpRequest({
            url: RESEND_URL,
            method: "POST",
            label: "resend",
            headers: { authorization: `Bearer ${this.apiKey}` },
            body: {
                from: this.from,
                to: message.to,
                subject: message.subject,
                html: message.html,
                text: message.text,
            },
        });
    }
}
