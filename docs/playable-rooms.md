# Local playable rooms

This build runs entirely in the browser. There are no deposits, withdrawals, prizes with cash value, or networked players. Existing spectator demonstrations remain separate from player-controlled practice rooms.

| Entry point | Game | Local rules |
| --- | --- | --- |
| Game Rooms → Create Room | Poker | No-Limit Hold’em or Pot-Limit Omaha, with configurable bots and virtual chips. |
| Game Rooms → Create Room | Blackjack | One player vs. dealer, shuffled single deck per hand. Hit/stand, dealer stands on soft 17. No wagers, splitting, or doubling. |
| Game Rooms → Create Room | Dice | Predict whether two dice sum to less than, exactly, or more than 7. |
| Game Rooms → Create Room | Slots | Three independently drawn symbols; a pair earns 2 points and a triple earns 3. |
| Game Rooms → Create Room | Mines | Reveal 22 safe cells on a 5×5 field; 3 mines, safe first click, new layout each field. |
| Game Rooms → Create Room | Wheel of Fortune | Eight random sectors, each with a fixed session score. |
| Game Rooms → Create Room | Mahjong | Closed-hand practice against three bots. Win from the wall or from a discard. Standard shape, seven pairs, and thirteen orphans; no calls to open melds, yaku, or scoring. |
| Game Rooms → Public Rooms | Roulette | Predict red, black, or zero for the next local round. Single-zero wheel. |
| Game Rooms → Public Rooms | Crash | Register for the next flight and leave while its practice multiplier is still rising. |

Practice rooms resume via **My Rooms** within the same page session. One hosted room per game outside Poker can be open at a time, and all open rooms share the ten-session switcher. Poker has its own persistent multi-table sessions. Roulette and Crash run on local timed rounds independently of the visible screen.

```sh
npm run build
node --test scripts/poker-demo.test.mjs scripts/blackjack.test.mjs scripts/practice-games.test.mjs
```
