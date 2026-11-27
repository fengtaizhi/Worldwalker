from pathlib import Path
import os, shutil, subprocess, sys, zipfile
root=Path(__file__).resolve().parents[1]
workspace=root.parents[1]
out=workspace/'outputs'/'Worldwalker-Godot'
out.mkdir(parents=True,exist_ok=True)
build=subprocess.run([sys.executable,str(root/'tests/run-godot.py'),'--headless','--editor','--export-debug','Windows Desktop'],capture_output=True,text=True,encoding='utf-8',errors='replace')
assert build.returncode==0 and 'ERROR:' not in build.stdout+build.stderr,build.stdout+build.stderr
for folder in ['rules','runtime','assets']:
    for src in (root/folder).rglob('*'):
        if src.is_file() and src.suffix!='.import':
            target=out/src.relative_to(root);target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,target)
for name in ['project.godot','main.tscn','main.gd','card.gd','map.gd','README.md','THIRD_PARTY_NOTICES.txt']:
    shutil.copy2(root/name,out/name)
# A portable source preset uses Godot's locally installed templates on the recipient's PC.
preset=(root/'export_presets.cfg').read_text(encoding='utf-8')
import re
preset=re.sub(r'custom_template/(debug|release)="[^"]*"',r'custom_template/\1=""',preset)
preset=preset.replace('../../outputs/Worldwalker-Godot/Worldwalker.exe','Worldwalker.exe')
(out/'export_presets.cfg').write_text(preset,encoding='utf-8')
test_folder=out/'tests';test_folder.mkdir(exist_ok=True)
shutil.copy2(root/'tests/bridge-test.cjs',test_folder/'bridge-test.cjs')
profile=root.parent/'godot-export-test-profile';profile.mkdir(exist_ok=True)
env=dict(os.environ,APPDATA=str(profile),LOCALAPPDATA=str(profile),TEMP=str(profile),TMP=str(profile))
startup=subprocess.STARTUPINFO();startup.dwFlags|=subprocess.STARTF_USESHOWWINDOW;startup.wShowWindow=0
test=subprocess.run([str(out/'Worldwalker.exe'),'--headless','--','--smoke'],cwd=out,env=env,capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=50,startupinfo=startup)
log=test.stdout+'\n'+test.stderr
(test_folder/'export-smoke.txt').write_text(log,encoding='utf-8')
assert test.returncode==0 and 'PASS' in log and 'ERROR:' not in log,log
archive=workspace/'outputs'/'行走异度-Godot试玩版-20261023.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p in sorted(out.rglob('*')):
        if p.is_file() and '.godot' not in p.parts:
            z.write(p,'Worldwalker-Godot/'+p.relative_to(out).as_posix())
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
print(log)
print(f'Packaged {archive.name}: {archive.stat().st_size/1024/1024:.1f} MiB')
