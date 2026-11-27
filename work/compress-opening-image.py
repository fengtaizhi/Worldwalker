from PIL import Image
from pathlib import Path
src=Path('C:/Users/30639/Documents/Tencent Files/3063900835/nt_qq/nt_data/Pic/2026-10/Ori/7b8ffe34aeea65dce2f91525dc479d96.png')
im=Image.open(src).convert('RGB')
out=Path('outputs/行走异度-开局图-5MB以下.jpg')
for quality in [95,92,90,85,80,75,65]:
 im.save(out,'JPEG',quality=quality,optimize=True,subsampling=0)
 if out.stat().st_size<5000000:break
assert out.stat().st_size<5000000
with Image.open(out) as check:check.load();assert check.size==im.size
print({'path':str(out.resolve()),'bytes':out.stat().st_size,'size':im.size,'quality':quality})
