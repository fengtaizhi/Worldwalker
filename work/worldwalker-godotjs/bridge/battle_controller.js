// Battle controller: a DOM-free port of the web battle page's interaction logic
// (reference/ui-battle-ui.js, ui-player-card-lead.js, mobile-battle*.js).
// Function names and messages follow the page so behaviour and wording stay identical.
// view() returns everything the page's render() would draw, as plain data for GDScript.
'use strict';

class BattleController {
  constructor(B, lang, effectNames, steps) {
    this.B = B; this.lang = lang; this.effectNames = effectNames; this.steps = steps; this.session = null;
    this.game = null; this.planning = null; this.planningError = '';
    this.side = 0; this.selected = null; this.previewKey = 'imp'; this.previewId = null; this.inspected = null;
    this.noticeText = ''; this.orderKey = ''; this.orderDraft = [];
    this.inspecting = false; this.previousTap = null; this.reported = false;
  }

  // ---------- Setup (battle-bridge.js startAdventureBattle) ----------
  start(spec) {
    const { Game, CampaignEnemies, WorldwalkerRelics, WorldwalkerBattleAchievements } = this.B;
    this.planning = null;
    let g = CampaignEnemies.setup(Game, spec);
    g.setSelectedOpening(spec.deckMax || 60, [spec.deck.length, spec.enemyDeck.length]);
    WorldwalkerBattleAchievements.attach(g, true);
    WorldwalkerRelics.attach(g, spec.relics || []);
    if (spec.relicOpeningDraw) { g.draw(0); g.relicLog('leyLantern'); }
    g.campaignId = spec.id || null;
    this.game = g; this.side = 0; this.reported = false;
    this.resetPlanUI();
    this.toggleTacticalPause();
  }

  // ---------- Page helpers ----------
  notice(s) {
    if (this.planningError) { s = this.planningError; this.planningError = ''; }
    this.noticeText = this.planning && /已安排|已发动/.test(s) ? '已加入预操作，恢复时才会实际执行、支付代价。' : s;
  }
  resetPlanUI() { this.planningError = ''; this.selected = null; this.inspected = null; }
  issue(method, ...args) {
    if (this.planning) {
      const ok = this.planning.add(method, args);
      if (!ok) this.planningError = method === 'play' ? '无法预部署：检查回合归属、格位是否占用、唯一核心限制，以及目标或铭文代价。' : '无法预安排：目标、次数或时机不满足条件；暂停不会推进部署和冷却。';
      this.game = this.planning.preview;
      return ok;
    }
    return this.game[method](...args);
  }
  syncRoundPause() {
    const g = this.game;
    if (this.planning || g.ended || g.c.aiVsAi || !g.roundPausePending || g.orderRequest || g.triggerRequest) return;
    g.roundPausePending = null;
    this.planning = new this.B.TacticalPlan(g, this.side); this.game = this.planning.preview; this.resetPlanUI();
    this.notice('第 ' + this.game.turn + ' 回合开始：自动战术暂停。安排可用效果后，点击执行计划并继续。');
  }
  toggleTacticalPause() {
    const g = this.game;
    if (g.ended || g.orderRequest || g.triggerRequest) return;
    if (this.planning) {
      const result = this.planning.commit();
      if (!result.ok) { this.notice(result.error); return; }
      this.game = result.game; this.planning = null; this.resetPlanUI();
      this.notice('已恢复：' + result.count + '项预操作在同一游戏时刻依次执行，部署计时同时开始。');
    } else if (g.c.aiVsAi) g.running = !g.running;
    else if (g.running) {
      this.planning = new this.B.TacticalPlan(g, this.side); this.game = this.planning.preview; this.resetPlanUI();
      this.notice('战术暂停：拖牌预部署，也可安排攻击或效果。双方计时与AI全部冻结。');
    } else if (g.turn === 1 && g.now === 0 && !g.openingPlanShown) {
      g.openingPlanShown = true;
      this.planning = new this.B.TacticalPlan(g, this.side); this.game = this.planning.preview; this.resetPlanUI();
      this.notice(this.game.active === this.side ? '首回合自动战术暂停：先安排起手，确认计划后开始计时。' : '首回合自动战术暂停：本局对手先手，可先查看起手；恢复后由对手行动。');
    } else g.running = true;
  }
  targetRefs() {
    const s = this.selected, g = this.game;
    if (!s || this.side !== g.active) return [];
    return s.type === 'card' ? g.targets(this.side, s.key) : g.attackTargets(this.side);
  }

