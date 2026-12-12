// main.js — PORCELAIN PACT game flow: title -> branching map -> fights with
// telegraphed intents -> card rewards / shop / rest / events -> elite ->
// THE KILN MOTHER -> victory or a cracked death screen with run stats.
// Signature rule: every crack makes you stronger. Unblocked hits and
// exhausted cards raise Fracture; Fracture cards turn it into damage/block.
import { CARDS, CARD_BY_ID, REWARD_POOL, STARTER_DECK } from './cards.js';
import { ENEMIES, ENCOUNTERS, intentText } from './enemies.js';
import { RELICS, RELIC_BY_ID } from './relics.js';
import { makeRng, shuffleWith, generateMap, ROOM_META } from './map-gen.js';
import { attackDamage, applyDamage, chooseNextMove, makeEnemy, tickSap, decayStatuses } from './combat.js';
import { cardFaceHtml, enemyFigureSvg, heroFigureSvg, hpBarHtml, statusChipsHtml } from './render.js';
import { sfx, startMusicBox, ensureAudio } from './audio.js';

const screenEl = document.getElementById('screen');
const topbarEl = document.getElementById('topbar');
const floatersEl = document.getElementById('floaters');
const overlayEl = document.getElementById('overlay');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

let uidCounter = 1;
const nextUid = () => uidCounter++;
const wait = (ms) => new Promise((r) => setTimeout(r, SHOT ? 0 : ms));

let run = null;      // whole-run state
let combat = null;   // current fight state
let view = 'title';  // title | map | combat | reward | shop | rest | event | end
let rewardState = null;
let shopState = null;
let endState = null;

// ---------------------------------------------------------------- run setup
function newRun(seed) {
  const rng = makeRng(seed);
  run = {
    seed, rng, hp: 75, maxHp: 75, gold: 60,
    deck: STARTER_DECK.map((id) => ({ uid: nextUid(), cardId: id, up: false })),
    relics: [], map: generateMap(rng), currentId: null, path: [],
    stats: { fights: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, turns: 0 },
  };
  combat = null;
  view = 'map';
}

function hasRelic(id) { return run.relics.includes(id); }
function maxEnergy() { return 3 + (hasRelic('kiln-glove') ? 1 : 0); }

function effectiveCard(inst) {
  const base = CARD_BY_ID[inst.cardId];
  if (!inst.up) return base;
  const fx = { ...base.fx };
  if (fx.dmg) fx.dmg += 3;
  if (fx.dmgAll) fx.dmgAll += 3;
  if (fx.block) fx.block += 3;
  if (fx.sap) fx.sap += 2;
  return { ...base, name: base.name + '+', fx, text: base.text + ' (Upgraded.)' };
}

function randomRewardCards(count) {
  const pool = shuffleWith(run.rng, REWARD_POOL);
  const picked = [];
  for (const card of pool) {
    if (picked.length >= count) break;
    if (!picked.some((c) => c.id === card.id)) picked.push(card);
  }
  return picked;
}

function randomRelics(count) {
  return shuffleWith(run.rng, RELICS.filter((r) => !hasRelic(r.id))).slice(0, count);
}

