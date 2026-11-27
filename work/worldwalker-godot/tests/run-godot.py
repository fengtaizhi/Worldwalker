from pathlib import Path
import os, subprocess, sys
root = Path(__file__).resolve().parents[1]
profile = root.parent / 'godot-test-profile'
profile.mkdir(exist_ok=True)
temp = profile / 'temp'
temp.mkdir(exist_ok=True)
env = dict(os.environ, APPDATA=str(profile), LOCALAPPDATA=str(profile), TEMP=str(temp), TMP=str(temp))
godot = 'C:/Users/30639/Downloads/Godot_v4.7-stable_win64.exe/Godot_v4.7-stable_win64_console.exe'
startup = subprocess.STARTUPINFO()
startup.dwFlags |= subprocess.STARTF_USESHOWWINDOW
startup.wShowWindow = 0
result = subprocess.run([godot, '--path', str(root), *sys.argv[1:]], env=env, timeout=100, startupinfo=startup)
sys.exit(result.returncode)
