import zipfile
from pathlib import Path
from pypdf import PdfReader
out=Path('work/tapplay-report');out.mkdir(exist_ok=True)
with zipfile.ZipFile(r'C:/Users/30639/Downloads/行走异度-测试报告 (1).zip') as z:
 for n in z.namelist():
  p=out/Path(n).name;p.write_bytes(z.read(n))
  if n.endswith('.csv'):print(p.read_text(encoding='utf-8-sig'))
for p in out.glob('*.pdf'):
 for page in PdfReader(p).pages:print(page.extract_text())
