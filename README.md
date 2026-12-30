# Manager

A business simulation for the phone. You run a small sneaker company while time passes, about a minute a month, and every choice shows up in a linked income statement, balance sheet and cash flow. No build step, no dependencies, no server. The game is saved in the browser.

| File | What it holds |
|---|---|
| `docs/company.js` | Everything about the company: product, prices, season, channels, costs. Change this file to play another business. |
| `docs/engine.js` | The model. Pure functions, whole kronor, balanced postings. `step(state)` plays a month, `forecast(state)` plays it without chance. |
| `docs/clock.js` | Time: spreads a month over its days, lets it pass faster with the app open than closed, and stops at new year or when the money is gone |
| `docs/update.js`, `docs/version.json` | Check for update in Settings |
| `docs/budget.js` | Budget and required margins in three levels (sales, production and delivery, overhead and financing), then tax and net profit |
| `docs/strategy.js` | Targets for solidity, satisfaction and delivery, and the choices behind them |
| `docs/setup.js` | Visions with their three-year aims, and how the choices in the setup wizard change the start |
| `docs/rivals.js` | The competitors: how they sell, decide and make mistakes, and how they affect your orders |
| `docs/insights.js` | What is and is not working after a closed month, with the reason and the figures. Never looks ahead |
| `docs/reports.js` | Rows and explanations for the three reports |
| `docs/app.js`, `docs/parts.js`, `docs/style.css` | Views, controls, charts, colours by role |
| `test/` | `save-*.json` are games saved by older versions, which must still open. The books must balance for every way of playing. `bots.mjs` plays many games to check the difficulty. |

```
npm test                # checks the books
node test/bots.mjs      # difficulty per strategy
node test/shots.cjs     # clicks through the app and takes screenshots (needs Playwright)
npx serve docs          # run it locally
```
