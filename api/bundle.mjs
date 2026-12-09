// Empacota a api em `dist/` pra imagem Docker: cada ponto de entrada vira um .mjs com as dependências dentro.
// O `sharp` é nativo e fica de fora: a imagem instala só ele ao lado do `dist/`.
import { rmSync } from "node:fs";
import { build } from "esbuild";

const outdir = "dist";

rmSync(outdir, { recursive: true, force: true });

await build({
    entryPoints: ["src/main.ts", "src/scripts/migrate.ts"],
    outdir,
    entryNames: "[name]",
    chunkNames: "chunks/[name]-[hash]",
    outExtension: { ".js": ".mjs" },
    bundle: true,
    splitting: true,
    format: "esm",
    platform: "node",
    target: "node24",
    keepNames: true,
    sourcemap: "linked",
    sourcesContent: false,
    tsconfig: "tsconfig.json",
    logLevel: "warning",
    // Pacotes CommonJS dentro de um bundle ESM precisam de `require`, `__dirname` e `__filename`.
    banner: {
        js: [
            'import { createRequire as __createRequire } from "node:module";',
            'import { fileURLToPath as __fileURLToPath } from "node:url";',
            "const require = __createRequire(import.meta.url);",
            "const __filename = __fileURLToPath(import.meta.url);",
            'const __dirname = __fileURLToPath(new URL(".", import.meta.url));',
        ].join("\n"),
    },
    external: ["sharp"],
});
