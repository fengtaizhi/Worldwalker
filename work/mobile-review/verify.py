from pathlib import Path
import zipfile,subprocess,json,hashlib
p=Path('work/worldwalker-android');apk=Path('outputs/Worldwalker-Android-0.1.3-mobile.apk')
with zipfile.ZipFile(apk) as z:
 assert z.testzip() is None
 bridge=b'<script>'+(p/'native/android-host.js').read_bytes()+b'</script>'
 assert z.read('assets/web/index.html').replace(bridge,b'',1)==Path('outputs/行走异度-手机玩家版-0.1.3.html').read_bytes()
r=subprocess.run(['work/android-tools/java/jdk-17.0.20.1+1/bin/java.exe','-jar','work/android-tools/sdk/build-tools/35.0.1/lib/apksigner.jar','verify',str(apk)],capture_output=True);assert r.returncode==0
assert 'return false;' in (p/'native/GodotApp.java').read_text()
assert hashlib.sha256(Path('outputs/行走异度-玩家版.html').read_bytes()).hexdigest()=='ef0d99212a53e082c6ecdc70d5f60849bf49cc06764b45005c106cfab04b9692'
d=json.loads((p/'source-version.json').read_text());d.update(version='0.1.3-mobile',source='outputs/行走异度-手机玩家版-0.1.3.html',sha256=hashlib.sha256((p/'native/player.html').read_bytes()).hexdigest(),change='Mobile only: offline privacy policy and explicit AI art label; PiP fix retained');(p/'source-version.json').write_text(json.dumps(d,indent=2),encoding='utf-8')
print('PASS APK CRC/signature/mobile payload equality; desktop unchanged; PiP patch retained')
Path('work/mobile-review/STATUS.txt').write_text('0.1.3 mobile APK and H5 ZIP complete. Tests: 844x390 and 740x360 touch simulation; English default, Chinese label, offline policy dialog, tutorial. APK CRC/signature/payload passed. Desktop unchanged. Policy hosting STILL UNRESOLVED for review network: original active/public HTTP200 locally. User requested files/instructions, no hosting account. Materials ZIP and guide delivered. No platform resubmission or device test performed.',encoding='utf-8')
