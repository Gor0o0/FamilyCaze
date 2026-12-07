# Caze.exe frontend

React + TypeScript + Vite UI prototype, with a responsive XP-style shell and local demo rooms.

## Run locally

```sh
npm ci
npm run dev
```

Open the URL Vite prints. For a production check, run `npm run build` then `npm run preview`.

## Review route

1. **Profile** (`/profile`): check the window styling and open **News & Updates → View All**. The news list and dialog are Hitsuga-K’s contribution from [PR #33](https://github.com/Gor0o0/FamilyCaze/pull/33) and his final [ViewAll commit](https://github.com/Gor0o0/FamilyCaze/commit/1c4fdf575323a9d635f3df2dc0227da08a355a00).
2. **Casino** (`/casino`): browse the catalog of game previews and switch between Hitsuga-K’s [Events and Daily Tasks promotions](https://github.com/Gor0o0/FamilyCaze/commit/4260931a77df40d810228f0702e5bb863b140432).
3. **Game Rooms** (`/rooms`): use **Join** to open one of the ten public rooms, or **Create Room** to host a local demo. **My Rooms** and **History** let you return. See the [room formats and demo limits](docs/game-rooms-alpha.md).
4. Open **Try Multisession** (`/rooms/alpha`), start at least two practice sessions, then press **Sessions**. On desktop, select a floating window; on a phone, scroll through the wide vertical cards and tap a room. Going to Profile or opening another room does not end a session.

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

Nine games have local room previews; Poker has two separate rooms for ten in total. Public rooms include spectator streams, shared tables with seat queues, and timed rounds. Practice sessions are separate and have independent simulated turns and timers. All demo state resets on reload. There is no backend, real multiplayer, account persistence, actual stakes or payment flow.

The team tracks work on [ForSprint3](https://github.com/users/Gor0o0/projects/5). Branches named `T#.#.#` are Dot snapshots; `V#.#.#` are team versions.
The dist folder is generated locally by Vite and is not committed.