  // el: {hand:id} | {owner,unit:id} | {owner,slot} | {owner,hero:true}
  select(el) {
    const g = this.game, side = this.side;
    if (g.c.aiVsAi) return false;
    if (el.hand !== undefined) {
      const h = g.p[side].hand.find(x => x.id === el.hand);
      if (!h) return false;
      if (side !== g.active) { this.previewKey = h.key; this.previewId = h.id; this.selected = null; this.notice('现在不是你的回合：可查看卡牌、发动持盾卫士①或处理触发效果，不能部署。'); return true; }
      this.previewKey = h.key; this.previewId = h.id; this.selected = { type: 'card', id: h.id, key: h.key };
      const d = g.c.cards[h.key];
      this.notice(h.key === 'recall' ? '在左侧手牌效果区选择回收目标和铭文代价，再部署。' : !d.target ? '选择己方空格部署「' + d.name + '」' : '选择高亮目标施放「' + d.name + '」：' + d.text);
      return true;
    }
    if (el.unit !== undefined && el.owner === side) {
      const u = g.get({ owner: side, id: el.unit });
      if (u) {
        this.previewKey = u.key; this.previewId = u.id; this.inspected = u.id;
        if (g.turn === 1 || side !== g.active || u.state !== 'ready' || u.kind !== 'unit' || u.charges < 1 || g.events.some(e => e.source.id === u.id)) {
          this.selected = null;
          this.notice(g.turn === 1 && u.kind === 'unit' ? '整局第一回合怪物不能攻击，仍可在效果台发动合法效果。' : '在效果操作台查看并发动这张牌的效果。');
          return true;
        }
        this.selected = { type: 'attack', id: u.id };
        this.notice('选择敌方怪物攻击。对方没有已登场怪物时，可拖到敌方半场直攻。');
        return true;
      }
    }
    return false;
  }
  action(el) {
    const g = this.game, side = this.side, s = this.selected;
    if (g.c.aiVsAi || !s) return false;
    if (side !== g.active) { this.selected = null; this.notice('回合已切换，请等待你的行动回合。'); return false; }
    const o = el.owner, id = el.hero ? 'hero' : el.unit, target = { owner: o, id };
    let ok = false;
    if (s.type === 'card') {
      const d = g.c.cards[s.key];
      if (!d.target && el.slot !== undefined && o === side) ok = this.issue('play', side, s.id, null, el.slot);
      else if (d.target) ok = this.issue('play', side, s.id, target);
    } else ok = this.issue('attack', side, s.id, target);
    const now = this.game;
    if (ok) { this.notice('已安排。观察倒计时，继续规划下一张牌。'); this.selected = null; }
    else this.notice(s.type === 'attack' && now.attackLockTurn === now.turn ? '持盾卫士效果生效：本回合双方不能发动新的攻击宣言。' :
      s.type === 'attack' && target.id === 'hero' && now.p[o]?.board.some(now.isDeployedMonster) ? '对方场上有怪物，必须先处理已登场怪物。' :
      !now.running && !this.planning ? '请先开始 / 继续对局。' : '操作未生效：检查目标、己方空格或攻击次数。');
    return ok;
  }

  // ---------- Input entry points (called from GDScript) ----------
  tap(el) {
    if (this.session) { if (el.unit !== undefined) this.pickerChoose(el.unit); return; }
    // Arena click handler, plus the mobile "tap again for details" rule.
    if (this.selected && el.hand === undefined && this.action(el)) { this.previousTap = null; return; }
    const id = el.hand ?? el.unit;
    if (id !== undefined) { this.inspecting = this.previousTap === id; this.previousTap = id; }
    else { this.inspecting = false; this.previousTap = null; }
    if (!this.select(el) && el.unit !== undefined) {
      const u = this.game.get({ owner: el.owner, id: el.unit });
      if (u) { this.previewKey = u.key; this.previewId = u.id; }
    }
  }
  dragStart(el) { return this.select(el); }
  // Mirrors dragDropTarget(): an attack dropped anywhere on the enemy half hits the hero unless a deployed monster is under it.
  drop(el, enemyHalf) {
    const g = this.game, enemy = 1 - this.side;
    if (this.selected?.type === 'attack' && enemyHalf && !(el && el.unit !== undefined && el.owner === enemy && g.isDeployedMonster(g.get({ owner: enemy, id: el.unit }))))
      el = { owner: enemy, hero: true };
    if (el) this.action(el); else this.notice('未落在目标上，可点击目标继续，或按 Esc 取消。');
  }
  cancelSelection() { this.selected = null; this.notice('已取消选择。选择手牌部署，或选择场上怪物攻击。'); }
  closeInspector() { this.inspecting = false; }
  endTurn() {
    if (this.game.c.aiVsAi) return;
    if (this.game.requestEndTurn(this.side)) { this.selected = null; this.notice('回合结束，已结算部署超时除外。'); }
    else this.notice('只能在自己的回合结束回合，并需等待攻击和已发动效果结算。');
  }
  planUndo() { if (!this.planning) return; this.game = this.planning.undo(); this.resetPlanUI(); this.notice('已撤销最后一项预操作。'); }
  planClear() { if (!this.planning) return; this.game = this.planning.clear(); this.resetPlanUI(); this.notice('计划已清空，仍处于战术暂停。'); }
  orderMove(i, up) {
    const j = i + (up ? -1 : 1);
    if (j < 0 || j >= this.orderDraft.length) return;
    [this.orderDraft[i], this.orderDraft[j]] = [this.orderDraft[j], this.orderDraft[i]];
  }
  orderDefault() { if (this.game.orderRequest) this.orderDraft = [...this.game.orderRequest.ids]; }
  orderConfirm() {
    const r = this.game.orderRequest;
    if (!r) return;
    if (this.game.confirmEffectOrder(r.owner, this.orderDraft)) { this.orderKey = ''; this.notice('发动顺序已确认，按后发动先结算处理。'); }
    else this.notice('效果队列已变化，请重新确认。');
  }
  // selections: [{id,value}] for checked rows.
  triggerConfirm(selections) {
    const r = this.game.triggerRequest;
    if (!r) return '';
    return this.game.confirmTriggers(r.owner, selections) ? '' : '所选效果不能同时发动（例如同名一回合一次），请调整勾选或目标。';
  }
  // values: {id: value} for every row; only required rows are submitted.
  triggerSkip(values) {
    const r = this.game.triggerRequest;
    if (r) this.game.confirmTriggers(r.owner, r.ids.filter(id => this.game.choices.find(c => c.id === id)?.data?.required).map(id => ({ id, value: values[id] })));
  }
  choose(id, value) { this.notice(this.issue('choose', this.side, id, value) ? '触发效果已发动。' : '选择已过期或目标失效。'); }
  skip(id) { this.issue('skip', this.side, id); }
  inspect(id) { this.inspected = id; const u = this.game.sourceOnField(id); if (u) { this.previewKey = u.key; this.previewId = u.id; } }
  useAbility(source, n, target) { this.notice(this.issue('useAbility', this.side, source, n, target) ? '效果已发动；代价立即支付，效果进入响应队列。' : '条件已变化，发动失败。'); }
  handAbility(id) {
    const ok = this.issue('handAbility', this.side, id);
    this.notice(ok ? '已发动，代价已支付。' : '条件不满足：检查回合、空格、目标及代价。');
    if (ok) this.selected = null;
  }

