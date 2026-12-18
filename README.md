# GRIMY MD

Personal, single-owner WhatsApp bot built with Node.js and Baileys.

## Privacy and pairing

- This repository contains source code only. It must never contain WhatsApp session credentials, QR codes, pairing codes, API keys, or a real `.env` file.
- The bot defaults to `BOT_MODE=self` (owner-only).
- Set `OWNER_NUMBERS` in your private `.env` before starting the bot.
- Keep the `session/`, `data/`, and `logs/` directories private and out of Git.

## Requirements

- Node.js 20 or newer
- npm

## Setup

1. Download or clone this repository.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `OWNER_NUMBERS` to your WhatsApp number in international format (digits only).
5. Keep `BOT_MODE=self`.
6. Run `npm start` and pair your own WhatsApp device using the private terminal QR or pairing code.

Do not paste your QR or pairing code into GitHub, chats, screenshots, or public issue reports.

## Hosting

GitHub stores the source code; it does not keep this bot running. Use a trusted, persistent Node.js host or your own always-on device, and configure secrets privately in that host.

## License

See [LICENSE](LICENSE).
