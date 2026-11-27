import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const require=createRequire(process.execPath.replace(/[/\\]bin[/\\]node\.exe$/i,'/runtime.cjs'));
const {FileBlob,SpreadsheetFile}=require('@oai/artifact-tool');
const name='行走异度-卡牌图鉴编辑表.xlsx';
const base='outputs/card-catalog-20261023/'+name;
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(base));
const sh=wb.worksheets.getItem('卡牌编辑');
async function preview(range,file){
 const blob=await wb.render({sheetName:sh.name,range,scale:1,format:'png'});
 await fs.writeFile('work/'+file,new Uint8Array(await blob.arrayBuffer()));
}
if(process.argv.includes('--before')){
 await preview('D7:K13','catalog-20261109-before.png');
 process.exit(0);
}

const html=await fs.readFile('work/desktop-dev/pages/zh.html','utf8');
const engine=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x=>x[1].includes('const CARDS='))[1];
const ctx={module:{exports:{}}};
vm.runInNewContext(engine,ctx);
const cards=ctx.module.exports.CARDS;
const rows=sh.getRange('A8:O73').values;
const blankIds={'烬契·余火再燃':'reignite','前线指挥中心':'command'};
const updates={
 breaker:['①②同名各回合一次。③同名每场战斗一次。',
  '①入场时，可从卡组选择一张即时魔法盖在此卡下方。',
  '②下方没有魔法时，可从卡组再盖放一张即时魔法，对方回合也可发动。',
  '③登场时，使自身以外所有场上卡牌回到各自手牌。'],
 relief:['①②同名各回合一次。',
  '①倒计时结束，可令一只己方已登场雪线怪物回手，从卡组选择另一只雪线怪物在原位部署，部署减2秒，最低1秒。',
  '②己方已登场雪线怪物将被攻击破坏时，可从墓地除外此牌，使其回手代替破坏。',null],
 command:['己方场上同名限一张。部署完成后持续15秒，到期送墓。',
  '①己方卡牌每次回手，此卡剩余部署时间减少5秒。',
  '②登场后每过5秒，可从卡组选择一只雪线怪物加入手牌。',null]
};
const indexed=new Set();
for(const [i,row] of rows.entries()){
 if(!row[1])continue;
 const key=row[0]||blankIds[row[1]],card=cards[key],r=i+8;
 assert(card&&!indexed.has(key),key);
 indexed.add(key);
 if(!row[0])sh.getRange('A'+r).values=[[key]];
 const type=card.kind==='unit'?'怪物':card.duration?'持续魔法':'即时魔法';
 sh.getRange('D'+r+':G'+r).values=[[type,card.deploy,card.atk??null,card.hp??null]];
 if(updates[key]){
  sh.getRange('H'+r+':K'+r).values=[updates[key]];
  sh.getRange('A'+r+':O'+r).format.rowHeight=68;
 }
}
assert.deepEqual([...indexed].sort(),Object.keys(cards).sort());
sh.getRange('D8:D73').dataValidation={rule:{type:'list',values:['怪物','即时魔法','持续魔法']}};
sh.getRange('D7:D73').format.columnWidth=14;
sh.getRange('A3').values=[[`${indexed.size} 种卡牌 · 2026-11-09 · 与电脑网页开发版核对`]];
sh.getRange('A5').values=[['即时魔法部署结束后按效果结算并送墓，持续魔法部署完成后留场至持续时间结束。盖放魔法独立计时，不占场位，跨回合照常结算。']];
wb.recalculate();
console.log((await wb.inspect({kind:'region',sheetId:sh.name,range:'A7:G13',maxChars:1100})).ndjson);
console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#NUM!',options:{useRegex:true,maxResults:20},maxChars:600})).ndjson);
const changed=rows.flatMap((row,i)=>updates[row[0]||blankIds[row[1]]]?i+8:[]);
await preview('D'+Math.min(...changed)+':K'+Math.max(...changed),'catalog-20261109-snowline.png');
await preview('A50:G57','catalog-20261109-new-cards.png');
const out='outputs/card-catalog-20261109';
await fs.mkdir(out,{recursive:true});
await (await SpreadsheetFile.exportXlsx(wb)).save(out+'/'+name);
console.log('Complete catalogue: '+indexed.size+' unique card IDs');