  // ---------- Visual picker (reference/ui-visual-picker.js) ----------
  // Field targets glow and are tapped on the board; other candidates appear in a card tray.
  // All steps submit together; cancelling pays no cost.
  t(zh, en) { return this.lang === 'en' ? en : zh; }
  lookup(id) { const g = this.game; return g.locate(+id) || (() => { const u = g.exiled.find(u => u.id === +id); return u ? { u, zone: 'exiled' } : null; })(); }
  part(o, key) { return o[key] === undefined ? 'none' : String(o[key]); }
  pickerSpec(c, u, n) {
    const g = this.game, S = this.steps;
    if (!c && !u) return null;
    const options = S.symmetric(c ? g.choiceOptions(c) : g.abilityTargets(u, n)), code = c?.code || u.key + n, valueKey = c ? 'value' : 'id';
    let fields = S.stages(code, options);
    if (c?.data?.selectedDraft) {
      const d = c.data, k = (d.picks?.length || 0) + 1;
      const prompt = { emptyinvitation1: ['选送墓怪物（最多两只）', 'Choose up to two monsters to mill'], finalverse1: ['选献祭怪物（最多两只）', 'Choose up to two monsters to sacrifice'],
        reverseseating1: ['选从除外区部署的怪物', 'Choose a banished monster to deploy'], fullsortie1: ['选加急部署的怪物', 'Choose a monster to deploy in 3s'],
        rallyhorn1: ['选从牌组部署的雪线怪物', 'Choose a Snowline monster from the deck'],
        keepbreath1: d.hostId ? ['选洗回的除外卡（最多五张）', 'Choose up to five banished cards to shuffle back'] : ['选回手的烬契怪物', 'Choose an Emberpact monster to return'],
        thresholdkeeper1: d.costId ? ['选择要保护的烬契怪兽', 'Choose the Emberpact monster to protect'] : ['选除外的烬契魔法', 'Choose an Emberpact spell to banish'],
        lastchair1: d.slot === undefined ? ['选择要封存的空格', 'Choose an empty slot to seal'] : ['选要回手的敌怪', 'Choose an enemy monster to return'],
        deckindex1: ['选择要洗进牌组的手牌', 'Choose a hand card to shuffle into the deck'], fate1: ['公开指定下一次补牌', 'Reveal the card for your next scheduled draw'] }[code] || ['选择卡牌', 'Choose a card'];
      fields = [['value', prompt[0] + (d.picks?.length ? ' · ' + k : ''), prompt[1] + (d.picks?.length ? ' · ' + k : '')]];
    }
    if (!fields.length) fields = [[valueKey, this.t('选择目标或效果', 'Choose a target or effect'), this.t('选择目标或效果', 'Choose a target or effect')]];
    return { cId: c?.id, options, code, valueKey, fields, title: g.c.cards[c?.key || u.key].short };
  }
  pickerAvailable(task, draft, step) {
    return task.multi ? task.options.filter(o => !draft.includes(String(o.id))) : this.steps.candidates(task.options, task.fields, draft, step);
  }
  pickerBegin(tasks, done) {
    if (this.session) this.pickerEnd();
    this.session = { game: this.game, running: this.game.running, tasks, index: 0, draft: [], done, history: [] };
    this.game.running = false; this.selected = null; this.inspecting = false;
  }
  pickerEnd() {
    const s = this.session; this.session = null;
    if (s && this.game === s.game) this.game.running = s.running;
    return s;
  }
  pickerCancel() { this.pickerEnd(); }
  pickerBack() {
    const s = this.session; if (!s) return;
    if (s.draft.length) s.draft.pop();
    else if (s.index) { s.index--; s.draft = s.history[s.index].draft.slice(0, -1); s.history.length = s.index; }
  }
  pickerChoose(value) {
    const s = this.session; if (!s) return;
    value = String(value);
    const task = s.tasks[s.index], step = s.draft.length, key = task.fields[step][0];
    if (!this.pickerAvailable(task, s.draft, step).some(o => this.part(o, key) === value)) return;
    s.draft.push(value);
    const loc = this.lookup(value); if (loc) { this.previewKey = loc.u.key; this.previewId = loc.u.id; }
    if (s.draft.length < task.fields.length) {
      const nextKey = task.fields[s.draft.length][0], next = this.pickerAvailable(task, s.draft, s.draft.length);
      if (next.length && next.every(o => o[nextKey] === undefined)) this.pickerChoose('none');
      return;
    }
    const result = task.multi ? { ids: s.draft.map(Number) } : this.steps.resolve(task.options, task.fields, s.draft);
    if (!result) { this.pickerCancel(); return; }
    s.history[s.index] = { draft: [...s.draft], result }; s.index++; s.draft = [];
    if (s.index < s.tasks.length) return;
    const results = s.history.map(x => x.result);
    this.pickerEnd();
    this.pickerDone(s.tasks, s.done, results);
  }
  pickerDone(tasks, done, results) {
    const side = this.side, g = this.game;
    if (done.kind === 'ability') this.notice(this.issue('useAbility', side, done.source, done.n, +results[0][tasks[0].valueKey]) ? this.t('效果已发动。', 'Effect activated.') : this.t('目标已失效，请重试。', 'Target is no longer valid.'));
    else if (done.kind === 'choice') this.notice(this.issue('choose', side, done.id, +results[0][tasks[0].valueKey]) ? this.t('效果已发动。', 'Effect activated.') : this.t('目标已失效，请重试。', 'Target is no longer valid.'));
    else if (done.kind === 'trigger') { if (!g.confirmTriggers(done.owner, results.map((o, i) => ({ id: tasks[i].cId, value: o.value })))) this.notice(this.t('选择不满足发动条件，请重选。', 'These effects cannot activate together. Please choose again.')); }
    else if (done.kind === 'recall') { const o = results[0], costIds = [o.cost1, ...(o.cost2 === undefined ? [] : [o.cost2])]; this.notice(this.issue('play', side, done.id, { id: o.targetId, zone: o.zone, costIds }) ? this.t('已支付代价并部署。', 'Cost paid and card deployed.') : this.t('条件已变化。', 'Conditions have changed.')); }
    else if (done.kind === 'recycle') this.notice(this.issue('graveAbility', side, done.id, 2, results[0].ids) ? this.t('效果已发动。', 'Effect activated.') : this.t('条件已变化。', 'Conditions have changed.'));
  }
  // Entry points replacing the page's dropdown buttons.
  abilityPick(source, n) {
    const u = this.game.sourceOnField(source); if (!u) return;
    const task = this.pickerSpec(null, u, n);
    if (task?.options.length) this.pickerBegin([task], { kind: 'ability', source, n });
    else this.useAbility(source, n, undefined);
  }
  choicePick(id) {
    const c = this.game.choices.find(c => c.id === id); if (!c) return;
    const task = this.pickerSpec(c);
    if (task?.options.length) this.pickerBegin([task], { kind: 'choice', id });
  }
  triggerPick(checkedIds, skip) {
    const g = this.game, r = g.triggerRequest; if (!r) return '';
    const ids = r.ids.filter(id => skip ? g.choices.find(c => c.id === id)?.data?.required : checkedIds.includes(id) || g.choices.find(c => c.id === id)?.data?.required);
    const tasks = ids.map(id => this.pickerSpec(g.choices.find(c => c.id === id))).filter(x => x?.options.length);
    if (!tasks.length) { if (skip) this.triggerSkip({}); else return this.triggerConfirm([]); return ''; }
    this.pickerBegin(tasks, { kind: 'trigger', owner: r.owner });
    return '';
  }
  recallPick(id) {
    const g = this.game, side = this.side, targets = g.recallOptions(side), marks = g.p[side].hand.filter(u => ['ember', 'echo'].includes(u.key));
    const options = targets.flatMap(target => marks.flatMap(a => target.zone === 'grave' ? [{ targetId: target.id, cost1: a.id, zone: target.zone, cost2: undefined }] :
      marks.filter(b => b.id !== a.id).map(b => ({ targetId: target.id, cost1: a.id, cost2: b.id, zone: target.zone }))));
    if (!options.length) return;
    const fields = [['targetId', '选择回收的怪物', 'Choose a monster to recover'], ['cost1', '选择送墓的铭文', 'Choose an Inscription to pay'], ['cost2', '除外回收：选择第二张铭文（墓地回收无需支付）', 'Banished recovery: second Inscription (none for graveyard)']];
    this.pickerBegin([{ options, fields, code: 'recall', title: g.c.cards.recall.short }], { kind: 'recall', id });
  }
  recyclePick(id) {
    const g = this.game;
    this.pickerBegin([{ title: g.c.cards.reignite.short, code: 'recycle', options: g.reigniteOptions(this.side, id), multi: true,
      fields: Array.from({ length: 5 }, () => ['id', '选择回到牌组的卡牌', 'Choose a card to return to the deck']) }], { kind: 'recycle', id });
  }
  pickerView() {
    const s = this.session, g = this.game;
    if (!s) return null;
    const noCard = new Set(['bloodkindlevanguard2', 'imp3', 'demon2', 'scribe2', 'arbiter2', 'veteran3', 'understudy1', 'tomorrow1', 'contract2', 'monument1']);
    const names = { board: this.t('场上', 'Field'), hand: this.t('手牌', 'Hand'), deck: this.t('牌组', 'Deck'), grave: this.t('墓地', 'Graveyard'), exiled: this.t('除外区', 'Banished') };
    const task = s.tasks[s.index], step = s.draft.length, field = task.fields[step][0], opts = this.pickerAvailable(task, s.draft, step);
    const values = [...new Set(opts.map(o => this.part(o, field)))];
    const cards = values.map(v => { const o = opts.find(o => this.part(o, field) === v), loc = !noCard.has(task.code) && v !== 'none' ? this.lookup(v) : null; return { v, o, loc }; });
    const fieldCards = cards.filter(x => x.loc?.zone === 'board'), off = cards.filter(x => x.loc?.zone !== 'board');
    const zones = [...new Set(off.map(x => x.loc?.zone || 'effect'))];
    const card = (u, value, zone) => { const d = g.c.cards[u.key]; return { value: String(value), key: u.key, name: d.short, kind: d.kind, faction: d.faction || '', stats: d.deploy + 's　' + (d.kind === 'unit' ? '⚔ ' + d.atk + '　♥ ' + d.hp : '✦'), zone: names[zone], text: d.text }; };
    return {
      header: this.t('效果选择 · 时间冻结', 'EFFECT SELECTION · PAUSED') + '　' + (step + 1) + ' / ' + task.fields.length,
      title: task.title + ' · ' + (this.lang === 'en' ? task.fields[step][2] : task.fields[step][1]),
      hint: fieldCards.length ? this.t('点击战场上发光的卡牌。', 'Click a highlighted card on the battlefield.') : this.t('点击一张卡牌继续；滚轮或拖动可浏览。', 'Click a card to continue; scroll or drag to browse.'),
      fieldOnly: !off.length, eligible: fieldCards.map(x => +x.v), picked: s.draft.map(Number),
      backDisabled: !step && !s.index, footer: this.t('选齐后统一提交；取消不扣代价', 'All choices submit together; cancel pays no cost'),
      tabs: zones.map(z => ({ zone: z, label: names[z] || this.t('效果选项', 'Options'),
        items: off.filter(x => (x.loc?.zone || 'effect') === z).map(x => x.loc ? card(x.loc.u, x.v, x.loc.zone) : { value: x.v, label: x.v === 'none' ? this.t('不选第二个目标', 'No second target') : String(x.o.label || x.v) }) }))
    };
  }

