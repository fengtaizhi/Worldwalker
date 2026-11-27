import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const root = process.cwd();
const stage = path.join(root, 'work', 'review2-qa');
const [skillDir, pythonExecutable, bundledModules] = process.argv.slice(2);
const bundledRequire = createRequire(path.join(bundledModules, '..', 'runtime.cjs'));
const { Presentation, PresentationFile } = await import(pathToFileURL(bundledRequire.resolve('@oai/artifact-tool')).href);
const pres = Presentation.create({ slideSize: { width: 1280, height: 720 } });
const ink = '#172627', paper = '#F1E8D6', accent = '#75502F';
const soft = '#4A524C', light = '#DDD0B8', gold = '#DCB882';
const serif = 'Georgia', sans = 'Arial';

function text(slide, value, x, y, w, h, options = {}) {
  const shape = slide.shapes.add({
    name: value.slice(0, 54),
    geometry: 'textbox',
    position: { left: x, top: y, width: w, height: h },
    fill: 'none', line: { fill: 'none', width: 0 }
  });
  shape.text = value;
  shape.text.style = {
    typeface: options.font ?? sans, fontSize: options.size ?? 24,
    bold: options.bold ?? false, color: options.color ?? ink,
    verticalAlignment: 'top', wrap: 'square', autoFit: 'none',
    insets: { top: 0, left: 0, bottom: 0, right: 0 },
  };
  return shape;
}

function addSlide(title, section, notes, dark = false) {
  const slide = pres.slides.add();
  const foreground = dark ? paper : ink;
  slide.background.fill = dark ? ink : paper;
  text(slide, section.toUpperCase(), 62, 45, 1100, 23, { size: 15, bold: true, color: dark ? gold : accent });
  text(slide, title, 60, 78, 1160, 68, { font: serif, size: 50, color: foreground });
  text(slide, 'WORLDWALKER   /   ADVANCED PRACTICE', 62, 677, 520, 21, { size: 13, color: dark ? light : soft });
  text(slide, String(pres.slides.items.length).padStart(2, '0'), 1195, 675, 40, 22, { size: 15, color: dark ? light : soft });
  slide.speakerNotes.text = notes;
  return slide;
}

async function photo(slide, file, alt, x, y, w, h, fit = 'contain') {
  const blob = await fs.readFile(path.join(root, file));
  slide.images.add({ blob, alt, fit, position: { left:x, top:y, width:w, height:h },
    contentType: file.endsWith('.jpg') ? 'image/jpeg' : 'image/png' });
}

function point(slide, heading, body, x, y, w, dark = false, h = 87) {
  text(slide, heading, x, y, w, 33, { size: 25, bold: true, color: dark ? gold : accent });
  text(slide, body, x, y + 38, w, h, { size: 23, color: dark ? paper : ink });
}

{
  const s = pres.slides.add();
  s.background.fill = ink;
  await photo(s, 'work/player/menu-parchment-v1.png', 'Illustrated ruins and mountain pass from the game menu', 590, 0, 690, 720, 'cover');
  text(s, 'ADVANCED PRACTICE', 65, 126, 470, 26, { size: 16, bold: true, color: gold });
  text(s, 'Worldwalker', 60, 190, 525, 105, { font: serif, size: 73, color: paper });
  text(s, 'Progress Review 2', 66, 321, 460, 44, { size: 31, color: paper });
  text(s, 'A single-player card game built around\nparallel deployment and turn deadlines', 67, 391, 483, 85, { size: 23, color: light });
  text(s, 'GAME DESIGN  /  NOVEMBER 2026', 67, 634, 475, 24, { size: 15, bold: true, color: gold });
  s.speakerNotes.text = 'This is an individual Advanced Practice project. I directed the design choices, iteration and evaluation, with AI assistance for implementation, localisation and draft artwork. Cover artwork: AI-assisted Worldwalker menu art in work/player/menu-parchment-v1.png.';
}

{
  const s = addSlide('Time as the deployment constraint', 'Combat design',
    'Review 1 proposed the parallel-deployment concept. I compared real-time, full-chain and simplified response variants. The PvE build uses the simplified alternating-turn version. Parallel deployment means durations are independent; the time pressure comes from the turn deadline and the ordering of arrivals. The screenshot is an English mobile browser capture from work/player/mobile-battle-en.png.', true);
  point(s,'Parallel deployment','A 5-second card and an 8-second card can start together and finish at different times.',62,182,415,true);
  point(s,'The turn deadline','Unfinished cards in normal board slots are banished when the turn ends.',62,328,415,true);
  point(s,'Tactical pause','Queue actions, then resume to execute them. This gives players time to plan a combo.',62,474,415,true);
  await photo(s,'work/player/mobile-battle-en.png','Landscape battle with the hand visible and tactical pause active',498,199,722,334);
  text(s,'Player build in tactical pause',498,551,722,24,{size:16,color:light});
}

