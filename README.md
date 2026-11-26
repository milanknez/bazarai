# 🛍️ BazarAI — AI Inzertní Asistent (PWA)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-24%2B-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ed.svg)](https://www.docker.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38b2ac.svg)](https://tailwindcss.com/)

> **Moderní, otevřená Progressive Web App (PWA) pro hromadné focení věcí v terénu a jejich automatizované vystavení na Bazoš.cz, Aukro.cz a Facebook Marketplace s využitím multimodální AI (Google Gemini / Lokální Ollama).**

---

## 💡 Hlavní myšlenka a problém, který řeší

Při vyklízení bytu, dílny, sklepa nebo garáže je nejnáročnější částí prodeje ruční sepisování inzerátů: vymýšlení parametrů, hledání přesných modelových čísel, opisování štítků a vkládání inzerátů po jednom.

**SaleManager tento proces zkracuje na sekundy:**
1. **V terénu (offline):** Vezmete telefon, za sebou nafotíte desítky věcí. Vše se bezpečně ukládá do lokální paměti mobilu (IndexedDB).
2. **Doma na Wi-Fi:** Jedním kliknutím spustíte hromadnou AI analýzu.
3. **AI Vision:** Model z fotografií rozpozná přesnou značku, model, stav, vygeneruje úderný český název, strukturovaný popis, odhad reálné ceny a zařadí zboží do správné rubriky.
4. **1-Click Publikace & Stažení:** Inzeráty se odešlou na Bazoš.cz (včetně automatického zpracování SMS kódu) a po prodeji je můžete jedním kliknutím ze všech webů stáhnout.

---

## 🏗️ Architektura systému

```mermaid
flowchart TD
    subgraph Client["📱 PWA Klient (Mobil / Desktop)"]
        Camera["Fotoaparát / Galerie"] --> CanvasCompress["HTML5 Canvas (Komprese)"]
        CanvasCompress --> IDB[("IndexedDB (Offline Storage)")]
        IDB --> UI["UI Správa & Editace inzerátů"]
    end

    subgraph Server["🖥️ Node.js Backend Engine (:3001)"]
        UI -->|POST /api/ai/analyze| AIController["AI Router"]
        AIController -->|Priorita 1| Gemini3["Gemini 3 Flash Preview"]
        AIController -->|Fallback 2| Gemini35["Gemini 3.5 Flash"]
        AIController -->|Lokální offline| Ollama["Ollama (Moondream / Llama 3.2)"]

        UI -->|POST /api/bazos/publish| BazosAdapter["Bazoš.cz Adapter"]
        BazosAdapter -->|Multipart Form + Photos| BazosWeb["Bazoš.cz"]
        BazosWeb -.->|SMS výzva| SMSModal["SMS Autorizace"]

        UI -->|POST /api/bazos/delete| BazosDelete["Smazání pomocí hesla"]
        BazosDelete --> BazosWeb

        UI -->|POST /api/aukro/publish| AukroAdapter["Aukro Adapter"]
        AukroAdapter --> AukroWeb["Aukro.cz (REST API / Export)"]
    end
```

---

## 🌟 Klíčové vlastnosti

* 📴 **Offline-First PWA:** Plná funkčnost bez internetu. Service Worker a IndexedDB uchovávají koncepty i fotografie bezpečně v zařízení.
* 📷 **Klientská optimalizace fotek:** Automatické zmenšení surových 20MB fotek na ~200KB přímo v prohlížeči přes HTML5 Canvas před zápisem do úložiště (šetří RAM i přenosová data).
* 🤖 **Duální AI Vision engine:**
  * **Google Gemini (Free Tier):** Blesková analýza (cca 2 sekundy), automatický inteligentní fallback (`gemini-3-flash-preview` ➔ `gemini-3.5-flash` ➔ `gemini-3.8-flash`).
  * **Lokální Ollama (100% Soukromé):** Možnost běžet zcela offline bez odesílání dat ven pomocí modelů `moondream`, `qwen2-vl` nebo `llama3.2-vision`.
* 🛡️ **Bazoš.cz integrace:**
  * Automatické mapování na příslušnou subdoménu (`elektro`, `pc`, `dum`, `nabytek`, `sport`...).
  * Podpora dvoufázového ověření telefonu přes SMS kód.
  * Možnost **hromadného stažení/smazání prodaných inzerátů** pomocí vašeho bezpečnostního hesla.
* 📦 **Aukro & FB Marketplace podpora:**
  * Aukro integrace pro prodej formou Kup teď nebo Aukce.
  * Tlačítko **„Kopírovat pro FB“** pro bleskové předvyplnění Facebook Marketplace bez rizika zablokování účtu botem.

---

## 🚀 Rychlý start (Lokální vývoj)

### Požadavky
* **Node.js** v20+ nebo v24+
* **npm** v10+

### 1. Klonování a instalace
```bash
git clone https://github.com/milanknez/bazarai.git
cd bazarai

# Instalace závislostí pro všechny workspaces (root, client, server)
npm install
```

