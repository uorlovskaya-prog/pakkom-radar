"""Validate an owner's private register against the proposed payload, then seal it."""
import argparse
import base64
import gzip
import hashlib
import json
import math
import os
import re
import tempfile
from pathlib import Path

FIELDS = (
    "ordersQty", "ordersNetRub", "buyoutsQty", "salesQty", "returnsQty", "ads",
    "reportBuyoutsQty", "revenue", "wbRealized", "payout", "cost", "packing",
    "vat", "profit", "prelimCost", "prelimPacking", "logistics", "penalties",
)
ACTUAL = ("unitCost", "unitPack", "cost", "packing", "vat", "profit")


def finite(value):
    return type(value) in (int, float) and math.isfinite(value)


def validate(period, register):
    if period.get("audience") != "owner" or period.get("schema") != "pakkom-financial-period-v1":
        raise ValueError("Expected a private financial period")
    lookup = {}
    for r in register:
        key = (r["date"], str(r["nmId"]))
        if key in lookup:
            raise ValueError(f"Duplicate register row {key}")
        if r["salesQty"] or r["returnsQty"] or r["buyoutsQty"]:
            if not all(finite(r.get(field)) for field in ACTUAL):
                raise ValueError(f"Missing purchase or packing rate for a sold or returned SKU {key}")
            for rate, total in [("unitCost", "cost"), ("unitPack", "packing")]:
                if not math.isclose(r[rate] * r["buyoutsQty"], r[total], abs_tol=0.005):
                    raise ValueError(f"Unit cost does not reconcile for {key}")
        lookup[key] = r
    for date, entries, controls in period["days"]:
        totals = [0.0] * len(FIELDS)
        missing = set()
        if not entries or len(controls) != len(FIELDS):
            raise ValueError(f"Incomplete controls for {date}")
        for index, *values in entries:
            key = (date, str(period["catalog"][index][1]))
            row = lookup.pop(key)
            if len(values) != len(FIELDS):
                raise ValueError(f"Incomplete payload row {key}")
            for i, (field, value) in enumerate(zip(FIELDS, values)):
                if field != "reportBuyoutsQty":
                    original = row[field]
                    if original != value and not (finite(original) and finite(value) and abs(original-value) < 0.000001):
                        raise ValueError(f"Register mismatch for {key} {field}")
                if value is None and field in ("prelimCost", "prelimPacking"):
                    missing.add(i)
                elif finite(value):
                    totals[i] += value
                else:
                    raise ValueError(f"Unconfirmed actual value for {key} {field}")
        for i, value in enumerate(controls):
            if (i in missing and value is not None) or (i not in missing and (not finite(value) or abs(value-totals[i]) > .011)):
                raise ValueError(f"Daily total mismatch on {date} {FIELDS[i]}")
    if lookup:
        raise ValueError("Some register rows are absent from the proposed period")


def b64(data):
    return base64.b64encode(data).decode("ascii")


def main():
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM

    ap = argparse.ArgumentParser(description=__doc__)
    for name in ("account-page", "register", "period", "output"):
        ap.add_argument("--" + name, type=Path, required=True)
    args = ap.parse_args()
    raw = args.period.read_bytes()
    period = json.loads(raw)
    validate(period, json.loads(args.register.read_bytes()))
    marker = r'<script id="pakkom-sealed-release" type="application/json">(.+?)</script>'
    account = json.loads(re.search(marker, args.account_page.read_text(), re.S)[1])["account"]
    public = serialization.load_der_public_key(base64.b64decode(account["publicKey"]))
    key, iv = os.urandom(32), os.urandom(12)
    aes = AESGCM(key)
    aad = b"pakkom-management-dashboard-v1"
    compressed = gzip.compress(raw, mtime=0)
    cipher = aes.encrypt(iv, compressed, aad)
    if aes.decrypt(iv, cipher, aad) != compressed:
        raise ValueError("Cipher roundtrip failed")
    wrap = padding.OAEP(mgf=padding.MGF1(algorithm=hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
    payload = {"iv": b64(iv), "wrappedKey": b64(public.encrypt(key, wrap)), "ciphertext": b64(cipher),
               "sha256": hashlib.sha256(raw).hexdigest()}
    output = {"through": period["through"], "payload": payload}
    with tempfile.NamedTemporaryFile(dir=args.output.parent, mode="w", delete=False) as temp:
        json.dump(output, temp, separators=(",", ":"))
        temp.write("\n")
    os.replace(temp.name, args.output)


if __name__ == "__main__":
    main()
