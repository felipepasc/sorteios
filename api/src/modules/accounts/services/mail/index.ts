import { env } from "@/core/env";
import { LogMailTransport } from "@/modules/accounts/services/mail/log";
import { ResendMailTransport } from "@/modules/accounts/services/mail/resend";

export interface MailMessage {
    to: string;
    subject: string;
    html: string;
    text: string;
}

export interface MailTransport {
    send(message: MailMessage): Promise<void>;
}

function defaultTransport(): MailTransport {
    if (env.RESEND_API_KEY) {
        return new ResendMailTransport(env.RESEND_API_KEY, env.MAIL_FROM);
    }

    return new LogMailTransport();
}

let transport = defaultTransport();

/** Os testes trocam o envio por um falso. */
export function setMailTransport(next: MailTransport): void {
    transport = next;
}

export async function sendMail(message: MailMessage): Promise<void> {
    await transport.send(message);
}
