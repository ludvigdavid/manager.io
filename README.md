# Manager

A business simulation for the phone. You run a small sneaker company one month at a time, and every choice shows up in a linked income statement, balance sheet and cash flow. No build step, no dependencies, no server. The game is saved in the browser.

| File | What it holds |
|---|---|
| `docs/company.js` | Everything about the company: product, prices, season, channels, costs. Change this file to play another business. |
| `docs/climate.js` | The market a company starts in. A six-character code draws hidden causes, and about 120 factors in `company.js` follow them. |
| `docs/reveal.js` | The words for a market, shown when a run is over: its causes, its figures and the large change. A new factor in `climate.js` needs a name here. |
| `docs/engine.js` | The model. Pure functions, whole kronor, balanced postings. `step(state)` plays a month, `forecast(state)` plays it without chance. |
| `docs/budget.js` | Budget and required margins in three levels (sales, production and delivery, overhead and financing), then tax and net profit |
| `docs/proposal.js` | The budget the CFO proposes, what each line builds on, and what a no leads to |
| `docs/delta.js` | How a figure changed, in percent or in kronor |
| `docs/people.js` | The managers as people: style, experience, candidates and notice |
| `docs/pay.js`, `docs/bonus.js` | Yearly pay review and what follows it, and bonuses by results |
| `docs/cash.js` | How much cash is spare, and what it could do instead |
| `docs/strategy.js` | Targets for solidity, satisfaction and delivery, and the choices behind them |
| `docs/further.js` | A company that has run one to three years before the player takes over |
| `docs/company.js` places | From home, a small warehouse or own production: rent, room and how much the bank allows |
| `docs/setup.js` | Visions with their three-year aims, and how the choices in the setup wizard change the start |
| `docs/customers.js` | The customer base: who may come back, who does and who leaves |
| `docs/rivals.js` | The competitors: how they sell, decide and make mistakes, and how they affect your orders |
| `docs/insights.js` | What is and is not working after a closed month, with the reason and the figures. Never looks ahead |
| `docs/voices.js`, `docs/advice.js`, `docs/meeting.js` | What each manager brings up, says about offers, and says in the monthly meeting |
| `docs/orders.js` | What the managers change when the owner gets mad, and their report a month later |
| `docs/reports.js` | Rows and explanations for the three reports |
| `docs/app.js`, `docs/parts.js`, `docs/style.css` | Views, controls, charts, colours by role |
| `test/` | `save-*.json` are games saved by older versions, which must still open. The books must balance for every way of playing. `bots.mjs` plays many games to check the difficulty. |

```
npm test                # checks the books
node test/bots.mjs      # difficulty per strategy
node test/shots.cjs     # clicks through the app and takes screenshots (needs Playwright)
npx serve docs          # run it locally
```
