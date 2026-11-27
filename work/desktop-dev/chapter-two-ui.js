const CHAPTER_TWO=WorldwalkerChapterTwo;
const chapterText=(zh,en)=>relicText(zh,en);
const chapterButton=(id,zh,en,primary=false)=>'<button '+(primary?'class="primary" ':'')+'data-chapter-choice="'+id+'">'+chapterText(zh,en)+'</button>';
const paragraph=(zh,en)=>'<p>'+esc(chapterText(zh,en))+'</p>';
const chapterOneTitle=()=>chapterText('断网余响','Echoes of the Severed Weave');
const chapterTwoTitle=()=>chapterText('封印之下','Beneath the Seal');

function chapterOneRecap(){
 const clues=run.chapterOneClues||{};
 return '<span class="chapter">CHAPTER COMPLETE</span><h2>'+chapterText('你已不再只是余响','More Than an Echo')+'</h2>'+
 paragraph('最后的阻碍沉寂下来，你终于维持住了自己的轮廓。散落的术式在体内重组，却没有告诉你，你究竟是什么。','The last obstacle falls silent, and your form finally holds. Fragments of spells reform within you, but they do not tell you what you are.')+
 (clues.ashes?paragraph('残页的记录早于失败仪式。那场仪式也许扰动了你，却未必是一切的起点。','The ritual page predates the failed rite. The rite may have disturbed you, but it may not have started everything.'):'')+
 (clues.snowline?paragraph('运输记录里列着观测器材。有人在封锁之外，还想弄清这里发生了什么。','The convoy records list observation equipment. Someone wanted to understand what happened here, even as others enforced the cordon.'):'')+
 (clues.note?paragraph('笔记里的异常位置和你走过的路线相近。记录者留下了问号。','The anomalous readings follow roughly where you travelled. The investigator left a question mark.'):'')+
 paragraph('远处传来一阵与你苏醒时相似的波动。你朝那个方向移动。','A fluctuation in the distance feels familiar from your awakening. You move towards it.');
}

function chapterScene(){
 const n=C.node(run.current,run),state=run.chapterTwo;
 const seen=id=>run.visited.includes('c2-'+id);
 let body=n.id==='c2-N06'?'':paragraph(n.story,CHAPTER_TWO.translations[n.story]);
 let buttons=chapterButton('continue','继续','Continue',true);
 switch(n.id){
 case 'c2-N01':
  if(!state.preview)body=chapterOneRecap()+body;
  break;
 case 'c2-N03':
  body+=paragraph('研究员：“他们担心你越过封锁线，我担心所有人只想尽快结束这件事。你可以拒绝靠近，但请别毁掉那些记录。”','The researcher says, “They worry that you will cross the cordon. I worry that everyone just wants this to end. You can refuse to come closer. Just leave the records intact.”');
  buttons=chapterButton('allow','允许外部观察','Allow external observation')+chapterButton('decline','保持距离','Keep your distance');
  break;
 case 'c2-N05':
  body+=seen('N03')?paragraph('研究员把两份文书并排放下。','The researcher lays the two documents side by side.'):paragraph('研究员：“我是这次调查的记录人员。先看记录。”','“I keep the records for this investigation,” says the researcher. “Start with these.”');
  body+=paragraph('“这份扣留令来自驻防指挥官，另一份保留请求来自我们。你到达之前，这里的异常就已出现。树影也在追查这里。”','“The commander ordered detention. We asked them to preserve the subject. The anomaly was recorded before you arrived. Tree Shadow is investigating too.”');
  break;
 case 'c2-N06':
  body+=paragraph('交手结束后，负伤的士兵退到路旁。你看见担架需要经过刚刚打通的山道。','When the fighting ends, the wounded soldier withdraws to the roadside. Stretcher bearers need the path you just opened.');
  buttons=chapterButton('spare','留出撤退空间','Leave room to withdraw')+chapterButton('move','继续赶路','Move on');
  break;
 case 'c2-N08':
  body+=seen('N04')?paragraph('先前拦住你的调查员回到观测处。','The investigator who stopped you earlier returns to the post.'):paragraph('来者：“我是树影的调查员。我们维护封印，也调查可能危及它的异常。”','“I am a Tree Shadow investigator. We protect the seal and look into anomalies that might threaten it.”');
  body+=paragraph('研究员：“异常在你来之前就已存在。” 调查员：“但你经过时，读数又变了。这里可能涉及封印，关联还不足以判断来源。”','The researcher points to the older records. “The anomaly was here before you.” The investigator replies, “But the readings changed as you passed. The seal may be at risk. That does not tell us the source.”');
  body+=state.assimilation?paragraph('调查员注视新取得的术式在你体内重新组合。','The investigator watches the newly acquired spells take shape within you.'):paragraph('调查员辨认出你已经能维持的术式痕迹。','The investigator recognises the traces of spells you can already sustain.');
  if(state.observation==='decline')body+=paragraph('研究员补了一句：“上一次你保持了距离。接下来的安排仍由你决定。”','The researcher adds, “You kept your distance last time. You can still decide what happens next.”');
  body+=paragraph('树影愿封存材料并护送你，研究员则提议共享副本、接受有限观察。驻防指挥官还没有同意放行。','Tree Shadow offers to seal the records and escort you out. The researcher proposes shared copies and limited observation. The commander has not agreed to let you leave.');
  break;
 case 'c2-N10':
  body+=paragraph('树影接管完整材料，换取暂缓强制处置与护送。你将暂时无法自由调阅完整材料。','Tree Shadow offers an escort and a temporary hold on forcible action. It would keep the full records, and you would have to request access.');
  body+=paragraph('你也可以让调查参与者各留一份完整副本。你仍能核对记录，同时接受外部观察，能力和行踪会被更多人记下。','You can also give each participant a complete copy. You keep access to the records and agree to external observation, so more people will know what you can do and where you go.');
  buttons=chapterButton('sealed','交由树影封存','Seal the records with Tree Shadow')+chapterButton('shared','共享副本，接受有限核验','Share copies and accept limited observation');
  break;
 }
 return '<span class="chapter">'+chapterTwoTitle()+'</span><h2>'+esc(chapterText(n.name,n.en))+'</h2>'+body+'<div class="chapter-actions">'+buttons+'</div>';
}

