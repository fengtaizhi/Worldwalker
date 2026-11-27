function startAdventureBattle(spec){
 planning=null;demo=null;tutorial=null;game=CampaignEnemies.setup(Game,spec);
 side=0;chosenSearch.clear();resetPlanUI();combatFX?.clear();fillSettings(game.c);toggleTacticalPause();
}
const adventureRender=render;render=function(){adventureRender();if(!game.campaignId)return;
 for(const id of ['pveMatch','aiMatch','matchupStart','matchupAI','editDeck0','editDeck1','apply','switch','matchDeck0','matchDeck1','swapDecks'])$(id).disabled=true;
 for(const id of ['openingDemo','learnToPlay'])$(id).disabled=true;
 if(game.ended&&!game.campaignReported){game.campaignReported=true;const a=game.p[0].hp,b=game.p[1].hp;parent.parent.CampaignBattle.finish(game.campaignId,a>0&&(b<=0||a>b),a);}
};

function pauseForHub(){game.running=false;render();}
