import { Logger } from "@/core/logger";
import type { MailMessage, MailTransport } from "@/modules/accounts/services/mail";

/** Sem chave do Resend (desenvolvimento): o e-mail vai para o log, com o link à vista. */
export class LogMailTransport implements MailTransport {
    async send(message: MailMessage): Promise<void> {
        Logger.info(`[mail] para ${message.to}: ${message.subject}\n${message.text}`);
    }
}
