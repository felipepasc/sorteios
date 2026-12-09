import axios, { type AxiosRequestConfig } from "axios";
import { refreshJwt, timeUntilExpiry } from "@/lib/auth-jwt";

declare module "axios" {
    interface AxiosRequestConfig {
        authRetried?: boolean;
    }
}

interface Envelope<T> {
    data: T;
}

type Params = Record<string, string | number | boolean | null | undefined>;

const JWT_PATH = "/auth-jwt";

export const api = axios.create({
    baseURL: "/api",
    withCredentials: true,
});

/** Renova o JWT antes de a chamada sair, se ele já venceu. */
api.interceptors.request.use(async (config) => {
    const isRefreshCall = config.url === JWT_PATH;
    const expired = timeUntilExpiry() <= 0;

    if (!isRefreshCall && expired) {
        await refreshJwt();
    }

    return config;
});

/** Rede de segurança: um 401 renova o JWT e repete a chamada uma vez. */
api.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
        if (!axios.isAxiosError(error) || !error.config) {
            throw error;
        }

        const config = error.config;
        const unauthorized = error.response?.status === 401;
        const canRetry = unauthorized && !config.authRetried && config.url !== JWT_PATH;

        if (!canRetry) {
            throw error;
        }

        const renewed = await refreshJwt();

        if (!renewed) {
            throw error;
        }

        config.authRetried = true;

        return api.request(config);
    },
);

export async function getApi<T>(path: string, params?: Params): Promise<T> {
    const response = await api.get<Envelope<T>>(path, { params });

    return response.data.data;
}

export async function postApi<T>(path: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response = await api.post<Envelope<T>>(path, body, config);

    return response.data.data;
}

export async function putApi<T>(path: string, body?: unknown): Promise<T> {
    const response = await api.put<Envelope<T>>(path, body);

    return response.data.data;
}

export async function patchApi<T>(path: string, body?: unknown): Promise<T> {
    const response = await api.patch<Envelope<T>>(path, body);

    return response.data.data;
}

export async function deleteApi<T = void>(path: string, params?: Params): Promise<T> {
    const response = await api.delete<Envelope<T>>(path, { params });

    return response.data.data;
}

/** DELETE que leva corpo (tirar uma restrição pelos dois ids). */
export async function deleteWithBodyApi<T>(path: string, body: unknown): Promise<T> {
    const response = await api.delete<Envelope<T>>(path, { data: body });

    return response.data.data;
}
