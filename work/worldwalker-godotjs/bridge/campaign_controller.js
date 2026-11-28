// Campaign controller: DOM-free port of the player web edition's campaign page (reference/campaign-ui.js).
// Function names and wording follow the page; view() returns what render(), map() and the modals draw.
'use strict';

const ICON = { trail: '·', story: '✦', routeEvent: '?', battle: '⚔', elite: '♜', boss: '✺', rest: '♨', chest: '◇', camp: '⌘', shop: '¤' };
const TYPE = { trail: '迂回小径', story: '剧情事件', routeEvent: '路边事件', battle: '遭遇战', elite: '精英战', boss: '章末首领', rest: '回复地点', chest: '宝箱', camp: '卡组调整', shop: '商店' };
const FACTIONS = { time: ['烬契', '烬', 'E'], beat: ['雪线', '雪', 'S'], spellcontrol: ['树影', '影', 'T'], arms: ['武装', '武', 'A'], warband: ['兽脉', '兽', 'B'], orbit: ['星轨', '轨', 'O'], tide: ['潮位', '潮', 'W'] };

class CampaignController {
  // R: rules/campaign module; storage: {read(): string|null, write(text)}.
  constructor(R, storage, lang = 'zh') {
    this.R = R; this.C = R.Campaign; this.CARD_DATA = R.CARD_DATA; this.storage = storage; this.lang = lang;
    this.focus = null; this.draft = null; this.modal = null; this.toastText = ''; this.toastSeq = 0; this.battle = null;
    this.achQueue = []; this.achSeq = 0; this.achCurrent = null; this.burnSelection = null;
    this.installAchievements();
    let loaded = null;
    try { loaded = this.loadRun(); this.run = this.valid(loaded); } catch { loaded = null; this.run = this.C.create(Date.now(), this.loadSettings()); }
    // achievement-ui: a run without a saved journey starts a fresh eligibility record.
    if (!loaded) this.run.ach = { eligible: JSON.stringify(this.C.settings(this.run)) === JSON.stringify(this.R.CampaignConfig.defaults()), seconds: 0, deckChecks: 0, allThirty: true };
    this.R.WorldwalkerRelics.migrate(this.run);
    this.save();
  }
  t(zh, en) { return this.lang === 'en' ? en : zh; }
  loadRun() { const text = this.storage.read(); return text ? JSON.parse(text) : null; }
  loadSettings() { return this.R.CampaignConfig.defaults(); }
  save() { try { this.storage.write(JSON.stringify(this.run)); } catch { this.toast('无法自动保存。'); } if (this.ach) this.saveAch(); }
  toast(text) { this.toastText = text; this.toastSeq++; }
  valid(r) {
    const C = this.C, R = this.R;
    if (!r || r.version !== 1 || (r.chapter === 2 && (!r.chapterTwo || !Array.isArray(r.nodes) || !r.nodes.some(n => n.id === 'c2-N10') || (r.phase === 'won' && !['sealed', 'shared'].includes(r.chapterTwo.resolution)))) ||
      r.mode === R.WorldwalkerEndless?.MODE ||
      !['map', 'battle', 'reward', 'rest', 'chest', 'camp', 'shop', 'won', 'lost', 'relic', 'story', 'routeEvent'].includes(r.phase) ||
      !Array.isArray(r.deck) || r.deck.length < C.settings(r).deckMin || r.deck.length > C.settings(r).deckMax || !Array.isArray(r.collection) || r.collection.length > 10000 ||
      ![...r.deck, ...r.collection].every(k => this.CARD_DATA[k]) || !Array.isArray(r.visited) || !Array.isArray(r.frontier) || ![...r.visited, ...r.frontier].every(id => C.node(id, r)) ||
      !Number.isFinite(r.hp) || r.hp < 0 || r.hp > r.maxHp || !Number.isFinite(r.gold) || r.gold < 0 || !Number.isFinite(r.rng)) throw Error('旅程存档无效');
    if (r.phase === 'routeEvent' && !C.routeEvents.events[C.node(r.current, r)?.routeEvent]) throw Error('旅程存档无效');
    return C.routeEvents.prepare(C.connectCampaignCamps(R.WorldwalkerChapterTwo.refreshMap(C, C.prepareCampaignRoutes(C.refreshPendingRewards(C.refreshRelicRewards(C.restrictChapterOne(r)))))));
  }

