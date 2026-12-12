// cards.js — every card in PORCELAIN PACT: name, cost, rarity, archetype,
// readable effect text, and the machine-readable effects combat.js applies.
// Three build archetypes combine into plans:
//   FRACTURE — gain Fracture (by cracking yourself / exhausting), then spend
//              it as damage and block. Taking unblocked hits also cracks you.
//   SAP      — stack Sap (resin poison) that ticks every enemy turn, then
//              detonate it with cards that read the stack.
//   MEND     — build big Block, then convert Block into damage and draw.
export const ARCHETYPE_COLORS = {
  fracture: '#e4572e', sap: '#7fb069', mend: '#4d96ff', plain: '#c9b458',
};

// fx keys understood by combat: dmg, hits, dmgAll, block, draw, energy, sap,
// sapAll, cracked, weak, might, fracture, heal, dmgPerFracture,
// dmgPerBlock, blockPerFracture, sapPerFracture, exhaust, retainBlock,
// doubleSap, goldOnKill. target: 'enemy' | 'all' | 'self'.
export const CARDS = [
  // ---- starter / plain ----
  { id: 'shard-strike', name: 'Shard Strike', cost: 1, type: 'Attack', rarity: 'starter', arch: 'plain', target: 'enemy', text: 'Deal 6 damage.', fx: { dmg: 6 } },
  { id: 'glaze-guard', name: 'Glaze Guard', cost: 1, type: 'Skill', rarity: 'starter', arch: 'mend', target: 'self', text: 'Gain 5 Block.', fx: { block: 5 } },
  { id: 'hairline-cut', name: 'Hairline Cut', cost: 0, type: 'Attack', rarity: 'starter', arch: 'fracture', target: 'enemy', text: 'Deal 3. Gain 1 Fracture.', fx: { dmg: 3, fracture: 1 } },
  // ---- fracture archetype ----
  { id: 'crack-open', name: 'Crack Open', cost: 1, type: 'Skill', rarity: 'common', arch: 'fracture', target: 'self', text: 'Gain 3 Fracture. Draw 1.', fx: { fracture: 3, draw: 1 } },
  { id: 'splinter-volley', name: 'Splinter Volley', cost: 1, type: 'Attack', rarity: 'common', arch: 'fracture', target: 'enemy', text: 'Deal 2 damage per Fracture.', fx: { dmgPerFracture: 2 } },
  { id: 'shatterpoint', name: 'Shatterpoint', cost: 2, type: 'Attack', rarity: 'rare', arch: 'fracture', target: 'enemy', text: 'Deal 8 + 3 per Fracture. Exhaust.', fx: { dmg: 8, dmgPerFracture: 3, exhaust: true } },
  { id: 'stress-fracture', name: 'Stress Fracture', cost: 1, type: 'Power', rarity: 'uncommon', arch: 'fracture', target: 'self', text: 'Whenever you Exhaust a card, gain 2 Fracture.', fx: { power: 'stress' } },
  { id: 'fault-line', name: 'Fault Line', cost: 2, type: 'Attack', rarity: 'uncommon', arch: 'fracture', target: 'all', text: 'Deal 5 to ALL. +1 per Fracture.', fx: { dmgAll: 5, dmgAllPerFracture: 1 } },
  { id: 'brittle-guard', name: 'Brittle Guard', cost: 1, type: 'Skill', rarity: 'common', arch: 'fracture', target: 'self', text: 'Gain 3 Block per Fracture.', fx: { blockPerFracture: 3 } },
  { id: 'second-kiln', name: 'Second Kiln', cost: 2, type: 'Power', rarity: 'rare', arch: 'fracture', target: 'self', text: 'Start each turn with +1 Fracture and draw 1 extra.', fx: { power: 'kiln' } },
  { id: 'throw-the-vase', name: 'Throw the Vase', cost: 0, type: 'Attack', rarity: 'uncommon', arch: 'fracture', target: 'enemy', text: 'Deal 9. Gain 2 Fracture. Exhaust.', fx: { dmg: 9, fracture: 2, exhaust: true } },
  // ---- sap archetype ----
  { id: 'resin-dart', name: 'Resin Dart', cost: 1, type: 'Attack', rarity: 'common', arch: 'sap', target: 'enemy', text: 'Deal 4. Apply 3 Sap.', fx: { dmg: 4, sap: 3 } },
  { id: 'sap-tap', name: 'Sap Tap', cost: 0, type: 'Skill', rarity: 'common', arch: 'sap', target: 'enemy', text: 'Apply 2 Sap. Draw 1.', fx: { sap: 2, draw: 1 } },
  { id: 'amber-prison', name: 'Amber Prison', cost: 2, type: 'Skill', rarity: 'uncommon', arch: 'sap', target: 'enemy', text: 'Apply 6 Sap and 2 Weak.', fx: { sap: 6, weak: 2 } },
  { id: 'detonate-resin', name: 'Detonate Resin', cost: 1, type: 'Attack', rarity: 'uncommon', arch: 'sap', target: 'enemy', text: 'Deal damage equal to Sap. Sap stays.', fx: { dmgEqualSap: true } },
  { id: 'double-dip', name: 'Double Dip', cost: 1, type: 'Skill', rarity: 'rare', arch: 'sap', target: 'enemy', text: 'Double the target\u2019s Sap.', fx: { doubleSap: true } },
  { id: 'pollen-cloud', name: 'Pollen Cloud', cost: 1, type: 'Skill', rarity: 'common', arch: 'sap', target: 'all', text: 'Apply 3 Sap to ALL enemies.', fx: { sapAll: 3 } },
  { id: 'weeping-bark', name: 'Weeping Bark', cost: 1, type: 'Power', rarity: 'uncommon', arch: 'sap', target: 'self', text: 'Sap ticks deal +2 damage.', fx: { power: 'bark' } },
  { id: 'thorn-lash', name: 'Thorn Lash', cost: 1, type: 'Attack', rarity: 'common', arch: 'sap', target: 'enemy', text: 'Deal 5. If Sap\u22655, deal 5 again.', fx: { dmg: 5, bonusIfSap: 5 } },
  { id: 'honey-trap', name: 'Honey Trap', cost: 2, type: 'Attack', rarity: 'rare', arch: 'sap', target: 'all', text: 'Deal 7 to ALL. Apply 4 Sap to ALL.', fx: { dmgAll: 7, sapAll: 4 } },
  // ---- mend archetype ----
  { id: 'kiln-ward', name: 'Kiln Ward', cost: 1, type: 'Skill', rarity: 'common', arch: 'mend', target: 'self', text: 'Gain 8 Block.', fx: { block: 8 } },
  { id: 'mend-the-crack', name: 'Mend the Crack', cost: 1, type: 'Skill', rarity: 'common', arch: 'mend', target: 'self', text: 'Heal 4. Gain 4 Block.', fx: { heal: 4, block: 4 } },
  { id: 'body-slam-glaze', name: 'Glaze Slam', cost: 1, type: 'Attack', rarity: 'uncommon', arch: 'mend', target: 'enemy', text: 'Deal damage equal to your Block.', fx: { dmgPerBlock: 1 } },
  { id: 'fortress-teapot', name: 'Fortress Teapot', cost: 2, type: 'Power', rarity: 'rare', arch: 'mend', target: 'self', text: 'Block no longer expires at turn start.', fx: { power: 'fortress' } },
  { id: 'golden-joinery', name: 'Golden Joinery', cost: 2, type: 'Skill', rarity: 'rare', arch: 'mend', target: 'self', text: 'Heal 8. Gain 10 Block. Exhaust.', fx: { heal: 8, block: 10, exhaust: true } },
  { id: 'shield-bash', name: 'Rim Bash', cost: 1, type: 'Attack', rarity: 'common', arch: 'mend', target: 'enemy', text: 'Deal 5. Gain 5 Block.', fx: { dmg: 5, block: 5 } },
  { id: 'patient-glaze', name: 'Patient Glaze', cost: 0, type: 'Skill', rarity: 'uncommon', arch: 'mend', target: 'self', text: 'Gain 3 Block. Draw 1.', fx: { block: 3, draw: 1 } },
  // ---- plain / utility ----
  { id: 'twin-shards', name: 'Twin Shards', cost: 1, type: 'Attack', rarity: 'common', arch: 'plain', target: 'enemy', text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 } },
  { id: 'heavy-urn', name: 'Heavy Urn', cost: 2, type: 'Attack', rarity: 'common', arch: 'plain', target: 'enemy', text: 'Deal 14 damage.', fx: { dmg: 14 } },
  { id: 'quick-hands', name: 'Quick Hands', cost: 0, type: 'Skill', rarity: 'common', arch: 'plain', target: 'self', text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaust: true } },
  { id: 'tea-break', name: 'Tea Break', cost: 0, type: 'Skill', rarity: 'uncommon', arch: 'plain', target: 'self', text: 'Gain 1 Energy. Draw 1. Exhaust.', fx: { energy: 1, draw: 1, exhaust: true } },
  { id: 'cracked-mirror', name: 'Cracked Mirror', cost: 1, type: 'Skill', rarity: 'uncommon', arch: 'plain', target: 'enemy', text: 'Apply 2 Cracked (takes +50% damage).', fx: { cracked: 2 } },
  { id: 'soft-clay', name: 'Soft Clay', cost: 1, type: 'Skill', rarity: 'common', arch: 'plain', target: 'enemy', text: 'Apply 2 Weak (deals 25% less).', fx: { weak: 2 } },
  { id: 'potters-wheel', name: 'Potter\u2019s Wheel', cost: 1, type: 'Power', rarity: 'uncommon', arch: 'plain', target: 'self', text: 'Gain 1 Might (attacks +1).', fx: { might: 1 } },
  { id: 'sweep-the-shelf', name: 'Sweep the Shelf', cost: 2, type: 'Attack', rarity: 'uncommon', arch: 'plain', target: 'all', text: 'Deal 9 damage to ALL enemies.', fx: { dmgAll: 9 } },
  { id: 'gilded-edge', name: 'Gilded Edge', cost: 1, type: 'Attack', rarity: 'rare', arch: 'plain', target: 'enemy', text: 'Deal 10. If this kills, gain 25 gold.', fx: { dmg: 10, goldOnKill: 25 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const REWARD_POOL = CARDS.filter((c) => c.rarity !== 'starter');
export const STARTER_DECK = [
  'shard-strike', 'shard-strike', 'shard-strike', 'shard-strike', 'shard-strike',
  'glaze-guard', 'glaze-guard', 'glaze-guard', 'glaze-guard',
  'hairline-cut', 'resin-dart',
];

export function rarityLabel(card) {
  return { starter: 'Starter', common: 'Common', uncommon: 'Uncommon', rare: 'Rare' }[card.rarity];
}
