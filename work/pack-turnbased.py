from pathlib import Path
import base64
p=Path('work/time-pact-turnbased')
html=(p/'dist/index.html').read_text(encoding='utf-8')
for tag,name,wrapper in [('<link rel="stylesheet" href="style.css">','style.css','style'),('<script src="engine.js"></script>','engine.js','script'),('<script src="combat-fx.js"></script>','combat-fx.js','script'),('<script src="app.js"></script>','app.js','script')]:
    html=html.replace(tag,'<'+wrapper+'>'+(p/'dist'/name).read_text(encoding='utf-8')+'</'+wrapper+'>')
art=p/'dist/factions.png'
if art.exists():html=html.replace("url('factions.png')","url('data:image/png;base64,"+base64.b64encode(art.read_bytes()).decode()+"')")
Path('outputs/行走异度-完整连锁回合版.html').write_text(html,encoding='utf-8')
Path('outputs/完整连锁回合版说明.md').write_text((p/'README.md').read_text(encoding='utf-8'),encoding='utf-8')
