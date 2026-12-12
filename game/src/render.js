// render.js — all art is drawn in code: porcelain-doll hero, kiln-yard
// enemies as distinct SVG silhouettes, and the card face (big cost orb,
// name, type line, 1–2 line effect, archetype colour band).
import { ARCHETYPE_COLORS, rarityLabel } from './cards.js';

const SILHOUETTES = {
  rat: '<ellipse cx="60" cy="78" rx="38" ry="24" fill="#8a7f72"/><circle cx="94" cy="62" r="17" fill="#9a8d7d"/><circle cx="86" cy="46" r="9" fill="#c9a7a0"/><circle cx="100" cy="60" r="3.4" fill="#1c1410"/><path d="M24 84 Q2 92 6 66" stroke="#c9a7a0" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M38 58 h44 l-6 34 h-32 z" fill="#f4ead5" stroke="#4d96ff" stroke-width="3"/><path d="M82 64 q16 2 10 16" stroke="#4d96ff" stroke-width="4" fill="none"/>',
  golem: '<rect x="34" y="34" width="52" height="58" rx="14" fill="#b8b0a4"/><ellipse cx="60" cy="26" rx="20" ry="15" fill="#d8d2c6"/><circle cx="53" cy="24" r="3.4" fill="#1c1410"/><circle cx="67" cy="24" r="3.4" fill="#1c1410"/><path d="M86 48 L112 16" stroke="#e8e2d4" stroke-width="7" stroke-linecap="round"/><ellipse cx="114" cy="13" rx="9" ry="12" fill="#f4ead5" transform="rotate(35 114 13)"/><rect x="42" y="92" width="13" height="20" fill="#8a8175"/><rect x="66" y="92" width="13" height="20" fill="#8a8175"/>',
  wisp: '<path d="M60 8 Q86 44 80 72 Q76 98 60 104 Q44 98 40 72 Q34 44 60 8" fill="#f6b352"/><path d="M60 34 Q74 56 70 76 Q67 92 60 95 Q53 92 50 76 Q46 56 60 34" fill="#ffe3a3"/><circle cx="52" cy="66" r="3.6" fill="#5b3210"/><circle cx="68" cy="66" r="3.6" fill="#5b3210"/><rect x="44" y="102" width="32" height="14" rx="3" fill="#f4ead5"/>',
  crab: '<ellipse cx="60" cy="72" rx="40" ry="26" fill="#d96c47"/><circle cx="28" cy="46" r="17" fill="#e8845f"/><circle cx="92" cy="46" r="17" fill="#e8845f"/><path d="M28 32 l8 12 M92 32 l-8 12" stroke="#a34a2c" stroke-width="4"/><circle cx="50" cy="58" r="4" fill="#1c1410"/><circle cx="70" cy="58" r="4" fill="#1c1410"/><path d="M24 86 l-16 12 M96 86 l16 12 M34 94 l-10 14 M86 94 l10 14" stroke="#a34a2c" stroke-width="6" stroke-linecap="round"/><ellipse cx="60" cy="66" rx="24" ry="8" fill="#f4ead5" opacity="0.85"/>',
  knight: '<path d="M36 104 V52 Q36 26 60 26 Q84 26 84 52 V104 Z" fill="#7d8ca3"/><path d="M84 58 L112 44 L86 74 Z" fill="#9fb0c7"/><path d="M36 64 Q16 66 20 84 Q24 98 38 92" stroke="#9fb0c7" stroke-width="7" fill="none"/><rect x="46" y="14" width="28" height="14" rx="6" fill="#5d6b82"/><circle cx="60" cy="10" r="7" fill="#c9b458"/><rect x="46" y="44" width="28" height="7" rx="3" fill="#1c2430"/><path d="M60 58 v34" stroke="#c9b458" stroke-width="4"/>',
  squid: '<path d="M60 10 Q90 10 90 48 Q90 72 74 78 L78 104 L64 84 L56 108 L48 84 L34 102 L40 76 Q28 68 30 46 Q32 10 60 10" fill="#9b7ede"/><circle cx="48" cy="46" r="5" fill="#fff"/><circle cx="72" cy="46" r="5" fill="#fff"/><circle cx="48" cy="47" r="2.6" fill="#1c1410"/><circle cx="72" cy="47" r="2.6" fill="#1c1410"/><circle cx="42" cy="26" r="4" fill="#c4aef0"/><circle cx="76" cy="30" r="3" fill="#c4aef0"/>',
  troll: '<ellipse cx="60" cy="66" rx="36" ry="40" fill="#6f8f5a"/><circle cx="60" cy="26" r="19" fill="#87a96e"/><circle cx="53" cy="24" r="3.6" fill="#14210c"/><circle cx="67" cy="24" r="3.6" fill="#14210c"/><path d="M48 36 q12 8 24 0" stroke="#3d552c" stroke-width="4" fill="none"/><path d="M26 56 L6 84 M94 56 L114 84" stroke="#6f8f5a" stroke-width="13" stroke-linecap="round"/><rect x="38" y="52" width="44" height="10" fill="#8a5a33"/><rect x="44" y="64" width="10" height="26" fill="#c0392b"/><rect x="56" y="64" width="10" height="26" fill="#4d96ff"/><rect x="68" y="64" width="10" height="26" fill="#c9b458"/>',
  wyrm: '<path d="M14 96 Q30 40 62 44 Q96 48 92 22 L112 34 L94 46 Q104 84 66 96 Q34 106 14 96" fill="#4d96ff"/><path d="M92 22 l6-14 8 16" fill="#c9b458"/><circle cx="96" cy="34" r="4" fill="#0e2238"/><path d="M30 78 q30 14 58 2" stroke="#bcd7ff" stroke-width="5" fill="none"/><path d="M44 52 l-8-16 M66 50 l-4-18" stroke="#2f6fb8" stroke-width="6" stroke-linecap="round"/>',
  mother: '<path d="M28 112 V58 Q28 20 60 14 Q92 20 92 58 V112 Z" fill="#5a3a32"/><path d="M40 112 V66 Q40 40 60 36 Q80 40 80 66 V112 Z" fill="#e4572e"/><path d="M48 112 V74 Q48 54 60 52 Q72 54 72 74 V112 Z" fill="#ffb347"/><circle cx="50" cy="30" r="4" fill="#ffd9a0"/><circle cx="70" cy="30" r="4" fill="#ffd9a0"/><path d="M34 12 l8 12 M60 6 v14 M86 12 l-8 12" stroke="#c9b458" stroke-width="5" stroke-linecap="round"/><path d="M28 70 L8 92 M92 70 L112 92" stroke="#5a3a32" stroke-width="12" stroke-linecap="round"/>',
};

