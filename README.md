# Savings calculator

[Open the savings calculator](https://jinshil.github.io/savings-calculator).

Estimate the maturity payout of savings accounts with monthly contributions in Korean won. Each row has its own dates, contribution, annual interest rate, and compounding method. The calculator remembers rows in the current browser.

Press Enter to finish editing a field or Escape to restore the value it had when you started editing. Tabbing or clicking away also finishes the edit.

The calculator displays Korean when Korean is the browser’s preferred language and English for all other browser languages.

Contributions begin on the opening date and repeat monthly until maturity. The estimate includes interest earned through the end date, before taxes and fees. The **Monthly breakdown** combines completed estimates from the earliest opening month through the latest maturity month. Each row shows contributions and interest for that month and the cumulative amounts through that month. The totals appear at the bottom.

## Run locally

From the repository root, start a static server and open <http://localhost:8000>.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Run the calculation tests with Node.js.

```sh
node --test
```

## GitHub Pages

GitHub Pages serves `index.html` from the root of `main`. Push changes to that branch with Git to publish updates.

On each visit, a service worker revalidates the page and its assets with the server. First visits and browsers with workers disabled use fresh request URLs. Returning with the browser’s Back or Forward button also checks the current deployment.