// ------------------------------------------------------------------- combat
function startCombat(node) {
  const table = ENCOUNTERS[node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'fight'];
  const encounter = table[Math.floor(run.rng() * table.length)];
  // Later shelves hit harder: +1 Might per two rows for normal fights.
  const rowBonus = node.type === 'fight' && node.row >= 5 ? 1 : 0;
  combat = {
    node,
    enemies: encounter.map((id, i) => {
      const e = makeEnemy(ENEMIES[id], 'e' + i, run.rng);
      e.might += rowBonus;
      return e;
    }),
    drawPile: shuffleWith(run.rng, run.deck.map((d) => ({ ...d }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: maxEnergy(), turn: 1, busy: false, selectedUid: null, over: false,
    player: {
      block: hasRelic('iron-teapot') ? 6 : 0,
      fracture: hasRelic('cracked-bell') ? 2 : 0,
      might: 0, weak: 0, cracked: 0, powers: new Set(), maskUsed: false,
    },
    log: [],
  };
  if (hasRelic('resin-crown')) combat.enemies.forEach((e) => { e.sap += 2; });
  view = 'combat';
  drawCards(5 + (hasRelic('tea-strainer') ? 1 : 0));
  logLine(node.type === 'boss' ? 'THE KILN MOTHER opens her door.' : 'Enemies approach. Read their intents!');
}

function logLine(text) {
  if (!combat) return;
  combat.log.unshift(text);
  combat.log = combat.log.slice(0, 5);
}

function drawCards(count) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffleWith(run.rng, combat.discardPile);
      combat.discardPile = [];
      logLine('Discard shuffled back into the deck.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function cardCost(inst) {
  const card = effectiveCard(inst);
  if (combat && combat.turn === 1 && hasRelic('potters-thumb')) return Math.max(0, card.cost - 1);
  return card.cost;
}

function floater(x, y, text, cls) {
  const el = document.createElement('div');
  el.className = 'floater ' + (cls || '');
  el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  floatersEl.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

function enemyPos(index) {
  const n = combat.enemies.length;
  const xs = n === 1 ? [820] : n === 2 ? [660, 930] : [560, 800, 1040];
  return { x: xs[index] || 820, y: 205 };
}

function damageEnemy(enemy, raw, sourceLabel) {
  if (enemy.hp <= 0) return 0;
  const wasAlive = enemy.hp > 0;
  const { hpLost, blocked } = applyDamage(enemy, raw);
  run.stats.damageDealt += hpLost;
  const pos = enemyPos(combat.enemies.indexOf(enemy));
  enemy.flash++;
  if (hpLost > 0) floater(pos.x + 70, pos.y - 30, '-' + hpLost, '');
  if (blocked > 0) floater(pos.x + 40, pos.y + 6, '\u26E8' + blocked, 'blocked');
  if (hpLost > 0) sfx.hit(); else sfx.block();
  if (wasAlive && enemy.hp <= 0) logLine(enemy.name + ' shatters!');
  return hpLost;
}

function damagePlayer(raw, attackerName) {
  const p = combat.player;
  if (hasRelic('porcelain-mask') && !p.maskUsed && raw > (p.block || 0)) {
    p.maskUsed = true;
    floater(150, 190, 'MASK!', 'blocked');
    logLine('Porcelain Mask negates the hit!');
    return;
  }
  const holder = { hp: run.hp, block: p.block };
  const { hpLost, blocked } = applyDamage(holder, raw);
  run.hp = holder.hp; p.block = holder.block;
  if (hpLost > 0) {
    floater(165, 185, '-' + hpLost, 'hurt');
    // Signature rule: an unblocked hit cracks you — and cracks are power.
    p.fracture += 1;
    sfx.crack();
    logLine(attackerName + ' hits for ' + hpLost + '. You crack: +1 Fracture (' + p.fracture + ').');
  } else if (blocked > 0) {
    floater(150, 205, '\u26E8' + blocked, 'blocked');
    sfx.block();
    logLine('Blocked ' + blocked + ' from ' + attackerName + '.');
  }
}

async function playCard(uid, targetIndex) {
  if (!combat || combat.busy || combat.over) return;
  const idx = combat.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return;
  const inst = combat.hand[idx];
  const card = effectiveCard(inst);
  const cost = cardCost(inst);
  if (cost > combat.energy) { logLine('Not enough Energy for ' + card.name + '.'); render(); return; }
  if (card.target === 'enemy' && (targetIndex === undefined || !combat.enemies[targetIndex] || combat.enemies[targetIndex].hp <= 0)) {
    combat.selectedUid = uid; // wait for a target click
    render();
    return;
  }
  combat.energy -= cost;
  combat.hand.splice(idx, 1);
  combat.selectedUid = null;
  run.stats.cardsPlayed++;
  sfx.card();
  const p = combat.player;
  const fx = card.fx;
  const target = card.target === 'enemy' ? combat.enemies[targetIndex] : null;
  const alive = () => combat.enemies.filter((e) => e.hp > 0);

  if (fx.power) { p.powers.add(fx.power); logLine(card.name + ' takes hold.'); }
  if (fx.might) { p.might += fx.might; logLine('Might +' + fx.might + '.'); }
  if (fx.fracture) { p.fracture += fx.fracture; sfx.crack(); }
  if (fx.block) { p.block += fx.block; sfx.block(); }
  if (fx.blockPerFracture) { p.block += fx.blockPerFracture * p.fracture; sfx.block(); }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); floater(165, 185, '+' + fx.heal, 'heal'); sfx.heal(); }
  if (fx.energy) combat.energy += fx.energy;

  const hitOne = (enemy, base) => damageEnemy(enemy, attackDamage(base, p, enemy), card.name);
  if (fx.dmg && target) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) hitOne(target, fx.dmg);
    if (fx.bonusIfSap && target.sap >= 5) hitOne(target, fx.bonusIfSap);
    if (fx.goldOnKill && target.hp <= 0) { run.gold += fx.goldOnKill; sfx.gold(); logLine('Gilded Edge pays +' + fx.goldOnKill + ' gold.'); }
  }
  if (fx.dmgPerFracture && target) hitOne(target, fx.dmgPerFracture * p.fracture);
  if (fx.dmgPerBlock && target) hitOne(target, fx.dmgPerBlock * p.block);
  if (fx.dmgEqualSap && target) hitOne(target, target.sap);
  if (fx.dmgAll) alive().forEach((e) => hitOne(e, fx.dmgAll + (fx.dmgAllPerFracture ? fx.dmgAllPerFracture * p.fracture : 0)));
  if (fx.sap && target) { target.sap += fx.sap; sfx.sap(); logLine(target.name + ' gains ' + fx.sap + ' Sap.'); }
  if (fx.sapAll) { alive().forEach((e) => { e.sap += fx.sapAll; }); sfx.sap(); }
  if (fx.doubleSap && target) { target.sap *= 2; sfx.sap(); logLine(target.name + ' Sap doubles to ' + target.sap + '!'); }
  if (fx.cracked && target) target.cracked += fx.cracked;
  if (fx.weak && target) target.weak += fx.weak;
  if (fx.draw) drawCards(fx.draw);

  if (fx.exhaust || fx.power) {
    combat.exhaustPile.push(inst);
    if (p.powers.has('stress') && fx.exhaust) { p.fracture += 2; logLine('Stress Fracture: +2 Fracture.'); }
  } else {
    combat.discardPile.push(inst);
  }
  logLine('Played ' + card.name + '.');
  render();
  await wait(180);
  checkCombatEnd();
  render();
}

