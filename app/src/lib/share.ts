/**
 * Compartilhar pelo menu do aparelho (Web Share API): no celular abre a lista de apps, o WhatsApp primeiro na prática.
 * Sem ele (computador, navegador antigo), o texto vai para a área de transferência e a tela avisa.
 */

export type ShareResult = "shared" | "copied" | "canceled" | "failed";

export async function shareText(title: string, message: string): Promise<ShareResult> {
    if (typeof navigator.share === "function") {
        try {
            await navigator.share({
                title,
                text: message,
            });

            return "shared";
        } catch (err) {
            // Fechar o menu sem escolher não é erro.
            const closedMenu = err instanceof DOMException && err.name === "AbortError";

            if (closedMenu) {
                return "canceled";
            }
        }
    }

    return copyToClipboard(message);
}

export async function copyToClipboard(text: string): Promise<ShareResult> {
    try {
        await navigator.clipboard.writeText(text);

        return "copied";
    } catch {
        // Navegador sem permissão para a área de transferência: a tela mostra o link para copiar à mão.
        return "failed";
    }
}
