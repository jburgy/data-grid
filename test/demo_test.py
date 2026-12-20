import importlib.util
import json
from pathlib import Path
import unittest


spec = importlib.util.spec_from_file_location(
    "demo", Path(__file__).resolve().parents[1] / "js" / "demo.py"
)
demo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(demo)


class DemoTest(unittest.TestCase):
    def test_melt_preserves_missing_values_columns_and_amount_order(self):
        fields, rows = demo.melt_json(json.dumps([
            {"county": "NY", "fine_amount": "2.50", "summons_image": "url", "amount_due": "2.50"},
            {"county": "BK", "penalty_amount": "bad", "late": "x"},
        ]))
        self.assertEqual(fields, {
            "county": "TEXT", "late": "TEXT", "amount_type": "TEXT", "value": "REAL",
        })
        self.assertEqual(rows, [
            ["NY", None, "fine_amount", 2.5],
            ["BK", "x", "fine_amount", 0.0],
            ["NY", None, "penalty_amount", 0.0],
            ["BK", "x", "penalty_amount", 0.0],
        ])

    def test_amount_coercion(self):
        for value in (None, "", "bad", "NaN"):
            with self.subTest(value=value):
                self.assertEqual(demo.amount_value(value), 0.0)
        self.assertEqual(demo.amount_value("-2.50"), -2.5)

    def test_invalid_json_is_not_silently_ignored(self):
        with self.assertRaises(json.JSONDecodeError):
            demo.melt_json("invalid")
