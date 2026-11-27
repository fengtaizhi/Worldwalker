from pathlib import Path
p=Path('work/adventure/adventure.js');s=p.read_text(encoding='utf-8')
s=s.replace("draft=null,toastTimer;","draft=null,toastTimer,mapLanding=true;")
s=s.replace("const inBattle=run.phase==='battle';","const inBattle=run.phase==='battle'&&!mapLanding;")
s=s.replace("const n=C.node(run.phase==='map'?", "if(run.phase==='battle'){const n=C.node(run.current);$('story').innerHTML=`<span class=\"chapter\">当前地点</span><h2>${n.name}</h2><p>${n.story}</p><button class=\"primary\" data-action=\"resumeBattle\">继续此处战斗</button>`;return;}\nconst n=C.node(run.phase==='map'?")
s=s.replace("function begin(){const n=", "function begin(){mapLanding=false;if($('battleFrame').srcdoc){render();return;}const n=")
s=s.replace("function action(a){", "function action(a){if(a==='resumeBattle'){begin();return;}")
s=s.replace("if(run.phase==='battle')begin();else render();toast('旅程已载入。');", "$('battleFrame').srcdoc='';window.showCampaignMap();toast('旅程已载入。');")
s=s.replace("if(parent.hubCampaignReady)parent.hubCampaignReady(window);render();if(run.phase==='battle')begin();",'')
s=s.replace("if(run.phase==='battle')throw Error('请先完成当前战斗，再应用到本局。');",'')
s+='''
window.showCampaignMap=function(){window.pauseCampaign();mapLanding=true;$('modal').close();try{window.applyCampaignSettings(loadCampaignSettings());}catch(e){toast(e.message);}render();};
if(parent.hubCampaignReady)parent.hubCampaignReady(window);window.showCampaignMap();
'''
p.write_text(s,encoding='utf-8')
p=Path('work/adventure/hub.js');s=p.read_text(encoding='utf-8')
s=s.replace('保存后用于新旅程；“应用到当前旅程”立即调整卡组范围和生命上限','保存后同步当前旅程及新旅程；“应用到当前旅程”还可设置当前生命')
s=s.replace("const c=CampaignConfig.normalize(raw);if(mode==='apply'){", "const c=CampaignConfig.normalize(raw);if(mode==='save'&&campaignFrame.srcdoc)campaignFrame.contentWindow.applyCampaignSettings(c);if(mode==='apply'){")
s=s.replace("'已保存；新旅程生效。';}catch(e){status.textContent=e.message;}","'已保存；当前旅程已同步，未开始的战斗使用新参数。';return true;}catch(e){status.textContent=e.message;return false;}")
s=s.replace("else campaignFrame.contentWindow.campaignBattleRules=battleRules;", "else{campaignFrame.contentWindow.campaignBattleRules=battleRules;campaignFrame.contentWindow.showCampaignMap();}")
s=s.replace("panel.innerHTML=window.campaignSettingsHTML();return;", "if(campaignFrame.srcdoc)campaignFrame.contentWindow.applyCampaignSettings(CampaignConfig.defaults());panel.innerHTML=window.campaignSettingsHTML();return true;")
p.write_text(s,encoding='utf-8')
p=Path('work/adventure/build-hub.cjs');s=p.read_text(encoding='utf-8');needle="document.getElementById('enterCampaign').onclick=()=>"
s=s.replace(needle,"const applyBase=document.getElementById('apply').onclick;document.getElementById('apply').onclick=()=>{if(parent.parent.saveCampaignSettings(cp,'save')!==false)applyBase();};"+needle)
p.write_text(s,encoding='utf-8')
p=Path('work/adventure/adventure.css');s=p.read_text(encoding='utf-8')+'\n/* Monochrome parchment rendering, keeping the original art intact. */\n#map{filter:grayscale(1)}\n.map-panel{background:#c8c8c8;border-color:#898989;}\n';p.write_text(s,encoding='utf-8')
