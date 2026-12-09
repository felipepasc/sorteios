import { BlockList, isIP } from "node:net";
import type { IncomingMessage } from "node:http";

/** Faixas oficiais da Cloudflare (cloudflare.com/ips). */
export const CLOUDFLARE_RANGES = [
    "173.245.48.0/20",
    "103.21.244.0/22",
    "103.22.200.0/22",
    "103.31.4.0/22",
    "141.101.64.0/18",
    "108.162.192.0/18",
    "190.93.240.0/20",
    "188.114.96.0/20",
    "197.234.240.0/22",
    "198.41.128.0/17",
    "162.158.0.0/15",
    "104.16.0.0/13",
    "104.24.0.0/14",
    "172.64.0.0/13",
    "131.0.72.0/22",
    "2400:cb00::/32",
    "2606:4700::/32",
    "2803:f800::/32",
    "2405:b500::/32",
    "2405:8100::/32",
    "2a06:98c0::/29",
    "2c0f:f248::/32",
];

const cloudflare = new BlockList();

for (const range of CLOUDFLARE_RANGES) {
    const [address, prefix] = range.split("/");
    cloudflare.addSubnet(address, Number(prefix), isIP(address) === 6 ? "ipv6" : "ipv4");
}

export function isCloudflare(address: string): boolean {
    const clean = address.replace(/^::ffff:/, "");
    const family = isIP(clean);
    if (family === 0) return false;

    return cloudflare.check(clean, family === 6 ? "ipv6" : "ipv4");
}

/**
 * Produção é Cloudflare → Traefik → api, e o Traefik troca o `X-Forwarded-For` pelo endereço de quem conectou nele:
 * a borda da Cloudflare, igual para todo mundo da mesma cidade. O IP real vem no `CF-Connecting-IP`, que a
 * Cloudflare sempre sobrescreve.
 *
 * Só vale quando quem entregou ao Traefik foi a Cloudflare (o último salto do `X-Forwarded-For`): quem chamar o
 * servidor direto, sem passar por ela, não consegue inventar o próprio IP mandando o cabeçalho.
 */
export function preferCloudflareClient(raw: IncomingMessage): void {
    const connecting = raw.headers["cf-connecting-ip"];
    if (typeof connecting !== "string" || isIP(connecting.trim()) === 0) return;

    const clientIp = connecting.trim();
    const forwarded = raw.headers["x-forwarded-for"];
    const forwardedText = Array.isArray(forwarded) ? forwarded.join(",") : (forwarded ?? "");
    const hops = forwardedText
        .split(",")
        .map((hop) => hop.trim())
        .filter(Boolean);
    const lastHop = hops.at(-1) ?? raw.socket?.remoteAddress ?? "";

    if (!isCloudflare(lastHop)) return;
    if (hops.at(-2) === clientIp) return;

    raw.headers["x-forwarded-for"] = [clientIp, ...hops].join(", ");
}

/** Em quem a api confia pra dizer o IP do cliente: a rede interna (o Traefik) e a Cloudflare. */
export const PRODUCTION_TRUSTED_PROXIES = ["loopback", "linklocal", "uniquelocal", ...CLOUDFLARE_RANGES];
