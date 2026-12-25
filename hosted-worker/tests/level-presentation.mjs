import assert from 'node:assert/strict';
import {levelPresentation} from '../client/src/level-presentation.js';
assert.deepEqual(levelPresentation(1,2),{number:'2',title:'Level up!',detail:'',sound:'level-up'});
assert.equal(levelPresentation(2,1),null);
assert.equal(levelPresentation(3,7).detail,'+4 levels earned');
assert.equal(levelPresentation(3,7,'QA Pal').detail,'QA Pal · +4 levels earned');
for(const pair of [[3,3],[null,4],[undefined,4],[1,21],[1.5,2],[3,0],[7,3]])assert.equal(levelPresentation(...pair),null);
console.log('PASS: level increase only, exact Level up! title, giant new level, multi-level and named DM cues; no animation on level decrease/repeated/initial profile.');
