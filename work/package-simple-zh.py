from pathlib import Path
import base64,shutil,zipfile
d=Path('work/time-pact-simple-turnbased/dist')
# Update only the Chinese simplified turn-based outputs, including its existing aliases.
html=(d/'index.html').read_text(encoding='utf-8')
for tag,file,wrapper in [('<link rel="stylesheet" href="style.css">','style.css','style')]+[(f'<script src="{f}"></script>',f,'script') for f in ['engine.js','combat-fx.js','tutorial.js','app.js']]:
 html=html.replace(tag,f'<{wrapper}>'+(d/file).read_text(encoding='utf-8')+f'</{wrapper}>')
html=html.replace("url('factions.png')","url('data:image/png;base64,"+base64.b64encode((d/'factions.png').read_bytes()).decode()+"')")
for name in ['行走异度-简化响应回合版','时契PvE战术暂停版','时契交替回合版']:
 (Path('outputs')/(name+'.html')).write_text(html,encoding='utf-8')
with zipfile.ZipFile('outputs/行走异度-简化响应回合版源码.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in d.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(d.parent).as_posix())
 if (d.parent/'README.md').exists():z.write(d.parent/'README.md','README.md')
shutil.copy2('outputs/行走异度-简化响应回合版源码.zip','outputs/时契交替回合版源码.zip')
