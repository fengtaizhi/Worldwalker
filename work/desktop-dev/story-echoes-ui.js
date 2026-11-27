const STORY_ECHOES=WorldwalkerStoryEchoes;
const echoText=pair=>relicText(pair[0],pair[1]);
function echoMenu(){
 const options=STORY_ECHOES.options(C,run);
 show(relicText('旅途余响','Journey Echoes'),options.map(({id})=>{
  const e=STORY_ECHOES.EVENTS[id];
  return '<p><button data-echo-open="'+id+'">'+esc(echoText(e.name))+'</button></p>';
 }).join(''));
}
function echoScene(id){
 const option=STORY_ECHOES.options(C,run).find(x=>x.id===id);
 if(!option)return;
 const event=STORY_ECHOES.EVENTS[id],node=C.node(option.target,run);
 show(echoText(event.name),'<p>'+esc(echoText(event.text))+'</p>'+
  (node?'<p>'+esc(node.name)+'</p>':'')+
  event.choices.map((choice,i)=>'<p><button data-echo-choice="'+id+'" data-echo-index="'+i+'">'+esc(echoText(choice))+'</button></p>').join(''));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.id==='storyEchoesOpen')echoMenu();
 if(b.dataset.echoOpen)echoScene(b.dataset.echoOpen);
 if(b.dataset.echoChoice&&STORY_ECHOES.choose(C,run,b.dataset.echoChoice,Number(b.dataset.echoIndex))){
  $('modal').close();
  save();
  render();
 }
});
const echoRender=render;
render=function(){
 echoRender();
 const available=!(run.phase==='battle'&&!mapLanding)&&STORY_ECHOES.options(C,run).length;
 if(available){
  const b=document.createElement('button');
  b.id='storyEchoesOpen';
  b.textContent=relicText('旅途余响','Journey Echoes')+' · '+available;
  $('relicRack').append(b);
 }
};
render();
