import sqlite3
import unittest
from scripts.build import load, CHECKS


class Database(unittest.TestCase):
    def test_reconciliation(self):
        cases, db = load()
        self.assertEqual(len(cases), 5)
        self.assertEqual(db.execute("select count(*) from fact").fetchone()[0], 30)
        for key, (_, expected) in CHECKS.items():
            for period, pair in enumerate(expected):
                rows = cases[key][period]
                self.assertEqual(tuple(sum(r[k] for r in rows) for k in ("n", "d")), pair)

    def test_invalid_facts(self):
        _, db = load()
        for d in (None, 0, -1, "missing"):
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute("insert into fact values ('test',0,'a',1,?)", (d,))
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute("insert into fact select * from fact limit 1")
