# Sobrio (React)

Počítadlo drinků s orientačním odhadem střízlivosti (Widmarkův model + křivka průběhu).

## Ukázky aplikace

### Hlavní obrazovka (Dnes)
![Obrazovka Dnes](screenshots/dnes.png)

### Katalog nápojů
![Obrazovka Katalog](screenshots/katalog.png)

## Struktura projektu

- `apps/react` — React + TypeScript + Vite + Zustand (MVVM frontend)
- `packages/server` — Fastify + TypeScript + SQLite (REST API, SSE, doménové jádro)
- `packages/shared` — sdílené DTO typy, konstanty, pásma a Zod schémata

## Spuštění

Vyžaduje Node.js 22+ a pnpm 10 (`corepack enable pnpm`).

```bash
corepack pnpm install
corepack pnpm dev
```

- **React aplikace:** http://localhost:5173
- **Backend API:** http://localhost:3001 (health: `/api/health`)

## Další příkazy

```bash
corepack pnpm typecheck                         # kontrola typů všech balíčků
corepack pnpm test                              # unit testy doménového jádra (52 testů)
corepack pnpm --filter @sobrio/server db:reset  # obnovení databáze do výchozího stavu se seedem
```

> Upozornění: Jde o orientační matematický odhad, nikoli měření. Nepoužívejte k rozhodování o řízení motorových vozidel.