async function endTurn() {
  if (!combat || combat.busy || combat.over) return;
  combat.busy = true;
  combat.selectedUid = null;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  sfx.turn();
  render();
  await wait(320);
  // Enemy phase: Sap ticks first, then each living enemy does exactly
  // what its intent promised, one at a time so the plan plays out visibly.
  const sapBonus = (combat.player.powers.has('bark') ? 2 : 0) + (hasRelic('amber-heart') ? 1 : 0);
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    const tick = tickSap(enemy, sapBonus);
    if (tick > 0) {
      const pos = enemyPos(combat.enemies.indexOf(enemy));
      floater(pos.x + 70, pos.y - 30, 'Sap -' + tick, 'sap');
      logLine('Sap eats ' + enemy.name + ' for ' + tick + '.');
      render(); await wait(420);
      if (enemy.hp <= 0) { logLine(enemy.name + ' dissolves in resin!'); continue; }
    }
    const move = enemy.move;
    enemy.block = 0;
    if (move.intent === 'attack') {
      const per = attackDamage(move.dmg, enemy, combat.player);
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        damagePlayer(per, enemy.name);
        render(); await wait(380);
        if (run.hp <= 0) break;
      }
    } else if (move.intent === 'block') {
      enemy.block += move.block; sfx.block();
      logLine(enemy.name + ' gains ' + move.block + ' Block.');
    } else if (move.intent === 'buff') {
      enemy.might += move.might;
      logLine(enemy.name + ' gains +' + move.might + ' Might!');
    } else if (move.intent === 'debuff') {
      if (move.weak) combat.player.weak += move.weak;
      if (move.cracked) combat.player.cracked += move.cracked;
      logLine(enemy.name + ' applies ' + (move.weak ? 'Weak' : 'Cracked') + ' to you.');
    }
    decayStatuses(enemy);
    chooseNextMove(enemy, run.rng);
    render();
    await wait(430);
    if (run.hp <= 0) break;
  }
  if (run.hp <= 0) { combat.busy = false; return finishRun(false); }
  if (checkCombatEnd()) { combat.busy = false; return; }
  // New player turn.
  combat.turn++;
  run.stats.turns++;
  decayStatuses(combat.player);
  if (!combat.player.powers.has('fortress')) combat.player.block = 0;
  combat.energy = maxEnergy();
  if (combat.player.powers.has('kiln')) { combat.player.fracture += 1; drawCards(1); }
  drawCards(5);
  combat.busy = false;
  logLine('Your turn ' + combat.turn + '. Energy refilled.');
  render();
}

function checkCombatEnd() {
  if (!combat || combat.over) return false;
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    const node = combat.node;
    node.done = true;
    if (hasRelic('golden-seam')) run.hp = Math.min(run.maxHp, run.hp + 3);
    if (node.type === 'boss') { finishRun(true); return true; }
    run.stats.fights++;
    if (node.type === 'elite') run.stats.elites++;
    const goldGain = (node.type === 'elite' ? 45 : 18 + Math.floor(run.rng() * 14))
      + (hasRelic('lucky-shard') ? 15 : 0);
    run.gold += goldGain;
    sfx.gold();
    rewardState = {
      goldGain,
      cards: randomRewardCards(3),
      relics: node.type === 'elite' ? randomRelics(hasRelic('fault-compass') ? 4 : 3) : [],
      pickedCard: false, pickedRelic: node.type !== 'elite',
    };
    view = 'reward';
    render();
    return true;
  }
  return false;
}

function finishRun(won) {
  endState = { won };
  view = 'end';
  if (won) sfx.win(); else sfx.death();
  render();
}

// ---------------------------------------------------------------- map rooms
function reachableIds() {
  if (!run.currentId) return run.map.rows[0].map((n) => n.id);
  return run.map.byId[run.currentId].next;
}

function enterNode(id) {
  const node = run.map.byId[id];
  if (!node || !reachableIds().includes(id)) return;
  run.currentId = id;
  run.path.push(id);
  ensureAudio(); startMusicBox();
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    startCombat(node);
  } else if (node.type === 'shop') {
    shopState = {
      cards: randomRewardCards(3).map((c) => ({ card: c, price: c.rarity === 'rare' ? 95 : c.rarity === 'uncommon' ? 65 : 45, sold: false })),
      relic: randomRelics(1)[0] || null, relicPrice: 110, healPrice: 40, healed: false,
    };
    view = 'shop';
  } else if (node.type === 'rest') {
    view = 'rest';
  } else {
    view = 'event';
  }
  render();
}

function completeRoomAndMap() {
  const node = run.map.byId[run.currentId];
  if (node) node.done = true;
  view = 'map';
  render();
}