### 2. Nastavení prostředí
Vytvořte soubor `server/.env` podle vzoru:
```bash
cp server/.env.example server/.env
```

Vložte svůj bezplatný klíč z [Google AI Studio](https://aistudio.google.com/apikey):
```env
GEMINI_API_KEY=AIzaSy...
PORT=3001
```

### 3. Spuštění v dev režimu
```bash
npm run dev
```

* **Frontend (PWA):** `http://localhost:5180` (nebo živá doména `https://bazarai.fidamedia.cz`)
* **Backend API:** `http://localhost:3001`
* **Mobil v lokální síti:** `http://<VASE_LOKALNI_IP>:5180`

---

## 🐳 Nasazení v Dockeru (Docker Compose)

Aplikace je plně kontejnerizována pomocí multi-stage Dockerfile. V produkčním režimu obsluhuje backend na portu `3001` jak API endpointy, tak zkompilovaný frontend PWA.

### 1. Spuštění kontejneru
```bash
docker compose up -d --build
```

### 2. Kontrola stavu
```bash
docker compose ps
docker compose logs -f
```

Aplikace běží na `http://localhost:3001`.

---

## 🌐 Nasazení na server a Cloudflare Tunnel (např. `bazos.fidamedia.cz`)

Díky tomu, že server na portu `3001` servíruje kompletní aplikaci včetně statického SPA a API, stačí v libovolném reverzním proxy (Nginx, Traefik, Caddy, Cloudflare Tunnel) nasměrovat provoz na port `3001`.

### Příklad konfigurace Cloudflare Tunnel (`config.yml`):
```yaml
tunnel: <TUNNEL_ID>
credentials-file: /etc/cloudflared/<TUNNEL_ID>.json
protocol: http2

ingress:
  - hostname: bazos.fidamedia.cz
    service: http://localhost:3001   # nebo IP vašeho serveru v LAN
  - service: http_status:404
```

### Přidání DNS v Cloudflare:
V DNS správě domény přidejte záznam:
* **Typ:** `CNAME`
* **Název:** `bazos`
* **Cíl:** `<TUNNEL_ID>.cfargotunnel.com`
* **Proxy status:** Proxied (Oranžový mráček)

Po uložení je aplikace okamžitě dostupná na zabezpečené adrese `https://bazos.fidamedia.cz` s automatickým SSL certifikátem, což umožňuje instalaci PWA přímo na plochu mobilního telefonu.

---

## ⚙️ Konfigurace a proměnné prostředí

| Proměnná | Výchozí hodnota | Popis |
| :--- | :--- | :--- |
| `PORT` | `3001` | Port, na kterém naslouchá Node.js server. |
| `GEMINI_API_KEY` | *(prázdné)* | API klíč pro Google AI Studio. Lze zadat i přímo v UI nastavení. |
| `GEMINI_MODEL` | `gemini-3-flash-preview` | Výchozí multimodální vision model. |
| `NODE_ENV` | `development` | Režim běhu aplikace (`development` / `production`). |

---

## 📁 Struktura projektu

```text
saleManager/
├── client/                     # Frontend (React 19, TypeScript, Vite, Tailwind v4)
│   ├── src/
│   │   ├── components/         # UI komponenty (Navbar, ItemCard, Detail, Modals)
│   │   ├── db/                 # Dexie.js (IndexedDB schéma a komprese fotek)
│   │   ├── App.tsx             # Hlavní orchestrace stavu a workflow
│   │   └── main.tsx            # Vstupní bod Reactu a registrace Service Workeru
│   └── vite.config.ts          # Konfigurace Vite + vite-plugin-pwa
│
├── server/                     # Backend API (Node.js, Express, TypeScript)
│   ├── src/
│   │   ├── ai/                 # AI adaptéry (Gemini SDK & Lokální Ollama)
│   │   ├── platforms/          # Marketplace adaptéry (Bazoš.cz scraper & Aukro)
│   │   └── index.ts            # Express server, middleware a SPA fallback
│   └── tsconfig.json
│
├── shared/                     # Sdílené TypeScript doménové typy (@shared/types)
│   └── types.ts
│
├── Dockerfile                  # Multi-stage produkční build
├── docker-compose.yml          # Kontejnerová orchestrace
└── README.md                   # Dokumentace projektu
```

---

## 🔒 Bezpečnost a soukromí

* **API klíče a hesla:** Veškerá citlivá data (hesla pro smazání inzerátu, telefonní čísla a případné privátní API klíče) jsou uložena **pouze lokálně ve vašem prohlížeči (IndexedDB)** nebo v lokálním `.env` souboru na vašem serveru.
* **Žádná telemetrie:** Aplikace neobsahuje žádné sledovací skripty třetích stran.
* **Offline provoz:** Pokud zvolíte providera **Ollama**, žádná fotografie ani popis neopustí vaši lokální síť.

---

## 📄 Licence

Tento projekt je licencován pod otevřenou licencí [MIT](LICENSE) — můžete jej volně upravovat, používat i komerčně šířit.