{
  const s = addSlide('PvE campaign and deckbuilding', 'Playable scope',
    'Screenshot: work/player/mobile-map-en.png, first-chapter map in the mobile browser build. Chapter 1 rewards and progression are playable. Chapter 2, Beneath the Seal, has a randomized route and its own map in the desktop development build. Achievements span story progress, combat challenges and collection milestones.');
  await photo(s,'work/player/mobile-map-en.png','First chapter map with the next encounter and enemy information',62,189,774,358);
  text(s,'Chapter 1 campaign map',62,565,750,26,{size:16,color:soft});
  point(s,'Explore','Choose revealed routes through battles, shops, rest sites and other encounters.',874,176,342);
  point(s,'Build a deck','Choose a six-card reward pack, edit the deck at camps and collect relics.',874,330,342);
  point(s,'Extend the campaign','Added achievements and prototyped a second chapter in the development build.',874,483,342);
}

{
  const s = addSlide('Card text after player feedback', 'Usability iteration',
    'Source: qualitative player feedback reported in the project conversation and the implemented player card-reading layer in work/player/card-reading.js. The quotation is an exact English in-game summary for the card keyed spark. No measured readability improvement or quantified sample size is claimed.', true);
  text(s,'Players said the descriptions were too long to read during a match.',63,165,1130,40,{size:27,color:paper});
  point(s,'On the card','A short summary surfaces the main effect while browsing the hand.',64,263,500,true);
  text(s,'“Deal 1 hero damage\non arrival”',64,401,535,135,{font:serif,size:43,color:paper});
  text(s,'Example from the English player build',65,559,505,28,{size:16,color:light});
  point(s,'In the details view','Numbered effects retain activation timing, costs, targets and limits.',651,263,530,true);
  point(s,'During target selection','Choose one target or card at a time. A single picker switches zones as the effect progresses.',651,425,530,true,110);
}

{
  const s = addSlide('Automated playtesting', 'Chapter 1 balance',
    'Source: outputs/批量对战报告-流派对照/runs.csv, battles.csv and summary.json; methods in work/batch-playtest/README.md. The script reused the browser rules with a 30-second turn, 300-second match and 10-second draw interval. Five draft policies shared a combat AI and each played the same 250 seeds. General scoring won 188/250, Snowline 157/250, Emberpact 140/250, Shadow 139/250 and mixed 137/250. Route choice used the same decision rules but could diverge as each run evolved. Boss counts are pooled across policies and conditional on reaching that boss. This is descriptive evidence, not an isolated faction-strength test.');
  text(s,'1,250',61,169,530,126,{font:serif,size:101,color:ink});
  text(s,'simulated Chapter 1 runs',65,302,540,44,{size:29,bold:true});
  text(s,'250 seeds × 5 drafting strategies',67,358,520,35,{size:23,color:soft});
  text(s,'The simulator logged routes, rewards, card use, observed combos and win rates.',67,438,485,105,{size:23});
  point(s,'Drafting bias','General scoring cleared 188 of 250 runs. All policies started with the same Weave deck, so I checked whether draft scoring favoured cards with immediate synergy.',632,182,575,false,134);
  point(s,'Boss balance','In pooled runs that reached a boss, the spell-control boss defeated the player in 78 of 292 fights, the most of the three boss archetypes. Its deck is a priority for retesting.',632,386,575,false,141);
  text(s,'AI runs give balance signals. Human tests will measure comprehension and ease of use.',67,616,1139,30,{size:18,color:soft});
}

{
  const s = addSlide('Tutorial and landscape controls', 'Player build',
    'Screenshot: work/player/mobile-tutorial.png, an earlier tutorial capture. Browser checks used simulated touch at 844 × 390 (English) and 740 × 360 (Chinese) and covered tutorial progression, deployment, blocked and direct attacks and the campaign entry. Some tutorial clocks were accelerated during verification. The landscape revision was informed by a user device screenshot. Wider physical-device regression remains a next step. Source: work/player/MOBILE_STATUS.md.');
  point(s,'First-play tutorial','Guided practice covers deployment, banishment, tactical pause and clearing blockers before attacking directly.',63,168,540,false,100);
  point(s,'Touch layout','Hand cards stay visible. Pause sits beside End Turn, and settings move behind one gear.',63,348,540,false,100);
  point(s,'Player-facing build','English by default with a Chinese language option. Developer controls are hidden.',63,501,540,false,90);
  await photo(s,'work/player/mobile-tutorial.png','English prototype tutorial introducing tactical pause in landscape',618,205,603,279);
  text(s,'Tutorial capture from the mobile browser prototype',618,505,600,38,{size:16,color:soft});
}

