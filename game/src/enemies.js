// enemies.js — the kiln-yard bestiary. Each enemy has a readable intent
// pattern: the icon + number above it is exactly what it will do, so a big
// telegraphed hit is a planning problem (block it, weaken it, or kill it
// first), never a surprise. kind drives the drawn-in-code SVG silhouette.
export const ENEMIES = {
  'mug-rat': {
    name: 'Mug Rat', kind: 'rat', hp: [18, 22], tier: 1,
    moves: [
      { intent: 'attack', dmg: 6, label: 'Bite' },
      { intent: 'attack', dmg: 4, hits: 2, label: 'Double Nip' },
      { intent: 'block', block: 7, label: 'Hide in Mug' },
    ],
  },
  'spoon-golem': {
    name: 'Spoon Golem', kind: 'golem', hp: [30, 36], tier: 1,
    moves: [
      { intent: 'attack', dmg: 9, label: 'Spoon Slam' },
      { intent: 'buff', might: 2, label: 'Polish' },
      { intent: 'attack', dmg: 7, label: 'Stir' },
    ],
  },
  'candle-wisp': {
    name: 'Candle Wisp', kind: 'wisp', hp: [16, 20], tier: 1,
    moves: [
      { intent: 'debuff', weak: 1, label: 'Dimming' },
      { intent: 'attack', dmg: 8, label: 'Wax Spit' },
      { intent: 'attack', dmg: 5, hits: 2, label: 'Flicker' },
    ],
  },
  'plate-crab': {
    name: 'Plate Crab', kind: 'crab', hp: [34, 40], tier: 2,
    moves: [
      { intent: 'block', block: 12, label: 'Shell Up' },
      { intent: 'attack', dmg: 12, label: 'Claw Snap' },
      { intent: 'attack', dmg: 6, hits: 2, label: 'Twin Pincers' },
    ],
  },
  'kettle-knight': {
    name: 'Kettle Knight', kind: 'knight', hp: [42, 48], tier: 2,
    moves: [
      { intent: 'attack', dmg: 11, label: 'Spout Lance' },
      { intent: 'block', block: 10, label: 'Lid Guard' },
      { intent: 'buff', might: 3, label: 'Full Boil' },
      { intent: 'attack', dmg: 16, label: 'Whistling Charge' },
    ],
  },
  'ink-squidlet': {
    name: 'Ink Squidlet', kind: 'squid', hp: [24, 28], tier: 2,
    moves: [
      { intent: 'debuff', cracked: 1, label: 'Ink Crack' },
      { intent: 'attack', dmg: 7, hits: 3, label: 'Tentacle Flurry' },
      { intent: 'attack', dmg: 10, label: 'Ink Jet' },
    ],
  },
  'shelf-troll': {
    name: 'Shelf Troll', kind: 'troll', hp: [58, 66], tier: 3, elite: true,
    moves: [
      { intent: 'attack', dmg: 15, label: 'Shelf Heave' },
      { intent: 'buff', might: 2, label: 'Dust Off' },
      { intent: 'attack', dmg: 8, hits: 2, label: 'Book Barrage' },
      { intent: 'block', block: 14, label: 'Behind the Shelf' },
    ],
  },
  'glaze-wyrm': {
    name: 'Glaze Wyrm', kind: 'wyrm', hp: [52, 60], tier: 3, elite: true,
    moves: [
      { intent: 'debuff', weak: 2, label: 'Sticky Glaze' },
      { intent: 'attack', dmg: 18, label: 'Glaze Breath' },
      { intent: 'attack', dmg: 9, hits: 2, label: 'Tail Sweep' },
    ],
  },
  'kiln-mother': {
    name: 'THE KILN MOTHER', kind: 'mother', hp: [118, 118], tier: 4, boss: true,
    moves: [
      { intent: 'attack', dmg: 14, label: 'Firing Roar' },
      { intent: 'buff', might: 2, label: 'Stoke the Fire' },
      { intent: 'attack', dmg: 9, hits: 3, label: 'Shard Rain' },
      { intent: 'debuff', cracked: 2, label: 'Thermal Shock' },
      { intent: 'attack', dmg: 24, label: 'OVERFIRE' },
      { intent: 'block', block: 18, label: 'Cooling Crust' },
    ],
  },
};

// Encounter tables per room flavour; the run's seed picks from these, so
// no two climbs up the kiln-yard shelves meet the same fights in order.
export const ENCOUNTERS = {
  fight: [
    ['mug-rat', 'mug-rat'], ['mug-rat', 'candle-wisp'], ['spoon-golem'],
    ['candle-wisp', 'candle-wisp'], ['plate-crab'], ['mug-rat', 'spoon-golem'],
    ['ink-squidlet', 'mug-rat'], ['kettle-knight'], ['plate-crab', 'candle-wisp'],
    ['ink-squidlet', 'ink-squidlet'],
  ],
  elite: [['shelf-troll'], ['glaze-wyrm'], ['kettle-knight', 'candle-wisp']],
  boss: [['kiln-mother']],
};

export function intentIcon(intent) {
  return { attack: '\u2694', block: '\u26E8', buff: '\u2191', debuff: '\u2620' }[intent] || '?';
}

export function intentText(enemy) {
  const m = enemy.move;
  if (m.intent === 'attack') {
    const per = Math.max(1, Math.round((m.dmg + (enemy.might || 0)) * (enemy.weak > 0 ? 0.75 : 1)));
    return '\u2694 ' + per + (m.hits > 1 ? '\u00D7' + m.hits : '');
  }
  if (m.intent === 'block') return '\u26E8 ' + m.block;
  if (m.intent === 'buff') return '\u2191 +' + m.might + ' Might';
  if (m.intent === 'debuff') return '\u2620 ' + (m.weak ? 'Weak ' + m.weak : 'Cracked ' + m.cracked);
  return m.label;
}
