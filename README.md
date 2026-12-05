# Savings calculator

[Open the savings calculator](https://jinshil.github.io/savings-calculator).

Track lump sum deposits and estimate monthly savings account payouts in Korean won. Each section has its own **Add account** button. The calculator remembers accounts in the current browser and displays them by deposit type. Older accounts without a saved type appear under **Monthly deposits**.

Press Enter to finish editing a field or Escape to restore the value it had when you started editing. Tabbing or clicking away also finishes the edit.

The calculator displays Korean when Korean is the browser’s preferred language and English for all other browser languages.

For **Monthly deposits**, the calculator counts the deposit on the start date and each monthly anniversary before maturity. Principal reflects deposits scheduled through today in the browser’s local time. Net interest is accrued through today or maturity, whichever comes first, after estimated tax. The payout adds principal and net interest before fees. The tax rate defaults to 15.4%.

For **Lump sum deposits**, enter the name and deposit amount. The informational interest rate defaults to 0%. Principal equals the entered deposit amount.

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
