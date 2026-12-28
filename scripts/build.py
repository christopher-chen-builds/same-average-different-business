"""Validate normalized inputs, reconcile in SQLite and emit a dependency-free site."""
import csv
import json
from pathlib import Path
import shutil
import sqlite3
import subprocess

ROOT = Path(__file__).resolve().parents[1]
# Independent control totals, in numerator/denominator order.
CHECKS = {
    "twins": (["Line 1", "Line 2"], [(30, 100), (30, 100)]),
    "renewals": (["Premium", "Basic"], [(100, 120), (74, 120)]),
    "apple": (["Products", "Services"], [(169148, 383285), (180683, 391035)]),
    "amazon": (["North America", "International", "AWS"], [(36852, 574785), (68593, 637959)]),
    "berkeley": (list("ABCDEF"), [(1198, 2691), (557, 1835)]),
}


def load(path=ROOT / "data/facts.csv"):
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    db.executescript((ROOT / "sql/model.sql").read_text())
    with path.open(newline="") as file:
        rows = csv.reader(file)
        if next(rows) != "case_id,period,segment,numerator,denominator".split(","):
            raise ValueError("Invalid fact header")
        db.executemany("INSERT INTO fact VALUES (?,?,?,?,?)", rows)
    if {r[0] for r in db.execute("SELECT DISTINCT case_id FROM fact")} != set(CHECKS):
        raise ValueError("Unexpected case list")
    cases = {}
    for key, (names, totals) in CHECKS.items():
        cases[key] = []
        for period, expected in enumerate(totals):
            params = (key, period)
            records = db.execute("SELECT segment,numerator n,denominator d FROM fact "
                                 "WHERE case_id=? AND period=? ORDER BY rowid", params)
            lines = [dict(row) for row in records]
            if [r["segment"] for r in lines] != names:
                raise ValueError(f"{key}: missing or misplaced segment")
            for r in lines:
                if r["n"] < 0 and (key, period, r["segment"]) != ("amazon", 0, "International"):
                    raise ValueError("Unexpected loss")
                if key != "twins" and not (r["n"].is_integer() and r["d"].is_integer()):
                    raise ValueError("Expected whole counts or millions")
            actual = db.execute("SELECT n,d FROM totals WHERE case_id=? AND period=?", params).fetchone()
            if tuple(actual) != expected:
                raise ValueError(f"{key}: total does not reconcile")
            cases[key].append(lines)
    for row in db.execute("SELECT * FROM reconciliation"):
        if abs(row["change_bp"] - row["mix_bp"] - row["within_bp"]) > 1e-8:
            raise ValueError("Attribution failed")
    return cases, db


if __name__ == "__main__":
    data, _ = load()
    out = ROOT / "dist"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir()
    subprocess.run([ROOT / "node_modules/.bin/tsc"], cwd=ROOT, check=True)
    for name in ("style.css", "mark.svg"):
        shutil.copyfile(ROOT / "src" / name, out / name)
    template = (ROOT / "src/index.html").read_text()
    (out / "index.html").write_text(template.replace("{{FACTS}}", json.dumps(data)))
    print("Reconciled all ten totals and built dist/")
