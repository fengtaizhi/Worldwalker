const rows=JSON.parse(require('fs').readFileSync('camp-last.json','utf8')).filter(r=>r.log);
const agg={};const add=(k,w)=>{agg[k]??=[0,0];agg[k][1]++;agg[k][0]+=w;};
for(const r of rows)for(const [type,hp,w,deck] of r.log){
 add('type:'+type,w); add('hp:'+(hp>=30?'30+':hp>=22?'22-29':hp>=15?'15-21':hp>=8?'8-14':'<8'),w);
 add('deck:'+(deck<=30?'30':deck<=39?'31-39':deck<=49?'40-49':'50-60'),w);}
for(const k of Object.keys(agg).sort())console.log(k.padEnd(14),agg[k][0]+'/'+agg[k][1],(agg[k][0]/agg[k][1]*100).toFixed(1)+'%');