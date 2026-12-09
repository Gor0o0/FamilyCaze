# Network Game Rooms
Start with Node 24, `npm ci`, `npm run build`, then `npm start`. The app and API are served together on localhost (port 4173 by default). Open the same address in two independent browser profiles to play as separate guests. The catalog is empty until someone creates a room. Rooms can be public or invite-only. Invite-only rooms are hidden from Public Rooms, and the owner may share the invitation link to grant a browser access. Anyone with the link can use it while the room exists; it does not reserve a seat. Closing the room invalidates the link. Casino game previews only lead to the room list or creation form; they do not open a session by themselves. Roulette and Crash wait for their owner to start each round, including after a result. The owner can close the room for everyone, even during a round (with a confirmation); closing does not start a replacement room. Practice is separate from network rooms, and chips have no monetary value.

The production launcher uses a local SQLite database. Set `ROOM_STATE_DIR` to an explicit writable private directory if you need to back up or isolate the state. Run one server process per database. This local build is not deployed; Internet hosting, account integration and production operational checks are separate. Guest identity belongs to its browser cookie. The games retain the project's current rules and variants.

Verification:
- `node --test scripts/*.test.mjs`: room lifecycle, actual game outcomes and role boundaries, nine games, Poker Hold’em/Omaha.
- `node scripts/network-rooms-restart.mjs` after building: restart the production server and recover the same players and an in-progress hand from durable storage.
- `node scripts/game-rooms-ui.mjs` after building, with Playwright and Chromium available (paths can be provided via `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH`): desktop/mobile, independent host/player/spectator contexts, real game actions, reconnect, ten-session switching, and local practice.

## Playing a session

The session sheet records completed hands or rounds and scores. These are game points or in-room Poker chips, not money or rewards. The room stays open until its owner closes it.

- Poker keeps the existing Hold’em/Omaha hands and carries stacks forward. Blackjack has Hit, Stand and opening Double. Mahjong has discard/draw, win claims, open Pon/Chi, rotating first seat and session scoring; this ruleset does not implement full Riichi scoring, Kan or yaku.
- Dice allows a single-die reroll; Slots lets players hold up to two reels on a single respin; Mines lets the player bank the current field’s gain; Wheel offers a prediction and a choice to keep the result or spin once more.
- Roulette supports color, parity, dozens and a specific number. Crash supports manual landing and a target chosen before launch. The server decides the results and updates the ongoing score.

## Bots
In **Create Room**, Poker, Blackjack and Mahjong can reserve a seat for a bot with a chosen character and difficulty. Empty seats remain available to people. Bots act on the server, require no Ready click, and are explicitly marked in the roster. A bot uses only its own cards/tiles and public table information. Solo games and shared timed games do not have bot seats. To check the browser flow, run `node scripts/room-bots-ui.mjs` after building (same Chromium options as the room smoke test).

### Multiplayer turn clock

Poker, Blackjack and Mahjong give human players 45 seconds per decision. The
clock is authoritative on the server, continues when all browsers disconnect,
and is saved with the room. Returning with the same browser identity restores
the same seat, private hand and remaining time; opening another browser is a
new participant, not a way to reclaim that identity. On timeout, Poker checks
if legal or folds, Blackjack stands, and Mahjong passes claims or discards a
tile (the latest draw when present). A timeout does not remove a seat.

## Reading an online poker hand
The felt shows the current street, the exposed shared cards, the bank, and the most recent table event. D/SB/BB mark the dealer, small blind and big blind; chip badges show each seat's contribution on the current street. A player sees only their own hole cards. The controls explain the action available now and distinguish chips to call from the total for a raise and from the extra chips a raise will add. The slider follows server limits for the room's poker variant. Motion reveals only cards already sent by the server, does not delay a move, and respects reduced-motion preference.

Reference: [PokerStars Hold’em hand sequence](https://www.pokerstars.com/poker/learn/lesson/texas-holdem-rules/) and [Poker TDA heads-up position](https://www.pokertda.com/view-poker-tda-rules/). Reproduce the online UI playthrough with `node scripts/poker-rhythm-ui.mjs` after building.

### Online Hold’em and Omaha: betting and showdown

The alpha uses No-Limit Texas Hold’em and four-card Pot-Limit Omaha High. Omaha scores exactly two of a player's private cards and three board cards. The server checks call and raise legality, the nominal preflop blinds for calculating a PLO pot bet, the last full raise, short all-ins, and turn order. A remaining uncalled amount is returned, and each eligible main or side pot is scored separately. The heads-up button is the small blind and acts first preflop; a surviving big blind does not post it twice at the transition to heads-up.

Once betting is finished and at least two hands remain, the server runs out any remaining board and tables only the surviving hands. For non-all-in showdowns the app automatically tables all surviving hands (no separate muck choice). An uncontested pot does not reveal either hand. A spectator never receives cards folded or still concealed. If every opponent folds, the last player wins the hand without playing out the board. A bot estimates large calls using only its cards, public cards and chips, not the actual hidden cards.

References: [Poker TDA, §§ 17–21, 34, 45, 49, 56, 60](https://www.pokertda.com/view-poker-tda-rules/) and [PokerStars Pot-Limit Omaha](https://www.pokerstars.com/poker/learn/lesson/plo-rules/).

### Live poker tables with bots

In online Hold’em and Omaha, each bot takes one visible turn. The server waits about 0.9–1.7 seconds before its action, and a larger call adds 0.45 seconds. With no more betting, an all-in runout opens the flop, turn and river on separate beats before the verdict. The server tracks the timing and protects folded cards; observers see the same sequence without affecting play. When the host has no chips left and at least two funded bots remain without other funded human players, the bots deal the next hand after a result pause. The host can pause between hands, restart a finished hand's match or close the room. Normal human turn deadlines do not run during a bot's decision or locked runout.

### A hand is not a match
In both online poker and local practice, a regular hand ends with the short bank-payout cut-in, and the same table stays visible. The next hand keeps the remaining stacks; the short cut-in is not replayed when reopening an already finished hand. The victory scene is reserved for a settled match with exactly one funded seat, including when a bot wins. Other games keep their own round and scoring rules; none uses the poker match-victory scene.
