# whoismatheo

A personal website that looks and behaves like a minimal desktop environment. Four independent windows float over an angular mountain wallpaper, live Discord presence and music activity are shown in real time, and a 3D Minecraft skin viewer sits next to them.

![Desktop, dark theme](docs/screenshots/desktop-dark.png)

> Screenshots show sample data from the automated test fixtures.

## Features

- **Desktop environment** – four floating windows (About Me, Discord, Minecraft, Music) that can be dragged, resized, focused and closed. Closed windows are reopened from the menu bar.
- **Live Discord presence** – profile, banner, badges, status and activity through [Lanyard](https://github.com/Phineas/lanyard), with an optional server-side lookup for the real banner and accent colour.
- **Spotify activity from Discord** – the current track appears in the Music window and as an activity card in the Discord window. No Spotify login is involved.
- **Recently played history** – a carousel of the last tracks, stored on the server and refreshed automatically.
- **Minecraft viewer** – an interactive 3D skin viewer ([skinview3d](https://github.com/bs-community/skinview3d)) with cape selection, skin previews and a favourite server card.
- **Themes** – Dark (default), Light and System. System follows the operating system and reacts to changes while the page is open.
- **Languages** – English, Spanish, Russian, French and German.
- **Intro screen** – an ASCII "tap to enter" screen with a letter, a looping video and a small interactive heart.
- **Accessibility and performance** – respects `prefers-reduced-motion`, supports mouse, touch and pen input, and uses lightweight static SVG wallpapers (one per theme and orientation) with no animation.

## Desktop and mobile

| Desktop | Light theme |
| --- | --- |
| ![Dark desktop](docs/screenshots/desktop-dark.png) | ![Light desktop](docs/screenshots/desktop-light.png) |

| Mobile portrait | Mobile landscape |
| --- | --- |
| ![Mobile portrait](docs/screenshots/mobile-portrait.png) | ![Mobile landscape](docs/screenshots/mobile-landscape.png) |

On phones the same floating desktop is scaled down instead of switching to stacked pages. Windows can still be dragged by their title bar and resized from their edges and corners, always stay inside the screen, and use separate starting layouts for portrait and landscape. Closed windows are brought back from a small bar at the bottom of the screen.

## Window management

- Drag a window by its title bar; resize it from any edge or corner. Pointer events handle mouse, touch and pen with the same code.
- Clicking or tapping a window brings it to the front.
- The red button closes a window. Its content and live connections are kept, so reopening it is instant.
- Every window has its own minimum and maximum size. Maximums are based on the window's content and the available screen, so windows never grow into large empty areas or leave the viewport.
- The Discord window gets a taller maximum while a Spotify activity card is shown. When playback stops, the window is smoothly constrained back to its normal limits without moving.
- Window geometry is remembered per layout (desktop, portrait, landscape) in `localStorage`.

## Discord and Lanyard

The browser connects to the public Lanyard WebSocket for presence, so the Discord account must be in the [Lanyard Discord server](https://discord.gg/lanyard). Two serverless functions enrich the data:

- `api/profile.js` – display name, avatar, banner, accent colour and badges from Discord's official API (needs a bot token, see below).
- `api/recent.js` and `api/track.js` – recently played history, with an optional Last.fm fallback when Discord reports no Spotify activity.

## Minecraft viewer

`api/minecraft.js` resolves the skin, capes and favourite server for the configured Minecraft username. The viewer loads skinview3d from a CDN. Changing or removing a cape only swaps the cape texture: camera position, zoom, model size and canvas size stay exactly the same.

## Tech stack

- Plain HTML, CSS and JavaScript – no framework and no build step.
- [Vercel](https://vercel.com) static hosting with serverless functions (`api/`).
- [skinview3d](https://github.com/bs-community/skinview3d) for the 3D skin viewer.
- [Lanyard](https://github.com/Phineas/lanyard) for Discord presence.
- [Upstash Redis](https://upstash.com) (optional) for the recently played history.
- [Last.fm API](https://www.last.fm/api) (optional) as a second source for the current song.
- Inter and JetBrains Mono from Google Fonts.

## Project structure

```
index.html        page markup (intro, menu bar, four windows)
style.css         design tokens, themes and window styles
desktop.js        theme handling and the window manager
script.js         Discord, music, history and translations
minecraft.js      skin viewer, capes and server card
entry.js          intro screen (ASCII art, letter, video, heart)
assets/           wallpaper SVGs, favicon and the intro video
api/              Vercel serverless functions
tests/            unit tests and a browser test
```

## Getting started

Requirements: Node.js and the [Vercel CLI](https://vercel.com/docs/cli) (used through `npx`).

```bash
git clone https://github.com/<your-user>/whoismatheo.git
cd whoismatheo
npx vercel dev
```

The site is static, so the front end also works from any static file server (for example `npx serve .`); the `api/` functions need `vercel dev` or a Vercel deployment.

To make it your own, set your Discord ID in `script.js` (`discordUserId`) and `DISCORD_USER_ID`, and change the Minecraft username in `api/minecraft.js`.

## Environment variables

Copy the names from `.env.example` into your Vercel project (Settings → Environment Variables). Never commit real values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | For history | Stores the recently played list |
| `DISCORD_BOT_TOKEN` | Optional | Fetches the real banner and accent colour from Discord's API |
| `DISCORD_USER_ID` | Optional | Discord user ID; falls back to the one configured in the project |
| `TRACK_SECRET` | Optional | Lets an external scheduler record songs through `/api/track` |
| `CRON_SECRET` | Optional | Alternative secret accepted by `/api/track` for scheduled calls |
| `LASTFM_API_KEY`, `LASTFM_USER` | Optional | Last.fm fallback for the current song |

Without any variables the site still works: presence comes from Lanyard and the history simply stays empty.

## Tests

```bash
node tests/client.test.js    # front end logic with a fake DOM
node tests/api.test.js       # serverless functions with simulated Lanyard, Discord and Redis
pip install playwright && playwright install chromium
python3 tests/e2e/v3_check.py   # real Chromium: windows, touch, themes, languages, layout
```

The API tests and the browser test use simulated services; no real account is contacted. The browser test also replaces the skinview3d bundle with a small stub, so the real 3D renderer is not exercised by it.

## Privacy

The site shows no social profile links and does not use Spotify authentication. Individual tracks link to their public Spotify page only.

## Credits

- [Lanyard](https://github.com/Phineas/lanyard) by Phineas
- [skinview3d](https://github.com/bs-community/skinview3d) by the Blessing Skin community
- Fonts: [Inter](https://rsms.me/inter/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/)
- Visual inspiration: macOS window design

## License

No license file is included in this repository. All rights reserved unless the owner states otherwise.
