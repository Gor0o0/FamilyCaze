# Caze.exe

XP-style web game alpha with nine server-backed games, a separate local Practice mode, and cosmetic avatar frames.

## Run locally

Use Node 24, then:

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4173. Use a second browser profile to join as a separate player. For development, `npm run dev` starts the app with an in-memory room service. See [network room setup](docs/network-game-rooms.md).

## Review route

1. **Profile** (`/profile`): check the window styling and open **News & Updates → View All**. The news list and dialog are Hitsuga-K’s contribution from [PR #33](https://github.com/Gor0o0/FamilyCaze/pull/33) and his final [ViewAll commit](https://github.com/Gor0o0/FamilyCaze/commit/1c4fdf575323a9d635f3df2dc0227da08a355a00).
2. **Casino** (`/casino`): browse the catalog of game previews and switch between Hitsuga-K’s [Events and Daily Tasks promotions](https://github.com/Gor0o0/FamilyCaze/commit/4260931a77df40d810228f0702e5bb863b140432).
3. **Game Rooms** (`/rooms`): use **Create Room** to start a shared room. The catalog is empty until a player creates one. **My Rooms** and **History** let you return. Use **Practice** to play locally.
4. Open at least two playable rooms, then press **Sessions**. On desktop, select a floating window; on a phone, use the vertical list. Open it again after visiting Profile: your sessions are still running.
5. In **Inventory → Characters**, equip a portrait. Profile and your seat at a Poker table both use the same choice. **Inventory → Frames** lets you preview, equip and remove a cosmetic frame.

## Screenshots

### Game Rooms in T0.0.5

[Wheel host · desktop](docs/screenshots/04-Wheel-Host-PC.webp) · [Wheel host · phone](docs/screenshots/05-Wheel-Host-Mobile.webp)

### Profile, Casino, and Sessions in T0.0.4

Screenshots from [T0.0.4](https://github.com/Gor0o0/FamilyCaze/tree/T0.0.4).

| Profile · desktop | Casino · desktop |
| --- | --- |
| [![Profile page with XP-style windows](docs/screenshots/01-Profile-desktop.webp)](docs/screenshots/01-Profile-desktop.webp) | [![Casino catalog and game filters](docs/screenshots/02-Casino-desktop.webp)](docs/screenshots/02-Casino-desktop.webp) |

**Active Sessions · desktop**

[![Six active demo rooms arranged in floating XP-style windows](docs/screenshots/03-Sessions-desktop.webp)](docs/screenshots/03-Sessions-desktop.webp)

## Scope of this alpha

All nine games use the room server. The local production launcher persists rooms in SQLite. This branch is tested locally and does not provide a public hosted service or account sync. Chips have no monetary value; there are no payments or cash rewards.

```sh
node --test scripts/*.test.mjs
node scripts/network-rooms-restart.mjs
```

The team tracks work on [ForSprint3](https://github.com/users/Gor0o0/projects/5). Branches named `T#.#.#` are Dot snapshots; `V#.#.#` are team versions.
The dist folder is generated locally by Vite and is not committed.
