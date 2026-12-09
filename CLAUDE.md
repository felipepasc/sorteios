# Sorteios: convenções

Site de portfólio, público, de amigo secreto e sorteios online (`sorteios.felipepasc.com`). Cria a sala, convida por
link, e a api sorteia sozinha na hora marcada. Documentos de trabalho (spec e planos) ficam em `docs/superpowers/`, fora
do git.

Monorepo pnpm (`packages: [api, common, ui, app]`):

- `api`: monólito Fastify + Drizzle + Postgres, porta 10010, todas as rotas sob `/api`.
- `common`: schemas Zod e tipos compartilhados (compila para `dist`).
- `ui`: componentes shadcn e o tema (`globals.css`, `extras.css`), consumido como `@sorteios/ui`.
- `app`: site Next.js (App Router), porta 6550. O `next.config.ts` repassa `/api/*` para a api (`API_ORIGIN`, padrão
  `http://localhost:10010`), então o navegador fala sempre com a mesma origem e os cookies valem.

Visual "Papel de presente" (tokens no `ui/src/globals.css`, utilitários Tailwind `pine`, `cranberry`, `gold`, `ink`,
`faded`, `graphite`, `plum`, `lime`): fundo listrado pinho, cartão branco de `1.6rem`, botão de `1rem`, fita cranberry
e dourado. O inimigo secreto troca para grafite, roxo e limão (`variant="enemy"`). Títulos em Bricolage Grotesque 800
(`font-display`), texto em Figtree. Os componentes de marca ficam em `app/src/components/brand` (`StripedBackground`,
`GiftCard`, `Ribbon`, `Countdown`, `MemberAvatar`, `AvatarStack`, `PageShell`, `Logo`). O `app` mantém a fonte base em
100%. Celular primeiro: tudo funciona a partir de 360 px, alvo de toque de pelo menos 2,75 rem e esqueleto no formato do
conteúdo enquanto carrega.

**Código novo segue a skill `codigo-humano`** (formatação, erros com `AppError`, testes com Vitest). Leia
a skill antes de escrever ou editar código.

## Comandos

- `pnpm install` na raiz.
- `pnpm --filter api dev` sobe a api (precisa do `api/.env`, copie do `.env.example`); `pnpm --filter app dev` sobe o
  site em `http://localhost:6550`.
- `pnpm --filter api test` roda o Vitest; `cd api && npx tsc --noEmit` confere os tipos (o `build` da api é isso).
- `pnpm --filter @sorteios/common build` compila o `common`: rode depois de mexer nele e antes de checar a api, senão o
  typecheck lê o `dist` velho.
- `pnpm --filter app build` e `npx tsc --noEmit` (em `app` e em `ui`) validam o front. Sem linter nem formatador: só o
  `tsc` valida.
- Banco local: `localhost:5432` (postgres/postgres). `inimigo_secreto` é o de desenvolvimento e `inimigo_secreto_test`
  o dos testes (`TEST_POSTGRES_URL` troca).

## Front

- Chamadas à api só por `@/lib/api` (`getApi`, `postApi`, `patchApi`, `putApi`, `deleteApi`, já devolvem o `data`) e
  leitura com cache por `useApi` de `@/lib/swr`. Login por `authClient` de `@/lib/auth-client`.
- Erro da api tem um parser só, `parseApiError` de `@/lib/api-error`: a tela decide por `code`, mostra `message` e pinta
  `fields`. Nunca ler `err.response.data` à mão.
- Alias `@/` = `app/src/`; componentes do `ui` entram por `@sorteios/ui/components/<nome>`.

## Imports (regras rígidas)

- **Sem extensão `.js`** em import interno: `import { db } from "@/core/db"`.
- **Import em uma única linha.** Lista grande: separe `import type { ... }` ou use `import * as x`.
- **Na `api`, import interno pelo alias `@/` (= `src/`)**, nunca relativo para alcançar outra pasta. Testes usam
  `@test/` (= `test/`). Exceção: o `index.ts` de um módulo registrando os próprios routers.
- **`common` não usa alias: imports relativos ali são obrigatórios.** Ele compila para `dist` e o `tsc` não reescreve
  alias no emit.
- Entre pacotes, sempre pelo nome: `@sorteios/common`. Nunca alcançar o `src` do outro.

## Estilo

- **Identificador em INGLÊS** (variável, função, tipo, campo, chave). Português só no que a pessoa lê: comentário, texto
  de tela, mensagem de erro, log.
- Linha em branco entre os passos lógicos; `if/else` sempre com `{}` (só a guarda de uma linha sem `else` dispensa:
  `if (!row) return null;`).
- `async/await` sempre, nunca `.then`/`.catch` encadeado (exceções: fire-and-forget com `void x().catch(...)` e o
  `main().catch()` do topo).
