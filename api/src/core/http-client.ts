import { Agent, request, type Dispatcher } from "undici";
import { Logger } from "@/core/logger";

/**
 * Cliente único das chamadas que saem daqui (Resend e afins).
 *
 * Existe porque o `fetch` solto não dá tempo limite sempre, repetição só do
 * que é seguro repetir e um lugar só para registrar a latência de cada fornecedor.
 */

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_RETRIES = 2;

const agent = new Agent({
    keepAliveTimeout: 30_000,
    keepAliveMaxTimeout: 60_000,
    connections: 32,
    headersTimeout: DEFAULT_TIMEOUT_MS,
    bodyTimeout: DEFAULT_TIMEOUT_MS,
    // O undici 8 negocia HTTP/2 por padrão, e ele quebra atravessando
    // antivírus e proxy que inspecionam HTTPS. HTTP/1.1 passa.
    allowH2: false,
});

export interface HttpRequest {
    url: string;
    method?: Dispatcher.HttpMethod;
    headers?: Record<string, string>;
    body?: unknown;
    timeoutMs?: number;
    /** Quantas vezes tentar de novo. Só vale para GET e 5xx. */
    retries?: number;
    /** Aparece no log: "resend". */
    label: string;
}

export interface HttpResponse<T> {
    status: number;
    body: T;
    durationMs: number;
}

export class HttpError extends Error {
    constructor(
        readonly label: string,
        readonly status: number,
        readonly body: unknown,
    ) {
        super(`${label} respondeu ${status}`);
    }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 5xx e 429 valem nova tentativa; 4xx é erro nosso e repetir não conserta. */
function shouldRetry(status: number): boolean {
    return status >= 500 || status === 429;
}

function parseJson<T>(text: string): T {
    if (!text) {
        return {} as T;
    }

    return JSON.parse(text) as T;
}

export async function httpRequest<T = unknown>(input: HttpRequest): Promise<HttpResponse<T>> {
    const method = input.method ?? "GET";
    const retries = input.retries ?? (method === "GET" ? DEFAULT_RETRIES : 0);
    const timeout = input.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const hasBody = input.body !== undefined;

    let lastError: unknown = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
        const started = performance.now();

        try {
            const response = await request(input.url, {
                method,
                dispatcher: agent,
                headersTimeout: timeout,
                bodyTimeout: timeout,
                headers: hasBody ? { "content-type": "application/json", ...input.headers } : input.headers,
                body: hasBody ? JSON.stringify(input.body) : undefined,
            });

            const text = await response.body.text();
            const durationMs = Math.round(performance.now() - started);
            const parsed = parseJson<T>(text);

            const retryable = response.statusCode >= 400 && shouldRetry(response.statusCode) && attempt < retries;
            if (retryable) {
                Logger.warn(`[http] ${input.label} ${response.statusCode} em ${durationMs}ms; tentativa ${attempt + 1} de ${retries}`);
                await sleep(2 ** attempt * 300);
                continue;
            }

            if (response.statusCode >= 400) {
                Logger.warn(`[http] ${input.label} ${response.statusCode} em ${durationMs}ms`);
                throw new HttpError(input.label, response.statusCode, parsed);
            }

            Logger.debug(`[http] ${input.label} ${response.statusCode} em ${durationMs}ms`);

            return {
                status: response.statusCode,
                body: parsed,
                durationMs,
            };
        } catch (err) {
            if (err instanceof HttpError) {
                throw err;
            }

            lastError = err;

            // Tempo limite e queda de conexão: vale tentar de novo dentro do teto.
            if (attempt < retries) {
                Logger.warn(`[http] ${input.label} falhou; tentativa ${attempt + 1} de ${retries}`);
                await sleep(2 ** attempt * 300);
            }
        }
    }

    Logger.error(`[http] ${input.label} não respondeu:`, lastError);

    if (lastError instanceof Error) {
        throw lastError;
    }

    throw new Error(`${input.label} não respondeu`);
}

/** Fecha o pool no shutdown para não segurar o processo. */
export async function closeHttpClient(): Promise<void> {
    await agent.close();
}
