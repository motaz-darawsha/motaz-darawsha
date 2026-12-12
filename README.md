# Motaz Darawsha

Backend engineer building developer tooling in Node.js, TypeScript and Java:
an MCP gateway for Google Colab, Discord presence tooling, and read-only
Minecraft APIs. I write the documentation in English and Arabic.

## Public work

If you are not sure where to start, open **Colabridge**. It is the most complete
example of the work: protocol handling, stored state, file transfer and
deployment in one repository. All five projects are public, under MIT or
Apache-2.0.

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
- **Failure handling.** afk-bot uses exponential backoff with jitter, a
  sliding-window attempt cap and periodic health checks. Colabridge returns an
  execution ID you can reattach to instead of losing a long-running job.
- **Bilingual documentation.** Netra ships an OpenAPI contract, English and
  Arabic guides, a platform switcher, and a status document that lists the
  missing integration and security work.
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
most recent releases. Netra API is a preview, not production-ready; its status
document lists the remaining integration and security work. afk-bot is the
oldest of the five, first pushed in October 2026.

I review this page when a project ships a release, changes status, or when my
role changes.

## Contact

For backend or developer-tooling work, open an issue on the repository closest
to the problem. For security reports, use the repository's private advisory
link instead of a public issue. I work in English and Arabic.
