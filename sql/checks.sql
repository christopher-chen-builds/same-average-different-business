-- Run in the SQLite shell, from the repository root.
.bail on
.read sql/model.sql
.import --csv --skip 1 data/facts.csv fact
.headers on
.mode column
SELECT * FROM totals;
SELECT * FROM effects WHERE case_id IN ('apple','amazon');
SELECT *, abs(change_bp-mix_bp-within_bp) < 1e-8 AS balanced FROM reconciliation;
WITH pooled AS (
  SELECT segment, sum(denominator)/sum(sum(denominator)) OVER () AS share
  FROM fact WHERE case_id='berkeley' GROUP BY segment
)
SELECT period, sum(share*r) AS pooled_rate
FROM lines JOIN pooled USING(segment) WHERE case_id='berkeley' GROUP BY period;
