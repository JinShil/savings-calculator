# Savings calculator

[Open the savings calculator](https://jinshil.github.io/savings-calculator).

Estimate savings account payouts in Korean won. Each row has its own dates, deposit type and amount, annual interest rate, tax rate, and compounding method. The calculator remembers rows in the current browser.

Press Enter to finish editing a field or Escape to restore the value it had when you started editing. Tabbing or clicking away also finishes the edit.

The calculator displays Korean when Korean is the browser’s preferred language and English for all other browser languages.

Choose **Lump sum** to deposit the amount once on the start date, or **Monthly** to deposit the amount on the start date and each monthly anniversary before maturity. New accounts and saved accounts without a deposit type default to monthly deposits.

The tax rate defaults to 15.4%. The calculator accrues interest through maturity and deducts the estimated tax on that interest from the payout. The estimate is before fees. The **Monthly breakdown** combines contributions, after-tax interest, and cumulative estimated tax across completed accounts. Each month's net balance adds deposits to date and net interest to date. Use the arrow at the left of an account to open its own monthly breakdown.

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