// ------------------------------------------------------------------ render
function roadAheadHtml() {
  // Compact route strip: every shelf on the way to the boss, so even the
  // combat cover shows the road ahead and where the run ends.
  if (!run) return '';
  const currentRow = run.currentId ? run.map.byId[run.currentId].row : -1;
  const dots = run.map.rows.map((row, r) => {
    const meta = ROOM_META[row[0].type === 'boss' ? 'boss' : (run.path.map((id) => run.map.byId[id]).find((n) => n.row === r)?.type || row[0].type)];
    const cls = r === currentRow ? 'here' : r < currentRow ? 'done' : (row[0].type === 'boss' ? 'boss' : '');
    return '<span class="road-dot ' + cls + '" title="Shelf ' + (r + 1) + '">' + meta.icon + '</span>';
  }).join('<span class="road-link"></span>');
  return '<div id="road-ahead"><span class="dim">ROAD&nbsp;</span>' + dots + '</div>';
}

function renderTopbar() {
  if (!run) { topbarEl.innerHTML = '<span class="logo">PORCELAIN PACT</span>'; return; }
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return '<span class="relic-chip" title="' + r.name + ': ' + r.text + '">' + r.icon + '</span>';
  }).join('');
  topbarEl.innerHTML =
    '<span class="logo">PORCELAIN PACT</span>'
    + '<span class="top-stat">\u2764 ' + run.hp + '/' + run.maxHp + '</span>'
    + '<span class="top-stat">\u25C9 ' + run.gold + ' <span class="dim">gold</span></span>'
    + '<button class="top-btn" id="deck-btn" title="View deck (D)">Deck ' + run.deck.length + '</button>'
    + '<span id="relic-chips">' + relics + '</span>'
    + roadAheadHtml();
  document.getElementById('deck-btn').onclick = showDeckOverlay;
}

function showDeckOverlay() {
  const cards = run.deck.map((inst) => cardFaceHtml(effectiveCard(inst), { playable: true })).join('');
  overlayEl.innerHTML = '<h2>YOUR DECK — ' + run.deck.length + ' cards</h2><div class="deck-grid">'
    + cards + '</div><button class="big-btn" id="overlay-close">Close (Esc)</button>';
  overlayEl.hidden = false;
  document.getElementById('overlay-close').onclick = () => { overlayEl.hidden = true; };
}

function playerStatusesHtml() {
  const p = combat.player;
  return statusChipsHtml([
    { icon: '\u26A1 Fracture', label: 'Fracture: powers your crack cards', value: p.fracture, cls: 'cracked' },
    { icon: '\u26E8 Block', label: 'Block', value: p.block, cls: 'block' },
    { icon: '\u2191 Might', label: 'Might', value: p.might, cls: '' },
    { icon: '\u2620 Weak', label: 'Weak', value: p.weak, cls: 'weak' },
    { icon: '\u25C8 Cracked', label: 'Cracked', value: p.cracked, cls: 'cracked' },
  ]);
}

function renderCombat() {
  const p = combat.player;
  const selected = combat.hand.find((c) => c.uid === combat.selectedUid);
  const needsTarget = selected && effectiveCard(selected).target === 'enemy';
  const enemiesHtml = combat.enemies.map((enemy, i) => {
    const pos = enemyPos(i);
    const intentCls = 'intent intent-' + enemy.move.intent;
    return '<div class="fighter' + (enemy.hp <= 0 ? ' dead' : '') + (needsTarget && enemy.hp > 0 ? ' targetable' : '')
      + '" data-enemy="' + i + '" style="left:' + pos.x + 'px;top:118px">'
      + (enemy.hp > 0 ? '<div class="' + intentCls + '">' + intentText(enemy)
        + '<span class="intent-label">' + enemy.move.label + '</span></div>' : '<div class="intent intent-block">SHATTERED</div>')
      + enemyFigureSvg(enemy.kind)
      + '<div class="fighter-name">' + enemy.name + '</div>'
      + hpBarHtml(enemy.hp, enemy.maxHp, enemy.block)
      + '<div class="status-row">' + statusChipsHtml([
        { icon: '\u2740 Sap', label: 'Sap ticks each enemy turn', value: enemy.sap, cls: 'sap' },
        { icon: '\u25C8 Cracked', label: 'Cracked: +50% damage taken', value: enemy.cracked, cls: 'cracked' },
        { icon: '\u2620 Weak', label: 'Weak: -25% damage dealt', value: enemy.weak, cls: 'weak' },
        { icon: '\u2191 Might', label: 'Might', value: enemy.might, cls: '' },
      ]) + '</div></div>';
  }).join('');
  const handHtml = combat.hand.map((inst, i) => {
    const card = effectiveCard(inst);
    const cost = cardCost(inst);
    return cardFaceHtml(card, {
      uid: inst.uid, cost, hotkey: i + 1,
      playable: cost <= combat.energy && !combat.busy,
      selected: inst.uid === combat.selectedUid,
    });
  }).join('');
  screenEl.innerHTML =
    '<div id="combat">'
    + '<div id="combat-log">' + combat.log.map((l) => '<div>' + l + '</div>').join('') + '</div>'
    + '<div id="turn-banner">TURN ' + combat.turn + (combat.busy ? ' — ENEMY PHASE' : ' — YOUR MOVE') + '</div>'
    + '<div class="shelf-line" style="top:462px"></div>'
    + '<div class="fighter" style="left:52px;top:132px;width:236px">'
    + heroFigureSvg(p.fracture)
    + '<div class="fighter-name">MIRA \u00B7 CRACKED DOLL</div>'
    + hpBarHtml(run.hp, run.maxHp, p.block)
    + '<div class="status-row">' + playerStatusesHtml() + '</div></div>'
    + enemiesHtml
    + (needsTarget ? '<div id="target-hint">Choose a target for ' + effectiveCard(selected).name + ' \u2192 click an enemy (Esc to cancel)</div>' : '')
    + '<div id="hand-zone">'
    + '<div class="pile" id="draw-pile"><div class="pile-stack">' + combat.drawPile.length + '</div>'
    + '<div class="pile-label">DRAW PILE</div></div>'
    + '<div id="energy-orb"><div><div class="energy-num">' + combat.energy + '/' + maxEnergy() + '</div>'
    + '<div class="energy-word">ENERGY</div></div></div>'
    + '<div id="hand">' + handHtml + '</div>'
    + '<div class="pile" id="discard-pile"><div class="pile-stack">' + combat.discardPile.length + '</div>'
    + '<div class="pile-label">DISCARD</div></div>'
    + '<button id="end-turn">END TURN<small>Enter / Space</small></button>'
    + '</div></div>';
  screenEl.querySelectorAll('#hand .card').forEach((el) => {
    el.onclick = () => { ensureAudio(); playCard(Number(el.dataset.cardUid)); };
  });
  screenEl.querySelectorAll('.fighter[data-enemy]').forEach((el) => {
    el.onclick = () => {
      if (combat.selectedUid) playCard(combat.selectedUid, Number(el.dataset.enemy));
    };
  });
  document.getElementById('end-turn').onclick = () => { ensureAudio(); endTurn(); };
  document.getElementById('draw-pile').onclick = showDeckOverlay;
  document.getElementById('discard-pile').onclick = showDeckOverlay;
}

