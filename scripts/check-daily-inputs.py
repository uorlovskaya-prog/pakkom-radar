"""Check WB export dates before building a daily workbook. Do not edit inputs."""
from datetime import date
from pathlib import Path
import sys
import zipfile
import openpyxl

day = date.fromisoformat(sys.argv[1])
folder = Path(sys.argv[2])
missing = []
for suffix in ('', '1'):
    files = list(folder.glob(f'*№1134294{day:%Y%m%d}{suffix}_1134294*.zip'))
    if len(files)!=1 or not zipfile.is_zipfile(files[0]):
        missing.append(f'Детализация WB {day}{suffix}')
        continue
    with zipfile.ZipFile(files[0]) as z:
        if not any(n.endswith('.xlsx') for n in z.namelist()) or z.testzip():
            missing.append(files[0].name)
brands = set()
ad_dates = set()
for file in folder.iterdir():
    if file.suffix.lower() != '.xlsx' or not file.name.startswith(('report_', 'История-затрат')):
        continue
    book = openpyxl.load_workbook(file,read_only=True,data_only=True)
    for sheet in book:
        sheet.reset_dimensions()
        rows = iter(sheet.values)
        header = next(rows, ())
        if 'Дата списания' in header and 'Сумма' in header:
            for row in rows:
                if isinstance(row[header.index('Сумма')], (int,float)):
                    ad_dates.add(str(row[header.index('Дата списания')])[:10])
        if 'Заказано, шт.' in header and 'День' in header and 'Бренд' in header:
            for row in rows:
                if str(row[header.index('День')])[:10]==day.isoformat() and isinstance(row[header.index('Заказано, шт.')],(int,float)):
                    brands.add(row[header.index('Бренд')])
    book.close()
missing.extend('Заказы '+b for b in sorted({'Пакком','Ti Ger'}-brands))
if day.isoformat() not in ad_dates:
    missing.append(f'История затрат за {day}. Даты в файлах {sorted(ad_dates)}')
if missing:
    raise SystemExit('СТОП до сборки. Не хватает данных. '+', '.join(missing))
print('Даты источников найдены. Проверь полноту строк, ставки и распределение до расчёта.')