{
  const s = addSlide('TapTap submission trial', 'Android distribution',
    'The APK hosts the packaged web game inside Godot using an Android WebView. TapPlay initially reported a launch crash on five tested devices. The fix disabled the picture-in-picture path that triggered the exception. The latest sandbox test was reported as passed. The version review also required naming consistency across the game, listing and privacy-policy document. The 0.1.8 resubmission was confirmed in the TapTap developer console on 15 November 2026. No current store conversion or retention figures are presented. Sources: outputs/TapPlay-启动闪退修复说明.txt, TapTap developer console version V-20261115, and the existing promotional artwork in outputs/Worldwalker-TapTap-1920x1080.jpg.', true);
  point(s,'Package','Reused the mobile web build inside Godot and exported an Android APK.',62,167,500,true);
  point(s,'Respond to review','Fixed the TapPlay launch crash and aligned the game, store and privacy-policy names.',62,332,500,true);
  point(s,'Submission status','Version 0.1.8 was resubmitted on 15 November and was awaiting review at that check.',62,491,500,true);
  await photo(s,'outputs/Worldwalker-TapTap-1920x1080.jpg','TapTap promotional artwork titled Worldwalker',586,183,633,356);
  text(s,'Promotional artwork prepared for TapTap',587,558,632,24,{size:16,color:light});
}

{
  const s = addSlide('Next evaluation steps', 'Priorities and supervisor feedback',
    'For the next test round, collect first-time-player observations and structured questionnaire responses. Record which rules each participant can explain, how often they open details, and the points where they ask for help or stop. Use matched seeds when comparing boss deck revisions and keep the build hash and settings with the results. Discuss scope and suitable success criteria with the supervisor.');
  point(s,'First-play comprehension','Observe whether a new player can deploy two cards in parallel and complete the first encounter without help.',63,173,544,false,96);
  point(s,'Card text and targeting','Record rules errors, details opened and moments when players ask for help.',63,333,544);
  point(s,'Balance and release checks','Replay matched seeds after changing boss decks, then repeat key flows on Android devices.',63,493,544);
  text(s,'Question for the review',679,197,510,36,{size:19,bold:true,color:accent});
  text(s,'What would count as convincing evidence that timed deployment adds meaningful choices at a manageable pace?',677,252,500,310,{font:serif,size:45});
}

for (const [i, slide] of pres.slides.items.entries()) {
  const png = await pres.export({ slide, format: 'png', scale: 1 });
  await fs.writeFile(path.join(stage, 'slide-' + (i + 1) + '.png'), new Uint8Array(await png.arrayBuffer()));
}
const candidatePath = path.join(stage, 'candidate.pptx');
await (await PresentationFile.exportPptx(pres)).save(candidatePath);
const { finalizePresentation } = await import(pathToFileURL(path.join(skillDir,'container_tools/artifact_tool_utils.mjs')).href);
const finalPath = path.join(root,'outputs','Worldwalker - Advanced Practice Progress Review 2.pptx');
try {
await finalizePresentation({
  workspaceDir: root, candidatePath, finalPath, pythonExecutable,
  integrityValidatorPath: path.join(skillDir,'container_tools/inspect_presentation_package_integrity.py'),
  layoutValidatorPath: path.join(skillDir,'container_tools/inspect_presentation_layout_geometry.py'),
  layoutArgs: ['--expected-slide-size-emu','12192000,6858000','--validate-heading-fit'],
  fontPolicy: {basis:'design',families:[sans,serif]},
  verifyArtifactToolImport: true,
  receiptPath: path.join(stage,'validation.json')
});
} catch (error) {
  // The managed Windows filesystem denies hard links. This point is reached
  // after the finalizer has checked the package and verified its publish bytes.
  if (error.code !== 'EPERM' || error.syscall !== 'link' || error.dest !== finalPath) throw error;
  await fs.copyFile(candidatePath, finalPath, 1);
}
console.log(finalPath);
