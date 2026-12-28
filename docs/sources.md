# Source ledger

All external sources were checked on December 28, 2026. The [fact table](../data/facts.csv) contains one numerator and denominator per case, comparison side and line. Period 0 is the first side and period 1 the second. Divide the two fields for a line rate. Divide each denominator by its side’s total for a weight.

## Original examples

- **Equal margins** uses fictional companies A and B, each with $50 in sales per line. Profit per $100 in sales is $5 + $25 for A and $12.50 + $17.50 for B. The $10 transfer assumes unchanged margins and no capacity constraint.
- **Renewals** uses fictional subscriptions due in Years 1 and 2. Premium renewals are 90/100 and 19/20. Basic renewals are 10/20 and 55/100. The original plan mix applied to Year 2 rates gives 106/120. Both plans improve while the observed total falls, an example of Simpson’s paradox.

Both examples were created for this project and are covered by its license.

## Apple

[Apple FY2024 Form 10-K](https://www.sec.gov/Archives/edgar/data/320193/000032019324000123/aapl-20240928.htm), Item 7, Gross Margin, and the consolidated statements of operations. Fiscal years ended September 30, 2023 and September 28, 2024. Amounts in USD millions.

Products and Services gross profit divided by net sales yields each margin. The check totals are 169,148/383,285 and 180,683/391,035. Rates use amounts before percentage rounding. Neither a sales mix attribution nor a frozen-share calculation identifies management’s reasons for a change.

## Amazon

[Segment reconciliation](https://www.sec.gov/Archives/edgar/data/1018724/000101872425000004/R34.htm) and [FY2024 Form 10-K, Note 1](https://www.sec.gov/Archives/edgar/data/1018724/000101872425000004/amzn-20241231.htm). Years ended December 31, 2023 and 2024. Amounts in USD millions.

North America, International and AWS operating income divided by net sales yields operating margin. The check totals are 36,852/574,785 and 68,593/637,959. Parentheses indicate losses. International moved from −2,656 to 3,792. The AWS preset holds only its sales share at the earlier value and preserves the later sales ratio between the other segments.

The change from five to six years of estimated server life reduced 2024 depreciation and amortization by $3.2 billion, mainly affecting AWS. Later changes effective in 2025 fall outside these observations. The analysis retains reported figures.

For both filings the project transcribes numeric facts only. Original filing text, artwork and tables remain with their rights holders. No endorsement is implied.

## Berkeley

[R Core Team, UCBAdmissions](https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/UCBAdmissions.html) describes the six largest graduate departments in 1973. Counts checked against [Rdatasets, UCBAdmissions.csv](https://raw.githubusercontent.com/vincentarelbundock/Rdatasets/master/csv/datasets/UCBAdmissions.csv). Historical context comes from [Bickel, Hammel and O’Connell, Science 187, 398–404 (1975)](https://doi.org/10.1126/science.187.4175.398).

Male and Female reproduce the source categories. Within each department, applicants equal admits plus rejections. The original totals are 1,198/2,691 and 557/1,835. Weighting each group’s rates by the pooled applicant counts (933, 585, 918, 792, 584, 714) divided by 4,526 produces 38.73% and 43.00%. The adjusted difference depends on this reference distribution. The direction varies by department, and the figures cannot determine individual treatment or explain selection.

The [mirror’s license note](https://vincentarelbundock.github.io/Rdatasets/#license) identifies GPL terms for its code and no definitive separate license for the numeric data. This project uses factual aggregate counts and original calculations only. It does not redistribute R code, documentation or the mirror file. The project license grants no additional rights over upstream works.

## Development tools

The static build contains only the project’s own code, typography from the reader’s system, original vector graphics and the facts above. Development dependencies remain separate and retain their own notices. TypeScript and Playwright Core use Apache-2.0, and axe-core uses MPL-2.0. The [lockfile](../package-lock.json) records the versions and integrity hashes.
