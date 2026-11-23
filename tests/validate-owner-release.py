import runpy

module = runpy.run_path("scripts/seal-owner-period.py")
validate = module["validate"]
fields = module["FIELDS"]
row = {k: 0 for k in fields}
row.update(date="synthetic", nmId="12345", salesQty=1, buyoutsQty=1, unitCost=15, unitPack=2, cost=15, packing=2)
values = [row[k] for k in fields]
period = dict(audience="owner", schema="pakkom-financial-period-v1", catalog=[["Test", "12345"]], days=[["synthetic", [[0, *values]], values]])
validate(period, [row])
for missing in ("unitCost", "unitPack", "profit"):
    try:
        validate(period, [{**row, missing: None}])
    except ValueError:
        pass
    else:
        raise AssertionError(f"Publication accepted missing {missing}")
