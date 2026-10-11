#!/usr/bin/env bash
# Start Postgres (Docker) + Spring Boot backend for local development.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Starting Postgres via Docker Compose..."
if docker compose up -d postgres 2>/dev/null; then
  :
elif sudo docker compose up -d postgres; then
  :
else
  echo "Could not start Postgres. Fix Docker access, then retry."
  echo "  sudo usermod -aG docker \"\$USER\" && newgrp docker"
  exit 1
fi

echo "==> Waiting for Postgres..."
for i in $(seq 1 30); do
  if docker compose exec -T postgres pg_isready -U code_review >/dev/null 2>&1 \
    || sudo docker compose exec -T postgres pg_isready -U code_review >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "==> Starting Spring Boot on :8080..."
cd "$ROOT/backend"
exec mvn spring-boot:run