function nodeXY(node) {
  const rowCount = run.map.rows[node.row].length;
  const x = node.type === 'boss' ? 50 : 16 + (68 * (rowCount === 1 ? 0.5 : node.col / (rowCount - 1)));
  const y = 95 - node.row * 11.2;
  return { x, y };
}

function renderMap() {
  const reach = reachableIds();
  let edges = '';
  run.map.rows.flat().forEach((node) => {
    const a = nodeXY(node);
    node.next.forEach((id) => {
      const b = nodeXY(run.map.byId[id]);
      const taken = run.path.includes(node.id) && run.path.includes(id);
      edges += '<line x1="' + a.x + '%" y1="' + a.y + '%" x2="' + b.x + '%" y2="' + b.y
        + '%" stroke="' + (taken ? '#ffd166' : '#6b5a7d') + '" stroke-width="' + (taken ? 5 : 3)
        + '" stroke-dasharray="' + (taken ? '0' : '7 6') + '"/>';
    });
  });
  const nodes = run.map.rows.flat().map((node) => {
    const meta = ROOM_META[node.type];
    const { x, y } = nodeXY(node);
    const cls = ['map-node'];
    if (node.type === 'boss') cls.push('boss-node');
    if (node.id === run.currentId) cls.push('here');
    else if (node.done || run.path.includes(node.id)) cls.push('done');
    if (reach.includes(node.id)) cls.push('reachable');
    return '<div class="' + cls.join(' ') + '" data-node="' + node.id + '" style="left:' + x + '%;top:' + y
      + '%;color:' + meta.color + '" title="' + meta.label + '">' + meta.icon
      + '<small>' + meta.label + '</small></div>';
  }).join('');
  screenEl.innerHTML =
    '<div class="panel-title">THE KILN-YARD SHELVES</div>'
    + '<div class="panel-sub">Choose your road: \u2694 fight \u00B7 \u2620 elite (relic) \u00B7 \u263E rest \u00B7 \u25C9 shop \u00B7 ? event — the \u265B KILN MOTHER waits at the top. Seed ' + run.seed + '</div>'
    + '<div id="map-wrap"><svg id="map-edges">' + edges + '</svg>' + nodes + '</div>';
  screenEl.querySelectorAll('.map-node.reachable').forEach((el) => {
    el.onclick = () => enterNode(el.dataset.node);
  });
}

