# Same Average, Different Business

Two companies each keep $30 out of every $100 in sales. Move $10 from one line to another and their margins fall to 26% and 29%. What makes one four times as sensitive?

Try a prediction, change one share and inspect the numbers behind it. Five cases cover equal averages, a subscription renewal reversal, Apple’s gross margin, Amazon’s operating margin and Berkeley graduate admissions in 1973. A scenario stays in the URL fragment. The static page uses local assets and makes no data requests.

![Apple’s gross margin rises from 44.13% to 46.21%. Two sales mosaics show a larger Services share, with 84 basis points attributed to mix and 124 to improvements within lines.](docs/desktop.png)

## Run locally

Use Node.js 22 or later, npm, and Python 3.10+ with SQLite 3.37+. From the repository root on macOS or Linux, run

```sh
npm ci --ignore-scripts
npm test
npm start
```

Open the printed loopback address. Choose **Try Apple** or append `#apple/actual` for the reveal. The slider moves by whole percentage points, while presets use exact shares. **View the numbers** always shows the original observations. The circular arrow restarts the chapter.

## Reproduce the Apple result

The SQLite shell alone can run this check in memory.

```sh
sqlite3 :memory: < sql/checks.sql
```

In [the fact table](data/facts.csv), divide gross profit by sales for each line. Weight each margin by its share of sales. The pooled rates are 169,148 / 383,285 and 180,683 / 391,035. Their difference times 10,000 gives **207.522 basis points**.

For each line, let `w` be its share and `r` its rate. Sum the following terms before rounding.

| Component | Formula in basis points | Apple | Amazon |
| --- | --- | ---: | ---: |
| Mix | Σ (w₁ − w₀) × (r₀ + r₁) × 5,000 | 83.973 | 30.755 |
| Within | Σ (r₁ − r₀) × (w₀ + w₁) × 5,000 | 123.549 | 403.295 |
| Total | 10,000 × (Σ w₁r₁ − Σ w₀r₀) | 207.522 | 434.050 |

This symmetric split averages both orders of change. Freezing the original mix answers a separate question. Applying FY2024 Apple margins to FY2023 shares gives Σ w₀r₁ = **45.34%**, about 121 bp above FY2023. A single edited share redistributes the remainder proportionally. Observations stay unchanged.

## Check or rebuild

- `npm run build` recreates `dist/` with Python, SQLite and TypeScript. Serve that directory at any static subpath.
- `npm test` rebuilds, checks input constraints, compares the browser math against SQL and exercises all 505 whole-share scenarios.
- `npm run browser` uses installed Google Chrome on an ephemeral local port. It checks keyboard controls, scenario links, source tables, request boundaries, responsive layouts and automated accessibility rules.
- `npm run webkit` tests mobile WebKit with touch taps and sustained pointer drags across 50% and both endpoints. Install the matching browser once with `npx playwright-core install webkit` if needed.
- `npm run capture` repeats the browser checks and refreshes the [three screenshots](docs/portfolio.md).

## Interpretation and rights

Apple reports gross profit here. Amazon’s operating income includes additional expenses and changes in depreciation estimates. The two analyses use different measures. Attribution cannot establish causes. Berkeley’s aggregate counts cannot determine individual discrimination.

See the [source ledger](docs/sources.md) for filing locations, dataset references, transformations and terms. Original code, text and graphics are [MIT licensed](LICENSE). Christopher Chen · independent personal project.
