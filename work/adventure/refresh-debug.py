from pathlib import Path
p=Path('work/adventure/build-hub.cjs');s=p.read_text(encoding='utf-8')
old="document.getElementById('enterCampaign').onclick=()=>"
new="const openSettingsBase=document.getElementById('openSettings').onclick;document.getElementById('openSettings').onclick=()=>{cp.innerHTML=parent.parent.campaignSettingsHTML();openSettingsBase();};document.getElementById('enterCampaign').onclick=()=>"
if 'openSettingsBase' not in s:s=s.replace(old,new)
p.write_text(s,encoding='utf-8')
