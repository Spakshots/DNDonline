# Hosted DNDonline

Cloudflare Worker variant of the independent DNDonline fork. The main pixel-hangout source stays the canonical browser game; hosted code adds the HTTP multiplayer transport, password gate, D1 campaign state and R2 map uploads. No long-running Node server or tunnel is required for the hosted deployment.

## Build from the canonical game

From the repository root, install game dependencies once:
```sh
cd pixel-hangout
npm ci
cd ../hosted-worker
node scripts/sync-from-game.mjs
node scripts/build.mjs
node tests/worker-smoke.mjs
node tests/adapter-smoke.mjs
```

The sync step copies the current game and shared rules, installs the hosted browser transport, and configures the slower hosted movement cadence. The generated browser and distribution folders are ignored and must not be committed. Tests require Node 24 (built-in SQLite for D1-compatible local tests).

Set the actual Site project identity in your deployment checkout only, with D1 binding DB and R2 binding BUCKET. Configure secret DND_INVITE_PASSWORD and a stable DND_AUTH_PEPPER server-side, plus exact allowed portal origins via PORTAL_ORIGINS. Never put passwords in source or URL parameters.

The stable San Krillion portal submits the invite password directly to the hosted realm's /enter route. The Worker sets an HttpOnly Secure gate cookie on valid access, then requires a personal account sign-in or registration. Account passwords use salted PBKDF2 and a separate stable server pepper. Accounts host or join one campaign with its 8-character join code; membership and character progress persist across sessions. Only its host has DM permissions. Each campaign uses separate durable state and protected map storage. The portal does not embed or store either password. Each source update must pass tests and be deployed to the same hosted realm before it is visible through the portal. Hosting publication is independent of GitHub Pages.

The current hosted multiplayer protocol is optimized for small private parties. Real-time updates use coalesced HTTP polling; the separate Node app uses Socket.IO. Map detection heuristics propose structures, editable collisions and doors; review ambiguous artwork before sharing. All uploaded maps and private DM state are protected server-side.
