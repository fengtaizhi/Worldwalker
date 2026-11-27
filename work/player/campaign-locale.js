(function(){
 const dictionary=CAMPAIGN_EN, originals=new WeakMap();
 const keys=Object.keys(dictionary).filter(Boolean).sort((a,b)=>b.length-a.length);
 const pattern=new RegExp(keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
 let language=playerStorage.getItem('worldwalker-language')==='en'?'en':'zh';
 function translate(s){return language==='en'?s.replace(pattern,k=>dictionary[k]):s;}
 function update(node,key){const value=key==='text'?node.nodeValue:node.getAttribute(key);if(value===null)return;
  let record=originals.get(node);if(!record){record={};originals.set(node,record);}let entry=record[key];
  if(!entry||value!==entry.rendered)entry=record[key]={source:value,rendered:value};
  const result=translate(entry.source);entry.rendered=result;
  if(result!==value){if(key==='text')node.nodeValue=result;else node.setAttribute(key,result);}
 }
 function visit(root){if(root.nodeType===3){if(!root.parentElement?.closest('script,style'))update(root,'text');return;}if(root.nodeType!==1||root.matches('script,style,iframe'))return;for(const a of ['aria-label','title','placeholder'])if(root.hasAttribute(a))update(root,a);for(const child of root.childNodes)visit(child);}
 window.setCampaignLanguage=lang=>{language=lang==='en'?'en':'zh';document.documentElement.lang=language==='en'?'en':'zh-CN';visit(document.body);document.title=translate('行走异度 · 断网余响');};
 const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='childList')r.addedNodes.forEach(visit);else if(r.type==='characterData')visit(r.target);else update(r.target,r.attributeName);}});
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','placeholder']});
 window.setCampaignLanguage(language);
})();
