# DNDonline hosted campaign

Self-contained Cloudflare Worker ES module for Sites. Does not require a laptop,
Node server, public tunnel, WebSockets, external API, or a second login provider.
It serves the existing pixel-game client and replaces Socket.IO with an ordered,
coalesced HTTP facade. The renderer remains the original browser game.

## Hosting
- The manifest declares D1 binding `DB` and R2 binding `BUCKET`. Configure your own deployment identity in your hosting environment.
- Configure `DND_INVITE_PASSWORD`, a stable high-entropy `DND_AUTH_PEPPER`, and `PORTAL_ORIGINS` via native Sites secrets. The original strong `DM_PASSWORD` is supported solely as a secret pepper fallback for deployment compatibility; it does not authorize any player. Never put values in client files, URLs, or Git.
- Intended friend-facing audience: public Site with application-level password gate (not a public ungated realm). The Worker refuses all private/API/assets access without a personal account session and persistent campaign membership.
- `GET /enter` is the same-origin login form; `POST /enter` takes standard HTML form field `password` and sets a Secure, HttpOnly, SameSite=Lax cookie before a 303 to `/account` (or the existing account’s campaign if logged in). Cross-site form posts are allowed only from the comma-separated exact origins in the configured binding.
- Register or sign in at `/account`, then create a campaign or enter a host’s 8-character code at `/campaign`. Return to the game at `/play`; a signed-in member hitting `/` goes directly there. Account password hashes use random per-account salts, HMAC with a stable server-only pepper, and 100,000 PBKDF2-SHA256 iterations (the Cloudflare production cap). The campaign host alone receives the automatic server-checked DM role and join code; no global DM password override exists. Map uploads are checked for allowed raster type, signatures, size/dimensions and stored in R2; the private map is inaccessible while closed to players, even with its URL. Hidden objects, notes and private rolls are not serialized to ordinary players. D1 keeps state durable across independent Worker isolates; no runtime schema creation.

## Validate/build
```sh
node scripts/build.mjs
node tests/worker-smoke.mjs
node tests/adapter-smoke.mjs
```
Node 24+ is used for development tests because they use built-in SQLite. No dependency install.
Build emits the single ES module `dist/server/index.js`, manifest `dist/.openai/hosting.json`, and ordered SQL migrations `dist/drizzle/`. The source module imports are deterministically scoped/inlined; browser images, CSS, JS and minified Phaser are embedded assets served by the gated Worker. Do not edit dist by hand.

The tests execute actual Worker Request/Response handlers against SQLite implementing D1 query semantics and an R2 test double, plus two browser-style Socket.IO facades through actual handlers. This verifies the protocol, not live Cloudflare provisioning, migration application, browser rendering, or load at scale. Hosted visual verification and an actual public connection test must follow deployment. Polling is intentionally aimed at small private friend groups, not mass multiplayer: peer movement updates around every 280 ms, movement writes coalesced at 180 ms; no promise of WebSocket latency.

## State
Each campaign has its own row-scoped state, players, events, map objects and R2 image paths. Room payload mutations use revision compare-and-swap retries and action receipt keys for idempotent rolls, purchases, loot and board changes. A 24-hour invite session permits account registration/login; personal account sessions last 30 days and refresh presence by polling. Membership, character position, profile, progress and inventory survive expiry, logout and relogin. One persistent campaign per account, with 30 members maximum. The campaign owner alone is Dungeon Master; players cannot promote themselves with a password or crafted requests. The map, notes and player state persist in the provisioned database/bucket; no external model is invoked to recognize buildings. Migration 0001 adds new account, membership, session and campaign tables without modifying the original trial’s state.

## Integrating later local game updates
Copy latest `dnd-pixel-overhaul/client` and `shared` into the equivalent draft folders. Preserve `client/socket.io/socket.io.js` (HTTP transport) and `client/vendor/phaser.esm.js` (minified Phaser). In hosted `client/src/tabletop.js`, use ~175 ms board-walk cadence and scale movement by elapsed time (the upstream local server uses 60 ms). Re-check server/realm event parity after every local Node-server update before rebuilding.
