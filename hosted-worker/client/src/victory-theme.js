// Arena-authored colors, with readable pale accents on dark environment tones.
const themes={
 forest:['#d3e8a6','#233c2b','#14281e'],jungle:['#b8f0bb','#1b493b','#122d27'],
 desert:['#f4d398','#604727','#36291d'],swamp:['#bee6a4','#334b36','#202d24'],
 snow:['#b9e8fb','#304b62','#1b2d42'],cave:['#e2b5ff','#4b3465','#2a203d'],
 coast:['#a6e8e8','#2d5059','#1b303a'],city:['#edc7a1','#503d37','#2f2929'],
 ruins:['#e8b9dc','#503249','#302238'],storm:['#ffc4a1','#552d35','#321f2c'],
 map:['#f4d995','#30372b','#18291f']
};
export function victoryTheme(terrain){const [accent,top,bottom]=themes[terrain]||themes.map;return {accent,top,bottom}}
