# 🌾 Packet Farm: Rajeev Sharma's portfolio

### 🔗 Live: **[packet-farm-portfolio.vercel.app](https://packet-farm-portfolio.vercel.app)**

[![Live on Vercel](https://img.shields.io/badge/live-packet--farm--portfolio.vercel.app-000?logo=vercel)](https://packet-farm-portfolio.vercel.app)
![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![Three.js](https://img.shields.io/badge/Three.js-3D-049EF4?logo=three.js)

An interactive, game-style portfolio for a **SOC Analyst**: a farming-simulator world wired up like a network. Scroll and you drive a tractor down a road through the story.

| On the farm | In the network |
|---|---|
| Tractor + crates (HTTP/TCP/IP) | packets being transported |
| Windmill | router + firewall (drops `23/tcp`) |
| Barn | SOC |
| Silo | server `:443` that stores the repos |
| Harvester | pulls in GitHub repos |
| Mailbox + courier | contact form → Google Chat |

**Features**
- 🚜 Scroll-driven 3D drive (Three.js / React Three Fiber): each section is a stop on the road, with a misty rainforest, stilt huts, orchards, a pond and birds along the way
- 🏫 Career journey beside the road: ITM GIDA Gorakhpur → Red Team intern at Airtel → SOC Analyst at Airtel
- 🏡 The road ends at home, with a Hunter 350, a Himalayan and a Scorpio-N parked out front
- ☀️/🌙 Day–night switch with an animated sunrise, stars and glowing windows
- 📚 Every public repo gets its own case-study page, built from its README (hand-written ones for featured tools)
- ✉️ Message form with topics, auto-saved drafts and a parcel-tracking animation, delivered to **Google Chat** through a server-side webhook (honeypot, validation, rate limit)
- 📄 Resume download; responsive down to phones; respects `prefers-reduced-motion`; no cookies, no trackers

## Run locally
```bash
npm install
npm run dev     # http://localhost:3000
```

## Deploy on Vercel
Live at https://packet-farm-portfolio.vercel.app. Every push to `main` redeploys automatically.

1. Import this repo at vercel.com/new (framework: Next.js; defaults are fine).
2. Add environment variables:
   - `GOOGLE_CHAT_WEBHOOK_URL`: Google Chat → your space → *Apps & integrations* → *Webhooks* → add a webhook → copy its URL.
   - `GITHUB_TOKEN` (optional): a read-only token to avoid GitHub API rate limits.
3. Deploy.

Without `GOOGLE_CHAT_WEBHOOK_URL`, the contact form falls back to opening the visitor's email client.

## Edit content
Everything about me (experience, skills, featured projects, trophies) lives in `lib/data.ts`.
