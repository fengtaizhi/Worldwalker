from pathlib import Path
import json,zipfile
r=Path.cwd();d=r/'work/mobile-review';d.mkdir(exist_ok=True)
policy=(r/'work/privacy-policy/site/dist/index.html').read_text(encoding='utf-8').replace('Android 0.1.1','Android 0.1.x')
js='''(()=>{
 const button=document.createElement('button');button.id='privacyPolicy';button.type='button';button.textContent='隐私政策 / Privacy Policy';document.querySelector('#settings footer').prepend(button);
 const dialog=document.createElement('dialog');dialog.id='privacyDialog';dialog.style.cssText='width:min(850px,94vw);height:85vh;max-height:90vh;padding:10px;background:#eee4cb;color:#29251c;border:2px solid #88714a;box-sizing:border-box';
 const close=document.createElement('button');close.id='privacyClose';close.textContent='关闭 / Close';close.style.cssText='min-height:40px;float:right;margin-bottom:6px';
 const frame=document.createElement('iframe');frame.title='隐私政策 / Privacy Policy';frame.style.cssText='width:100%;height:calc(100% - 48px);border:0;background:white';frame.setAttribute('sandbox','allow-same-origin');frame.srcdoc=POLICY;
 dialog.append(close,frame);document.body.append(dialog);button.onclick=()=>dialog.showModal();close.onclick=()=>dialog.close();
 const oldLabels=labels;labels=function(){oldLabels();document.getElementById('artNotice').textContent=prefs.language==='en'?'AI-generated content · Images for reference only':'AI 合成内容｜图片由 AI 生成，仅供参考';};labels();
 document.getElementById('artNotice').style.cssText+=';font-size:clamp(11px,1.7vw,16px);background:rgba(245,234,207,.94);color:#33291d;padding:5px 9px;max-width:85vw;';
})();'''.replace('POLICY',json.dumps(policy,ensure_ascii=True).replace('<','\\u003c'))
(d/'review-ui.js').write_text(js,encoding='utf-8')
source=(r/'outputs/行走异度-玩家版.html').read_bytes();before,after=source.rsplit(b'</body>',1);page=before+b'<script>'+js.encode()+b'</script></body>'+after
(r/'outputs/行走异度-手机玩家版-0.1.3.html').write_bytes(page)
(r/'work/worldwalker-android/native/player.html').write_bytes(page)
f=r/'work/worldwalker-android/native/android-host.js';s=f.read_text();s=s.replace('back(){if(settings.open)',"back(){const p=document.getElementById('privacyDialog');if(p?.open){p.close();return;}if(settings.open)");f.write_text(s)
f=r/'work/worldwalker-android/export_presets.cfg';s=f.read_text().replace('version/code=3','version/code=4').replace('0.1.2-mobile','0.1.3-mobile');f.write_text(s)
with zipfile.ZipFile(r/'outputs/行走异度-TapTap手机网页版-0.1.3.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:z.writestr('worldwalker/index.html',page)
(r/'outputs/行走异度-隐私政策-手机新版.html').write_text(policy,encoding='utf-8')
print('Mobile-only page and ZIP ready; desktop source unchanged')
