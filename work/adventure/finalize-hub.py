from pathlib import Path
import zipfile
p=Path('work/adventure/test-ui.cjs');s=p.read_text(encoding='utf-8-sig').replace('document:doc,window:{},localStorage:','document:doc,window:{},parent:{},localStorage:').replace("includes('同化这六张')","includes('同化这组牌')");p.write_text(s,encoding='utf-8')
p=Path('work/adventure/adventure.js');s=p.read_text(encoding='utf-8').replace('\nif(parent.hubCampaignReady)parent.hubCampaignReady(window);\n','\n').replace("render();if(run.phase==='battle')begin();","if(parent.hubCampaignReady)parent.hubCampaignReady(window);render();if(run.phase==='battle')begin();");p.write_text(s,encoding='utf-8')
with zipfile.ZipFile('outputs/行走异度-PvE冒险-源码.zip','w',zipfile.ZIP_DEFLATED) as z:
 for folder in ['work/adventure','work/time-pact-bilingual','work/time-pact-simple-turnbased/dist','work/time-pact-simple-turnbased-en/dist']:
  for f in Path(folder).iterdir():
   if f.is_file() and f.suffix in ['.js','.cjs','.html','.css','.md','.png','.py']:z.write(f,f.as_posix())
