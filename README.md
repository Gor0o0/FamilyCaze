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
2. **Casino** (`/casino`): browse the catalog of game previews.
3. **Game Rooms** (`/rooms`): select a room and start a demo session. **Try Multisession** also opens the demo catalog directly at `/rooms/alpha`.
4. Open at least two rooms, then press **Sessions**. On desktop, select a floating window; on a phone, scroll through the wide vertical cards and tap a room. Going to Profile or opening another room does not end a session.

## Screenshots

Screenshots from [T0.0.4](https://github.com/Gor0o0/FamilyCaze/tree/T0.0.4).

| Profile · desktop | Casino · desktop |
| --- | --- |
| [![Profile page with XP-style windows](docs/screenshots/01-Profile-desktop.webp)](docs/screenshots/01-Profile-desktop.webp) | [![Casino catalog and game filters](docs/screenshots/02-Casino-desktop.webp)](docs/screenshots/02-Casino-desktop.webp) |

**Active Sessions · desktop**

[![Six active demo rooms arranged in floating XP-style windows](docs/screenshots/03-Sessions-desktop.webp)](docs/screenshots/03-Sessions-desktop.webp)

## Scope of the demo

Nine games have local room previews; Poker has two separate rooms for ten in total. The ten sessions have independent simulated turns and timers. Reloading clears them. There is no backend, real multiplayer, account persistence, actual stakes or payment flow.

The team tracks work on [ForSprint3](https://github.com/users/Gor0o0/projects/5). Branches named `T#.#.#` are Dot snapshots; `V#.#.#` are team versions.
The dist folder is generated locally by Vite and is not committed.
