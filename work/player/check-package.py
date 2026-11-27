from pathlib import Path
from zipfile import ZipFile
import hashlib
p=Path('outputs/行走异度-玩家版.html')
with ZipFile('outputs/行走异度-玩家版-20261025-横屏改版.zip') as z:
 assert hashlib.sha256(z.read(p.name)).digest()==hashlib.sha256(p.read_bytes()).digest()
 assert z.testzip() is None
print('PASS archive matches latest parchment-menu build')
