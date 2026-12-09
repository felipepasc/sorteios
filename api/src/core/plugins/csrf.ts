import type { FastifyRequest } from "fastify";
import { env } from "@/core/env";
import { ForbiddenOriginError } from "@/core/errors";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const SAME_SITE_FETCH = new Set(["same-origin", "none"]);

/**
 * `sameSite=lax` vale para o site inteiro (`*.felipepasc.com`), então outro subdomínio consegue mandar um formulário
 * com o cookie da pessoa. Quem muda dados só pode vir da própria origem do site.
 */
function isForeignRequest(req: FastifyRequest): boolean {
    const origin = req.headers.origin;
    const fetchSite = req.headers["sec-fetch-site"];

    const foreignOrigin = origin !== undefined && origin !== new URL(env.PUBLIC_URL).origin;
    const foreignFetch = typeof fetchSite === "string" && !SAME_SITE_FETCH.has(fetchSite);

    return foreignOrigin || foreignFetch;
}

export async function csrfGuard(req: FastifyRequest): Promise<void> {
    const changesData = UNSAFE_METHODS.has(req.method);
    const underApi = req.url.startsWith("/api/");

    if (changesData && underApi && isForeignRequest(req)) {
        throw new ForbiddenOriginError();
    }
}
