import json
import math


def amount_value(value):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return 0.0
    return 0.0 if math.isnan(number) else number


def melt_json(source):
    records = json.loads(source)
    columns = list(dict.fromkeys(k for record in records for k in record))
    amounts = [c for c in columns if c.endswith("_amount")]
    dropped = {*amounts, "summons_image", "amount_due"}
    shared = [c for c in columns if c not in dropped]
    melted = [
        [*(record.get(c) for c in shared), amount, amount_value(record.get(amount))]
        for amount in amounts
        for record in records
    ]
    fields = dict.fromkeys(shared, "TEXT")
    fields.update(amount_type="TEXT", value="REAL")
    return fields, melted
