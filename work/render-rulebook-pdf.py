from pathlib import Path
import pypdfium2 as pdf
from PIL import Image,ImageOps,ImageDraw
p=Path('outputs/行走异度规则书.pdf'); d=pdf.PdfDocument(p);out=Path('work/rulebook-render');out.mkdir(exist_ok=True)
print('Pages:',len(d))
thumbs=[]
for i,page in enumerate(d):
 im=page.render(scale=1.5).to_pil();im.save(out/f'page-{i+1}.png');im.thumbnail((320,460));thumb=Image.new('RGB',(340,490),'#bbb');thumb.paste(im,((340-im.width)//2,20));ImageDraw.Draw(thumb).text((10,470),str(i+1),fill='black');thumbs.append(thumb)
for start in range(0,len(thumbs),6):
 sheet=Image.new('RGB',(1020,980),'white')
 for j,im in enumerate(thumbs[start:start+6]):sheet.paste(im,((j%3)*340,(j//3)*490))
 sheet.save(out/f'contact-{start//6+1}.png')
