window.openCampaign = function (rules, mode = 'campaign') {
 const changed = campaignFrame.dataset.mode !== mode;
 if (changed) campaignFrame.contentWindow.pauseCampaign?.();
 campaignFrame.dataset.mode = mode;
 battleRules = rules || battleRules;
 mainFrame.hidden = true;
 campaignFrame.hidden = false;
 document.getElementById('campaignNav').hidden = false;
 const en = localStorage.getItem('worldwalker-language') === 'en';
 document.querySelector('#campaignNav span').textContent = mode === 'endless'
  ? en ? 'Endless Mode' : '无尽模式'
  : en ? 'PvE Campaign' : '断网余响 · PvE战役';
 if (changed || !campaignFrame.srcdoc) {
  campaignFrame.srcdoc = '<!-- '+mode+' -->'+CAMPAIGN_HTML;
 } else {
  const child = campaignFrame.contentWindow;
  child.campaignBattleRules = battleRules;
  child.setCampaignLanguage?.(en ? 'en' : 'zh');
  child.showCampaignMap?.();
 }
};
