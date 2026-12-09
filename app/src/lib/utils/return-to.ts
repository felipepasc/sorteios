const STORAGE_KEY = "sorteios:return-to";
const DEFAULT_PATH = "/sorteios";

const CONTROL_OR_BACKSLASH = /[\\\u0000-\u001f\u007f]/;

/**
 * Só caminho interno vale. `//site.com` e `/\site.com` abririam outro endereço, e o navegador apaga tabulação e quebra
 * de linha de dentro da URL, então `/\t/site.com` também viraria `//site.com`: barra invertida e caractere de controle
 * em qualquer posição reprovam o caminho.
 */
export function isInternalPath(path: string | null | undefined): path is string {
    if (!path || !path.startsWith("/")) {
        return false;
    }

    const opensOtherSite = path.startsWith("//") || CONTROL_OR_BACKSLASH.test(path);

    return !opensOtherSite;
}

export function saveReturnTo(path: string | null | undefined): void {
    if (typeof window === "undefined" || !isInternalPath(path)) {
        return;
    }

    window.sessionStorage.setItem(STORAGE_KEY, path);
}

export function peekReturnTo(): string {
    if (typeof window === "undefined") {
        return DEFAULT_PATH;
    }

    const saved = window.sessionStorage.getItem(STORAGE_KEY);

    return isInternalPath(saved) ? saved : DEFAULT_PATH;
}

/** Devolve para onde a pessoa queria ir antes de entrar e esquece o endereço guardado. */
export function consumeReturnTo(): string {
    const path = peekReturnTo();

    clearReturnTo();

    return path;
}

export function clearReturnTo(): void {
    if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(STORAGE_KEY);
    }
}
