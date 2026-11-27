from PIL import Image
from pathlib import Path
s=Path(r'C:/Users/30639/.codex/generated_images/01a11742-065b-71e2-8714-b8d40d85af20/exec-059612d9-5b52-4585-9ae5-7027893832af.png')
p=Path('outputs/wordwalker-宣传图-1920x1080.jpg')
im=Image.open(s).convert('RGB').resize((1920,1080),Image.Resampling.LANCZOS)
im.save(p,quality=94,optimize=True)
assert p.stat().st_size<4000000
print(p.resolve(),im.size,p.stat().st_size)
