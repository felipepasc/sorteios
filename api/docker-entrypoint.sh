#!/bin/sh
# Aplica as migrações e só então sobe. Migração que falha = a api não sobe.
set -e

cd /app/api

node dist/migrate.mjs

exec node dist/main.mjs
