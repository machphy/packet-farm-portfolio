# 🌾 Packet Farm: Rajeev Sharma's portfolio

An interactive, game-style portfolio where a farm *is* a network:

| On the farm | In the network |
|---|---|
| 7 crop rows | the 7 OSI layers |
| Tractor + crates (HTTP/TCP/IP) | packets being transported |
| Windmill | router + firewall (drops `23/tcp`) |
| Barn | SOC |
| Silo | server `:443` that stores the repos |
| Fence | firewall rules |
| Harvester | pulls in GitHub repos |

**Features**
- ☀️/🌙 day–night switch with an animated sunrise/sunset, stars, fireflies and tractor headlights
- Click anywhere and a packet is encapsulated L7 → L1 at the cursor, with a live layer inspector
- Network Lab: send an HTTPS/DNS/SSH packet across a switch, a blinking 24-port switch, live connection table, and an nmap-style scan
- Projects pulled live from the GitHub API (hourly ISR) with a committed snapshot as fallback, plus animated data-flow diagrams for featured tools
- Contact form → **Google Chat** via an incoming webhook (server-side; the URL never reaches the browser), with a honeypot, validation and a rate limit
- Respects `prefers-reduced-motion`; no cookies, no trackers

## Run locally
```bash
npm install
npm run dev     # http://localhost:3000
```

## Deploy on Vercel
1. Import this repo at vercel.com/new (framework: Next.js; defaults are fine).
2. Add environment variables:
   - `GOOGLE_CHAT_WEBHOOK_URL`: Google Chat → your space → *Apps & integrations* → *Webhooks* → add a webhook → copy its URL.
   - `GITHUB_TOKEN` (optional): a read-only token to avoid GitHub API rate limits.
3. Deploy.

Without `GOOGLE_CHAT_WEBHOOK_URL`, the contact form falls back to opening the visitor's email client.

## Edit content
Everything about me (experience, skills, featured projects, trophies) lives in `lib/data.ts`.
