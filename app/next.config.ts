import type { NextConfig } from "next";
import path from "path";

// O Next resolve os rewrites no build e grava o destino no manifesto: a variável vale na hora do `next build`
// (na imagem, o ARG API_ORIGIN do Dockerfile), não ao subir o servidor. Em produção o Traefik já manda /api para a
// api por caminho, então o rewrite só atende chamadas feitas de dentro do servidor do site.
const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:10010";

const monorepoRoot = path.join(__dirname, "..");

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: monorepoRoot,
  // Sem next/image no projeto: nada de otimizador (a imagem Docker sai sem o sharp).
  images: { unoptimized: true },
  turbopack: {
    root: monorepoRoot,
  },
  transpilePackages: ["@sorteios/ui"],
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_ORIGIN}/api/:path*`,
      },
    ];
  },
  allowedDevOrigins: process.env.DEV_ALLOWED_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? [],
};

export default nextConfig;
