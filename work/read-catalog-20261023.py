import openpyxl,json
from pathlib import Path
p=Path('outputs/card-catalog-20261022/行走异度-卡牌图鉴编辑表.xlsx');w=openpyxl.load_workbook(p)
cells=[]
for sh in w:
 for row in sh:
  for c in row:
   cells.append({'sheet':sh.title,'address':c.coordinate,'value':c.value,'formula':c.data_type=='f'})
Path('work/catalog-20261023-original.json').write_text(json.dumps(cells,ensure_ascii=False),encoding='utf-8')
print([(s.title,s.max_row,s.max_column,list(s.tables)) for s in w]);print('source original entries',len(cells))
