from pathlib import Path
p=Path('work/time-pact-realtime')
html=(p/'dist/index.html').read_text(encoding='utf-8')
for tag,name,wrapper in [('<link rel="stylesheet" href="style.css">','style.css','style'),('<script src="engine.js"></script>','engine.js','script'),('<script src="combat-fx.js"></script>','combat-fx.js','script'),('<script src="app.js"></script>','app.js','script')]:
    html=html.replace(tag,'<'+wrapper+'>'+(p/'dist'/name).read_text(encoding='utf-8')+'</'+wrapper+'>')
for name in ['时契实时版.html','时契原卡实装版.html','时契决斗版.html']:
    Path('outputs',name).write_text(html,encoding='utf-8')
for name in ['实时版说明与对比方法.md','时契原卡实装说明.md']:
    Path('outputs',name).write_text((p/'README.md').read_text(encoding='utf-8'),encoding='utf-8')
Path('work/realtime-inline-check.js').write_text((p/'dist/engine.js').read_text(encoding='utf-8')+'\n'+(p/'dist/app.js').read_text(encoding='utf-8'),encoding='utf-8')
