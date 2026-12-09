import axios from "axios";

export interface ApiError {
    status: number;
    code: string;
    message: string;
    fields: Record<string, string>;
}

interface ErrorBody {
    error?: {
        code?: string;
        message?: string;
        fields?: Record<string, string>;
    };
}

const NETWORK_MESSAGE = "Sem conexão com o servidor. Confira a internet e tente de novo.";

/** O único lugar que lê o erro da api: as telas decidem pelo `code`, mostram a `message` e pintam os `fields`. */
export function parseApiError(err: unknown, fallback: string): ApiError {
    if (!axios.isAxiosError<ErrorBody>(err)) {
        return {
            status: 0,
            code: "unknown",
            message: fallback,
            fields: {},
        };
    }

    if (!err.response) {
        return {
            status: 0,
            code: "network_error",
            message: NETWORK_MESSAGE,
            fields: {},
        };
    }

    const body = err.response.data?.error;

    return {
        status: err.response.status,
        code: body?.code ?? "unknown",
        message: body?.message ?? fallback,
        fields: body?.fields ?? {},
    };
}

export function getErrorMessage(err: unknown, fallback: string): string {
    return parseApiError(err, fallback).message;
}
