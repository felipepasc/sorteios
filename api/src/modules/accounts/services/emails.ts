import type { MailMessage } from "@/modules/accounts/services/mail";

type Email = Omit<MailMessage, "to">;

interface Layout {
    title: string;
    paragraphs: string[];
    button?: {
        label: string;
        url: string;
    };
}

const ACCENT = "#E4572E";
const FOOTER = "Você recebeu este e-mail porque alguém pediu acesso em sorteios.felipepasc.com. Se não foi você, é só ignorar.";
const FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function buttonHtml(label: string, url: string): string {
    const style = [
        "display:inline-block",
        "padding:14px 32px",
        `background:${ACCENT}`,
        "color:#ffffff",
        "font-size:16px",
        "font-weight:bold",
        "text-decoration:none",
        "border-radius:999px",
    ].join(";");

    return `<a href="${escapeHtml(url)}" style="${style}">${escapeHtml(label)}</a>`;
}

function paragraphHtml(text: string): string {
    return `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#3d3530;">${text}</p>`;
}

/** Layout único dos e-mails: tabelas e CSS inline, porque Gmail e Outlook ignoram o resto. */
function layoutHtml(layout: Layout): string {
    const paragraphs = layout.paragraphs.map(paragraphHtml).join("");
    const button = layout.button ? `<div style="margin:24px 0 8px;">${buttonHtml(layout.button.label, layout.button.url)}</div>` : "";

    return `<!DOCTYPE html>
<html lang="pt-BR">
<body style="margin:0;padding:0;background:#fbf4ea;font-family:${FONT};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf4ea;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;">
<tr><td style="padding:24px 32px;border-bottom:4px solid ${ACCENT};font-size:22px;font-weight:bold;color:${ACCENT};">Sorteios</td></tr>
<tr><td style="padding:32px;">
<h1 style="margin:0 0 16px;font-size:24px;line-height:30px;color:#2b2420;">${layout.title}</h1>
${paragraphs}${button}
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding:20px 32px;font-size:12px;line-height:18px;color:#8a7f76;text-align:center;">${FOOTER}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function textOf(lines: string[], url?: string): string {
    const body = lines.join("\n\n");

    if (!url) {
        return `${body}\n\n${FOOTER}`;
    }

    return `${body}\n\n${url}\n\n${FOOTER}`;
}

function greetingOf(name?: string): string {
    if (!name) {
        return "Oi!";
    }

    return `Oi, ${name}!`;
}

export function magicLinkEmail(url: string, name?: string): Email {
    const greeting = greetingOf(name);
    const intro = "Toque no botão para entrar no Sorteios. O link vale por 15 minutos e só funciona uma vez.";

    return {
        subject: "Seu link para entrar",
        text: textOf([greeting, intro], url),
        html: layoutHtml({
            title: escapeHtml(greeting),
            paragraphs: [intro],
            button: {
                label: "Entrar no Sorteios",
                url,
            },
        }),
    };
}

export function passwordResetEmail(url: string, name?: string): Email {
    const greeting = greetingOf(name);
    const intro = "Pediram para criar uma nova senha da sua conta. Toque no botão para escolher a sua. O link vale por 1 hora.";

    return {
        subject: "Crie uma nova senha",
        text: textOf([greeting, intro], url),
        html: layoutHtml({
            title: escapeHtml(greeting),
            paragraphs: [intro],
            button: {
                label: "Criar nova senha",
                url,
            },
        }),
    };
}

export function passwordChangedEmail(name?: string): Email {
    const greeting = greetingOf(name);
    const intro = "A senha da sua conta no Sorteios acabou de ser trocada.";
    const advice = "Se foi você, está tudo certo. Se não foi, peça uma nova senha pela tela de entrada.";

    return {
        subject: "Sua senha foi trocada",
        text: textOf([greeting, intro, advice]),
        html: layoutHtml({
            title: escapeHtml(greeting),
            paragraphs: [intro, advice],
        }),
    };
}
