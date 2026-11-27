from pathlib import Path
import zipfile,hashlib,re
src=Path('outputs/行走异度-玩家版.html')
data=src.read_bytes()
p=Path('outputs/行走异度-TapTap手机网页版-四张刻印.zip')
with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 z.writestr('worldwalker/',b'')
 z.writestr('worldwalker/index.html',data)
with zipfile.ZipFile(p) as z:
 assert z.namelist()==['worldwalker/','worldwalker/index.html']
 assert z.testzip() is None
 assert hashlib.sha256(z.read('worldwalker/index.html')).digest()==hashlib.sha256(data).digest()
assert p.stat().st_size < 300_000_000
print('ZIP:',p.resolve())
print('Bytes:',p.stat().st_size)
print('Structure, CRC and original HTML equality: PASS')
text=data.decode('utf-8')
refs=re.findall(r'(?:src|href)\s*=\s*[\"\x27]([^\"\x27]+)',text)
print('Nonembedded static references:',[r[:160] for r in refs if not r.startswith(('data:','#','javascript:','about:'))][:30])
