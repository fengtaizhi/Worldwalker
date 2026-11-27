from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
out=Path('outputs')
with ZipFile(out/'行走异度-玩家版-20261025-横屏改版.zip','w',ZIP_DEFLATED,compresslevel=6) as z:
 for name in ['行走异度-玩家版.html','玩家版说明.txt']:z.write(out/name,name)
with ZipFile(out/'行走异度-玩家版-20261025-横屏改版.zip') as z: assert z.testzip() is None
print('Packaged player edition', (out/'行走异度-玩家版-20261025-横屏改版.zip').stat().st_size)
