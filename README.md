<div align="center">
  <img src="./assets/header.svg" width="100%" alt="Motaz Darawsha — backend engineer"/>
</div>

<br/>

I build backends that stay up and interfaces people can actually use. Most of my
work is **Node.js + TypeScript**: Discord bots, commerce APIs, and the deployment
around them.

In practice that means append-only ledgers instead of editable balances, queues
with retries instead of fire-and-forget, and Arabic/English products that read
right in both directions.

## Selected work

| Project | What it is | Built with | |
| --- | --- | --- | --- |
| **[afk-bot](https://github.com/motaz-darawsha/afk-bot)** | Keeps a Discord voice channel occupied 24/7 and rejoins after kicks or drops — exponential backoff with jitter, a sliding-window attempt cap, health checks, and crash-guarded handlers. | JavaScript · discord.js · Docker | Public |
| **SawwaSouq** | Bilingual storefront for a Jordanian shop: catalog, cart, shipping zones, coupons, order tracking and a full admin console. PayPal Orders v2 plus manual CliQ with private receipt uploads. | Next.js 16 · Express 5 · PostgreSQL · Drizzle · PayPal · WorkOS | Private |
| **RateBot** | Staff-rating platform shared by a Discord bot and a web dashboard. Ratings, points and outbound messages are committed transactionally through an append-only ledger and an outbox, so balances are always derivable from history. | TypeScript · CommandKit · discord.js · PostgreSQL · Next.js | Private |
| **NashmiMC bots** | A document-grounded support agent with staff handoff and ticket lifecycle, and a player-card bot that renders branded PNGs on worker threads. | TypeScript · discord.js · SQLite · canvas rendering | Private |
| **imotaz.com** | Personal site built around a real-time 3D robot companion, with instant Arabic/English switching and a live bot-command tester. | Next.js 16 · React 19 · React Three Fiber · Tailwind 4 | Private |

## How I work

- **State you can rebuild.** Money and points live in append-only records; balances
  are sums, not fields someone can overwrite.
- **Failures stay visible.** Retries with backoff, outboxes, health checks and audit
  logs — a dropped message delays delivery, it never erases the record.
- **Trust the server, not the client.** Roles, sessions, prices and permissions are
  resolved and re-checked server-side; money is integer fils, never floats.
- **Bilingual is a requirement, not a translation layer.** Arabic-first layouts,
  RTL/LTR switching and copy that reads naturally in both.

## Toolbox

| | |
| --- | --- |
| **Languages** | TypeScript · JavaScript · SQL |
| **Backend** | Node.js · Express 5 · Drizzle ORM · PostgreSQL · SQLite |
| **Discord** | discord.js 14 · CommandKit · @discordjs/voice · FFmpeg |
| **Frontend** | Next.js 16 · React 19 · Tailwind CSS 4 · Zustand |
| **Ops** | systemd · Caddy · Docker · GitHub Actions · pg_dump backups |
| **Testing** | Vitest · Supertest · Playwright |

<br/>

<div align="center">
  <img src="./assets/status.svg" width="100%" alt="Currently: SawwaSouq in production, RateBot v1.1 released"/>
</div>

<br/>

## Contact

Backend work, Discord tooling, or a store that needs to actually ship — open an
issue on any of these repos or reach me at
**[github.com/motaz-darawsha](https://github.com/motaz-darawsha)**.

<br/>

<div align="center">
  <img src="./assets/footer.svg" width="100%" alt="clear modules, visible failures, measured changes"/>
</div>
