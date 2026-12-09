# Sorteios

Amigo secreto, inimigo secreto e sorteio de vencedores, direto no celular. Quem organiza cria a sala, põe uma senha,
manda o link no grupo e marca o dia e a hora. Na hora marcada a api sorteia sozinha e cada pessoa abre o próprio
presente para descobrir quem tirou, sem ninguém (nem quem organizou) ver o par dos outros.

No ar em [sorteios.felipepasc.com](https://sorteios.felipepasc.com).

## O que tem

- Conta com e-mail e senha, link de entrada por e-mail ou passkey; foto de perfil.
- Salas com senha e link de convite, prévia antes de entrar e limite de tentativas.
- Amigo secreto com valor sugerido, lista de desejos opcional e restrições ("fulano não tira ciclano").
- Inimigo secreto com cara própria e sorteio de vencedores com pódio.
- Sorteio automático na hora marcada, com revelação animada que aparece sozinha quando a contagem zera.

## Stack

- `api/`: Fastify, Drizzle e Postgres; login com better-auth; e-mails pelo Resend; testes com Vitest.
- `app/`: Next.js (App Router), Tailwind e animações com Motion.
- `common/`: schemas Zod compartilhados entre a api e o site.
- `ui/`: componentes base e o tema.

## Rodando local

Precisa de Node 24, pnpm e um Postgres em `localhost:5432` com os bancos `inimigo_secreto` e `inimigo_secreto_test`.

```bash
pnpm install
cp api/.env.example api/.env   # preencha AUTH_SECRET
pnpm --filter api db:migrate
pnpm --filter api dev          # http://localhost:10010/api/healthz
pnpm --filter app dev          # http://localhost:6550
pnpm --filter api test
```

Sem chave do Resend, os links de e-mail aparecem no log da api.

## Produção

Duas imagens Docker (`api/Dockerfile` e `app/Dockerfile`, contexto na raiz). A api aplica as migrações ao subir.
