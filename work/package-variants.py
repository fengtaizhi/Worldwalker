from pathlib import Path
import base64, shutil, zipfile

variants = [
    ('time-pact-turnbased', '行走异度-完整连锁回合版', []),
    ('time-pact-current-realtime', '行走异度-完整连锁即时版', []),
    ('time-pact-simple-turnbased', '行走异度-简化响应回合版', ['时契PvE战术暂停版', '时契交替回合版']),
    ('time-pact-simple-realtime', '行走异度-简化响应即时版', ['行走异度-即时对比版']),
]
for folder, name, aliases in variants:
    root = Path('work') / folder
    dist = root / 'dist'
    html = (dist / 'index.html').read_text(encoding='utf-8')
    for tag, file, wrapper in [('<link rel="stylesheet" href="style.css">', 'style.css', 'style'), ('<script src="engine.js"></script>', 'engine.js', 'script'), ('<script src="combat-fx.js"></script>', 'combat-fx.js', 'script'), ('<script src="app.js"></script>', 'app.js', 'script')]:
        html = html.replace(tag, '<'+wrapper+'>'+(dist / file).read_text(encoding='utf-8')+'</'+wrapper+'>')
    html = html.replace("url('factions.png')", "url('data:image/png;base64,"+base64.b64encode((dist / 'factions.png').read_bytes()).decode()+"')")
    assert ('chainFreeOffers' in html) == ('simple' not in folder)
    assert 'guardUntilTurn' in html and 'aiReliefScore' in html
    out = Path('outputs') / (name+'.html')
    out.write_text(html, encoding='utf-8')
    for alias in aliases:
        shutil.copy2(out, Path('outputs') / (alias+'.html'))
    archive = Path('outputs') / (name+'源码.zip')
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in dist.rglob('*'):
            if p.is_file():
                z.write(p, p.relative_to(root).as_posix())
        for filename in ['README.md', 'test.cjs', 'ui-smoke.cjs']:
            if (root / filename).exists():
                z.write(root / filename, filename)
    if folder == 'time-pact-simple-turnbased':
        shutil.copy2(archive, 'outputs/时契交替回合版源码.zip')
    if folder == 'time-pact-simple-realtime':
        shutil.copy2(archive, 'outputs/行走异度-即时对比版源码.zip')
    print('PASS packaged', folder)