  // ---------- Combat feedback (reference/ui-combat-fx.js consumes these receipts) ----------
  fxView() {
    const g = this.planning ? this.planning.live : this.game;
    return {
      running: g.running, ended: g.ended, win: g.ended && g.p[0].hp > 0 && (g.p[1].hp <= 0 || g.p[0].hp > g.p[1].hp),
      prompt: !!(g.triggerRequest || g.orderRequest),
      hits: (g.combatHits || []).slice(-12).map(h => ({ id: String(h.id), source: h.source, target: h.target, damage: h.damage, counter: h.counterDamage || 0 })),
      events: g.events.map(e => ({ id: String(e.id), source: e.source, target: e.target, left: e.at - g.now })),
      seq: g.feedbackSeq || 0,
      feedback: (g.feedbackEvents || []).slice(-24).map(e => ({ id: e.id, type: e.type, power: e.power || 0, target: e.target || null, battle: !!e.battle }))
    };
  }

  // ---------- Run relics (battle-relic-ui.js + relic-expansion-battle-ui.js) ----------
  relicName(key) { const d = this.B.WorldwalkerRelics.DATA[key]; return d ? d[this.lang === 'en' ? 'en' : 'name'] : key; }
  relicAvailable() {
    const g = this.game;
    return this.side === 0 && !g.triggerRequest && !g.orderRequest ? this.B.WorldwalkerRelicExpansion.ACTIVE.filter(id => (g.relicOptions?.(id) || []).length) : [];
  }
  relicOpen() {
    this.relicResume = this.game.running; this.game.running = false;
    this.relicDialog = { mode: 'list' };
  }
  relicClose() {
    const g = this.game;
    this.relicDialog = null;
    if (this.relicResume && !g.ended && !this.planning && !g.triggerRequest && !g.orderRequest) g.running = true;
  }
  relicOptionIds(id, picks) {
    const g = this.game;
    let options = g.relicOptions(id);
    if (id === 'twinDial' && picks.length) options = options.filter(x => x !== picks[0]);
    if (id === 'lastBell' && picks[0] === 'recycle') { const used = g.exiled.find(x => x.id === picks[1]); options = g.exiled.filter(x => x.owner === 0 && x.key !== used?.key).map(x => x.id); }
    return options;
  }
  relicLabel(id) {
    const g = this.game;
    if (id === 'damage') return this.t('造成 5 点伤害', 'Deal 5 damage');
    if (id === 'recycle') return this.t('洗回两张并抽牌', 'Shuffle two cards and draw');
    const u = g.locate(id)?.u || g.exiled.find(x => x.id === id);
    if (!u) return String(id);
    const slot = g.p[0].board.indexOf(u);
    return g.c.cards[u.key].short + (slot >= 0 ? ` · ${this.t('格位', 'Slot')} ${slot + 1}` : '');
  }
  relicUse(id) { this.relicDialog = { mode: 'options', id, picks: [] }; }
  relicBack() { this.relicDialog = { mode: 'list' }; }
  relicPick(index) {
    const d = this.relicDialog; if (!d || d.mode !== 'options') return;
    const options = this.relicOptionIds(d.id, d.picks), next = [...d.picks, options[index]];
    if (next[next.length - 1] === undefined) return;
    if (d.id === 'twinDial' && next.length === 1 || d.id === 'lastBell' && next[0] === 'recycle' && next.length < 3) { this.relicDialog = { mode: 'options', id: d.id, picks: next }; return; }
    const current = this.game;
    if (!this.planning) current.running = true;
    const result = this.issue('useRelic', 0, d.id, ...next);
    if (!this.planning) current.running = false;
    if (result) this.relicClose();
    else { this.relicDialog = { mode: 'list' }; this.notice(this.t('当前目标或时机已改变。', 'That target or timing is no longer valid.')); }
  }
  // Reaction relics open the panel by themselves, once per situation (render() in the page).
  relicReactions() {
    const g = this.game;
    if (this.planning || this.relicDialog || !g.running) return;
    const reaction = this.relicAvailable().find(id => id === 'gapWhistle' || id === 'lockBox');
    if (!reaction) return;
    const signature = reaction === 'gapWhistle' ? g.events.find(e => e.owner === 1 && e.target.owner === 0 && e.target.id === 'hero')?.id : g.relicLockOffer.ids.join(',');
    if (g.relicReactionShown?.[reaction] === signature) return;
    (g.relicReactionShown ??= {})[reaction] = signature;
    this.relicOpen(); this.relicUse(reaction);
  }
  relicView() {
    const g = this.game, en = this.lang === 'en', ids = this.relicAvailable(), mark = this.side === 0 && g.relicDocket;
    const button = this.t('旅程遗物', 'Run relics') + (ids.length ? ` · ${ids.length}` : mark ? ' ◉' : '');
    const d = this.relicDialog;
    if (!d) return { button, dialog: null };
    if (d.mode === 'options') {
      const hint = d.id === 'twinDial' ? (d.picks.length ? this.t('选要加快的牌', 'Choose the card to speed up') : this.t('选要延后的牌', 'Choose the card to delay')) : this.t('选择目标或效果', 'Choose a target or effect');
      return { button, dialog: { mode: 'options', title: this.relicName(d.id), hint, options: this.relicOptionIds(d.id, d.picks).map(x => this.relicLabel(x)) } };
    }
    const D = this.B.WorldwalkerRelics.DATA;
    return { button, dialog: { mode: 'list', available: ids.map(id => ({ id, name: this.relicName(id) })),
      mark: mark ? this.t('已秘密标记', 'Privately marked') + ' · ' + g.c.cards[mark.key].short : '',
      relics: (g.relics || []).map(id => ({ icon: D[id]?.icon || '', name: this.relicName(id), text: D[id] ? (en ? D[id].english : D[id].text) : '' })),
      empty: (g.relics || []).length ? '' : this.t('当前对局没有战役遗物。', 'No campaign relics in this battle.') } };
  }

