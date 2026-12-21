# DNDonline — world expansion trial

Independent version of TheWipper/DNDonline. The original main branch is unchanged.

## Host your game (Windows or macOS/Linux)

Install Node.js (includes npm). In this folder, open a terminal and run:

```sh
npm ci
npm start
```

Open http://localhost:3000/ locally. To share the same running multiplayer world with your friends, install Cloudflare's cloudflared and run a separate terminal:

```sh
cloudflared tunnel --url http://localhost:3000
```

Share the temporary link. Keep both processes running. The link is public to anyone who has it, and closes when the tunnel stops.

Controls: WASD or arrows move; E enters doors and takes trails; Space jumps; Enter chats; 1 and 2 use abilities (or open the character dropdown). Mobile touch controls are available. This build has 5 connected towns, 6 forest routes and 40 enterable interiors; class, XP and combat progression remain future work.

Run `node tests/server-smoke.mjs` after installing dependencies to check two clients and region travel.
