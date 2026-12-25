import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../client/index.html',import.meta.url),'utf8'),css=await readFile(new URL('../client/style.css',import.meta.url),'utf8');
const combat=html.slice(html.indexOf('<section id="combat-action"'),html.indexOf('</section>',html.indexOf('<section id="combat-action"')));
const status=combat.slice(combat.indexOf('class="combat-status-row"'),combat.indexOf('class="combat-attack-row"'));
const actions=combat.slice(combat.indexOf('class="combat-attack-row"'),combat.indexOf('class="combat-feedback"'));
const feedback=combat.slice(combat.indexOf('class="combat-feedback"'));
for(const id of ['combat-actor','combat-lock-note','combat-stand','combat-step','combat-stick','combat-end-turn'])assert(status.includes('id="'+id+'"'),id);
for(const id of ['combat-choice-row','combat-choice-title','combat-move-guide','combat-move-guide-list','combat-dash','combat-dodge','combat-help','combat-ability','combat-rulings','combat-target','combat-cover','combat-mode','combat-attack','combat-damage','combat-cancel-damage','combat-death-save','combat-first-aid'])assert(actions.includes('id="'+id+'"'),id);
for(const id of ['combat-range','combat-mode-note','combat-cover-note','combat-pending-damage'])assert(feedback.includes('id="'+id+'"'),id);
const ids=[...combat.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);assert.match(css,/container-type:inline-size/);assert.match(css,/@container \(max-width:490px\)/);assert.match(css,/#combat-action \[?[^{}]*#combat-target[^{}]*\{width:100%;max-width:none/);
assert(actions.includes('Double movement')&&actions.includes('Harder to hit')&&actions.includes('Ally advantage')&&actions.includes('DM rulings'));
console.log('PASS: combat movement/turn, targeting/roll, and feedback controls remain unique, grouped and responsive.');

const render=await readFile(new URL('../client/src/tabletop.js',import.meta.url),'utf8');
const preview=await readFile(new URL('../client/src/player-perspective-ui.js',import.meta.url),'utf8');
const encounter=await readFile(new URL('../client/src/encounter-ui.js',import.meta.url),'utf8');
assert.match(css,/#board-stage>#board-viewport\{flex:1 0 180px;min-height:180px\}/);
assert.match(css,/#board-stage\{overflow:auto;overscroll-behavior:contain/);
assert.match(render,/resolving\.kind==='damage'\?'Resolve damage':'Resolve contest'/);
assert.match(render,/\.hidden=completion\.compact\|\|!!resolving/);
assert.match(preview,/!m\.resolving&&utilities\.children\.length\)choiceRow\.append/);
assert.match(encounter,/captionBoard\.textContent=active\?state\.name\+\(victory\?' · '\+victory\.caption:''\):''/);
assert.match(encounter,/victory\?victory\.caption:'Encounter underway'/);
console.log('PASS compact mobile map minimum, scrollable small viewport, focused pending damage controls, active combatant count removed while rally count remains.');

assert.match(css,/#player-preview-viewport\{min-height:180px;flex:1 0 180px\}/);
assert.match(css,/#player-preview-actions \.preview-attack-row\{display:grid;grid-template-columns:minmax\(0,1fr\) auto/);
console.log('PASS player-perspective small-screen map minimum and compact attack/target row.');
