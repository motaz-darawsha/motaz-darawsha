# Motaz Darawsha

Backend engineer building developer tooling for people who have to operate it:
an MCP gateway for Google Colab, Discord presence tooling, and read-only
Minecraft APIs. I work in Node.js, TypeScript and Java, and write documentation
in English and Arabic.

## Public work

| Project | What it does | Stack | Start here if |
| --- | --- | --- | --- |
| **[Colabridge](https://github.com/motaz-darawsha/colabridge)** | Self-hosted MCP gateway for Google Colab. A bearer-authenticated endpoint in front of Google's stateless MCP server, with encrypted OAuth, persistent GPU runtimes and resumable Python execution. | Node.js · Express 5 · SQLite · OAuth 2.0 · MCP | you want to use Colab from Mistral, Claude, Cursor or another MCP client |
| **[discord-vr-status](https://github.com/motaz-darawsha/discord-vr-status)** | Adds Discord's VR headset indicator from a headless account session or a zero-dependency discord.js module. Ships ESM and CommonJS with type definitions. | TypeScript · OAuth 2.0 + PKCE · WebSocket | you want the presence feature without rewriting an existing bot |
| **[Netra API](https://github.com/motaz-darawsha/netra-api)** | Read-only REST API plugins for Paper and Velocity Minecraft servers. Bearer auth, OpenAPI contract, loopback listener by default. | Java 21/25 · Gradle · JUnit 5 · OpenAPI | you run a Minecraft server and want a small read-only API |
| **[Netra docs](https://github.com/motaz-darawsha/netra-api-docs)** | Bilingual English and Arabic documentation with a platform switcher and a simulated playground. Zero-dependency static build on GitHub Pages. | HTML · CSS · JavaScript · GitHub Pages | you want to read the API before installing a plugin |
| **[afk-bot](https://github.com/motaz-darawsha/afk-bot)** | Discord voice bot that stays connected around the clock. Rate-limited rejoin with exponential backoff and jitter, health checks, guarded handlers. | Node.js · discord.js · Docker | you need a voice presence bot that survives drops |

## What the public repositories demonstrate

- **Protocol work.** Colabridge implements MCP JSON-RPC over SSE, OAuth 2.0 with
  PKCE, encrypted token storage, and resumable execution against Google's
  stateless endpoint.
- **Failure handling you can inspect.** afk-bot uses backoff with jitter, a
  sliding-window cap and health checks. Colabridge returns a resumable execution
  ID instead of losing a long-running job.
- **Documentation as part of the product.** Netra ships an OpenAPI contract,
  bilingual guides, a platform switcher, and a release gate that lists what is
  not ready.
- **Operational defaults.** Loopback listeners, constant-time token comparison,
  systemd and Docker templates, and CI in every repository.

## Toolbox

| | |
| --- | --- |
| Languages | TypeScript · JavaScript · Java · SQL |
| Backend | Node.js · Express 5 · SQLite · PostgreSQL · OAuth 2.0 · MCP |
| Discord | discord.js 14 · @discordjs/voice · WebSocket |
| Minecraft | Paper API · Velocity API · Gradle · JUnit 5 |
| Docs | Semantic HTML · CSS · vanilla JavaScript · GitHub Pages |
| Ops | systemd · nginx · Caddy · Docker · GitHub Actions |

## Status

Last reviewed 2026-12-12. Colabridge 1.0.1 and discord-vr-status 1.0.0 are the
most recent releases. Netra API is a preview, not production-ready; its release
gate lists the remaining integration and security work. afk-bot is the
longest-running project.

I review this page when a project ships a release, changes status, or when my
role changes.

## Contact

For backend or developer-tooling work, open an issue on the repository closest
to the problem. For security reports, use the repository's private advisory
link instead of a public issue. I work in English and Arabic.
