import openpyxl,json
from pathlib import Path
w=openpyxl.load_workbook('outputs/card-catalog-20261023/行走异度-卡牌图鉴编辑表.xlsx');old=json.loads(Path('work/catalog-20261023-original.json').read_text(encoding='utf-8'));bad=[]
for c in old:
 if c['address']=='A3':continue
 a=w[c['sheet']][c['address']].value;b=c['value']
 if (a if a is not None else '') != (b if b is not None else ''):bad.append((c['address'],b,a))
s=w['卡牌编辑'];assert not bad,bad;assert s.max_row==73;assert s.tables['CardCatalogue'].ref=='A7:O73',s.tables['CardCatalogue'].ref
assert len({s.cell(r,1).value for r in range(50,74)})==24
assert all(isinstance(s.cell(r,5).value,(int,float)) for r in range(50,74))
print('PASS catalogue: all original cells preserved except summary; 24 new unique cards; numeric stats; native table expanded')
