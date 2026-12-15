# Motaz Darawsha

Backend engineer. I build self-hosted developer tools in Node.js and TypeScript
for developers and teams who want to run the service themselves: an MCP gateway
for Google Colab, and Discord presence tooling. I write the documentation in
English and Arabic.

If you are not sure where to start, open [Colabridge](https://github.com/motaz-darawsha/colabridge).
It covers protocol handling, stored state, file transfer and deployment in one
repository. All three repositories are public under the MIT license.

## Public work

| Project | What it does | Stack | Start here if |
| --- | --- | --- | --- |
| [Colabridge](https://github.com/motaz-darawsha/colabridge) | Self-hosted MCP gateway for Google Colab. A bearer-authenticated endpoint in front of Google's stateless MCP server, with encrypted OAuth, persistent GPU runtimes and resumable Python execution. | Node.js, Express 5, SQLite, OAuth 2.0, MCP | you want to use Colab from Mistral, Claude, Cursor or another MCP client |
| [discord-vr-status](https://github.com/motaz-darawsha/discord-vr-status) | Adds Discord's VR headset indicator from a headless account session or a zero-dependency discord.js module. Ships ESM and CommonJS with type definitions. | TypeScript, OAuth 2.0 + PKCE, WebSocket | you want the presence feature without rewriting an existing bot |
| [afk-bot](https://github.com/motaz-darawsha/afk-bot) | Discord voice bot that stays in a channel 24/7. Rate-limited rejoin with exponential backoff and jitter, health checks, guarded handlers. | Node.js, discord.js, Docker | you need a voice presence bot that rejoins after kicks or disconnects |

## What the public repositories demonstrate

- Protocol work. Colabridge implements MCP JSON-RPC over SSE, OAuth 2.0 with
  PKCE, encrypted token storage, and resumable execution against Google's
  stateless endpoint.
- Failure handling. afk-bot uses exponential backoff with jitter, a
  sliding-window attempt cap and periodic health checks. Colabridge returns an
  execution ID you can reattach to instead of losing a long-running job.
- Arabic documentation. Colabridge ships Arabic docs in `docs/ar`, and afk-bot
  has an Arabic README.
- Operational choices. Loopback listeners, constant-time token comparison,
  systemd and Docker templates, and automated builds in all three repositories.

## Toolbox

| | |
| --- | --- |
| Languages | TypeScript, JavaScript, Java, SQL |
| Backend | Node.js, Express 5, SQLite, PostgreSQL, OAuth 2.0, MCP |
| Discord | discord.js 14, @discordjs/voice, WebSocket |
| Docs | Markdown, semantic HTML, CSS |
| Ops | systemd, nginx, Caddy, Docker, GitHub Actions |

## Status

Last reviewed 2026-12-15. Colabridge 1.0.1, discord-vr-status 1.1.1 and
afk-bot 1.0.1 are the current releases; all three are maintained. I review this
page when a project ships a release, changes status, or when my role changes.

Private client and preview work is not listed here. The three repositories
above are the public surface.

## Contact

- Email: [motazdarawsha@gmail.com](mailto:motazdarawsha@gmail.com)
- X: [@MotaxXc](https://x.com/MotaxXc)
- Discord: `91jq`
- Bugs and feature requests: open an issue on the repository closest to the problem.
- Security reports: use the repository's private advisory link, not a public issue.