  // ---------- Test positions (used by the Godot screenshot/input tests only) ----------
  debugSetup(name) {
    if (this.planning) this.toggleTacticalPause();
    const g = this.game;
    for (const p of g.p) { p.board.fill(null); p.hand = []; }
    g.events = []; g.effects = []; g.choices = [];
    const put = (o, key, slot, extra = {}) => { const d = g.c.cards[key], u = g.card(o, key);
      Object.assign(u, { state: 'ready', atk: d.atk, hp: d.hp, maxHp: d.hp, charges: 1, rechargeAt: 999 }, extra); g.p[o].board[slot] = u; return u; };
    g.turn = 3; g.active = 0; g.turnEndsAt = g.now + 30; g.running = true; g.roundPausePending = null;
    if (name === 'fx') {
      put(0, 'veteran', 1, { atk: 6, hp: 8, maxHp: 8 }); put(0, 'sacrifice', 3);
      put(1, 'shell', 2, { hp: 9, maxHp: 9 }); put(1, 'spark', 4);
    } else if (name === 'relic') {
      g.relics = ['core', 'twinDial', 'deadlinePendulum', 'gapWhistle'];
      put(0, 'shell', 0, { state: 'deploying', readyAt: g.now + 6, charges: 0 }); put(0, 'spark', 1, { state: 'deploying', readyAt: g.now + 4, charges: 0 });
      put(1, 'shell', 2);
    } else if (name === 'picker') {
      put(1, 'shell', 1); put(1, 'siegewalker', 3); put(0, 'veteran', 2);
      put(0, 'fracture', 0, { state: 'deploying', readyAt: g.now + 0.3, charges: 0 });
    }
    this.selected = null; this.noticeText = '';
  }

