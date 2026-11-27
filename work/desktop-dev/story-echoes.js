(function(root){
'use strict';
const EVENTS={
 spare:{
  name:['尚存的余响','A Lingering Echo'],
  text:['遗物旁只剩一缕快要消散的意识。它没有抵抗，只在你靠近时轻轻颤动。','A faint consciousness lingers beside the relic. It shivers as you approach.'],
  choices:[['让余响自行消散','Let the echo fade'],['同化这段余响','Assimilate the echo']]
 },
 watch:{
  name:['废弃哨所','The Abandoned Post'],
  text:['哨所里的术式还在重复最后一道命令。你可以接下它，击败前方这支巡逻队。','The ward repeats its last order. Take up its watch and defeat the patrol ahead.'],
  choices:[['接下守望','Take up the watch'],['继续赶路','Move on']]
 },
 ashes:{
  name:['仪式残页','The Ritual Remnant'],
  text:['褪色的残页上写着参加仪式的人名。你可以留下它，也可以把它当作寻常的交换物。','A faded page records the names of the ritual’s participants. Keep it, or leave it for trade.'],
  choices:[['保存这张残页','Keep the page'],['把它留给行商','Leave it for a trader']]
 },
 note:{
  name:['遗落的调查笔记','The Lost Field Notes'],
  text:['一份树影笔记记录了你的行踪，唯独没有写下你的名字。末页还留着一行空白。','The Tree Shadow notes trace your movements but leave your name blank. There is one line left.'],
  choices:[['写下一句回应','Leave a reply'],['合上笔记','Close the notes']]
 },
 lamp:{
  name:['失效节点','The Silent Node'],
  text:['最后一道封缄已经落下。你还能在失效的节点上留下一点魔力，照亮后来者的路。','The final seal has fallen. You can leave a little magic at the silent node to light the path for those who follow.'],
  choices:[['留下微光','Leave a light'],['带走余下的魔力','Carry the magic onward']]
 },
 identity:{
  name:['回声争执','A Dispute of Echoes'],
  text:['烬契、雪线和树影的术式在你身上交织。回望旅途时，你会怎样称呼自己？','Ember, Snowline and Tree Shadow patterns intertwine within you. What will you call yourself?'],
  choices:[['我是我','I am myself'],['我们一同走来','We came together']]
 }
};
function options(C,r){
 if(r.chapter===2)return [];
 const visited=r.visited.map(id=>C.node(id,r)).filter(Boolean);
 const defeated=faction=>visited.some(n=>['battle','elite','boss'].includes(n.type)&&n.faction===faction);
 const watch=r.phase==='map'?r.frontier.map(id=>C.node(id,r)).find(n=>n?.faction==='beat'&&['battle','elite'].includes(n.type)):null;
 const ready={spare:visited.some(n=>n.type==='chest'),watch:!!watch,ashes:defeated('time'),
  note:defeated('spellcontrol'),lamp:r.phase==='won',identity:['time','beat','spellcontrol'].every(defeated)};
 return Object.keys(EVENTS).filter(id=>ready[id]&&!Object.hasOwn(r.storyEchoes||{},id))
  .map(id=>({id,target:id==='watch'?watch.id:null}));
}
function choose(C,r,id,choice){
 if(choice!==0&&choice!==1)return false;
 const event=options(C,r).find(x=>x.id===id);
 if(!event)return false;
 (r.storyEchoes??={})[id]={choice,target:event.target};
 return true;
}
const api={EVENTS,options,choose};
if(typeof module!=='undefined')module.exports=api;else root.WorldwalkerStoryEchoes=api;
})(globalThis);
