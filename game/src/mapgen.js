// The descent map: 12 rows of branching rooms over the trench, then the
// boss. Paths are walked first and rooms hung on them, so every route
// down is real and every room can be reached.

export const MAP_ROWS = 12; // rows 0..11, boss sits below row 11
export const MAP_COLS = 5;

function roomType(rng, row) {
  if (row === 0) return 'fight';
  if (row === MAP_ROWS - 1) return 'rest'; // breathe before the Bell
  if (row === 6) return rng.chance(0.55) ? 'treasure' : 'event';
  return rng.weighted([
    ['fight', row < 4 ? 62 : 46],
    ['elite', row < 4 ? 0 : 14],
    ['event', 16],
    ['rest', row < 3 ? 0 : 11],
    ['shop', row < 2 ? 0 : 9],
  ]);
}

export function generateMap(rng) {
  const nodes = new Map(); // "row,col" -> node
  const key = (row, col) => `${row},${col}`;
  const ensure = (row, col) => {
    const k = key(row, col);
    if (!nodes.has(k)) {
      nodes.set(k, {
        id: k, row, col,
        type: roomType(rng, row),
        next: [], visited: false,
        jitter: (rng.next() - 0.5) * 0.36,
      });
    }
    return nodes.get(k);
  };

  // Walk 5 lantern-paths down; where they cross, rooms merge.
  const starts = rng.shuffle([0, 1, 2, 3, 4]).slice(0, 4);
  for (const startCol of starts) {
    let col = startCol;
    let prev = ensure(0, col);
    for (let row = 1; row < MAP_ROWS; row++) {
      col = Math.max(0, Math.min(MAP_COLS - 1, col + rng.int(-1, 1)));
      const node = ensure(row, col);
      if (!prev.next.includes(node.id)) prev.next.push(node.id);
      prev = node;
    }
  }

  const boss = {
    id: 'boss', row: MAP_ROWS, col: 2, type: 'boss',
    next: [], visited: false, jitter: 0,
  };
  nodes.set('boss', boss);
  for (const node of nodes.values()) {
    if (node.row === MAP_ROWS - 1) node.next = ['boss'];
  }

  // Guarantee the run offers a real choice of spice: at least two elites
  // and one shop somewhere in the middle rows.
  const middle = [...nodes.values()].filter((n) => n.row >= 4 && n.row <= 9);
  const fights = rng.shuffle(middle.filter((n) => n.type === 'fight'));
  let elites = middle.filter((n) => n.type === 'elite').length;
  while (elites < 2 && fights.length) { fights.pop().type = 'elite'; elites++; }
  if (![...nodes.values()].some((n) => n.type === 'shop') && fights.length) {
    fights.pop().type = 'shop';
  }

  return { nodes, bossId: 'boss' };
}

export function reachableFrom(map, currentId) {
  if (!currentId) {
    return [...map.nodes.values()].filter((n) => n.row === 0).map((n) => n.id);
  }
  return map.nodes.get(currentId)?.next ?? [];
}