function renderReward() {
  const r = rewardState;
  let html = '<div class="panel-title">VICTORY! +' + r.goldGain + ' GOLD</div>';
  if (!r.pickedRelic) {
    html += '<div class="panel-sub">Elite shattered — choose a relic:</div><div class="choice-row">'
      + r.relics.map((relic, i) => '<div><div class="card" data-relic="' + i + '" style="--arch:#c9b458">'
        + '<div class="card-name">' + relic.name + '</div><div class="card-art">' + relic.icon + '</div>'
        + '<div class="card-type">Relic</div><div class="card-text">' + relic.text + '</div></div></div>').join('')
      + '</div>';
  } else if (!r.pickedCard) {
    html += '<div class="panel-sub">Choose 1 card for your deck (or skip for +10 gold):</div><div class="choice-row">'
      + r.cards.map((card, i) => '<div data-reward-card="' + i + '">' + cardFaceHtml(card, { playable: true }) + '</div>').join('')
      + '</div><button class="ghost-btn" id="skip-reward">Skip card (+10 gold)</button>';
  }
  const archCount = (arch) => run.deck.filter((d) => CARD_BY_ID[d.cardId].arch === arch).length;
  html += '<div class="panel-sub" style="margin-top:30px">Your deck now: ' + run.deck.length + ' cards \u00B7 '
    + '\u26A1 Fracture ' + archCount('fracture') + ' \u00B7 \u2740 Sap ' + archCount('sap')
    + ' \u00B7 \u271A Mend ' + archCount('mend') + ' \u00B7 Relics ' + run.relics.length
    + ' \u00B7 HP ' + run.hp + '/' + run.maxHp + ' \u00B7 \u25C9 ' + run.gold + ' gold</div>'
    + '<div class="panel-sub">Every pick bends the run: crack harder, stack Sap, or wall up and slam.</div>';
  screenEl.innerHTML = html;
  screenEl.querySelectorAll('[data-relic]').forEach((el) => {
    el.onclick = () => {
      run.relics.push(r.relics[Number(el.dataset.relic)].id);
      r.pickedRelic = true; sfx.gold(); render();
    };
  });
  screenEl.querySelectorAll('[data-reward-card]').forEach((el) => {
    el.onclick = () => {
      run.deck.push({ uid: nextUid(), cardId: r.cards[Number(el.dataset.rewardCard)].id, up: false });
      r.pickedCard = true; completeRoomAndMap();
    };
  });
  const skip = document.getElementById('skip-reward');
  if (skip) skip.onclick = () => { run.gold += 10; completeRoomAndMap(); };
}

function renderShop() {
  const s = shopState;
  screenEl.innerHTML =
    '<div class="panel-title">\u25C9 THE GLAZE MERCHANT</div>'
    + '<div class="panel-sub">You have \u25C9 ' + run.gold + ' gold. Click to buy.</div>'
    + '<div class="choice-row">'
    + s.cards.map((item, i) => '<div>' + cardFaceHtml(item.card, { playable: !item.sold && run.gold >= item.price })
      + '<div class="price-tag">' + (item.sold ? 'SOLD' : '\u25C9 ' + item.price) + '</div>'
      + '<button class="ghost-btn" data-buy-card="' + i + '"' + (item.sold || run.gold < item.price ? ' disabled' : '') + '>Buy</button></div>').join('')
    + (s.relic ? '<div><div class="card" style="--arch:#c9b458"><div class="card-name">' + s.relic.name
      + '</div><div class="card-art">' + s.relic.icon + '</div><div class="card-type">Relic</div>'
      + '<div class="card-text">' + s.relic.text + '</div></div>'
      + '<div class="price-tag">\u25C9 ' + s.relicPrice + '</div>'
      + '<button class="ghost-btn" id="buy-relic"' + (run.gold < s.relicPrice ? ' disabled' : '') + '>Buy relic</button></div>' : '')
    + '</div>'
    + '<button class="ghost-btn" id="buy-heal"' + (s.healed || run.gold < s.healPrice ? ' disabled' : '') + '>Mend 20 HP — \u25C9 ' + s.healPrice + '</button>'
    + '<button class="big-btn" id="leave-shop">Leave shop \u2192 map</button>';
  screenEl.querySelectorAll('[data-buy-card]').forEach((el) => {
    el.onclick = () => {
      const item = s.cards[Number(el.dataset.buyCard)];
      if (item.sold || run.gold < item.price) return;
      run.gold -= item.price; item.sold = true;
      run.deck.push({ uid: nextUid(), cardId: item.card.id, up: false });
      sfx.gold(); render();
    };
  });
  const relicBtn = document.getElementById('buy-relic');
  if (relicBtn) relicBtn.onclick = () => {
    if (run.gold < s.relicPrice) return;
    run.gold -= s.relicPrice; run.relics.push(s.relic.id); s.relic = null; sfx.gold(); render();
  };
  document.getElementById('buy-heal').onclick = () => {
    if (s.healed || run.gold < s.healPrice) return;
    run.gold -= s.healPrice; s.healed = true;
    run.hp = Math.min(run.maxHp, run.hp + 20); sfx.heal(); render();
  };
  document.getElementById('leave-shop').onclick = completeRoomAndMap;
}

