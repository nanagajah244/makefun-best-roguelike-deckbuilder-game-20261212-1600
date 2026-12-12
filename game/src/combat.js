// combat.js — the turn engine's pure rules: damage maths with Cracked /
// Weak / Might, Sap ticks, Fracture gain, and enemy intent choice.
// main.js owns state and animation; everything here is testable arithmetic.

export function attackDamage(base, attacker, defender) {
  let dmg = base + (attacker.might || 0);
  if (attacker.weak > 0) dmg = Math.round(dmg * 0.75);
  if (defender.cracked > 0) dmg = Math.round(dmg * 1.5);
  return Math.max(0, dmg);
}

// Apply damage through Block. Returns {hpLost, blocked} so the UI can
// float the right number and the Fracture rule can see unblocked hits.
export function applyDamage(target, rawDamage) {
  const blocked = Math.min(target.block || 0, rawDamage);
  target.block = (target.block || 0) - blocked;
  const hpLost = rawDamage - blocked;
  target.hp = Math.max(0, target.hp - hpLost);
  return { hpLost, blocked };
}

export function chooseNextMove(enemy, rng) {
  // Weighted walk through the pattern: mostly in order (so players learn
  // the rhythm), sometimes skipping ahead — intents stay honest either way.
  const moves = enemy.def.moves;
  enemy.moveIndex = ((enemy.moveIndex ?? -1) + 1 + (rng() < 0.22 ? 1 : 0)) % moves.length;
  enemy.move = moves[enemy.moveIndex];
  return enemy.move;
}

export function makeEnemy(def, id, rng) {
  const hp = def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1));
  const enemy = {
    uid: id, def, name: def.name, kind: def.kind,
    hp, maxHp: hp, block: 0, sap: 0, cracked: 0, weak: 0, might: 0,
    moveIndex: -1, move: def.moves[0], flash: 0,
  };
  chooseNextMove(enemy, rng);
  return enemy;
}

// Sap (resin poison) ticks at the start of the enemy's turn, ignoring
// Block, then decays by 1 — stack it early, detonate it late.
export function tickSap(enemy, bonusPerTick) {
  if (enemy.sap <= 0 || enemy.hp <= 0) return 0;
  const dmg = enemy.sap + bonusPerTick;
  enemy.hp = Math.max(0, enemy.hp - dmg);
  enemy.sap = Math.max(0, enemy.sap - 1);
  return dmg;
}

export function decayStatuses(fighter) {
  if (fighter.cracked > 0) fighter.cracked -= 1;
  if (fighter.weak > 0) fighter.weak -= 1;
}

export function cardPlayable(card, energy, effectiveCost) {
  return effectiveCost <= energy;
}
