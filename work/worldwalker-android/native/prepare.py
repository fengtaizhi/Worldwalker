from pathlib import Path
import shutil
p=Path(__file__).resolve().parents[1];b=p/'android/build'
assert (b/'build.gradle').exists(), 'Install Android build template in Godot first'
source=(p/'native/player.html').read_bytes();host=(p/'native/android-host.js').read_bytes()
before,after=source.rsplit(b'</body>',1)
a=b/'web_assets/web';a.mkdir(parents=True,exist_ok=True)
(a/'index.html').write_bytes(before+b'<script>'+host+b'</script></body>'+after)
f=b/'build.gradle';s=f.read_text()
if "main.assets.srcDirs += ['web_assets']" not in s:s=s.replace("main.res.srcDirs += ['res']", "main.res.srcDirs += ['res']\n        main.assets.srcDirs += ['web_assets']")
f.write_text(s)
f=b/'src/main/AndroidManifest.xml';s=f.read_text()
if 'org.godotengine.plugin.v2.WorldwalkerWeb' not in s:s=s.replace('<profileable', '<meta-data android:name="org.godotengine.plugin.v2.WorldwalkerWeb" android:value="com.worldwalker.mobile.WorldwalkerWeb" />\n        <profileable')
f.write_text(s)
j=b/'src/main/java/com/worldwalker/mobile';j.mkdir(parents=True,exist_ok=True)
shutil.copy2(p/'native/WorldwalkerWeb.java',j/'WorldwalkerWeb.java')
(b/'.gdignore').touch()
print('Prepared offline web player and Godot Android plugin')

# Keep PiP disabled when rebuilding from a fresh Godot Android template.
g=b/"src/main/java/com/godot/game";g.mkdir(parents=True,exist_ok=True)
shutil.copy2(p/"native/GodotApp.java",g/"GodotApp.java")