export function enemyFigureSvg(kind) {
  return '<svg viewBox="0 0 120 118" class="enemy-svg" aria-hidden="true">'
    + (SILHOUETTES[kind] || SILHOUETTES.golem) + '</svg>';
}

// The hero: a cracked porcelain doll, gold seams where she was mended.
export function heroFigureSvg(fracture) {
  const crack = fracture > 0
    ? '<path d="M60 22 l-6 14 l9 8 l-7 16" stroke="#e4572e" stroke-width="2.6" fill="none"/>'
      + '<path d="M44 78 l12 10 l-4 14" stroke="#e4572e" stroke-width="2.2" fill="none"/>'
    : '';
  return '<svg viewBox="0 0 120 118" class="enemy-svg hero-svg" aria-hidden="true">'
    + '<path d="M38 112 L48 62 H72 L82 112 Z" fill="#f4ead5"/>'
    + '<path d="M48 62 Q60 74 72 62 L76 84 Q60 94 44 84 Z" fill="#4d96ff"/>'
    + '<circle cx="60" cy="38" r="24" fill="#fff7e8"/>'
    + '<path d="M36 34 Q38 10 60 10 Q82 10 84 34 Q72 22 60 24 Q48 22 36 34" fill="#3a2a20"/>'
    + '<circle cx="51" cy="40" r="3.4" fill="#241a12"/><circle cx="69" cy="40" r="3.4" fill="#241a12"/>'
    + '<circle cx="44" cy="49" r="4.5" fill="#f2a7a0" opacity="0.8"/><circle cx="76" cy="49" r="4.5" fill="#f2a7a0" opacity="0.8"/>'
    + '<path d="M54 52 q6 4 12 0" stroke="#b3543f" stroke-width="2.4" fill="none"/>'
    + '<path d="M46 68 L24 88 M74 68 L96 84" stroke="#fff7e8" stroke-width="9" stroke-linecap="round"/>'
    + '<path d="M50 96 q10 6 20 0" stroke="#c9b458" stroke-width="3" fill="none"/>'
    + crack + '</svg>';
}

const CARD_GLYPH = { fracture: '\u26A1', sap: '\u2740', mend: '\u271A', plain: '\u2726' };

export function cardFaceHtml(card, opts = {}) {
  const color = ARCHETYPE_COLORS[card.arch] || '#c9b458';
  const cost = opts.cost !== undefined ? opts.cost : card.cost;
  const playable = opts.playable !== false;
  return '<div class="card' + (playable ? '' : ' card-unplayable') + (opts.selected ? ' card-selected' : '')
    + '" data-card-uid="' + (opts.uid || '') + '" style="--arch:' + color + '" tabindex="0" role="button"'
    + ' aria-label="' + card.name + ', cost ' + cost + '. ' + card.text + '">'
    + '<div class="card-cost">' + cost + '</div>'
    + (opts.hotkey ? '<div class="card-hotkey">' + opts.hotkey + '</div>' : '')
    + '<div class="card-name">' + card.name + '</div>'
    + '<div class="card-art">' + (CARD_GLYPH[card.arch] || '\u2726') + '</div>'
    + '<div class="card-type">' + card.type + ' \u00B7 ' + rarityLabel(card) + '</div>'
    + '<div class="card-text">' + card.text + '</div>'
    + '</div>';
}

export function statusChipsHtml(statuses) {
  // statuses: [{icon,label,value,cls}] -> readable icon + number chips.
  return statuses.filter((s) => s.value > 0).map((s) =>
    '<span class="status-chip ' + (s.cls || '') + '" title="' + s.label + '">'
    + s.icon + ' ' + s.value + '</span>').join('');
}

export function hpBarHtml(hp, maxHp, block) {
  const pct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
  return '<div class="hpbar"><div class="hpbar-fill" style="width:' + pct + '%"></div>'
    + '<span class="hpbar-text">\u2764 ' + hp + '/' + maxHp
    + (block > 0 ? ' &nbsp;\u26E8 ' + block : '') + '</span></div>';
}
