CREATE TABLE fact (
  case_id TEXT NOT NULL,
  period INTEGER NOT NULL CHECK (period IN (0,1)),
  segment TEXT NOT NULL,
  numerator REAL NOT NULL CHECK (numerator BETWEEN -1e9 AND denominator),
  denominator REAL NOT NULL CHECK (denominator > 0 AND denominator <= 1e9),
  PRIMARY KEY(case_id, period, segment)
) STRICT;

CREATE VIEW totals AS
SELECT case_id, period, sum(numerator) AS n, sum(denominator) AS d,
       sum(numerator)/sum(denominator) AS rate
FROM fact GROUP BY case_id, period;

CREATE VIEW lines AS
SELECT f.*, numerator/denominator AS r, denominator/t.d AS w
FROM fact f JOIN totals t USING (case_id, period);

CREATE VIEW effects AS
SELECT a.case_id, a.segment, (b.w-a.w)*(a.r+b.r)*5000 AS mix_bp,
       (b.r-a.r)*(a.w+b.w)*5000 AS within_bp, a.w*b.r AS frozen
FROM lines a JOIN lines b USING (case_id,segment)
WHERE a.period=0 AND b.period=1;

CREATE VIEW reconciliation AS
SELECT e.case_id, (b.rate-a.rate)*10000 AS change_bp,
       sum(mix_bp) AS mix_bp, sum(within_bp) AS within_bp,
       sum(frozen) AS fixed_rate
FROM effects e JOIN totals a USING(case_id) JOIN totals b USING(case_id)
WHERE a.period=0 AND b.period=1 GROUP BY e.case_id;
