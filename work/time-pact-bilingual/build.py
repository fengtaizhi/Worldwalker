from pathlib import Path
import json,base64,shutil,zipfile
root=Path('work/time-pact-bilingual');pages={}
for lang,folder in [('zh','time-pact-simple-turnbased'),('en','time-pact-simple-turnbased-en')]:
 d=Path('work')/folder/'dist';html=(d/'index.html').read_text(encoding='utf-8')
 label='界面语言 / Language' if lang=='zh' else 'Language / 界面语言'
 note='切换立即生效，保留对局与预操作，无需重开。' if lang=='zh' else 'Switch instantly without restarting your match or losing your plan.'
 control=f'<div class="language-setting"><label for="languageSelect">{label}</label><select id="languageSelect"><option value="zh">简体中文</option><option value="en">English</option></select><small>{note}</small></div>'
 html=html.replace('<div class="settingsContent">','<div class="settingsContent">'+control,1)
 for file,tag,wrapper in [('style.css','<link rel="stylesheet" href="style.css">','style')]+[(f,f'<script src="{f}"></script>','script') for f in ['engine.js','combat-fx.js','tutorial.js','app.js','card-ux.js','visual-picker.js']]:
  text=(d/file).read_text(encoding='utf-8')
  if file=='app.js':
   configkey='timepact-turnbased-snowline-v2-config' if lang=='zh' else 'timepact-simple-turnbased-en-config'
   deckkey='timepact-deck-library' if lang=='zh' else 'timepact-en-deck-library'
   text=text.replace(configkey,'worldwalker-bilingual-config').replace(deckkey,'worldwalker-bilingual-decks')
   text=text.replace("localStorage.getItem('worldwalker-bilingual-config')","(localStorage.getItem('worldwalker-bilingual-config')||localStorage.getItem('"+configkey+"'))",1)
   text=text.replace("localStorage.getItem('worldwalker-bilingual-decks')","(localStorage.getItem('worldwalker-bilingual-decks')||localStorage.getItem('"+deckkey+"'))",1)
  html=html.replace(tag,'<'+wrapper+'>'+text+'</'+wrapper+'>')
 for asset in ['factions.png','weave-art-v1.png','neutral-art-v1.png']:
  html=html.replace("url('"+asset+"')","url('data:image/png;base64,"+base64.b64encode((d/asset).read_bytes()).decode()+"')")
 texts={'you':'我方','opponent':'对手','switched':'已切换为中文，对局与预操作保持不变。','failed':'语言切换失败：','actions':{'play':'部署','attack':'攻击','useAbility':'场上效果','handAbility':'手牌效果','graveAbility':'墓地效果','choose':'触发选择','skip':'放弃触发'}} if lang=='zh' else {'you':'You','opponent':'Opponent','switched':'Language changed to English. Your match and plan are preserved.','failed':'Language switch failed: ','actions':{'play':'Deployment','attack':'Attack','useAbility':'Field effect','handAbility':'Hand effect','graveAbility':'Graveyard effect','choose':'Trigger choice','skip':'Decline trigger'}}
 bridge='const APP_LANGUAGE='+json.dumps(lang)+';const LOCALE_TEXT='+json.dumps(texts,ensure_ascii=False)+';\n'+(root/'locale-bridge.js').read_text(encoding='utf-8')
 html=html.replace('</body>','<style>.language-setting{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:14px;margin-bottom:18px;border:1px solid #bba57b;border-radius:8px}.language-setting small{flex-basis:100%;color:#b9c6c4}</style><script>'+bridge+'</script></body>')
 pages[lang]=html
 (root/(lang+'.html')).write_text(html,encoding='utf-8')
shell='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>行走异度 · Worldwalker</title><style>html,body{margin:0;width:100%;height:100%;background:#080e1d}iframe{display:block;border:0;width:100%;height:100dvh}</style></head><body><iframe id="gameFrame" title="Worldwalker card game" allow="autoplay"></iframe><script>const LOCALIZED_PAGES='+json.dumps(pages,ensure_ascii=False).replace('<','\\u003c')+';\n'+(root/'shell.js').read_text(encoding='utf-8')+'</script></body></html>'
out=Path('outputs/行走异度-简化回合版-中英双语.html');out.parent.mkdir(parents=True,exist_ok=True);out.write_text(shell,encoding='utf-8')
for name in ['行走异度-简化响应回合版.html','时契PvE战术暂停版.html','时契交替回合版.html','Worldwalker-Simplified-Turn-Based-EN.html']:shutil.copy2(out,Path('outputs')/name)
(root/'README.md').write_text('''# Worldwalker / 行走异度 — bilingual simplified turn-based edition

Open the single HTML file offline. Settings → Language switches between English and Simplified Chinese, remembering your choice when browser storage is available. The active match, tactical plan, tutorial, card statistics and pending choices survive the switch. Settings edits are preserved without applying them or restarting the match. Custom deck names and historical log entries remain as originally written.

The language views share saved settings and decks. The shell embeds both localized views, art and scripts; it does not fetch anything from the network. build.py builds from the maintained Chinese and English source folders. locale-bridge.js restores the same object graph using the destination runtime prototypes. This is the simplified-response turn-based edition only.
''',encoding='utf-8')
with zipfile.ZipFile('outputs/行走异度-简化回合版-中英双语源码.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in root.glob('*'):
  if p.is_file():z.write(p,p.as_posix())
 for folder in ['time-pact-simple-turnbased','time-pact-simple-turnbased-en']:
  for p in (Path('work')/folder/'dist').glob('*'):
   if p.is_file():z.write(p,p.as_posix())
print(out.resolve())
