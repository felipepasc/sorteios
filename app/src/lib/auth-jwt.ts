/**
 * O JWT fica num cookie httpOnly (`sorteios_jwt`) que o navegador manda sozinho. O JS só precisa saber quando renovar, e
 * para isso lê o cookie `sorteios_jwt_expires_at` (milissegundos). A renovação passa por uma promessa compartilhada: vários
 * gatilhos ao mesmo tempo viram uma chamada só.
 */

const EXPIRES_COOKIE = "sorteios_jwt_expires_at";
const JWT_URL = "/api/auth-jwt";
const REFRESH_WINDOW_MS = 3 * 60 * 1000;
const POLL_INTERVAL_MS = 30_000;
const COOLDOWN_MS = 200;

let inFlight: Promise<boolean> | null = null;
let started = false;

function readExpiresAt(): number | null {
    if (typeof document === "undefined") {
        return null;
    }

    const pair = document.cookie.split("; ").find((item) => item.startsWith(`${EXPIRES_COOKIE}=`));

    if (!pair) {
        return null;
    }

    const value = Number(decodeURIComponent(pair.slice(EXPIRES_COOKIE.length + 1)));

    return Number.isFinite(value) ? value : null;
}

export function timeUntilExpiry(): number {
    const expiresAt = readExpiresAt();

    if (!expiresAt) {
        return 0;
    }

    return Math.max(0, expiresAt - Date.now());
}

async function requestJwt(): Promise<boolean> {
    try {
        const response = await fetch(JWT_URL, { credentials: "include" });

        return response.ok;
    } catch {
        // Sem rede agora: a chamada que precisava do token tenta de novo no próximo ciclo.
        return false;
    }
}

export function refreshJwt(): Promise<boolean> {
    if (inFlight) {
        return inFlight;
    }

    inFlight = requestJwt().finally(() => {
        setTimeout(() => {
            inFlight = null;
        }, COOLDOWN_MS);
    });

    return inFlight;
}

/** Só renova quem já tem token: visitante sem conta não gera um 401 a cada ciclo. */
function refreshIfNearExpiry(): void {
    const hasToken = readExpiresAt() !== null;
    const nearExpiry = timeUntilExpiry() < REFRESH_WINDOW_MS;

    if (hasToken && nearExpiry) {
        void refreshJwt();
    }
}

export function startJwtAutoRefresh(): void {
    if (started || typeof window === "undefined") {
        return;
    }

    started = true;

    setInterval(refreshIfNearExpiry, POLL_INTERVAL_MS);

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            refreshIfNearExpiry();
        }
    });

    refreshIfNearExpiry();
}

export function clearJwtState(): void {
    if (typeof document !== "undefined") {
        document.cookie = `${EXPIRES_COOKIE}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    }
}