  // ---------- Frame (page frame(): tick then render) ----------
  frame(dt) {
    const g = this.game;
    if (!g) return;
    g.autoRoundPause = !g.c.aiVsAi; g.interactiveOrdering = true; g.interactiveTriggers = !this.planning;
    if (this.session) { if (this.session.game !== g || g.ended) this.pickerEnd(); else g.running = false; }
    g.tick(Math.min(dt, .25));
    this.syncRoundPause();
    this.relicReactions();
  }

  // ---------- View model (page render()) ----------
  seconds(n) { return Math.max(0, n).toFixed(1) + 's'; }
  effects(t) {
    const g = this.game;
    const revealed = t.selectedFate && g.locate(t.selectedFate)?.u;
    if (revealed) return '公开补牌：' + g.c.cards[revealed.key].short;
    const bound = g.sourceOnField(t.boundId);
    if (bound) return ' · 绑定 ' + g.c.cards[bound.key].short;
    return (t.key === 'veteran' ? '战意 ' + (t.war || 0) + '/3 ' : '') + (t.shield ? '护盾 ' + t.shield : '') + (t.key === 'arbiter' ? ' 裁定加攻 ' + (t.controlBonus || 0) + '/3' : '') + (t.key === 'recorder' ? ' 刻度 ' + (t.ticks || 0) + '/4' : '');
  }
  cardLead(key, card) {
    const en = this.lang === 'en';
    const opening = { imp: ['入场获得余烬刻印', 'Gain a Quickening Inscription'], spark: ['登场对敌方角色造成1伤害', 'Deal 1 hero damage on arrival'],
      filament: ['缩短另一张牌的部署', 'Shorten another deployment'], shell: ['登场回复2生命', 'Heal 2 HP on arrival'],
      pulse: ['伤害敌方怪物或角色', 'Damage an enemy monster or hero'], mend: ['回复3生命并抽牌', 'Heal 3 HP and draw'], knot: ['登场抽一张牌', 'Draw on arrival'] };
    if (opening[key]) return opening[key][en ? 1 : 0];
    const label = this.effectNames[key + '1'] || this.effectNames[key];
    if (label) { const short = label.replace(/^①\s*/, ''); if (short !== card.short && short !== card.name) return short; }
    const firstEffect = card.text.match(/(?:^|[。.!?；;]\s*)①(?![②③])([\s\S]*)/);
    return (firstEffect?.[1] || card.text).split(/[。；②③]|\.(?:\s|$)/)[0].trim();
  }
  fullEffect(card, unit) {
    const g = this.game, side = this.side, available = new Set();
    if (unit?.owner === side && !g.ended && !g.c.aiVsAi) {
      if ((g.running || this.planning) && g.p[side].board.includes(unit)) for (const n of [1, 2, 3]) if (g.canAbility(unit, n)) available.add(n);
      for (const c of g.choices) {
        if (c.sourceId !== unit.id || c.turn !== g.turn || c.until < g.now || !g.choiceOptions(c).length) continue;
        available.add(Number(c.code.match(/[123]$/)?.[0] || 1));
      }
      if ((g.running || this.planning) && g.p[side].hand.includes(unit)) {
        if (unit.key === 'bulwark' && g.active !== side && g.canUse(unit, 1, 'name')) available.add(1);
        if (['ember', 'echo'].includes(unit.key) && g.active === side && g.canUse(unit, 2, 'name')) available.add(2);
      }
    }
    return card.text.split(/(?<=[。.!?；;])\s*(?=[①②③](?![①②③]))|\n(?=[①②③])/).map(part => ({ text: part, ready: available.has('①②③'.indexOf(part[0]) + 1) }));
  }
  view() {
    this.syncRoundPause();
    const g = this.game, side = this.side, P = this.planning, s = this.selected, sec = n => this.seconds(n);
    if (s && side !== g.active) this.selected = null;
    const refs = this.targetRefs();
    const remaining = g.finalVerdictActive ? Math.max(0, Math.ceil(300 - g.now)) : Math.floor(g.now);
    let state = g.ended ? g.result : g.running ? (g.active === side ? '● 你的行动回合' : '◌ 对方行动 · 可处理触发') : 'Ⅱ 已暂停';
    let pause = g.ended ? '本局结束' : g.running ? '战术暂停' : '开始 / 继续', pauseDisabled = g.ended;
    if (P) { state = 'Ⅱ 战术暂停 · 正在预演'; pause = '执行计划并继续'; }
    const planned = id => !!P && P.actions.some(a => a.method === 'play' && a.args[1] === id);
    const boards = g.p.map((p, o) => p.board.map((u, i) => {
      if (!u && !g.selectedSlotOpen(o, i)) return { sealed: true };
      if (!u) return { empty: true, valid: s?.type === 'card' && side === g.active && !g.c.cards[s.key].target && o === side };
      const d = g.c.cards[u.key], pending = u.state === 'deploying', e = g.events.find(e => e.source.id === u.id);
      let status = u.state === 'ready' && d.duration ? '持续剩余 ' + sec(Math.max(0, u.durationEndsAt - g.now)) : planned(u.id) ? '预部署 · 恢复后开始' :
        u.hp <= 0 && u.battleDeath ? '破坏替代确认中' : u.state === 'resolving' ? '效果结算中' :
        pending ? (g.keepsRedeployment(u) ? '留场 · 己方回合继续部署 · ' : g.risksTurnEndBanishment(u) ? '⚠ 将除外 · ' : '部署 ') + sec(u.readyAt - g.now) :
        e ? '攻击预告 ' + sec(e.at - g.now) : g.turn === 1 ? '首回合禁止攻击' : g.attackLockTurn === g.turn ? '本回合禁止宣言攻击' : u.charges ? '可攻击 ×' + u.charges : '冷却 ' + sec(u.rechargeAt - g.now);
      if (u.state === 'ready' && Number.isFinite(u.orbitAt)) status += ' · 巡轨 ' + sec(Math.max(0, u.orbitAt - g.now));
      if (u.orbitStars) status += ' · 星位 ' + u.orbitStars;
      const covered = g.coveredBy(u);
      if (covered) status += ' · 盖放 ' + sec(g.remaining(covered));
      const progress = u.state === 'ready' && d.duration ? Math.max(0, u.durationEndsAt - g.now) / d.duration : pending ? 1 - (u.readyAt - g.now) / (d.deploy * g.c.deployScale) :
        e ? 1 - (e.at - g.now) / g.c.attackWindup : u.charges ? 1 : 1 - (u.rechargeAt - g.now) / g.attackInterval(u);
      return { id: u.id, key: u.key, name: d.short, kind: u.kind, faction: d.faction || '', enemy: o !== side, selected: s?.id === u.id, planned: planned(u.id),
        valid: refs.some(r => r.owner === o && r.id === u.id), status, progress: Math.max(0, Math.min(1, progress || 0)),
        numbers: u.kind === 'unit' ? '⚔ ' + u.atk + '　♥ ' + u.hp : '✦ 法术', effects: this.effects(u), covered: !!covered };
    }));
    const heroes = g.p.map((p, o) => ({ label: p.name + '角色 · LP', hp: Math.max(0, p.hp), maxHp: p.maxHp, valid: refs.some(r => r.owner === o && r.id === 'hero'),
      small: (g.turn < (p.guardUntilTurn || 0) ? '🛡 灰盾护誓 · 伤害为0' : p.board.some(g.isDeployedMonster) ? '🛡 怪物阻挡中' : '可直接攻击') + ' / ' + p.maxHp,
      draw: `手牌 ${p.hand.length}/${g.c.handLimit} · 卡组 ${p.deck.length} · 墓地 ${p.grave.length} · 下回合 +${p.bank}s · 补牌 ${sec(p.nextDraw - g.now)}` }));
    const hand = g.p[side].hand.map(h => { const d = g.c.cards[h.key]; return { id: h.id, key: h.key, name: d.short, kind: d.kind, faction: d.faction || '', selected: s?.id === h.id,
      time: sec(d.deploy * g.c.deployScale), stats: d.kind === 'unit' ? '⚔ ' + d.atk + '　♥ ' + d.hp : '✦ 术式', lead: this.cardLead(h.key, d) }; });
    const name = r => r.id === 'hero' ? g.p[r.owner].name + '英雄' : g.c.cards[g.get(r)?.key]?.name || '已离场';
    const telegraphs = g.events.map(e => ({ text: g.p[e.source.owner].name + ' · ' + name(e.source) + ' → ' + name(e.target), time: sec(e.at - g.now) }));
    const atRisk = g.p.flatMap(p => p.board).filter(u => g.risksTurnEndBanishment(u)).length;
    // Order and trigger windows.
    let order = null;
    const r = this.session ? null : g.orderRequest;
    if (r) {
      pauseDisabled = true; state = 'Ⅱ 选择效果发动顺序 · 时间冻结';
      const key = r.owner + ':' + r.ids.join(',');
      if (key !== this.orderKey) { this.orderKey = key; this.orderDraft = [...r.ids]; }
      const label = e => { const t = e.data.target; let target = ''; if (t) { const u = g.get(t); target = ' → ' + (u?.key ? g.c.cards[u.key].short : t.id === 'hero' ? g.p[t.owner].name + '角色' : '原目标已离场'); } return g.c.cards[e.key].short + ' ' + (this.effectNames[e.code] || e.code) + target; };
      order = { owner: g.p[r.owner].name + ' · ' + r.ids.length + '个同时点效果',
        rows: this.orderDraft.map((id, i) => { const e = g.effects.find(x => x.id === id); return { chain: '连锁 ' + (i + 1), label: label(e), source: '来源 #' + e.sourceId + ' · ' + g.c.cards[e.key].text, up: i > 0, down: i < this.orderDraft.length - 1 }; }),
        resolution: [...this.orderDraft].reverse().map(id => label(g.effects.find(x => x.id === id))).join(' → ') };
    } else this.orderKey = '';
    let trigger = null;
    const q = this.session ? null : g.triggerRequest;
    if (q) {
      pauseDisabled = true; state = 'Ⅱ 选择触发效果 · 双方时间冻结';
      trigger = { title: '触发效果 · ' + g.p[q.owner].name + '选择发动', rows: q.ids.map(id => { const c = g.choices.find(c => c.id === id);
        return { id, required: !!c.data?.required, label: '发动 ' + g.c.cards[c.key].short + ' · ' + (this.effectNames[c.code] || c.code), text: g.c.cards[c.key].text,
          options: g.choiceOptions(c).map(x => ({ value: x.value, label: String(x.label) })) }; }) };
    }
    // Inspector: card preview, effect desk, optional triggers, queue.
    const d = g.c.cards[this.previewKey] || g.c.cards.imp, pu = g.locate(this.previewId)?.u, actual = pu?.key === this.previewKey ? pu : null;
    const preview = { key: this.previewKey, name: d.name, short: d.short, kind: d.kind, faction: d.faction || '', badge: d.kind === 'unit' ? '怪' : '魔',
      stats: d.kind === 'unit' ? 'ATK ' + (actual?.atk ?? d.atk) + ' / HP ' + (actual?.hp ?? d.hp) : (d.indefinite ? '持续魔法 · 无限' : d.duration ? '持续魔法 · ' + d.duration + '秒' : '即时魔法'),
      time: sec(d.deploy * g.c.deployScale), lines: this.fullEffect(d, actual), lore: d.lore || '' };
    const field = g.p[side].board.filter(Boolean), choices = g.choices.filter(c => c.owner === side);
    if (!field.some(u => u.id === this.inspected)) this.inspected = field[0]?.id ?? null;
    const iu = field.find(u => u.id === this.inspected);
    const abilities = iu ? [1, 2, 3].filter(n => g.canAbility(iu, n)).map(n => ({ n, label: this.effectNames[iu.key + n] || '① 发动效果',
      targets: g.abilityTargets(iu, n).map(t => ({ value: t.id, label: t.label || g.c.cards[t.key].short + ' #' + t.id })) })) : [];
    const deskDisabled = (!g.running && !P && !this.session) || g.ended || g.c.aiVsAi;
    const handActions = [];
    for (const u of g.p[side].hand.filter(x => ['ember', 'echo'].includes(x.key) && g.canUse(x, 2, 'name')))
      if (!handActions.some(x => x.key === u.key)) handActions.push({ id: u.id, key: u.key, label: g.c.cards[u.key].short + '②：送墓' + (u.key === 'ember' ? '造成1点伤害' : '回复2点生命'), disabled: deskDisabled || g.active !== side });
    const shield = g.p[side].hand.find(x => x.key === 'bulwark' && g.canUse(x, 1, 'name'));
    if (shield) handActions.push({ id: shield.id, key: 'bulwark', label: '持盾卫士①：弃置，本回合双方不能宣言攻击（对方回合）', disabled: deskDisabled || g.active === side });
    const recall = g.p[side].hand.find(x => x.key === 'recall' && g.canUse(x, 1, 'name'));
    if (recall) handActions.push({ id: recall.id, key: 'recall', op: 'recall', label: g.c.cards.recall.short + ' · ' + this.t('选择回收与代价', 'Choose recovery and cost'), disabled: deskDisabled || side !== g.active });
    const rekindle = g.p[side].grave.find(u => u.key === 'reignite' && g.canUse(u, 2, 'name'));
    if (rekindle) handActions.push({ id: rekindle.id, key: 'reignite', op: 'recycle', label: this.t('余火再燃② · 选择五张除外卡', 'Rekindle ② · Select five banished cards'), disabled: deskDisabled || g.reigniteOptions(side, rekindle.id).length < 5 });
    return {
      ended: g.ended, result: g.result, campaignId: g.campaignId, hp: [g.p[0].hp, g.p[1].hp], running: g.running, planning: !!P,
      // battle-bridge: CampaignBattle.finish(id, win, hp, WorldwalkerBattleAchievements.report(game))
      report: g.ended ? this.B.WorldwalkerBattleAchievements.report(g) : null,
      clock: String(Math.floor(remaining / 60)).padStart(2, '0') + ':' + String(remaining % 60).padStart(2, '0'),
      clockSub: g.finalVerdictActive ? '终刻裁决剩余' : '本场已用 · 无时限', state, pause, pauseDisabled,
      endTurn: side === g.active ? '结束我的回合' : '等待对方回合',
      endTurnDisabled: g.c.aiVsAi || !g.running || g.ended || side !== g.active || g.events.length > 0 || g.effects.length > 0,
      turnInfo: '第 ' + g.turn + ' 回合 · ' + g.p[g.active].name + '行动' + (g.turn === 1 ? ' · 首回合禁止攻击' : '') + ' · 剩余 ' + sec(g.turnEndsAt - g.now),
      turnWarning: atRisk ? '⚠ ' + atRisk + ' 张牌按当前进度将被除外' : '回合结束会结算部署超时除外',
      roundProgress: Math.max(0, Math.min(1, (g.turnEndsAt - g.now) / g.c.turnSeconds)),
      heroes, boards, hand, handWaiting: side !== g.active, handTitle: g.p[side].name + '手牌', telegraphs, notice: this.noticeText,
      selected: s, plan: P ? { list: P.actions.map((a, i) => (i + 1) + '. ' + a.label + (a.method === 'play' && a.args[3] !== undefined ? ' → 格位 ' + (a.args[3] + 1) : '')), canUndo: P.actions.length > 0 } : null,
      order, trigger, inspecting: this.inspecting, preview,
      desk: { tabs: field.map(x => ({ id: x.id, name: g.c.cards[x.key].short, chosen: x.id === this.inspected })), source: iu?.id ?? null, sourceName: iu ? g.c.cards[iu.key].name : '', abilities, disabled: deskDisabled, handActions },
      choices: choices.map(c => ({ id: c.id, title: g.c.cards[c.key].short + ' · ' + (this.effectNames[c.code] || c.code), timer: sec(c.until - g.now),
        options: g.choiceOptions(c).map(x => ({ value: x.value, label: x.label + ' ' + (x.value > 10 ? '#' + x.value : '') })), disabled: deskDisabled })),
      picker: this.pickerView(), fx: this.fxView(), relics: this.relicView(),
      queue: g.effects.map(e => g.p[e.owner].name + ' · ' + g.c.cards[e.key].short + ' / ' + (this.effectNames[e.code] || e.code) + ' ' + sec(e.at - g.now))
    };
  }
}
module.exports = { BattleController };