function renderRest() {
  const healAmt = Math.round(run.maxHp * 0.32 * (hasRelic('mending-needle') ? 1.5 : 1));
  screenEl.innerHTML =
    '<div class="panel-title">\u263E REST ON A WARM SHELF</div>'
    + '<div class="panel-sub">HP ' + run.hp + '/' + run.maxHp + ' — mend, or sharpen a card forever.</div>'
    + '<div class="choice-row">'
    + '<div><div class="card" id="rest-heal" style="--arch:#4d96ff"><div class="card-name">Golden Mend</div>'
    + '<div class="card-art">\u271A</div><div class="card-type">Rest</div>'
    + '<div class="card-text">Heal ' + healAmt + ' HP.</div></div></div>'
    + '<div><div class="card" id="rest-upgrade" style="--arch:#e4572e"><div class="card-name">Re-fire a Card</div>'
    + '<div class="card-art">\u26A1</div><div class="card-type">Rest</div>'
    + '<div class="card-text">Upgrade a random card in your deck (+damage / +block / +Sap).</div></div></div>'
    + '</div>';
  document.getElementById('rest-heal').onclick = () => {
    run.hp = Math.min(run.maxHp, run.hp + healAmt); sfx.heal(); completeRoomAndMap();
  };
  document.getElementById('rest-upgrade').onclick = () => {
    const candidates = run.deck.filter((d) => !d.up);
    if (candidates.length) candidates[Math.floor(run.rng() * candidates.length)].up = true;
    sfx.crack(); completeRoomAndMap();
  };
}

function renderEvent() {
  screenEl.innerHTML =
    '<div class="panel-title">? THE CRACKED FOUNTAIN</div>'
    + '<div class="event-box">Glaze-water bubbles in a broken fountain. Drinking might mend you — '
    + 'or crack you further. (Cracks are power, remember.)'
    + '<button class="big-btn" id="event-drink">Drink deep (heal 12, or lose 6 HP and gain a relic)</button>'
    + '<button class="ghost-btn" id="event-leave">Walk away</button></div>';
  document.getElementById('event-drink').onclick = () => {
    if (run.rng() < 0.55) { run.hp = Math.min(run.maxHp, run.hp + 12); sfx.heal(); }
    else {
      run.hp = Math.max(1, run.hp - 6);
      const relic = randomRelics(1)[0];
      if (relic) run.relics.push(relic.id);
      sfx.crack();
    }
    completeRoomAndMap();
  };
  document.getElementById('event-leave').onclick = completeRoomAndMap;
}

function renderTitle() {
  screenEl.innerHTML =
    '<div id="title-screen"><h1>PORCELAIN PACT</h1>'
    + '<div class="tagline">every crack makes you stronger</div>'
    + '<div class="how">You are Mira, a cracked porcelain doll climbing the kiln-yard shelves to face '
    + 'THE KILN MOTHER. Build a deck, read enemy intents (\u2694 attack \u00B7 \u26E8 block \u00B7 \u2191 buff \u00B7 \u2620 debuff), '
    + 'spend Energy wisely, and end your turn when you mean it. 36 cards \u00B7 12 relics \u00B7 branching map \u00B7 1 boss.</div>'
    + '<div class="arch-legend">'
    + '<div class="arch-box" style="--arch:#e4572e"><b>\u26A1 FRACTURE</b><br>Take hits, exhaust cards, gain Fracture — then Splinter Volley turns every crack into damage.</div>'
    + '<div class="arch-box" style="--arch:#7fb069"><b>\u2740 SAP</b><br>Stack resin Sap that ticks through Block, double it, then Detonate Resin for the whole stack.</div>'
    + '<div class="arch-box" style="--arch:#4d96ff"><b>\u271A MEND</b><br>Build a wall of Block, keep it with Fortress Teapot, and Glaze Slam with the wall itself.</div>'
    + '</div>'
    + '<button class="big-btn" id="start-run">Begin the climb (Enter)</button>'
    + '<div class="panel-sub" style="margin-top:14px">Mouse: click a card, click a target \u00B7 Keys: 1–9 play card, Enter/Space end turn, D deck, Esc cancel</div>'
    + '</div>';
  document.getElementById('start-run').onclick = () => {
    ensureAudio(); startMusicBox();
    newRun(Math.floor(Math.random() * 900000) + 1000);
    render();
  };
}

function renderEnd() {
  const won = endState.won;
  screenEl.innerHTML =
    '<div id="end-screen"><h1 style="color:' + (won ? '#ffd166' : '#ff6b6b') + '">'
    + (won ? '\u265B THE KILN GOES COLD' : 'SHATTERED') + '</h1>'
    + '<div class="tagline" style="font-size:24px;color:#ffd166;font-style:italic">'
    + (won ? 'Mira walks out of the kiln-yard, gold seams shining.' : 'The shelves keep another broken doll. The cracks remember you.') + '</div>'
    + '<div class="run-stats">Seed ' + run.seed + ' \u00B7 Fights won ' + run.stats.fights
    + ' \u00B7 Elites ' + run.stats.elites + '<br>Cards played ' + run.stats.cardsPlayed
    + ' \u00B7 Damage dealt ' + run.stats.damageDealt + ' \u00B7 Deck ' + run.deck.length
    + ' cards \u00B7 Relics ' + run.relics.length + ' \u00B7 Gold ' + run.gold + '</div>'
    + '<button class="big-btn" id="again">New run (Enter)</button></div>';
  document.getElementById('again').onclick = () => { view = 'title'; run = null; render(); };
}

function render() {
  renderTopbar();
  if (view === 'title') renderTitle();
  else if (view === 'map') renderMap();
  else if (view === 'combat') renderCombat();
  else if (view === 'reward') renderReward();
  else if (view === 'shop') renderShop();
  else if (view === 'rest') renderRest();
  else if (view === 'event') renderEvent();
  else if (view === 'end') renderEnd();
}

