// name|skin|hair|clothes|height|features|action 1|action 2  (icon first in each action)
// features: e ears, h horns, t tail, w wings, b beard, s snout, c cat ears, r rabbit ears,
// k beak, x shell, q four legs, u tusks, g big ears, y glowing eyes, l halo, a antennae
export const RACES = `Human|f2c09a|5a3825|b5423a|1||⚔️ Heroic strike|✨ Inspiration
Elf|f5d0a9|e8d27a|3f8f5a|1.05|e|🏹 Loose an arrow|🌙 Trance
High Elf|fbe0c3|f4f0d0|4a63c0|1.1|e|🔮 Cast cantrip|📖 Study arcana
Wood Elf|c9915f|7a3b1e|4d6b2a|1.05|e|🍃 Vanish in leaves|🏹 Loose an arrow
Drow (Dark Elf)|6b5a8e|f2f2f2|2b2140|1|e|🌑 Darkness|💜 Faerie fire
Eladrin|f7d9c4|ff9ecb|d46a9f|1.05|e|🌸 Fey step|🍂 Change season
Shadar-kai|b9b6c4|22202a|33313f|1.05|e|🐦‍⬛ Raven queen's blessing|🌫️ Shadow step
Sea Elf|8fd0c0|1f6f8b|2a8f9f|1.05|e|🌊 Call the tide|🐟 Speak with fish
Dwarf|e8ab80|8a4b22|7a5230|0.85|b|🪓 Axe swing|🍺 Toast
Hill Dwarf|d99a6c|b5651d|8a6d3b|0.85|b|💪 Shrug it off|🍺 Toast
Mountain Dwarf|e0a07a|4a4a52|5d6673|0.9|b|🔨 Hammer blow|⛏️ Stonecunning
Halfling|f2c09a|9a6232|c98a2b|0.75||🍀 Lucky|🥧 Second breakfast
Lightfoot Halfling|f6cba4|c47a35|6aa84f|0.75||👣 Sneak|🍀 Lucky
Stout Halfling|e3aa7e|4a2f1d|a0522d|0.78||🛡️ Stout resilience|🥧 Second breakfast
Gnome|f4c7a1|d9dde8|8e5bbf|0.72|e|💡 Bright idea|✨ Minor illusion
Forest Gnome|dcae82|3e6b2e|5f8c3a|0.72|e|🐿️ Speak with beasts|✨ Minor illusion
Rock Gnome|d8a98c|c95b2b|607d8b|0.72|eb|⚙️ Tinker|💥 Small explosion
Dragonborn|b8452f|7a2a1c|c9a227|1.2|sht|🔥 Breath weapon|🐉 Roar
Tiefling|c8546a|2d1b33|4a1f3d|1|eht|🔥 Hellish rebuke|🕯️ Thaumaturgy
Aasimar|f8dcc0|fff1b8|e8e8f0|1.05|ly|🌟 Radiant soul|💖 Healing hands
Orc|6f9a4a|1c1c1c|6b3f2a|1.2|u|😡 Aggressive charge|🪓 Cleave
Half-Orc|93a870|3a2a1f|70452f|1.15|u|💢 Relentless endurance|🗡️ Savage attack
Goliath|a8a6a0|6d6a66|4e5d52|1.3||🪨 Stone's endurance|🏋️ Mighty lift
Goblin|8fbf3f|2f3d16|8b5a2b|0.75|g|💨 Nimble escape|🗡️ Stab
Hobgoblin|d9702f|2a1a10|7a1f1f|1.05|g|🎖️ Rally|⚔️ Martial strike
Bugbear|a0703f|6b4423|4a3b2a|1.25|g|🤛 Long-limbed punch|🤫 Surprise attack
Kobold|c4622d|8a3b18|6d5a3a|0.7|sht|🪤 Set a trap|🙇 Grovel
Lizardfolk|4f9d5d|2f6b3c|8a7a4a|1.1|st|🦷 Bite|🦴 Craft from bones
Tabaxi|e0a447|a8641f|3b6ea5|1.05|ct|🐾 Feline agility|😼 Claws
Kenku|2e2e38|17171f|6a4c93|0.95|k|🗣️ Mimic|🪶 Forge a note
Triton|4fb3bf|0f4c81|1d7874|1|ey|🌊 Wave surge|🌬️ Gust
Genasi|b48ad9|f5f5f5|455a8a|1|y|🌀 Elemental burst|✨ Elemental spark
Air Genasi|bfe3f2|e8f7ff|7fa8c9|1.05|y|🌪️ Whirlwind|🎈 Levitate
Earth Genasi|a0805a|4e3b28|6e5b3e|1.1|y|🪨 Raise stone|⛰️ Merge with stone
Fire Genasi|e0663a|ffc93c|8b1e1e|1|y|🔥 Produce flame|☄️ Burning hands
Water Genasi|5a93d6|1b3f8b|2b6f8f|1|y|💧 Create water|🫧 Bubble
Firbolg|a7a3c9|a0522d|556b2f|1.3|g|🌿 Hidden step|🦌 Speak with nature
Tortle|7ba05b|556b2f|8b6b3d|1.1|x|🐢 Shell defense|🧘 Meditate
Harengon|d8c3a5|bfa27f|d35f5f|0.95|r|🐇 Rabbit hop|🍀 Lucky footwork
Aarakocra|d9a441|c0392b|2e86ab|1|kw|🪽 Take flight|🦅 Screech
Yuan-ti|b5b84a|2f4f2f|5b2a6e|1|sy|🐍 Poison spray|👁️ Charm serpent
Changeling|e4e0ea|c9c4d6|70708a|1|y|🎭 Change face|🤥 Tell a tale
Shifter|c08a5e|5b4636|6b4f3a|1.05|c|🐺 Shift|👃 Track scent
Warforged|9a8f80|b87333|59636e|1.15|y|🛡️ Integrated protection|🔧 Self repair
Fairy|f9d5e5|7ee8c4|c77dff|0.65|ew|🧚 Fly|✨ Faerie dust
Satyr|d9a07a|6b3a1f|7a8b3a|1|ht|🎶 Play pipes|🐐 Headbutt
Centaur|e0ac80|3b2314|8c3b2a|1.2|q|🐎 Charge|🏹 Loose an arrow
Minotaur|7a4a32|2b1a12|803030|1.3|sht|🐂 Goring rush|😤 Bellow
Plasmoid|5fe0a0|3bbf85|48cf91|0.9|y|🫠 Ooze|🖐️ Grow a limb
Thri-kreen|b3a13c|6e8b2d|8a6d2f|1.1|ay|🦗 Chitter|🤺 Four-arm flurry`
  .split('\n').map((line) => {
    const [name, skin, hair, shirt, size, has, ...actions] = line.split('|');
    return { name, skin: `#${skin}`, hair: `#${hair}`, shirt: `#${shirt}`, size: Number(size), has, actions };
  });
