# colton.info

Personal website for **colton.info** — featuring a Markdown blog, an About page documenting the 4-node Mac mini homelab plan, and an interactive stylized Chicago & CTA 'L' real-time transit map.

## Features

- **Home (`/`)**: Editorial dark UI with a live Chicago CTA mini-map preview, recent posts, and homelab node cards.
- **Blog (`/blog`, `/blog/[slug]`, `/rss.xml`)**: Drop any `.md` file into `content/posts/` with frontmatter (`title`, `date`, `summary`, `tags`) and it automatically appears with tag filtering, search, and RSS.
- **CTA Live Map (`/cta`)**:
  - Stylized vector map of Chicago built from simplified City of Chicago GIS data (77 community areas, Chicago River & waterways, 153 official CTA rail track segments, 144 stations).
  - Switchable map themes (`Noir`, `Blueprint`, `Paper`), smooth pan/zoom, and quick camera presets (`Chicago`, `The Loop`, `North Side`, `O'Hare`, `South Side`).
  - **Live CTA Customer Alerts API** (no key needed) for active rail advisories & route statuses.
  - **Real-Time CTA Train Tracker API** (`/api/cta/positions` & `/api/cta/arrivals`) with automatic parallel 4-route batching (`Red,Blue,Brn,G` + `Org,P,Pink,Y`) and a real-time corridor simulator fallback when `CTA_TRAIN_API_KEY` is unset.
- **About (`/about`)**: Bio, interests, live runtime telemetry, and the 4-node Mac mini cluster blueprint (`src/data/profile.ts`).

## Local Development

```bash
npm install
cp .env.example .env.local
# Optional: add CTA_TRAIN_API_KEY to .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Self-Hosting on the 4 Mac Minis

The app uses Next.js `output: "standalone"` with an ARM64-ready multi-stage `Dockerfile`, `docker-compose.yml`, `/api/health` endpoint, and a sample `Caddyfile` for load-balancing across nodes:

```bash
docker compose up -d --build
```
