from pathlib import Path
import shutil,zipfile
root=Path('.');old=Path('outputs/行走异度-PvE冒险-源码.zip');backup=Path('outputs/行走异度-PvE冒险-源码-20261023扩展前.zip')
if old.exists() and not backup.exists():shutil.copy2(old,backup)
files=set()
for folder in ['work/time-pact-simple-turnbased/dist','work/time-pact-simple-turnbased-en/dist']:
 files.update(p for p in Path(folder).rglob('*') if p.is_file())
for name in ['build.py','shell.js','locale-bridge.js']:
 files.add(Path('work/time-pact-bilingual')/name)
base=Path('work/adventure')
for name in ['README.md','index.html','adventure.css','adventure.js','campaign.js','config.js','enemies.js','battle-bridge.js','hub.js','build.cjs','build-hub.cjs','chapter-one-map.png','weave-engine.js','expansion-data.cjs','expansion-engine.js','install-expansion.cjs','simulate.cjs','write-report.cjs','test.cjs','test-random.cjs','test-ui.cjs','test-config.cjs','test-expansion.cjs','test-setup.cjs','test-enemy-matrix.cjs','test-boss-holdout.cjs','check-release.cjs']:
 files.add(base/name)
for name in ['test-visual-picker-browser.cjs','test-card-ux.cjs','test-english.cjs','test-bilingual.cjs','test-neutral.cjs','bounce-attack-check.cjs']:
 files.add(Path('work')/name)
files.update(p for p in Path('outputs/balance-20261023').glob('*') if p.suffix in ['.json','.md'])
with zipfile.ZipFile(old,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in sorted(files):z.write(p,p.as_posix())
with zipfile.ZipFile(old) as z:assert z.testzip() is None
print('Packaged',len(files),'files;',old.stat().st_size,'bytes; pre-expansion archive preserved')
