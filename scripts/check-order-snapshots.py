"""Run before release: python scripts/check-order-snapshots.py rendered-data.json report*.XLSX"""
from collections import Counter, defaultdict
from decimal import Decimal
import json
from pathlib import Path
import sys
import re
import openpyxl

def cents(x):
    return int(round(Decimal(str(x or 0)) * 100))

def read_reports(files):
    versions = defaultdict(list)
    for path in files:
        stamp = tuple(map(int, re.search(r'report_(\d+)_(\d+)_(\d+)', path.name).groups()))
        book = openpyxl.load_workbook(path, read_only=True, data_only=True)
        sheet = book.active
        sheet.reset_dimensions()
        rows = iter(sheet.values)
        if 'Заказано' not in str(next(rows)[6]):
            raise ValueError(path)
        days = defaultdict(list)
        for brand, _, date, sku, _, _, qty, value, *_ in rows:
            if brand not in ('Пакком','Ti Ger'):
                continue
            if brand == 'Ti Ger' and not (str(sku).lower().startswith('домашний костюм') or str(sku)=='1'):
                continue
            days[str(date)[:10],brand].append((sku,qty or 0,cents(value)))
        book.close()
        for key, items in days.items():
            versions[key].append((stamp,len(items),path.name,items))
    return versions

def verify(data, versions):
    actual = defaultdict(Counter)
    for r in data['daily']:
        brand = 'Ti Ger' if r.get('category') == 'Пижамы' or str(r.get('nmId')) in {'2095532418',*map(str,range(2245311243,2245311248))} else 'Пакком'
        if r['ordersQty'] or r.get('ordersNetRub'):
            actual[r['iso'],brand][r['ordersQty'], cents(r['ordersNetRub'])] += 1
    errors = 0
    for key, snapshots in sorted(versions.items()):
        latest = max(snapshots)
        candidates = [s for s in snapshots if s[:2]==latest[:2]]
        if any(sorted(s[3])!=sorted(latest[3]) for s in candidates):
            print(key,'Conflicting versions, resolve manually')
            errors += 1
            continue
        required = Counter((q,n) for _,q,n in latest[3] if q or n)
        if actual[key] != required:
            print(key,latest[2],'review WB vs rendered rows',required-actual[key],actual[key]-required)
            errors += 1
    if errors or not versions:
        raise SystemExit('Reconcile discrepancies by seller SKU and nmID before release')
    print('Matched order quantity and kopeck pairs for',len(versions),'day/brand snapshots. Check identities and coverage separately.')

if __name__ == '__main__':
    verify(json.loads(Path(sys.argv[1]).read_text()),read_reports(map(Path,sys.argv[2:])))
