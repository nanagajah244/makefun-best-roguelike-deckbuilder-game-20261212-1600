// relics.js — twelve passives that bend a run toward an archetype.
// Granted by elites, shops and events; shown as chips in the top bar so
// the screenshot itself tells the story of the build so far.
export const RELICS = [
  { id: 'cracked-bell', name: 'Cracked Bell', icon: '\uD83D\uDD14', text: 'Start each fight with 2 Fracture.' },
  { id: 'amber-heart', name: 'Amber Heart', icon: '\u25C6', text: 'Sap ticks deal +1 damage.' },
  { id: 'golden-seam', name: 'Golden Seam', icon: '\u2726', text: 'Heal 3 after every fight.' },
  { id: 'tea-strainer', name: 'Tea Strainer', icon: '\u2615', text: 'Draw 1 extra card on turn 1.' },
  { id: 'iron-teapot', name: 'Iron Teapot', icon: '\u26C4', text: 'Start each fight with 6 Block.' },
  { id: 'lucky-shard', name: 'Lucky Shard', icon: '\u2605', text: 'Gain 15 extra gold after fights.' },
  { id: 'potters-thumb', name: 'Potter\u2019s Thumb', icon: '\u261D', text: 'Cards cost 1 less on turn 1 (min 0).' },
  { id: 'resin-crown', name: 'Resin Crown', icon: '\u265B', text: 'Apply 2 Sap to all enemies at fight start.' },
  { id: 'kiln-glove', name: 'Kiln Glove', icon: '\u270B', text: '+1 max Energy.' },
  { id: 'mending-needle', name: 'Mending Needle', icon: '\u271A', text: 'Rest sites heal 50% more.' },
  { id: 'fault-compass', name: 'Fault Compass', icon: '\u2316', text: 'Elites drop a second relic choice.' },
  { id: 'porcelain-mask', name: 'Porcelain Mask', icon: '\u25D0', text: 'First unblocked hit each fight is negated.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
