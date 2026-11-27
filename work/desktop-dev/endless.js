(function (root) {
'use strict';

const MODE = 'endless';
const STORE = 'worldwalker-endless-v1';
const BEST = 'worldwalker-endless-best-v1';
const FACTIONS = ['time', 'beat', 'spellcontrol'];

function encounter(run, wave = run.battles + 1) {
 const faction = FACTIONS[((run.seed >>> 0) % FACTIONS.length + wave - 1) % FACTIONS.length];
 const type = wave % 5 === 0 ? 'boss' : wave % 5 === 3 ? 'elite' : 'battle';
 const baseHp = { time: 20, beat: 24, spellcontrol: 24 }[faction];
 const extra = (type === 'boss' ? 12 : type === 'elite' ? 6 : 0);
 return {
  id: 'endless-' + wave, wave, type, faction, depth: wave - 1,
  name: '无尽挑战', story: '', x: 1050, y: 330, next: [],
  enemyHp: Math.min(64, baseHp + Math.floor((wave - 1) * 1.5) + extra)
 };
}

function camp(run) {
 return {
  id: 'endless-camp-' + run.battles, type: 'camp', faction: 'weave',
  name: '休整与编组', story: '', x: 1050, y: 330, next: []
 };
}

function setFrontier(run, node) {
 run.nodes = [node];
 run.visited = [];
 run.frontier = [node.id];
 run.current = null;
 run.phase = 'map';
 run.packs = null;
 run.shop = null;
}

function install(C) {
 const baseCreate = C.create;
 C.create = (seed, settings) => {
  const run = baseCreate(seed, settings);
  run.mode = MODE;
  setFrontier(run, encounter(run));
  return run;
 };

 C.complete = run => {
  if (!['reward', 'camp'].includes(run.phase) || C.node(run.current, run)?.id !== run.frontier[0]) {
   throw Error('Invalid endless stage');
  }
  const checkpoint = run.phase === 'reward' && run.battles % 5 === 0;
  setFrontier(run, checkpoint ? camp(run) : encounter(run));
 };

 const baseResult = C.result;
 C.result = (run, won, hp) => {
  baseResult(run, won, hp);
  if (won) {
   const c = C.settings(run);
   const heal = run.battles % 5 === 0 ? c.restHeal : Math.ceil(c.restHeal / 3);
   run.hp = Math.min(run.maxHp, run.hp + heal);
  }
 };

 const baseSpec = C.battleSpec;
 C.battleSpec = (run, rules) => {
  const spec = baseSpec(run, rules);
  const node = C.node(run.current, run);
  spec.enemyHp = C.settings(run).nodes[node.id]?.hp ?? node.enemyHp;
  return spec;
 };
}

function validStage(run) {
 if (run.mode !== MODE || !Number.isSafeInteger(run.battles) || run.battles < 0 ||
     !Number.isSafeInteger(run.seed) || !Array.isArray(run.nodes) || run.nodes.length !== 1) return false;
 const node = run.nodes[0];
 if (!node || !Array.isArray(run.frontier) || run.frontier.length !== 1 || run.frontier[0] !== node.id) return false;
 if (run.phase === 'map' && run.current !== null) return false;
 if (run.phase !== 'map' && run.phase !== 'relic' && run.current !== node.id) return false;
 if (run.phase === 'relic' && (run.current !== null || run.relicNextPhase !== 'map')) return false;
 if (run.phase === 'reward' && run.battles < 1) return false;
 if (run.phase === 'camp' && node.type !== 'camp') return false;
 const checkpoint = node.type === 'camp' && ['map','camp','relic'].includes(run.phase);
 if (checkpoint && (!run.battles || run.battles % 5 !== 0)) return false;
 const expected = checkpoint ? camp(run) : encounter(run, run.phase === 'reward' ? run.battles : run.battles + 1);
 if (!['map','battle','reward','camp','relic','lost'].includes(run.phase) || node.id !== expected.id || node.type !== expected.type) return false;
 // Rebuild deterministic display data and profile fields from the saved seed.
 run.nodes = [expected];
 return true;
}

const api = { MODE, STORE, BEST, install, validStage };
if (typeof module !== 'undefined') module.exports = api;
else root.WorldwalkerEndless = api;
})(globalThis);
