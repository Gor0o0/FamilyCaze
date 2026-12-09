# Inventory → Frames

This local build adds the three owned sample avatar frames. Search by name or style. Selecting a card is a preview only; **Equip Frame** applies it in Profile. **Remove Frame** clears the decoration. The small frame button on the Profile portrait opens this inventory tab.

The equipped frame is stored independently from the equipped character. Character changes keep the frame; frame changes do not affect the character or seat art used in Poker. No paid acquisition, server sync, or separate avatar slot is introduced.

To replace temporary art, update the corresponding entry in `src/features/profile-frames/frameCatalog.ts` with the final PNG URL, keeping the frame ID. Originals have a 600×600 artboard and transparent center. Preserve the 480×480 fully transparent central opening for final art, and check Profile as well as both small and large previews.

```sh
npm run build
node --test scripts/profile-frames.test.mjs
```
