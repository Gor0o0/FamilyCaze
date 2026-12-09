# Cosmetics shop (alpha)

Shop sells three avatar frames and two About Me banners. The first balance is 1,000,000 virtual coins during the alpha, minus prior purchases. These coins cannot be bought, transferred, redeemed or moved to Room stacks. Alpha purchases have fixed catalog prices, not random rewards.

Equip a frame or banner from Inventory. Frames decorate the current character without replacing it. Banners decorate the About Me panel. Three existing starter frames and existing characters are still available for free. Only owned items appear in this inventory.

In the authenticated build, a SQLite shop database stores paid catalog items and equipment per account. The price and the remaining starter balance are verified in the same SQL write as the ownership grant. Repeated purchase requests do not create a second debit. The account's equipment and purchases follow its login; on a temporary hosting filesystem they are reset if its data is wiped. In a local preview without account hosting, the wallet is scoped to the current browser.

Verify with `node --test scripts/shop.test.mjs`. For an authenticated browser smoke test, build first and run `node scripts/shop-ui.mjs` with Playwright and a Chromium executable (`PLAYWRIGHT_MODULE`, `CHROMIUM_PATH` may override defaults). The script starts its own loopback server and disposable data folder.
