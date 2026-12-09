# Network Game Rooms
Start with Node 24, `npm ci`, `npm run build`, then `npm start`. The app and API are served together on localhost (port 4173 by default). Open the same address in two independent browser profiles to play as separate guests. The catalog is empty until someone creates a room. Practice is separate from network rooms, and chips have no monetary value.

The production launcher uses a local SQLite database. Set `ROOM_STATE_DIR` to an explicit writable private directory if you need to back up or isolate the state. Run one server process per database. This local build is not deployed; Internet hosting, account integration and production operational checks are separate. Guest identity belongs to its browser cookie. The games retain the project's current rules and variants.

Verification:
- `node --test scripts/*.test.mjs`: room lifecycle, actual game outcomes and role boundaries, nine games, Poker Hold’em/Omaha.
- `node scripts/network-rooms-restart.mjs` after building: restart the production server and recover the same players and an in-progress hand from durable storage.
- `node scripts/game-rooms-ui.mjs` after building, with Playwright and Chromium available (paths can be provided via `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH`): desktop/mobile, independent host/player/spectator contexts, real game actions, reconnect, ten-session switching, and local practice.
