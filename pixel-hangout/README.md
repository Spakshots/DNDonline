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

Controls: WASD or arrows move; E enters doors and takes trails; Space jumps; Enter chats; 1 and 2 use abilities (or open the character dropdown). Mobile touch controls are available. This build has 5 connected towns, 24 forest trail sections and 40 enterable interiors; class selection, ability checks, XP-based levels, initial SRD subclasses, hunger, inventory and building services are implemented. Attack mechanics, spells, death saves, persistence and fuller class features remain in development. Automatic building doors and trail gates use movement; E also interacts with nearby residents and treasure. NPCs roam without name tags. Treasure rewards are validated on the server and once per character session.

## Dungeon Master

Open Menu → Dungeon Master from the title or game. The server prints a generated DM password in its local console unless you set the private DM_PASSWORD environment variable. Do not publish that password or commit it to source control. The DM can upload a raster map, generate tentative building entrances and water collisions, add optional character names and notes, adjust the map, place tokens, markers, text, lines and fog, and share it with players. Auto-detection is heuristic and may need refinement on unusual artwork. Players can explore maps, enter generated interiors and interact with residents. The separate visual trial is local-only and uses the explicitly indicated demo password. The shared server enforces DM role permissions.
 See SRD-ATTRIBUTION.txt for rules licensing.

Run `node tests/server-smoke.mjs` after installing dependencies to check two clients and region travel.