  // ---------- Helpers from the page ----------
  faction(node) { return ['battle', 'elite', 'boss'].includes(node.type) ? FACTIONS[node.faction] || null : null; }
  waypointLabel(node) {
    if (this.C.routeEvents.events[node.routeEvent]?.forced) return '险路';
    const f = this.faction(node);
    return f ? TYPE[node.type] + ' · ' + f[0] : TYPE[node.type];
  }
  focusNode() { const r = this.run; return this.C.node(r.phase === 'map' ? (r.frontier.includes(this.focus) ? this.focus : r.frontier[0]) : r.current, r); }
  cardStats(k) {
    const d = this.CARD_DATA[k], en = this.lang === 'en';
    return `${d.deploy}s · ${d.kind === 'unit' ? (en ? `ATK ${d.atk} / HP ${d.hp}` : `攻${d.atk} / 血${d.hp}`) : (d.duration ? (en ? 'Persistent spell ' : '持续魔法 ') + d.duration + 's' : (en ? 'Instant spell' : '即时魔法'))}`;
  }
  card(k) { const d = this.CARD_DATA[k]; return { key: k, name: d.short || d.name, stats: this.cardStats(k), text: d.text, kind: d.kind, faction: d.faction || '' }; }
  counts(list) { return Object.entries(list.reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {})); }
  relicCard(id) {
    const d = this.R.WorldwalkerRelics.DATA[id], en = this.lang === 'en';
    return { id, icon: d.icon, name: en ? d.en : d.name, stage: d.stageTwo ? this.t('第二章及无尽模式', 'Chapter Two and Endless') : '', text: en ? d.english : d.text };
  }
  campHint(starts) {
    const next = this.C.nextCamp(this.run, starts);
    if (!next) return { text: this.t('这条路上没有后续编组点。', 'No further deck camp on this route.'), locate: null };
    return { text: this.t(`最快再走 ${next.steps} 个地点可编组`, `Deck camp in ${next.steps} stop${next.steps === 1 ? '' : 's'} on the shortest route`), locate: next.node.id };
  }

  // ---------- Map (spreadCampaignWaypoints + drawCampaignOverview) ----------
  spreadWaypoints(nodes, seed) {
    if (!nodes.some(n => n.depth === 29) || nodes.some(n => !Number.isInteger(n.depth) || n.depth < 0 || n.depth > 29)) return nodes;
    let state = Math.imul(seed ^ (seed >>> 16), 0x9e3779b1) >>> 0;
    const draw = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x100000000; };
    const phase = draw() * 2 * Math.PI;
    const gaps = Array.from({ length: 29 }, () => 95 + draw() * 195);
    const scale = 5660 / gaps.reduce((a, b) => a + b, 0);
    const centers = [115];
    for (const gap of gaps) centers.push(centers.at(-1) + gap * scale);
    const points = nodes.map(node => {
      const d = node.depth, jitter = Math.min(gaps[d - 1] ?? gaps[0], gaps[d] ?? gaps.at(-1)) * scale * .29;
      const drift = 275 * Math.sin(d * .37 + phase) + 146 * Math.sin(d * .87 + phase * 1.7), spread = 2.3 + .4 * Math.sin(d * .58 - phase);
      return { ...node, x: Math.round(centers[d] + jitter * (draw() * 2 - 1)), y: (node.y - 750) * spread + drift + (draw() - .5) * 210 };
    });
    const low = Math.min(...points.map(n => n.y)), high = Math.max(...points.map(n => n.y)), top = 82, bottom = 1400, placed = [];
    for (const node of points) {
      const preferred = Math.round(top + (node.y - low) / (high - low) * (bottom - top)), exclusions = [];
      for (const other of placed) {
        const gap = (node.type === 'trail' ? 22 : 54) + (other.type === 'trail' ? 22 : 54), dx = node.x - other.x;
        if (Math.abs(dx) >= gap) continue;
        const dy = Math.ceil(Math.sqrt(gap * gap - dx * dx));
        exclusions.push([other.y - dy, other.y + dy]);
      }
      const choices = [preferred, top, bottom, ...exclusions.flat()].filter(y => y >= top && y <= bottom && exclusions.every(([lo, hi]) => y <= lo || y >= hi));
      node.y = choices.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred))[0] ?? preferred;
      placed.push(node);
    }
    return points;
  }
  mapView() {
    const r = this.run, C = this.C, chapter = r.chapter === 2 ? 2 : 1, en = this.lang === 'en';
    const chapterNodes = r.nodes.filter(n => (n.chapter || 1) === chapter);
    const wide = chapter === 2 ? r.chapterTwo?.longMapVersion === 1 : r.crossRoutesVersion >= 2;
    const nodes = wide ? this.spreadWaypoints(chapterNodes, r.seed ^ (chapter === 2 ? 0x30ad6b09 : 0)) : chapterNodes;
    const longMap = chapter === 2 ? r.chapterTwo?.longMapVersion === 1 : r.nodes?.some(n => n.depth === 29);
    const extent = longMap ? (wide ? [5900, 1500] : [4650, 1950]) : [1550, 650];
    const graph = new Map(nodes.map(n => [n.id, n]));
    const visited = r.visited.filter(id => graph.has(id)), reached = new Set([...visited, r.current]);
    const available = new Set(r.phase === 'map' ? r.frontier : []);
    const route = [...visited];
    if (graph.has(r.current) && !route.includes(r.current)) route.push(r.current);
    const walked = new Map(route.slice(0, -1).map((id, i) => [id, route[i + 1]]));
    const possible = new Set(), queue = [...(r.phase === 'map' || r.phase === 'relic' ? r.frontier : graph.get(r.current)?.next || [])];
    if (!['won', 'lost'].includes(r.phase)) for (const id of queue) { if (possible.has(id) || !graph.has(id)) continue; possible.add(id); queue.push(...graph.get(id).next); }
    const current = r.phase === 'map' ? (available.has(this.focus) ? this.focus : r.frontier[0]) : r.current;
    const edges = [];
    for (const from of nodes) for (const id of from.next) {
      const to = graph.get(id); if (!to) continue;
      const style = walked.get(from.id) === id ? 'passed' : available.has(id) && from.id === r.current ? 'next' : possible.has(from.id) && possible.has(id) ? 'future' : 'closed';
      edges.push({ style, from: [from.x, from.y], to: [to.x, to.y] });
    }
    const order = { closed: 0, future: 1, passed: 2, next: 3 };
    edges.sort((a, b) => order[a.style] - order[b.style]);
    const markers = [...nodes.filter(n => !available.has(n.id)), ...nodes.filter(n => available.has(n.id))].map(node => {
      const { id, x, y, type } = node, isAvailable = available.has(id), isVisited = visited.includes(id);
      const state = isAvailable ? 'available' : isVisited ? 'visited' : reached.has(id) ? 'current' : possible.has(id) ? 'future' : 'closed';
      const eventName = C.routeEvents.events[node.routeEvent]?.name;
      const label = reached.has(id) ? (eventName?.[en ? 1 : 0] || node.name) : this.waypointLabel(node);
      const f = this.faction(node), forced = !!C.routeEvents.events[node.routeEvent]?.forced;
      return { id, x, y, type, state, selected: id === current, label, symbol: isVisited ? '✓' : forced ? '!' : ICON[type],
        mark: f && !isVisited ? (en ? f[2] : f[1]) : '', faction: f ? node.faction : '', toll: forced };
    });
    return { chapter, extent, long: !!longMap, edges, markers, focus: current };
  }

  // ---------- Story panel (render) ----------
  storyView() {
    const r = this.run, C = this.C;
    if (r.phase === 'won' && r.chapter === 2) return this.chapterTwoEnding();
    if (r.phase === 'story' && r.chapter === 2) return this.chapterScene();
    if (r.phase === 'routeEvent') return this.routeEventView();
    if (r.phase === 'won' || r.phase === 'lost') return { kind: 'end', chapterTag: r.phase === 'won' ? 'CHAPTER COMPLETE' : 'THE THREAD BREAKS',
      title: r.phase === 'won' ? '你已不再只是余响' : '残响归于寂静',
      text: r.phase === 'won' ? '火焰、盾墙与封缄在你之中交织。你同化了三方留下的记忆，第一次拥有了属于自己的轮廓。第一章结束。' : '魔力失去了维系自身的结构。这一局的同化旅程已经结束；下一次苏醒，将从新的微光开始。',
      stats: `完成 ${r.battles} 场战斗 · 收集 ${r.deck.length + r.collection.length} 张牌`, button: { label: '开始新旅程', action: 'restart' } };
    if (r.phase === 'relic') return { kind: 'relic', title: this.t('尚未选择遗物', 'Choose your relic'), text: this.t('先完成此次奖励，再继续探索。', 'Resolve this reward before moving on.'), button: { label: this.t('选择遗物', 'Choose relic'), action: 'relicOpen' } };
    if (r.phase === 'battle') {
      const n = C.node(r.current, r), e = ['battle', 'elite', 'boss'].includes(n.type) ? C.enemies.get(n) : null;
      return { kind: 'battle', chapterTag: '当前地点', title: n.name, text: n.story, enemy: e ? e.name + ' · ' + e.description : '', enemyDeck: !!e, button: { label: '继续此处战斗', action: 'resumeBattle' } };
    }
    const n = this.focusNode(); if (!n) return null;
    const preview = r.phase === 'map', battle = ['battle', 'elite', 'boss'].includes(n.type);
    const e = battle && !preview ? C.enemies.get(n) : null;
    const hint = r.phase === 'map' ? '虚线显示后续路线。到达地点后揭晓具体内容。' : n.type === 'camp' ? '只有在织点才能调整卡组。离开时须符合卡组数量要求，同名牌不限。' :
      n.type === 'rest' ? '恢复魔力，不超过上限。' : n.type === 'chest' ? '从最多三件尚未持有的遗物中选择一件。' : n.type === 'shop' ? '以结晶购买单卡和遗物，已售商品不会补货。' : '同化所得先进入卡组；超过卡组上限的部分进入本局收藏。';
    const action = r.phase === 'map' ? 'enter' : r.phase === 'reward' ? 'reward' : r.phase;
    const label = { map: '前往此地', reward: '选择同化记忆', rest: '汲取魔力 · 回复' + C.settings(r).restHeal, camp: '重编卡组', shop: '查看行商货物', chest: '开启祭箱' }[r.phase];
    return { kind: 'place', chapterTag: r.chapter === 2 ? '第二章 · 封印之下' : '第一章 · 断网余响', title: preview ? this.waypointLabel(n) : n.name,
      tag: preview ? '' : TYPE[n.type], text: preview ? '' : n.story, enemy: e ? e.name + ' · ' + e.description : '', enemyDeck: battle,
      quote: r.chapter !== 2 && r.visited.length === 0 ? '你是失效魔网节点残留的一丝魔力，被烬契失败的仪式吸引而来。同化他人的术式与记忆，是你维持存在的方式。' : '',
      hint, button: label ? { label, action } : null, saveHint: '自动保存地点进度。战斗中刷新会回到本场开战前。',
      camps: r.phase === 'map' && r.frontier.length ? r.frontier.map(id => ({ label: this.waypointLabel(C.node(id, r)), ...this.campHint([id]) })) : [] };
  }

  // ---------- Chapter two scenes (chapter-two-ui: chapterOneRecap / chapterScene / chapterTwoEnding) ----------
  ct(zh, en) { return this.t(zh, en); }
  chapterOneRecap() {
    const clues = this.run.chapterOneClues || {}, p = [];
    p.push(this.ct('最后的阻碍沉寂下来，你终于维持住了自己的轮廓。散落的术式在体内重组，却没有告诉你，你究竟是什么。', 'The last obstacle falls silent, and your form finally holds. Fragments of spells reform within you, but they do not tell you what you are.'));
    if (clues.ashes) p.push(this.ct('残页的记录早于失败仪式。那场仪式也许扰动了你，却未必是一切的起点。', 'The ritual page predates the failed rite. The rite may have disturbed you, but it may not have started everything.'));
    if (clues.snowline) p.push(this.ct('运输记录里列着观测器材。有人在封锁之外，还想弄清这里发生了什么。', 'The convoy records list observation equipment. Someone wanted to understand what happened here, even as others enforced the cordon.'));
    if (clues.note) p.push(this.ct('笔记里的异常位置和你走过的路线相近。记录者留下了问号。', 'The anomalous readings follow roughly where you travelled. The investigator left a question mark.'));
    p.push(this.ct('远处传来一阵与你苏醒时相似的波动。你朝那个方向移动。', 'A fluctuation in the distance feels familiar from your awakening. You move towards it.'));
    return { tag: 'CHAPTER COMPLETE', title: this.ct('你已不再只是余响', 'More Than an Echo'), paragraphs: p };
  }
  chapterScene() {
    const r = this.run, C = this.C, CT = this.R.WorldwalkerChapterTwo, n = C.node(r.current, r), state = r.chapterTwo;
    const seen = id => r.visited.includes('c2-' + id), b = (id, zh, en, primary = false) => ({ id, label: this.ct(zh, en), primary });
    const p = [], pre = [];
    if (n.id !== 'c2-N06') p.push(this.ct(n.story, CT.translations[n.story]));
    let buttons = [b('continue', '继续', 'Continue', true)];
    switch (n.id) {
      case 'c2-N01': if (!state.preview) pre.push(this.chapterOneRecap()); break;
      case 'c2-N03':
        p.push(this.ct('研究员：“他们担心你越过封锁线，我担心所有人只想尽快结束这件事。你可以拒绝靠近，但请别毁掉那些记录。”', 'The researcher says, “They worry that you will cross the cordon. I worry that everyone just wants this to end. You can refuse to come closer. Just leave the records intact.”'));
        buttons = [b('allow', '允许外部观察', 'Allow external observation'), b('decline', '保持距离', 'Keep your distance')]; break;
      case 'c2-N05':
        p.push(seen('N03') ? this.ct('研究员把两份文书并排放下。', 'The researcher lays the two documents side by side.') : this.ct('研究员：“我是这次调查的记录人员。先看记录。”', '“I keep the records for this investigation,” says the researcher. “Start with these.”'));
        p.push(this.ct('“这份扣留令来自驻防指挥官，另一份保留请求来自我们。你到达之前，这里的异常就已出现。树影也在追查这里。”', '“The commander ordered detention. We asked them to preserve the subject. The anomaly was recorded before you arrived. Tree Shadow is investigating too.”')); break;
      case 'c2-N06':
        p.push(this.ct('交手结束后，负伤的士兵退到路旁。你看见担架需要经过刚刚打通的山道。', 'When the fighting ends, the wounded soldier withdraws to the roadside. Stretcher bearers need the path you just opened.'));
        buttons = [b('spare', '留出撤退空间', 'Leave room to withdraw'), b('move', '继续赶路', 'Move on')]; break;
      case 'c2-N08':
        p.push(seen('N04') ? this.ct('先前拦住你的调查员回到观测处。', 'The investigator who stopped you earlier returns to the post.') : this.ct('来者：“我是树影的调查员。我们维护封印，也调查可能危及它的异常。”', '“I am a Tree Shadow investigator. We protect the seal and look into anomalies that might threaten it.”'));
        p.push(this.ct('研究员：“异常在你来之前就已存在。” 调查员：“但你经过时，读数又变了。这里可能涉及封印，关联还不足以判断来源。”', 'The researcher points to the older records. “The anomaly was here before you.” The investigator replies, “But the readings changed as you passed. The seal may be at risk. That does not tell us the source.”'));
        p.push(state.assimilation ? this.ct('调查员注视新取得的术式在你体内重新组合。', 'The investigator watches the newly acquired spells take shape within you.') : this.ct('调查员辨认出你已经能维持的术式痕迹。', 'The investigator recognises the traces of spells you can already sustain.'));
        if (state.observation === 'decline') p.push(this.ct('研究员补了一句：“上一次你保持了距离。接下来的安排仍由你决定。”', 'The researcher adds, “You kept your distance last time. You can still decide what happens next.”'));
        p.push(this.ct('树影愿封存材料并护送你，研究员则提议共享副本、接受有限观察。驻防指挥官还没有同意放行。', 'Tree Shadow offers to seal the records and escort you out. The researcher proposes shared copies and limited observation. The commander has not agreed to let you leave.')); break;
      case 'c2-N10':
        p.push(this.ct('树影接管完整材料，换取暂缓强制处置与护送。你将暂时无法自由调阅完整材料。', 'Tree Shadow offers an escort and a temporary hold on forcible action. It would keep the full records, and you would have to request access.'));
        p.push(this.ct('你也可以让调查参与者各留一份完整副本。你仍能核对记录，同时接受外部观察，能力和行踪会被更多人记下。', 'You can also give each participant a complete copy. You keep access to the records and agree to external observation, so more people will know what you can do and where you go.'));
        buttons = [b('sealed', '交由树影封存', 'Seal the records with Tree Shadow'), b('shared', '共享副本，接受有限核验', 'Share copies and accept limited observation')]; break;
    }
    return { kind: 'scene', pre, chapterTag: this.ct('封印之下', 'Beneath the Seal'), title: this.ct(n.name, n.en), paragraphs: p, choices: buttons };
  }
  chapterTwoEnding() {
    const sealed = this.run.chapterTwo.resolution === 'sealed';
    return { kind: 'scene', pre: [], chapterTag: 'CHAPTER COMPLETE', title: this.ct('证据已有归处', 'The Evidence Has a Custodian'), choices: [],
      paragraphs: [sealed ? this.ct('树影调查员收起完整材料，沿山侧通路带你离开。“我会封存它们，但不会替你写下无害的结论。”', 'The investigator takes the complete records and escorts you down the ridge road. “I will seal these records. I cannot declare you harmless.”') :
        this.ct('你把副本分别交给研究员和树影调查员，自己也留了一份。研究员依约只观察外部表现，树影见证并继续追查。', 'You give complete copies to the researcher and the investigator, keeping one for yourself. The researcher agrees to observe only from outside. Tree Shadow witnesses the agreement and continues its inquiry.'),
        this.ct('封锁区渐渐退到身后，那阵波动仍偶尔传来。你知道了他们为什么追查你，却还不知道自己与这里有什么关系。', 'The cordon recedes behind you, but the fluctuation still returns from time to time. You know why they were pursuing you. What connects you to this place is still unclear.')],
      button: { label: this.ct('开始新旅程', 'Start a new journey'), action: 'restart' } };
  }
  // The page starts chapter two from render() once the chapter-one boss is won.
  syncChapter() {
    const r = this.run;
    if (r.chapter !== 2 && r.phase === 'won' && this.C.node(r.current, r)?.type === 'boss') this.syncAchievements();
    if (r.chapter !== 2 && r.phase === 'won' && this.C.node(r.current, r)?.type === 'boss' && this.R.WorldwalkerChapterTwo.start(this.C, r)) {
      this.focus = r.frontier[0]; this.draft = null; this.save();
      this.toast(this.ct('第一章完成，已进入第二章。', 'Chapter One complete. Chapter Two unlocked.'));
    }
  }
  chapterChoice(id) { if (this.R.WorldwalkerChapterTwo.finishScene(this.C, this.run, id)) this.save(); }
  chapterSkip() { if (this.R.WorldwalkerChapterTwo.skipAssimilation(this.C, this.run)) { this.modal = null; this.save(); } }
  convoy() { (this.run.chapterOneClues ??= {}).snowline = true; this.convoyShown = true; this.save(); }

  // ---------- Route events (campaign-route-events-ui) ----------
  routeEventView() {
    const r = this.run, C = this.C, ev = C.routeEvents.events[C.node(r.current, r).routeEvent], pair = x => this.t(x[0], x[1]);
    const names = list => [...new Set(list)].map(k => ({ key: k, name: this.CARD_DATA[k].short }));
    return { kind: 'routeEvent', chapterTag: this.t('路边事件', 'Route event'), title: pair(ev.name), text: pair(ev.story),
      choices: ev.choices.map((choice, index) => { const available = C.routeEvents.canChoose(r, choice);
        return { index, text: pair(choice.text), available, deck: available && !!(choice.swap || choice.copy || choice.remove), collection: available && !!(choice.swap || choice.sell),
          trim: available && choice.trim ? C.routeEvents.trimCount(r) : 0 }; }),
      deckCards: names(r.deck), collectionCards: names(r.collection), trimCards: r.deck.map((k, i) => ({ index: i, key: k, name: this.CARD_DATA[k].short })),
      fallback: !C.routeEvents.anyChoice(r, ev), fallbackLabel: this.t('无以为继，继续赶路', 'Nothing left to offer. Move on.'),
      deckLabel: this.t('选择卡组牌', 'Choose a deck card'), collectionLabel: this.t('选择收藏牌', 'Choose a collection card'),
      trimLabel: this.t(`选择 ${C.routeEvents.trimCount(r)} 张要永久移除的牌`, `Select ${C.routeEvents.trimCount(r)} cards to remove permanently`) };
  }
  routeChoice(selected, deckKey, collectionKey, trimmed) {
    if (selected === 'fallback') this.toast(this.t('没有可支付的选项，只能空手离开。', 'No affordable option; you leave empty-handed.'));
    if (!this.C.routeEvents.choose(this.run, selected, deckKey || undefined, collectionKey || undefined, trimmed || [])) {
      this.toast(this.t('请检查所选卡牌和资源。换牌时，两张牌的名称须不同。', 'Check your card selections and resources. Swap cards must have different names.'));
      return;
    }
    this.save();
  }
  promisesView() {
    const r = this.run, C = this.C;
    return (r.routePromises || []).map(p => {
      const ev = C.routeEvents.events[p.source || p.kind]; if (!ev) return null;
      const detail = p.kind === 'supply' ? this.t(`还需胜利 ${p.remaining} 场`, `${p.remaining} wins remaining`) : p.kind === 'waypoint' ? this.t('本章下一处织室', 'Next deck camp this chapter') :
        p.kind === 'pledge' ? this.t(`下一战 · ${this.CARD_DATA[p.card]?.short || p.card} 暂存`, `Next battle · ${this.CARD_DATA[p.card]?.short || p.card} set aside`) : this.t('下一场战斗', 'Next battle');
      return this.t(ev.name[0], ev.name[1]) + ' · ' + detail;
    }).filter(Boolean);
  }

  // ---------- Journey echoes (story-echoes-ui) ----------
  echoOptions() { return this.R.WorldwalkerStoryEchoes.options(this.C, this.run); }
  echoMenu() { this.modal = { kind: 'echoMenu' }; }
  echoScene(id) {
    if (!this.echoOptions().some(x => x.id === id)) return;
    this.modal = { kind: 'echoScene', id };
    // chapter-two-ui marks the chapter-one clues when these two echoes are opened.
    if (this.run.chapter !== 2 && ['ashes', 'note'].includes(id)) { (this.run.chapterOneClues ??= {})[id] = true; this.save(); }
  }
  echoChoose(id, index) { if (this.R.WorldwalkerStoryEchoes.choose(this.C, this.run, id, index)) { this.modal = null; this.save(); } }
  echoModal(m) {
    const E = this.R.WorldwalkerStoryEchoes.EVENTS, pair = x => this.t(x[0], x[1]);
    if (m.kind === 'echoMenu') return { kind: 'echoMenu', title: this.t('旅途余响', 'Journey Echoes'), items: this.echoOptions().map(({ id }) => ({ id, label: pair(E[id].name) })) };
    const option = this.echoOptions().find(x => x.id === m.id); if (!option) return null;
    const e = E[m.id], node = this.C.node(option.target, this.run), extra = [];
    if (this.run.chapter !== 2 && m.id === 'ashes') extra.push(this.t('残页边角的波动记号，早于仪式启动。', 'The fluctuation marked at the edge of the page predates the rite.'));
    if (this.run.chapter !== 2 && m.id === 'note') extra.push(this.t('记录者在你走过的位置旁画了一个问号。', 'The investigator drew a question mark next to the path you took.'));
    return { kind: 'echoScene', id: m.id, title: pair(e.name), text: pair(e.text), node: node ? node.name : '', extra, choices: e.choices.map((c, i) => ({ index: i, label: pair(c) })) };
  }
  // ---------- Achievements (achievement-ui) ----------
  installAchievements() {
    const A = this.R.WorldwalkerAchievements, C = this.C;
    if (!C.__ach) {
      let profile;
      try { profile = A.load(JSON.parse(this.storage.readAch?.() || 'null')); } catch { profile = A.fresh(); }
      const host = { notify: id => {} };
      const system = A.install(C, profile, id => host.notify(id), this.R.CampaignConfig.defaults);
      // Challenge records require valid telemetry; milestones are recovered from progress (C.create gathers).
      const create = C.create; C.create = (...a) => { const r = create(...a); system.gather(r); return r; };
      C.__ach = { profile, system, host };
    }
    this.ach = C.__ach;
    this.ach.host.notify = id => { this.saveAch(); this.achQueue.push(id); };
  }
  saveAch() { try { this.storage.writeAch?.(JSON.stringify(this.ach.profile)); } catch { this.toast('成就无法保存 / Achievements could not be saved'); } }
  syncAchievements() {
    const before = JSON.stringify(this.ach.profile);
    this.ach.system.syncProgress(this.run);
    if (before !== JSON.stringify(this.ach.profile)) this.saveAch();
  }
  // The page shows one toast at a time (4.2s); the host asks for the next one when the last has gone.
  achievementNext() { this.achCurrent = this.achQueue.length ? this.achQueue.shift() : null; if (this.achCurrent) this.achSeq++; }
  achievementToastView() {
    if (!this.achCurrent && this.achQueue.length) this.achievementNext();
    const id = this.achCurrent; if (!id) return null;
    const d = this.R.WorldwalkerAchievements.DATA[id];
    return { seq: this.achSeq, small: this.t('成就达成', 'ACHIEVEMENT UNLOCKED'), title: this.t(d[0], d[1]), text: this.t(d[2], d[3]) };
  }
  achievementsModal() {
    const A = this.R.WorldwalkerAchievements, p = this.ach.profile;
    const label = (id, text) => A.HIDDEN.includes(id) && !p.unlocked[id] ? this.t('隐藏成就', 'Hidden achievement') : text;
    return { kind: 'achievements', title: this.t('同化记录 · 成就', 'Assimilation Record · Achievements'),
      text: this.t('剧情与收集成就会按存档进度补发。战斗技巧与竞速成就需要默认规则及相应的战斗记录。计时不含暂停、地图与选择界面。', 'Story and collection achievements are recovered from saved progress. Battle challenges and speed achievements require default rules and recorded battle data. Timers exclude pauses, the map and choice screens.'),
      status: this.t('本局挑战成就：', 'Challenge achievements: ') + (this.ach.system.eligible(this.run) ? this.t('可解锁', 'Eligible') : this.t('本局无有效挑战记录', 'No valid challenge record for this run')) + ' · ' + this.t('已收集卡牌种类：', 'Card types collected: ') + p.cards.length,
      entries: Object.entries(A.DATA).map(([id, d]) => ({ id, earned: !!p.unlocked[id], title: label(id, this.t(d[0], d[1])), text: label(id, this.t(d[2], d[3])),
        state: p.unlocked[id] ? this.t('已完成', 'Unlocked') + ' · ' + new Date(p.unlocked[id]).toISOString().slice(0, 10) : this.t('未完成', 'Locked') })) };
  }

  // ---------- Remote and burn rebuild (campaign-preparation-ui) ----------
  fragmentEdit() {
    const r = this.run;
    if (r.mode !== 'endless' && r.phase === 'map' && this.C.fragments(r) >= 2) { this.draft = { deck: [...r.deck], collection: [...r.collection], remote: true }; this.modal = { kind: 'editor', readonly: false }; }
  }
  burnEdit() { if (this.C.canBurnRebuild(this.run)) { this.burnSelection = { cost: this.C.burnRebuildCost(this.run), cards: [] }; this.modal = { kind: 'burn' }; } }
  burnStep(key, delta) {
    const b = this.burnSelection; if (!b) return;
    if (delta > 0 && b.cards.length < b.cost && b.cards.filter(k => k === key).length < this.run.collection.filter(k => k === key).length) b.cards.push(key);
    if (delta < 0) { const i = b.cards.indexOf(key); if (i >= 0) b.cards.splice(i, 1); }
  }
  burnPreview() {
    const b = this.burnSelection; if (!b) return;
    try { const collection = this.C.reserveAfterBurn(this.run, b.cost, b.cards); this.draft = { deck: [...this.run.deck], collection, burn: b }; this.burnSelection = null; this.modal = { kind: 'editor', readonly: false }; }
    catch (e) { this.toast(e.message); }
  }
  burnCancel() { this.burnSelection = null; this.draft = null; this.editor(true); }
  skipCamp() { try { this.C.skipCamp(this.run); this.draft = null; this.modal = null; this.save(); this.toast(this.t('获得 1 个重组碎片。', 'Gained 1 reassembly fragment.')); } catch (e) { this.toast(e.message); } }
  burnModal() {
    const b = this.burnSelection, r = this.run, picked = new Map(this.counts(b.cards)), total = b.cards.length;
    return { kind: 'burn', title: this.t('选择要烧掉的收藏牌', 'Choose collection cards to burn'),
      text: this.t(`已选 ${total} / ${b.cost} · 烧完剩 ${r.collection.length - total} 张`, `Selected ${total} / ${b.cost} · ${r.collection.length - total} cards remain`),
      rows: this.counts(r.collection).map(([key, count]) => { const marked = picked.get(key) || 0; return { key, name: this.CARD_DATA[key].short || this.CARD_DATA[key].name,
        text: this.t('烧牌', 'Burn') + ` ${marked} / ${count} · ` + this.t('保留', 'Keep') + ` ${count - marked}`, minus: marked > 0, plus: marked < count && total < b.cost }; }),
      continueLabel: this.t('继续编组', 'Continue to deck editor'), canContinue: total === b.cost, cancel: this.t('取消', 'Cancel') };
  }
  // Extras the preparation UI adds to the deck editor.
  editorExtras(m) {
    const r = this.run, d = this.draft, out = {};
    if (r.mode === 'endless') return out;
    if (!m.readonly && r.phase === 'camp' && !d.burn && !d.remote) out.skipCamp = this.t('跳过编组 · 拿 1 个碎片', 'Skip camp · gain 1 fragment');
    else if (m.readonly && r.phase === 'map') {
      const count = this.C.fragments(r);
      out.text = this.t('可在编组点调牌，也可在地图上消耗碎片或收藏牌重组。', 'Edit at a deck camp, or rebuild on the map using fragments or cards.');
      out.rebuild = { fragments: this.t('重组碎片', 'Reassembly fragments') + ' ' + count, fragmentLabel: this.t('使用 2 个碎片远程编组', 'Rebuild for 2 fragments'), fragmentOk: count >= 2,
        burnLabel: this.t('烧牌重组', 'Burn cards to rebuild'), burnOk: this.C.canBurnRebuild(r),
        note: (r.burnRebuildChapters || []).includes(r.chapter || 1) ? this.t('本章已使用', 'Used this chapter') : r.collection.length < 16 ? this.t('需要至少 16 张收藏牌', 'Requires 16 cards in your collection') :
          this.t(`本章一次 · 烧 ${this.C.burnRebuildCost(r)} 张收藏牌`, `Once this chapter · Burn ${this.C.burnRebuildCost(r)} collection cards`) };
    } else if (d?.burn) {
      out.title = this.t('烧牌重组', 'Burn cards to rebuild');
      out.text = this.t(`已预留 ${d.burn.cost} 张收藏牌。保存实际改动时永久移除。`, `${d.burn.cost} collection cards reserved. They are permanently removed when you save a changed deck.`);
      out.saveLabel = this.t('确认烧牌并保存', 'Confirm burn and save');
      if (JSON.stringify([...d.deck].sort()) === JSON.stringify([...r.deck].sort())) out.saveDisabled = true;
    } else if (d?.remote) {
      out.title = this.t('远程编组', 'Remote deck rebuild');
      out.text = this.t('保存实际变更时扣除 2 个碎片。', 'Saving a changed deck spends 2 fragments.');
      out.saveLabel = this.t('保存并消耗 2 个碎片', 'Save and spend 2 fragments');
    }
    return out;
  }

  // ---------- Expansion relics on the campaign map (relic-expansion-campaign-ui) ----------
  relicRouteView() {
    const r = this.run, C = this.C;
    if (r.phase !== 'map') return null;
    const marker = r.expansionRelics?.markedNode, id = r.frontier.includes(this.focus) ? this.focus : r.frontier[0], node = marker ? C.node(marker, r) : null;
    return { marked: node ? this.t('薄暮路标', 'Dusk Waymarker') + ' · ' + this.t(node.name, node.en || node.name) : '',
      mark: C.canMarkRelicRoute(r, id) ? { id, label: this.t('用薄暮路标标记此战', 'Mark this battle with Dusk Waymarker') } : null };
  }
  markRoute(id) { if (this.C.markRelicRoute(this.run, id)) this.save(); }
  rerollPack(i) { if (this.C.rerollRelicPacks(this.run, i)) { this.save(); this.modal = { kind: 'packs' }; } }
  // ---------- Modals ----------
  modalView() {
    const m = this.modal, r = this.run, C = this.C;
    if (!m) return null;
    if (m.kind === 'echoMenu' || m.kind === 'echoScene') return this.echoModal(m);
    if (m.kind === 'achievements') return this.achievementsModal();
    if (m.kind === 'burn') return this.burnSelection ? this.burnModal() : null;
    const cap = C.settings(r).deckMax;
    switch (m.kind) {
      case 'packs': return { kind: 'packs', title: '同化成功 · 选择一组卡牌', text: `整组全部获得；当前卡组 ${r.deck.length}/${cap}，超出部分进入本局收藏。`,
        hint: r.mode === 'endless' ? null : this.campHint(C.node(r.current, r)?.next || []),
        packs: (r.packs || []).map((p, i) => ({ index: i, name: p.name, enemyReward: !!p.enemyReward, cards: p.cards.map(k => this.card(k)), button: '同化这组牌',
          reroll: C.canRerollRelicPacks?.(r, i) ? this.t('动身前的便签 · 刷新此包', 'Departure Note · Refresh this pack') : '' })),
        ...this.packExtras() };
      case 'shop': return { kind: 'shop', title: this.t('行商 · 单卡与遗物', 'Merchant · Cards and Relics'),
        text: this.t('购买单张卡牌。卡组未满时直接加入，已满时进入本局收藏。', 'Buy individual cards. They join your deck if there is room, or your collection if it is full.'),
        deck: `${this.t('当前卡组', 'Current deck')} ${r.deck.length}/${cap} · ${this.t('购买后加入', 'Purchases go to')} ${r.deck.length < cap ? this.t('卡组', 'deck') : this.t('本局收藏', 'collection')}`,
        items: C.stock(r).map((item, i) => { const price = C.shopCardPrice?.(r, item) ?? item.price; return { index: i, cards: item.cards.map(k => this.card(k)), sold: item.sold, disabled: item.sold || r.gold < price,
          button: item.sold ? this.t('已售出', 'Sold') : this.t(`购买 · ${price} 结晶`, `Buy · ${price} crystals`) }; }),
        hint: this.campHint(C.node(r.current, r)?.next || []),
        relics: C.relicStock(r).map(x => ({ ...this.relicCard(x.id), disabled: x.sold || r.relics.includes(x.id) || r.gold < x.price, button: x.sold ? this.t('已售出', 'Sold') : x.price + this.t(' 结晶', ' crystals') })),
        leave: this.t('离开行商 · 继续探索', 'Leave the merchant') };
      case 'editor': {
        const d = this.draft, readonly = m.readonly, min = C.settings(r).deckMin, extra = this.editorExtras(m);
        return { kind: 'editor', readonly, extra, title: extra.title || (readonly ? '本局卡组与收藏' : '失联织点 · 重编自身'),
          text: extra.text || (readonly ? '可查看全部记忆，前往卡组调整地点才能换牌。' : '保存离开时必须满足调试面板设置的数量范围。每种卡的数量不做限制。'),
          zones: ['deck', 'collection'].map((zone, i) => ({ zone, title: (i ? '本局收藏' : '当前卡组') + ' · ' + d[zone].length + (i ? '' : ' / ' + cap),
            rows: this.counts(d[zone]).map(([k, n]) => ({ ...this.card(k), count: n, button: i ? '← 加入' : '移出 →', disabled: !!i && d.deck.length >= cap })), empty: '尚无收藏' })),
          save: { label: extra.saveLabel || '保存并离开织点', disabled: !!extra.saveDisabled || d.deck.length < min || d.deck.length > cap }, status: d.deck.length < min ? '还需加入 ' + (min - d.deck.length) + ' 张牌' : '卡组数量符合要求' };
      }
      case 'enemyDeck': {
        const n = this.focusNode(), enemy = C.enemies.get(n);
        return { kind: 'list', title: n.name + ' · ' + enemy.name, text: enemy.description + '\n卡组 ' + enemy.deck.length + ' 张', rows: this.counts(enemy.deck).map(([k, c]) => ({ ...this.card(k), count: c })) };
      }
      case 'relicChoice': return { kind: 'relicChoice', title: this.t('选择一件遗物', 'Choose one relic'), text: this.t('本局持续生效，不占卡组，不会重复获得。', 'Lasts for this run. Does not occupy your deck. No duplicates.'),
        relics: (r.relicOffer || []).map(k => ({ ...this.relicCard(k), button: this.t('同化这件遗物', 'Take relic') })), skip: this.t('放弃遗物并继续', 'Skip and continue') };
      case 'relicDetail': return { kind: 'relics', title: this.t('旅程遗物', 'Run relic'), relics: [this.relicCard(m.id)] };
      case 'relicCatalog': return { kind: 'relics', title: this.t('遗物图鉴', 'Relic catalogue'),
        text: this.t('初始携带未熄的结点。', 'Start with Undying Node. ') + (C.chestRelicsOnly ? this.t('宝箱最多给出三件遗物，可取一件。商店最多出售三件，每件60结晶。', 'Chests offer up to three relics and let you take one. Shops stock up to three relics at 60 crystals each.') :
          this.t('首场胜利、精英胜利及宝箱领取卡牌后，可从最多三件遗物中选一件。商店另售一件60结晶的遗物。', 'After card rewards from your first victory, elites and chests, choose from up to three relics. Shops also sell one relic for 60 crystals.')) + ' ' +
          this.t('效果自动触发，每回合计次包含双方回合。', 'Effects trigger automatically; per-turn limits reset on either player’s turn.'),
        relics: Object.keys(this.R.WorldwalkerRelics.DATA).map(k => this.relicCard(k)) };
      case 'confirmRestart': return { kind: 'confirm', title: '开始新的苏醒？', text: '当前旅程将被替换。', button: { label: '开始新旅程', action: 'restart' } };
    }
    return null;
  }

  packExtras() {
    const r = this.run, n = this.C.node(r.current, r);
    const skip = r.chapter === 2 && ['battle', 'boss'].includes(n?.type) ? this.ct('跳过同化奖励', 'Skip assimilation reward') : '';
    let convoy = '', convoyText = '';
    if (r.chapter !== 2 && n?.faction === 'beat' && ['battle', 'elite', 'boss'].includes(n.type)) {
      if (!r.chapterOneClues?.snowline) convoy = this.ct('查看运输记录', 'Read the convoy records');
      else if (this.convoyShown) convoyText = this.ct('运输记录里列着观测器材。负责封锁的巡逻队只收到了驻防命令。', 'The convoy manifest lists observation equipment. The patrol enforcing the cordon received only its garrison orders.');
    }
    return { skip, convoy, convoyText };
  }

  view() {
    this.syncAchievements();
    this.syncChapter();
    const r = this.run, C = this.C, D = this.R.WorldwalkerRelics.DATA;
    return {
      phase: r.phase, chapter: r.chapter === 2 ? 2 : 1, inBattle: !!this.battle,
      chapterNumber: r.chapter === 2 ? 'WORLDWALKER · CHAPTER II' : 'WORLDWALKER · CHAPTER I', chapterTitle: r.chapter === 2 ? '封印之下' : '断网余响',
      resources: { hp: `${Math.ceil(r.hp)} / ${r.maxHp}`, gold: r.gold, deck: `${r.deck.length}/${C.settings(r).deckMax}`, collection: r.collection.length, battles: r.battles, fragments: r.mode === 'endless' ? null : C.fragments(r) },
      relics: r.relics.map(k => ({ id: k, label: D[k].icon + ' ' + (this.lang === 'en' ? D[k].en : D[k].name) })),
      echoes: r.phase === 'battle' ? 0 : this.echoOptions().length, promises: this.promisesView(),
      achievements: this.t('成就', 'Achievements') + ' ' + Object.keys(this.ach.profile.unlocked).length + '/' + Object.keys(this.R.WorldwalkerAchievements.DATA).length,
      achievementToast: this.achievementToastView(), relicRoute: this.relicRouteView(),
      map: this.mapView(), story: this.storyView(), modal: this.modalView(), toast: { text: this.toastText, seq: this.toastSeq }
    };
  }

  // ---------- Actions (page action() and click handlers) ----------
  selectNode(id) { if (this.run.phase === 'map' && this.run.frontier.includes(id)) this.focus = id; }
  // Returns a battle spec JSON-able object when a battle should start, otherwise null.
  action(a) {
    const r = this.run, C = this.C;
    try {
      if (a === 'enemyDeck') { const n = this.focusNode(); if (n && ['battle', 'elite', 'boss'].includes(n.type)) this.modal = { kind: 'enemyDeck' }; return null; }
      if (a === 'resumeBattle') return this.begin();
      if (a === 'enter') {
        C.enter(r, this.focus = r.frontier.includes(this.focus) ? this.focus : r.frontier[0]); this.save();
        if (r.phase === 'battle') return this.begin();
        if (r.phase === 'camp') { this.draft = null; this.editor(false); }
        if (r.phase === 'shop') this.modal = { kind: 'shop' };
        return null;
      }
      if (a === 'reward') this.modal = { kind: 'packs' };
      if (a === 'rest') { C.rest(r); this.toast('魔力回流，已按当前规则回复。'); }
      if (a === 'chest') { C.chest(r); if (r.phase === 'relic') this.modal = { kind: 'relicChoice' }; else this.toast(this.t('已收集全部可获得的遗物。', 'All available relics collected.')); }
      if (a === 'camp') { this.draft = null; this.editor(false); }
      if (a === 'shop') this.modal = { kind: 'shop' };
      if (a === 'leaveShop') { C.complete(r); this.modal = null; }
      if (a === 'saveDeck') { this.commitDeck(); this.draft = null; this.modal = null; }
      if (a === 'restart') this.restart();
      if (a === 'relicOpen') this.modal = { kind: 'relicChoice' };
      if (a === 'relicCatalog') this.modal = { kind: 'relicCatalog' };
      if (a === 'archive') { this.draft = null; this.editor(r.phase !== 'camp'); }
      if (a === 'newRun') this.modal = { kind: 'confirmRestart' };
      if (a === 'closeModal') { this.modal = null; this.burnSelection = null; if (this.draft?.burn) this.draft = null; }
      if (a === 'achievements') this.modal = { kind: 'achievements' };
      this.save();
    } catch (err) { this.toast(err.message); }
    return null;
  }
  editor(readonly) { if (!this.draft) this.draft = { deck: [...this.run.deck], collection: [...this.run.collection] }; this.modal = { kind: 'editor', readonly }; }
  commitDeck() {
    const d = this.draft;
    if (d.burn) { this.C.editByBurn(this.run, d.deck, d.collection, d.burn.cost, d.burn.cards); this.toast(this.t('已烧牌并完成重组。', 'Cards burned and deck rebuilt.')); }
    else if (d.remote) { if (this.C.editByFragments(this.run, d.deck, d.collection)) this.toast(this.t('已用 2 个碎片完成编组。', 'Deck rebuilt for 2 fragments.')); }
    else this.C.edit(this.run, d.deck, d.collection);
  }
  move(key, from) {
    const d = this.draft, to = from === 'deck' ? 'collection' : 'deck', i = d?.[from].indexOf(key);
    if (i >= 0 && (to !== 'deck' || d.deck.length < this.C.settings(this.run).deckMax)) d[to].push(d[from].splice(i, 1)[0]);
  }
  claim(i) {
    try { const n = this.C.claim(this.run, i); this.modal = null; this.save(); this.toast(n ? `已同化整组卡牌，其中${n}张进入收藏。` : '整组记忆已加入卡组。');
      if (this.run.phase === 'relic') this.modal = { kind: 'relicChoice' }; } catch (err) { this.toast(err.message); }
  }
  buy(i) { try { const n = this.C.buy(this.run, i); this.save(); this.toast(n ? '已购入单卡，放入本局收藏。' : '已购入单卡，加入当前卡组。'); } catch (err) { this.toast(err.message); } }
  relicClaim(id) { this.C.claimRelic(this.run, id || null); this.modal = null; this.save(); }
  relicBuy(id) { try { this.C.buyRelic(this.run, id); this.save(); } catch (err) { this.toast(err.message); } }
  relicDetail(id) { this.modal = { kind: 'relicDetail', id }; }
  restart() { this.run = this.C.create(Date.now(), this.loadSettings()); this.R.WorldwalkerRelics.migrate(this.run); this.focus = null; this.draft = null; this.modal = null; this.battle = null; this.save(); }

  // ---------- Battle hand-off (begin / CampaignBattle.finish / retreat) ----------
  begin() {
    const n = this.C.node(this.run.current, this.run);
    this.battle = { id: this.run.current, name: n.name + ' · ' + TYPE[n.type], spec: this.C.battleSpec(this.run, {}) };
    this.save();
    return this.battle.spec;
  }
  finishBattle(win, hp, report) {
    const r = this.run;
    if (!this.battle || r.phase !== 'battle' || r.current !== this.battle.id) return;
    if (report) r.achievementReport = report;
    this.C.result(r, win, hp);
    this.battle = null; this.save();
    if (r.phase === 'reward') this.modal = { kind: 'packs' };
    else if (r.phase === 'relic') this.modal = { kind: 'relicChoice' };
  }
  retreat() { if (this.run.phase !== 'battle') return; this.run.phase = 'lost'; this.battle = null; this.save(); }

  // ---------- Test helpers (Godot screenshot tests only) ----------
  debugChapterTwo() { this.restart(); this.R.WorldwalkerChapterTwo.start(this.C, this.run, true); this.focus = this.run.frontier[0]; this.save(); }
  // Auto-plays (battles count as wins) until the story panel shows `kind` ("scene" or "routeEvent").
  debugAdvanceTo(kind) {
    for (let guard = 0; guard < 120; guard++) {
      const v = this.view(), s = v.story;
      if (s?.kind === kind && !v.modal) return true;
      if (v.modal?.kind === 'packs') { this.claim(0); continue; }
      if (v.modal?.kind === 'relicChoice') { this.relicClaim(null); continue; }
      if (v.modal?.kind === 'shop') { this.action('leaveShop'); continue; }
      if (v.modal?.kind === 'editor') { this.action('saveDeck'); continue; }
      if (v.modal) { this.modal = null; continue; }
      if (s?.kind === 'scene') { if (!s.choices.length) return false; this.chapterChoice(s.choices[0].id); continue; }
      if (s?.kind === 'routeEvent') { this.routeChoice('fallback'); continue; }
      const r = this.run;
      if (r.phase === 'map') { const avail = v.map.markers.filter(m => m.state === 'available');
        const want = avail.find(m => kind === 'routeEvent' ? this.C.node(m.id, r).routeEvent : this.C.node(m.id, r).type === 'story') || avail[0];
        this.selectNode(want.id); if (this.action('enter')) this.finishBattle(true, Math.max(1, r.hp - 2)); continue; }
      if (r.phase === 'rest') this.action('rest'); else if (r.phase === 'chest') { this.action('chest'); this.modal = null; if (r.phase === 'relic') this.relicClaim(null); }
      else if (r.phase === 'camp') this.action('saveDeck'); else if (r.phase === 'shop') this.action('leaveShop'); else if (r.phase === 'reward') this.action('reward'); else if (r.phase === 'relic') this.relicClaim(null);
      else return false;
    }
    return false;
  }
}
module.exports = { CampaignController, ICON, TYPE };
