# Caze.exe frontend

React + TypeScript + Vite local alpha with a responsive XP-style shell and nine playable games.

## Run locally

```sh
npm ci
npm run dev
```

Open the URL Vite prints. For a production check, run `npm run build` then `npm run preview`.

## Review route

1. **Profile** (`/profile`): check the window styling and open **News & Updates → View All**. The news list and dialog are Hitsuga-K’s contribution from [PR #33](https://github.com/Gor0o0/FamilyCaze/pull/33) and his final [ViewAll commit](https://github.com/Gor0o0/FamilyCaze/commit/1c4fdf575323a9d635f3df2dc0227da08a355a00).
2. **Casino** (`/casino`): browse the catalog of game previews and switch between Hitsuga-K’s [Events and Daily Tasks promotions](https://github.com/Gor0o0/FamilyCaze/commit/4260931a77df40d810228f0702e5bb863b140432).
3. **Game Rooms** (`/rooms`): use **Create Room** for local Poker (Hold’em or Omaha), Blackjack, Mahjong, Dice, Slots, Mines, or Wheel of Fortune. Open Roulette or Crash from **Public Rooms**. **My Rooms** and **History** let you return. See the [game rules and limits](docs/playable-rooms.md).
4. Open at least two playable rooms, then press **Sessions**. On desktop, select a floating window; on a phone, use the vertical list. Open it again after visiting Profile: your sessions are still running.
5. In **Inventory → Characters**, equip a portrait. Profile and your seat at a local Poker table both use the same choice. [Ordinary specials](docs/game-specials.md) appear on specific game events; Poker also has its own victory cut-in.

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

## Scope of the demo

The nine playable games are local. Public rooms have scripted spectators and seat queues; Roulette and Crash use local shared timers. Character choice survives a browser reload; hosted Poker rooms resume in the same browser tab. Other room state lasts while the app stays open. No server, real multiplayer, account sync, real-money stakes, cash rewards or payments.

Run the rules and event tests with Node 22.18+:

```sh
node --test scripts/{poker-demo,blackjack,practice-games,game-specials}.test.mjs
```

The team tracks work on [ForSprint3](https://github.com/users/Gor0o0/projects/5). Branches named `T#.#.#` are Dot snapshots; `V#.#.#` are team versions.
The dist folder is generated locally by Vite and is not committed.
