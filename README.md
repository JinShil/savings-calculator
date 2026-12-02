# Savings calculator

[Open the savings calculator](https://jinshil.github.io/savings-calculator/).

Estimate the maturity payout of savings accounts with monthly contributions in Korean won. Each row has its own dates, contribution, annual interest rate, and compounding method. The calculator remembers rows in the current browser.

The calculator displays Korean when Korean is the browser’s preferred language and English for all other browser languages.

Contributions begin on the opening date and repeat monthly until maturity. The estimate includes interest earned through the end date, before taxes and fees. The calculator’s **How interest is calculated** section explains the rules for all six interest methods.

## Run locally

From the repository root, start a static server and open <http://localhost:8000>.

```sh
python3 -m http.server --directory docs 8000
```

Run the calculation tests with Node.js.

```sh
node --test
```

## GitHub Pages

Push changes to `main` with Git to update the site. The calculator lives in `docs/`. When Pages serves the repository root, the root entry page opens the calculator. Selecting `/docs` as the Pages source serves the calculator directly at the same project address.