- Nada de cast desnecessário (`as`, `!`): se o tipo não fecha, o problema é a modelagem.
- Sem DTO redundante: só quando a forma muda de verdade (esconder campo sensível, derivar campo).
- Comentário só do porquê que o código não mostra; nada de proveniência nem histórico.

## Estrutura da api

- `src/core/`: infra transversal (`db`, `env`, `logger`, `http`, `http-client`, `client-ip`, plugins). Domínio nunca
  entra aqui.
- `src/modules/<área>/`: `schema.ts` (tabelas Drizzle), `services/` (regra de negócio), `routes/` (plugins Fastify com
  `ZodTypeProvider`) e `index.ts` (registra os routers). Router só guarda, valida e delega.
- Rota com schema Zod de `params`/`querystring`/`body`; resposta pelos helpers de `@/core/http` (`ok`, `created`,
  `noContent`). Literais (`/me`) vêm antes de `/:param`.
- Os schemas Zod de entrada e saída moram em `common/src/api/<área>/schemas.ts`.
- Teste em `test/<área>/<assunto>.test.ts`, com construtores e falsos em `test/support`; `resetDatabase()` zera as
  tabelas antes de cada teste.

## Env

- **Nada lê `process.env` no runtime.** A fonte é `@/core/env`, que valida com Zod no boot e derruba o processo listando
  o que falta. Variável nova entra no schema do `env.ts`, no `.env.example` e no `.env`, nessa ordem.
- Toda chamada externa passa por `@/core/http-client` (tempo limite, repetição só do que é seguro repetir). Nunca `fetch`
  solto em código de runtime.

## Produção

- Duas imagens, com a RAIZ do repo como contexto: `docker build -f api/Dockerfile -t sorteios-api .` e
  `docker build -f app/Dockerfile -t sorteios-web .`. Alpine + só o binário do Node, usuário `node`.
- `api`: porta 10010, healthcheck `GET /api/healthz`. Empacotada com esbuild (`api/bundle.mjs`, `pnpm --filter api bundle`);
  o `sharp` fica de fora e é instalado à parte na imagem. O `docker-entrypoint.sh` roda `dist/migrate.mjs` (migrações
  da pasta `drizzle`) e só então `dist/main.mjs`: migração que falha derruba a subida. O banco e o usuário são criados
  à mão. Env: `NODE_ENV=production`, `PORT`, `PUBLIC_URL`, `POSTGRES_URL`, `AUTH_SECRET`, `RESEND_API_KEY`, `MAIL_FROM`,
  `LOG_LEVEL` (opcional). Em produção a api confia na rede interna e na Cloudflare (`client-ip.ts`).
- `app`: Next standalone, porta 6550, healthcheck `GET /healthz`. O destino do rewrite de `/api` é gravado no build
  (build arg `API_ORIGIN`, padrão `http://sorteios-api:10010`); o Traefik já manda `/api` à api por caminho, então o
  rewrite só vale para chamadas do servidor do site. Sem variável de runtime obrigatória.

## Banco e migrações

- **Migrações versionadas: `pnpm --filter api db:gen` e depois `pnpm --filter api db:migrate`. Nunca `db:push`.**
- **Sempre ler o `.sql` gerado antes do `db:migrate`.** O `db:gen` só enxerga os schemas do glob
  `./src/modules/*/schema.ts`; pasta de módulo renomeada ou fora do glob vira `DROP TABLE` no SQL.
- `drizzle-kit generate` pergunta quando a mesma tabela tem drop+add na rodada, e aqui não há TTY: separe em duas
  migrações. RENAME de coluna ele não infere: `.sql`, snapshot e `_journal.json` vão à mão.
- Valor novo de enum não pode ser usado na mesma migração. `ADD COLUMN NOT NULL` em tabela com linhas quebra: nullable,
  default ou limpar antes.
- `Date` dentro de `` sql`...` `` quebra no driver: use o operador do Drizzle (`between`, `gt`, `lt`) ou
  `.toISOString()` com `::timestamptz`.
- Zerar o banco local exige derrubar DOIS schemas: `drop schema public cascade` e `drop schema if exists drizzle cascade`.

## Logs

- Na `api`, **nunca** `console.*` em código de runtime: `Logger` de `@/core/logger` ou `req.log` dentro de rota.
- **Toda linha de log começa com `[modulo]`** minúsculo (`[http]`, `[mail]`), em português.

## Git

- **Nunca** `git add -A`: sempre caminhos explícitos, e conferir com `git show --stat` depois.
- **Nunca** passar `-c user.name`/`-c user.email`: a identidade global já está certa.
- **Commits sem linha `Co-Authored-By`.** Sem push nem merge na `main` sem o dono pedir.
