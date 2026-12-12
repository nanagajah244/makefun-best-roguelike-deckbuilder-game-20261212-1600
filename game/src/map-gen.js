// map-gen.js — seeded branching room map. One seed = one run: the same
// seed always grows the same shelves, a different seed reroutes every
// choice (fight / elite / rest / shop / event) on the way to the boss.

// mulberry32: tiny deterministic PRNG, good enough for shuffles and maps.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWith(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const ROOM_META = {
  fight: { icon: '\u2694', label: 'Fight', color: '#e4572e' },
  elite: { icon: '\u2620', label: 'Elite', color: '#c0392b' },
  rest: { icon: '\u263E', label: 'Rest', color: '#4d96ff' },
  shop: { icon: '\u25C9', label: 'Shop', color: '#c9b458' },
  event: { icon: '?', label: 'Event', color: '#9b7ede' },
  boss: { icon: '\u265B', label: 'KILN MOTHER', color: '#ff3860' },
  start: { icon: '\u25CF', label: 'Start', color: '#f4ead5' },
};

// 8 shelf-rows of 3–4 rooms, then the boss. Row 0 is always fights,
// the row before the boss always offers a rest, elites sit mid-climb.
export function generateMap(rng) {
  const rows = [];
  const ROWS = 8;
  for (let r = 0; r < ROWS; r++) {
    const count = 3 + (rng() < 0.5 ? 1 : 0);
    const row = [];
    for (let i = 0; i < count; i++) {
      let type = 'fight';
      const roll = rng();
      if (r === 0) type = 'fight';
      else if (r === ROWS - 1) type = i === 0 ? 'rest' : (roll < 0.5 ? 'rest' : 'shop');
      else if (roll < 0.52) type = 'fight';
      else if (roll < 0.66 && r >= 2) type = 'elite';
      else if (roll < 0.78) type = 'event';
      else if (roll < 0.89) type = 'shop';
      else type = 'rest';
      row.push({ id: 'r' + r + 'n' + i, row: r, col: i, type, next: [], done: false });
    }
    rows.push(row);
  }
  // Edges: each node links to the nearest 1–2 nodes on the next shelf.
  for (let r = 0; r < ROWS - 1; r++) {
    const here = rows[r]; const above = rows[r + 1];
    here.forEach((node, i) => {
      const pos = (i / Math.max(1, here.length - 1)) * (above.length - 1);
      const near = above
        .map((n, j) => ({ n, d: Math.abs(j - pos) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(near[0].n.id);
      if (near[1] && rng() < 0.65) node.next.push(near[1].n.id);
    });
    // Guarantee every upper node is reachable from somewhere.
    above.forEach((node, j) => {
      if (!here.some((n) => n.next.includes(node.id))) {
        const from = here[Math.min(here.length - 1, Math.round((j / Math.max(1, above.length - 1)) * (here.length - 1)))];
        from.next.push(node.id);
      }
    });
  }
  const boss = { id: 'boss', row: ROWS, col: 0, type: 'boss', next: [], done: false };
  rows[ROWS - 1].forEach((n) => { n.next = ['boss']; });
  rows.push([boss]);
  const byId = {};
  rows.flat().forEach((n) => { byId[n.id] = n; });
  return { rows, byId, bossId: 'boss' };
}
