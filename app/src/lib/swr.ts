import useSWR from "swr";
import { getApi } from "@/lib/api";
import { parseApiError, type ApiError } from "@/lib/api-error";

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 3000;

const UNAUTHORIZED = 401;

/** Telas que o visitante sem conta pode ver: um 401 de `/me` ali é normal e não manda ninguém para o login. */
const OPEN_PATHS = ["/", "/entrar", "/criar-conta", "/esqueci-a-senha", "/nova-senha"];

/** Sessão vencida ou conta apagada com o cookie ainda no navegador: leva para o login e volta para a tela de agora. */
function sendToSignIn(): void {
    const { pathname, search } = window.location;

    if (OPEN_PATHS.includes(pathname)) {
        return;
    }

    window.location.assign(`/entrar?volta=${encodeURIComponent(`${pathname}${search}`)}`);
}

async function fetchFromApi<T>(path: string): Promise<T> {
    try {
        return await getApi<T>(path);
    } catch (err) {
        const parsed = parseApiError(err, "Não deu para carregar agora. Tente de novo em instantes.");

        if (parsed.status === UNAUTHORIZED) {
            sendToSignIn();
        }

        throw parsed;
    }
}

interface RetryState {
    retryCount: number;
}

/** Erro 4xx a gente já sabe que não passa sozinho; só a falha de rede ou do servidor vale tentar de novo. */
function retryOnlyServerFailures(error: ApiError, revalidate: (state: RetryState) => void, state: RetryState): void {
    const clientError = error.status >= 400 && error.status < 500;

    if (clientError || state.retryCount >= MAX_RETRIES) {
        return;
    }

    setTimeout(() => revalidate(state), RETRY_DELAY_MS);
}

/** Leitura com cache e revalidação. `null` no lugar do caminho segura a busca até a tela saber o que pedir. */
export function useApi<T>(path: string | null) {
    return useSWR<T, ApiError>(path, fetchFromApi<T>, {
        onErrorRetry: (error, _key, _config, revalidate, state) => retryOnlyServerFailures(error, revalidate, state),
    });
}
