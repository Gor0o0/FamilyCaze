# Game Rooms: development handoff

The catalog identifies **where and with whom** to play; Casino remains for discovering **what** to play. This is a local interface prototype, not a networked service or a wager flow. Do not copy placeholder values in the brandbook into product rules. No new artwork is introduced for these mechanics.

## Visit flow

1. **Public Rooms** shows game, host and current player capacity. Keep the existing Join control. The small eye over its corner indicates a full room; a running round also prevents mid-round entry.
2. **Invites** leads to a room preview. The invitation previews the route and available role, but never forces out an occupant or reserves a seat. The current public-room rules run again on acceptance. No messages are delivered externally by the prototype.
3. **Own rooms:** one local host room in this version. Dice, Slots, Mines, and Wheel of Fortune reserve the one playable seat for their creator. Visitors in the public solo demos are spectators; ending a stream does not transfer the host seat. An owned Poker, Mahjong, or Blackjack table goes from lobby to round, then result, then back to the lobby. This demo requires at least one guest for Poker, all four seats for Mahjong, and all seated guests ready for either game. Blackjack can be played against the demo dealer with no guests; any seated guests must be ready. A departure requested during a round applies only at the result. The next round requires fresh readiness.
4. **Shared tables:** Late Night Poker, Poker Lounge, Mahjong Practice, and Blackjack Club have independent watch queues. Only a genuinely vacant seat can be offered at the break between rounds. The next spectator must accept within 15 seconds. The clock keeps running off-page. Spectators see shared Poker cards, public Mahjong discards, or the Blackjack dealer’s revealed cards, not private hands. A player can release their seat immediately during a break or request departure after the current round.
5. **Leave and resume:** navigating away does not close an owned room or remove a queue entry. Active owned rooms and accepted spectator seats can be resumed from My Rooms. History records actual visits; it resumes a live owned table in its current phase, never starts a round from the URL, and never reopens a closed room. A practice session in the separate Session Arcade does not bypass the public entry rules.

## Implemented and still open

| Surface | Local behavior | Next design question |
|---|---|---|
| Dice, Slots, Mines | One host, scripted audience and live reactions; host can act, resume, or explicitly end the stream | Shared layout for host versus spectator |
| Poker | Two independent six-seat public queues plus local lobby, round and result screens for the host | Real gameplay is not implemented |
| Mahjong | Four-seat public queue plus a local host lobby, round and result with public discarded tiles only | Real gameplay is out of scope; the four-seat preview is not a rules decision |
| Blackjack | Six-seat public demo table and queue; local host lobby and a scripted no-stakes hand: Hit, Stand, dealer reveal, result | Social seats are simulated; no independent guest hands, money, or final gameplay rules |
| Roulette, Crash | Shared local clock, current-round observation, explicit next-round registration, cancellation, and scripted results | No server, full gameplay, or betting |
| Wheel of Fortune | Owned one-seat demo room and a separate public stream; deterministic sector highlights, spectator reactions, and resume through History | No stakes, prizes, or networked audience |

Keep existing Sessions behavior and its desktop/mobile layouts. Once the main flow is stable, revisit the room layout hierarchy: game field, participants, spectators/reactions, primary action, and back/exit. Use desktop-first previews and keep this separate from production art.

## Next milestones

1. **Timed rooms (implemented):** Roulette and Crash have independent round lengths on one monotonic app clock. Entry is observation only. Registration and cancellation target exactly the displayed next round, remain separate for each room, and expire after that round’s result. My Rooms shows current or upcoming participation; History reopens the current public state. Leaving the route does not reset the cycle; reloading the application starts a new local demo. Outcomes are scripted, without stakes or rewards.
2. **Wheel and integration (implemented):** Wheel has a host-owned spinning demo and a read-only public spectator view. Blackjack Club and Poker Lounge now enter public table views rather than the practice session fallback. All ten directory entries open the appropriate public demo. Hosted rooms show the same back control and role bar as public rooms. Legacy practice sessions stay separate.
3. **Later layout and character pass:** the main stage and its secondary roster/audience controls stay separate, with a consistent role and back bar. A future Inventory → Characters flow must equip a hosted Poker representation independently of the profile portrait. Measure room for art before requesting a cutout. Final art stays with jpwein. Do not equate any scripted demo values with final rules.

Do not treat mock bots, short timers, sizes, seed data, assisted reactions, or the absence of a backend as production game rules.

## Character selection prototype (#39)

Inventory → Characters is the only equipment picker. The equipped character ID is stored locally in the browser, defaults to Goro Rey, and drives both the portrait in Profile and the host's seat in owned Poker. Change Character on Profile opens the same Inventory tab. This prototype does not change public rooms, guest portraits, or other games. Existing portrait assets are stand-ins; the seat slot is separate from the cards and the action panel.
