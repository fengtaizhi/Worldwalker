from pathlib import Path
import zipfile,subprocess
folder=Path('work/release-smoke-20261023');folder.mkdir(exist_ok=True)
with zipfile.ZipFile('outputs/行走异度-PvE冒险-源码.zip') as z:z.extractall(folder)
node='C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe'
python='C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
commands=[[node,'work/adventure/install-expansion.cjs'],[python,'-X','utf8','work/time-pact-bilingual/build.py'],[node,'work/adventure/build.cjs'],[node,'work/adventure/build-hub.cjs'],[node,'work/adventure/check-release.cjs']]
for cmd in commands:
 result=subprocess.run(cmd,cwd=folder,capture_output=True,text=True,encoding='utf-8');print(result.stdout.strip());assert result.returncode==0,result.stderr
assert (folder/'outputs/行走异度-对战与战役.html').read_bytes()==Path('outputs/行走异度-对战与战役.html').read_bytes(),'source rebuild differs'
print('PASS clean source archive rebuild: byte-identical unified game and full regressions')