// ------------------------------------------------------------------- input
document.addEventListener('keydown', (event) => {
  ensureAudio();
  if (event.key === 'Escape') {
    overlayEl.hidden = true;
    if (combat) combat.selectedUid = null;
    render();
    return;
  }
  if ((event.key === 'd' || event.key === 'D') && run) { showDeckOverlay(); return; }
  if (view === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    document.getElementById('start-run')?.click(); return;
  }
  if (view === 'end' && event.key === 'Enter') {
    document.getElementById('again')?.click(); return;
  }
  if (view !== 'combat' || !combat || combat.busy) return;
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); endTurn(); return; }
  const num = Number(event.key);
  if (num >= 1 && num <= combat.hand.length) {
    const inst = combat.hand[num - 1];
    const card = effectiveCard(inst);
    if (card.target === 'enemy') {
      const firstAlive = combat.enemies.findIndex((e) => e.hp > 0);
      // Number key selects; pressing it again (or clicking) confirms on
      // the first living enemy, arrows retarget while selected.
      if (combat.selectedUid === inst.uid) playCard(inst.uid, firstAlive);
      else { combat.selectedUid = inst.uid; render(); }
    } else {
      playCard(inst.uid);
    }
  }
});

// ------------------------------------------------------- screenshot staging
// ?shot=cover|map|reward|boss&seed=N stages a real mid-run state through
// the game's own functions (deck, relics, path, combat) so screenshots are
// honest renders of play, never edited images.
function stageShot(kind, seed) {
  newRun(seed);
  // A mid-run Mira: some rewards taken, relics found, shelves climbed.
  ['splinter-volley', 'resin-dart', 'kiln-ward', 'crack-open', 'thorn-lash', 'patient-glaze']
    .forEach((id) => run.deck.push({ uid: nextUid(), cardId: id, up: false }));
  run.relics = ['cracked-bell', 'amber-heart', 'golden-seam'];
  run.gold = 137; run.hp = 62;
  const pathRows = kind === 'boss' ? 8 : 3;
  for (let r = 0; r < pathRows; r++) {
    const reachable = reachableIds();
    const id = reachable[Math.min(1, reachable.length - 1)];
    run.currentId = id; run.path.push(id);
    run.map.byId[id].done = true;
  }
  if (kind === 'map') { view = 'map'; render(); return; }
  if (kind === 'reward') {
    rewardState = { goldGain: 31, cards: [CARD_BY_ID['shatterpoint'], CARD_BY_ID['double-dip'], CARD_BY_ID['fortress-teapot']], relics: [], pickedCard: false, pickedRelic: true };
    view = 'reward'; render(); return;
  }
  // Combat shots: enter the next room, then shape a readable hand.
  const nextId = reachableIds()[0];
  const node = run.map.byId[nextId];
  if (kind === 'boss') { node.type = 'boss'; }
  else { node.type = 'fight'; }
  run.currentId = nextId; run.path.push(nextId);
  startCombat(node);
  if (kind === 'cover') {
    combat.enemies = [makeEnemy(ENEMIES['plate-crab'], 'e0', run.rng), makeEnemy(ENEMIES['kettle-knight'], 'e1', run.rng)];
    combat.enemies[0].move = ENEMIES['plate-crab'].moves[1]; // attack 12
    combat.enemies[0].sap = 5; combat.enemies[0].hp = 27;
    combat.enemies[1].move = ENEMIES['kettle-knight'].moves[3]; // attack 16
    combat.enemies[1].hp = 41;
    combat.player.fracture = 4; combat.player.block = 9; combat.player.might = 1;
    combat.energy = 3; combat.turn = 3;
    const handIds = ['splinter-volley', 'resin-dart', 'kiln-ward', 'hairline-cut', 'thorn-lash'];
    combat.hand = handIds.map((id) => ({ uid: nextUid(), cardId: id, up: false }));
    combat.discardPile = run.deck.slice(0, 4).map((d) => ({ ...d }));
    logLine('Kettle Knight winds up 16 — block it or crack trying.');
    logLine('Sap 5 ticks on Plate Crab at enemy turn.');
  }
  if (kind === 'boss') {
    combat.enemies[0].hp = 86;
    combat.enemies[0].sap = 8; combat.enemies[0].cracked = 1;
    combat.enemies[0].move = ENEMIES['kiln-mother'].moves[4]; // OVERFIRE 24
    combat.player.fracture = 7; combat.player.block = 14;
    combat.energy = 3; combat.turn = 6;
    const handIds = ['shatterpoint', 'glaze-guard', 'detonate-resin', 'crack-open', 'brittle-guard'];
    combat.hand = handIds.map((id) => ({ uid: nextUid(), cardId: id, up: false }));
    combat.discardPile = run.deck.slice(0, 6).map((d) => ({ ...d }));
    logLine('OVERFIRE 24 incoming — Shatterpoint reads 7 Fracture.');
  }
  render();
}

if (SHOT) stageShot(SHOT, Number(params.get('seed') || 7));
else render();
