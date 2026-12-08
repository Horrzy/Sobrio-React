# Sobrio (React)

**Sobrio** je responzivní webová aplikace pro rychlou evidenci konzumace alkoholu a orientační odhad hladiny alkoholu v krvi (promile) v reálném čase. Vypočítává průběh vstřebávání i odbourávání podle Widmarkova modelu a ukazuje orientační čas do vystřízlivění.

## Co aplikace umí

### Okamžitý přehled stavu (stálá horní karta)
- **Aktuální hladina v krvi (‰)** a **očekávané maximum**, včetně zohlednění 30minutové fáze vstřebávání alkoholu.
- **Orientační čas střízlivosti** (k cílové hranici `0,0 ‰` nebo `0,5 ‰`) a odpočet zbývající doby.
- **Barevný pásmový indikátor** (*Podlimitní, Mírná, Střední, Silná, Těžká*) a souhrn aktivní seance (počet drinků, gramy čistého alkoholu a kilokalorie).
- Karta stavu je stále viditelná napříč všemi záložkami, takže každá úprava (např. změna váhy v profilu) se okamžitě projeví před očima.

### Rychlý zápis a správa dnešních drinků (*Dnes*)
- **Zápis jedním kliknutím** z bočního panelu **Rychlé přidání** (oblíbené drinky z katalogu) nebo tlačítkem **`+1`** přímo v řádku záznamu.
- **Inline editace přímo v tabulce** bez modálních oken — dvojklikem (na mobilu jedním klepnutím) lze upravit název, objem (ml), obsah alkoholu (%) i **čas vypití** včetně rychlých tlačítek `−15 min` a `−30 min`. Ukládá se klávesou `Enter` nebo kliknutím mimo řádek, `Escape` úpravu zruší.
- **Bezpečné mazání s Undo** — po smazání drinku se zobrazí spodní lišta s tlačítkem **Zpět**, které obnoví drink zpět včetně původního času vypití.
- **Živý náhled křivky promile** přímo pod seznamem dnešních záznamů.

### Křivka střízlivosti (*Křivka*)
- Vlastní vektorový **SVG graf** (bez externí grafové knihovny) vykreslený z minutových dat backendu.
- Jasné odlišení **minulosti (plná čára s výplní)** a **budoucí predikce (čárkovaná čára)** v bodě **„Teď“**, vyznačení hranice `0,5 ‰` a bodu očekávané střízlivosti.
- Přehled pěti orientačních pásem promile se zvýrazněním aktuálního stavu.

### Historie seancí (*Historie*)
- Přehled aktivního večera i dříve uzavřených seancí (počet drinků, gramy alkoholu, kalorie, dosažené maximum promile).
- **Inline přejmenování** libovolné seance dvojklikem a možnost **uzavřít aktivní seanci** (další přidaný drink automaticky založí nový večer).
- **Rozbalovací detail** bez modálních oken se seznamem vypitých nápojů a znovupoužitým grafem křivky dané seance.

### Katalog nápojů (*Katalog*)
- Správa vlastních i výchozích nápojů s okamžitou inline editací (nový drink se nejdříve vytvoří přímo v modelu a hned otevře k úpravě v řádku).
- Přepínání oblíbených položek hvězdičkou (`★ / ☆`), které se ihned propisují do bočního panelu **Rychlé přidání**.
- Smazání položky z katalogu nabízí **Undo** a nijak neovlivňuje historicky zapsané drinky (záznamy drží vlastní snapshot objemu a ABV).

### Personalizovaný profil (*Profil*)
- Inline úprava **tělesné hmotnosti (kg)**, **biologického pohlaví** (Widmarkův faktor `r = 0,68` pro muže / `0,55` pro ženy), **rychlosti odbourávání játry (`0,10–0,20 ‰/h`)** a **cílové hranice střízlivosti (`0,0 / 0,5 ‰`)**.

### Synchronizace v reálném čase a odolnost
- **Server-Sent Events (SSE):** při otevření aplikace ve více oknech se změny z jednoho okna ihned projeví v ostatních bez znovunačtení stránky.
- **Průběžný přepočet v čase:** klient každých 20 sekund obnovuje odhad promile a křivky (`GET /api/estimation`), aby hladina přirozeně stoupala a klesala i bez klikání.
- **Zpětná vazba při chybách:** validační a síťové chyby ze serveru se zobrazují v čitelném horním banneru.

---

## Ukázky aplikace

### Hlavní obrazovka (*Dnes*)
![Obrazovka Dnes](screenshots/dnes.png)

### Katalog nápojů (*Katalog*)
![Obrazovka Katalog](screenshots/katalog.png)

---

## Architektura a technologie

Aplikace využívá vzor **MVVM** se striktním oddělením prezentace od aplikační logiky a datového modelu:

- **`apps/react`** — React 19, TypeScript, Vite, **Zustand** (`store.ts` jako ViewModel, `api.ts` jako jediná vrstva pro `fetch` a SSE, komponenty v `src/components/`).
- **`packages/server`** — Node.js 22, TypeScript, **Fastify** (REST API + SSE), **SQLite** (`better-sqlite3`), čisté doménové jádro bez závislostí na HTTP/DB pokryté **52 unit testy**.
- **`packages/shared`** — sdílené DTO typy, konstanty, pásma promile a **Zod** validační schémata.

---

## Spuštění

Vyžaduje **Node.js 22+** a **pnpm 10** (`corepack enable pnpm`).

```bash
corepack pnpm install
corepack pnpm dev
```

- **React aplikace:** http://localhost:5173
- **Backend API:** http://localhost:3001 (health: `/api/health`)

## Další příkazy

```bash
corepack pnpm typecheck                         # kontrola typů všech balíčků
corepack pnpm test                              # 52 unit testů doménového jádra
corepack pnpm --filter @sobrio/server db:reset  # obnovení databáze do výchozího stavu se seedem
```

> **Upozornění:** Aplikace poskytuje pouze orientační matematický odhad, nikoli měření ani lékařský či právní údaj. Skutečná hladina alkoholu závisí na jídle, hydrataci, lécích a individuálním metabolismu. Nepoužívejte k rozhodování o řízení motorových vozidel.