function chapterTwoEnding(){
 const sealed=run.chapterTwo.resolution==='sealed';
 return '<span class="chapter">CHAPTER COMPLETE</span><h2>'+chapterText('证据已有归处','The Evidence Has a Custodian')+'</h2>'+
 (sealed?paragraph('树影调查员收起完整材料，沿山侧通路带你离开。“我会封存它们，但不会替你写下无害的结论。”','The investigator takes the complete records and escorts you down the ridge road. “I will seal these records. I cannot declare you harmless.”'):
 paragraph('你把副本分别交给研究员和树影调查员，自己也留了一份。研究员依约只观察外部表现，树影见证并继续追查。','You give complete copies to the researcher and the investigator, keeping one for yourself. The researcher agrees to observe only from outside. Tree Shadow witnesses the agreement and continues its inquiry.'))+
 paragraph('封锁区渐渐退到身后，那阵波动仍偶尔传来。你知道了他们为什么追查你，却还不知道自己与这里有什么关系。','The cordon recedes behind you, but the fluctuation still returns from time to time. You know why they were pursuing you. What connects you to this place is still unclear.')+
 '<button data-action="restart">'+chapterText('开始新旅程','Start a new journey')+'</button>';
}

const chapterBaseRender=render;
render=function(){
 if(run.chapter!==2&&run.phase==='won'&&C.node(run.current,run)?.type==='boss'){
  achSystem.syncProgress(run);
  achSave();
  if(CHAPTER_TWO.start(C,run)){
   focus=run.frontier[0];
   draft=null;
   $('battleFrame').srcdoc='';
   save();
   toast(chapterText('第一章完成，已进入第二章。','Chapter One complete. Chapter Two unlocked.'));
  }
 }
 const second=run.chapter===2;
 document.body.dataset.chapter=second?'2':'1';
 $('campaignChapterTitle').textContent=second?chapterTwoTitle():chapterOneTitle();
 $('campaignChapterNumber').textContent='WORLDWALKER · CHAPTER '+(second?'II':'I');
 chapterBaseRender();
 if(run.phase==='won')$('story').innerHTML=second?chapterTwoEnding():chapterOneRecap();
 else if(second&&run.phase==='story')$('story').innerHTML=chapterScene();
 else if(!second&&run.phase==='map'&&!run.visited.length&&!run.battles)
  $('story').insertAdjacentHTML('beforeend','<p><button data-chapter-start="preview">'+chapterText('直接试玩第二章','Preview Chapter Two')+'</button></p>');
};
const chapterBasePacks=packs;
packs=function(shop=false){
 chapterBasePacks(shop);
 if(shop)return;
 const n=C.node(run.current,run);
 if(run.chapter===2&&['battle','boss'].includes(n?.type))
  $('modalBody').insertAdjacentHTML('beforeend','<p><button data-chapter-skip>'+chapterText('跳过同化奖励','Skip assimilation reward')+'</button></p>');
 else if(run.chapter!==2&&n?.faction==='beat'&&['battle','elite','boss'].includes(n.type)&&!run.chapterOneClues?.snowline)
  $('modalBody').insertAdjacentHTML('afterbegin','<p><button data-chapter-convoy>'+chapterText('查看运输记录','Read the convoy records')+'</button></p>');
};
const chapterBaseEcho=echoScene;
echoScene=function(id){
 chapterBaseEcho(id);
 if(run.chapter!==2&&['ashes','note'].includes(id)&&$('modal').open){
  const clues=run.chapterOneClues??={};
  clues[id]=true;
  $('modalBody').insertAdjacentHTML('beforeend',id==='ashes'?
   paragraph('残页边角的波动记号，早于仪式启动。','The fluctuation marked at the edge of the page predates the rite.'):
   paragraph('记录者在你走过的位置旁画了一个问号。','The investigator drew a question mark next to the path you took.'));
  save();
 }
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.dataset.chapterStart){
  if(!CHAPTER_TWO.start(C,run,true))return;
  if(run.chapterTwo.preview&&run.ach)run.ach.eligible=false;
  focus=run.frontier[0];
  draft=null;
  $('battleFrame').srcdoc='';
 }else if(b.dataset.chapterChoice){
  if(!CHAPTER_TWO.finishScene(C,run,b.dataset.chapterChoice))return;
 }else if(b.hasAttribute('data-chapter-skip')){
  if(!CHAPTER_TWO.skipAssimilation(C,run))return;
  $('modal').close();
 }else if(b.hasAttribute('data-chapter-convoy')){
  (run.chapterOneClues??={}).snowline=true;
  save();
  b.parentElement.replaceWith(document.createRange().createContextualFragment(
   paragraph('运输记录里列着观测器材。负责封锁的巡逻队只收到了驻防命令。','The convoy manifest lists observation equipment. The patrol enforcing the cordon received only its garrison orders.')
  ));
  return;
 }else return;
 save();
 render();
});
const chapterLocale=window.setCampaignLanguage;
window.setCampaignLanguage=function(lang){
 chapterLocale(lang);
 render();
};
render();
