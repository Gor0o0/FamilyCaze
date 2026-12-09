# Game Rooms interface review (local preview)

The changes below live in a reversible alpha branch. Gameplay rules, local-only state, and the ten-session limit are unchanged.

| Game | What was getting in the way | What to compare in the preview |
| --- | --- | --- |
| Poker | Bank, stack and turn were repeated in the right rail; a crowded table read unevenly. | Symmetric position map, bank at the shared cards, single player dock, live turn label on seat, concise action rail. `?table=classic` and `?table=focus` retain the older visual alternatives. |
| Blackjack | The active player was not visually distinct in the seat plan. | While taking cards, the player's seat is marked and lit; round journal stays on the right. `?layout=seats` still shows a five-player visual example, not playable multiplayer. |
| Mahjong | Discards did not read as four distinct player areas, and tiles left were in a side panel. | Portraits and discard counts identify players; newest discard and current seat stand out, wall counter is on the table. |
| Dice | Changing a guess could make the previous result harder to interpret. | The previous guess stays by the roll; each recorded row pairs the original guess with the actual sum. |
| Slots | A pair and a triple looked almost the same as a miss. | Matching reels light up; recent combinations show actual points. |
| Mines | Remaining safe cells and which new field to start were easy to overlook. | Counters by the board, safe-first-click hint, best clear and completed fields in the rail. |
| Wheel of Fortune | It wasn't obvious what each sector was worth. | A legend by the wheel highlights the current sector; the log remembers scored spins. |
| Roulette | The result was small and the next forecast competed with the current round. | Larger wheel, color-coded result, explicit role and enrollment, five prior results. |
| Crash | The flight graph and live multiplier were visually secondary. | Larger graph and multiplier; clear observer/participant state, exit button during flight, prior flights and personal exits in the right rail. |

Public Poker, Blackjack and Mahjong have a shared roster design showing occupancy, current turn, and your own seat. Spectators get no private player cards; joining is still possible only through the existing between-round queue. The simulated round controls are collapsed separately from the player's actions. Roulette and Crash already use shared timed rounds; Dice, Slots, Mines, and Wheel remain single-player streams with simulated spectators. This preview adds no networking or money wagers.
