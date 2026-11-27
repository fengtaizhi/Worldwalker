from pathlib import Path
from PIL import Image, ImageOps
src=Path('outputs/行走异度-游戏宣传图-v1.png')
out=Path('outputs/行走异度-游戏宣传图-1920x1080.jpg')
with Image.open(src) as im:
 im=ImageOps.fit(im.convert('RGB'),(1920,1080),method=Image.Resampling.LANCZOS)
 for quality in (95,92,90,85,80):
  im.save(out,'JPEG',quality=quality,subsampling=0,optimize=True)
  if out.stat().st_size<4_000_000:break
assert out.stat().st_size<4_000_000
with Image.open(out) as check:
 check.load()
 assert check.size==(1920,1080)
print(f'{out.resolve()}\n1920 x 1080\n{out.stat().st_size} bytes')
