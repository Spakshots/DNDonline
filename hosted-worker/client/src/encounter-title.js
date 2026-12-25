import {wildlifeEncounterPreset} from '../../shared/wildlife.js';
// Generated solo titles must follow a changed creature, while an authored
// encounter title (e.g. The Bridge Ambush) is retained.
export function updatedSoloEncounterName(title,oldName,oldPresetName,nextName,oldPreset,nextPreset){
 const current=String(title??'').trim().toLowerCase(),previous=[oldName,oldPresetName].filter(Boolean).map(v=>String(v).trim().toLowerCase());
 const wildlifePreset=wildlifeEncounterPreset(title);
 if(wildlifePreset)return wildlifePreset===oldPreset&&oldPreset!==nextPreset?nextName:title;
 // A normal generated solo title follows a creature change, but custom
 // headings with a Wildlife prefix do not count as generated.
 if(previous.some(v=>current===v))return nextName;
 return title;
}

// Removing the last creature and adding a different preset is still a
// replacement, just as choosing a new preset on the existing row would be.
// Do not overwrite a title the DM edited after removing the old creature.
export function replacementSoloEncounterName(title,removed,next){
 if(!removed||!next||title!==removed.title)return title;
 return updatedSoloEncounterName(title,removed.name,removed.presetName,next.name,removed.preset,next.preset);
}
