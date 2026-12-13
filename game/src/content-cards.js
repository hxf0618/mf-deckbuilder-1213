// The card pool. A card is data: cost, type, target and an fx bag the
// combat engine interprets. `up` overrides fx numbers when the card is
// upgraded at a rest site. Text tokens like {dmg} are filled from fx, so
// the printed numbers can never drift from the numbers that resolve.

export const CARD_TYPES = { attack: 'Attack', skill: 'Skill', power: 'Power' };

const C = (id, name, cost, type, rarity, target, art, text, fx, up = {}) =>
  ({ id, name, cost, type, rarity, target, art, text, fx, up });

export const CARDS = [
  // ---- starter deck ----
  C('jab', 'Harpoon Jab', 1, 'attack', 'starter', 'enemy', 'harpoon',
    'Deal {dmg} damage.', { dmg: 7 }, { dmg: 10 }),
  C('ward', 'Glass Ward', 1, 'skill', 'starter', 'self', 'ward',
    'Gain {block} Block.', { block: 6 }, { block: 9 }),
  C('flare', 'Lantern Flare', 1, 'attack', 'starter', 'all', 'flare',
    'Deal {dmg} damage to ALL enemies.', { dmg: 4 }, { dmg: 6 }),

  // ---- common attacks ----
  C('twin-hooks', 'Twin Hooks', 1, 'attack', 'common', 'enemy', 'hooks',
    'Deal {dmg} damage {hits} times.', { dmg: 4, hits: 2 }, { dmg: 5 }),
  C('brine-sting', 'Brine Sting', 1, 'attack', 'common', 'enemy', 'sting',
    'Deal {dmg} damage. Apply {poison} Poison.', { dmg: 5, poison: 3 }, { dmg: 7, poison: 4 }),
  C('riptide', 'Riptide Cut', 2, 'attack', 'common', 'enemy', 'wave',
    'Deal {dmg} damage. Draw {draw} card.', { dmg: 11, draw: 1 }, { dmg: 14 }),
  C('shell-crack', 'Shell Crack', 2, 'attack', 'common', 'enemy', 'shell',
    'Deal {dmg} damage. Apply {vuln} Vulnerable.', { dmg: 9, vuln: 2 }, { dmg: 12, vuln: 3 }),
  C('gull-dive', 'Gull Dive', 0, 'attack', 'common', 'enemy', 'gull',
    'Deal {dmg} damage.', { dmg: 4 }, { dmg: 6 }),
  C('anchor-drop', 'Anchor Drop', 3, 'attack', 'common', 'enemy', 'anchor',
    'Deal {dmg} damage.', { dmg: 22 }, { dmg: 28 }),

  // ---- common skills ----
  C('tide-step', 'Tide Step', 1, 'skill', 'common', 'self', 'wave',
    'Gain {block} Block. Draw {draw} card.', { block: 4, draw: 1 }, { block: 6 }),
  C('salt-rime', 'Salt Rime', 1, 'skill', 'common', 'enemy', 'salt',
    'Apply {weak} Weak and {vuln} Vulnerable.', { weak: 1, vuln: 1 }, { weak: 2, vuln: 2 }),
  C('oil-slick', 'Oil Slick', 0, 'skill', 'common', 'self', 'oil',
    'Gain {energy} Glow. Exhaust.', { energy: 1, exhaust: true }, { energy: 2 }),
  C('deep-breath', 'Deep Breath', 1, 'skill', 'common', 'self', 'breath',
    'Draw {draw} cards.', { draw: 2 }, { draw: 3 }),
  C('barnacle', 'Barnacle Coat', 2, 'skill', 'common', 'self', 'barnacle',
    'Gain {block} Block.', { block: 12 }, { block: 16 }),
  C('lantern-trim', 'Trim the Wick', 1, 'skill', 'common', 'self', 'wick',
    'Gain {str} Strength this combat.', { str: 2 }, { str: 3 }),

  // ---- uncommon ----
  C('eel-whip', 'Eel Whip', 1, 'attack', 'uncommon', 'enemy', 'eel',
    'Deal {dmg} damage. If the target is Poisoned, deal {bonus} more.',
    { dmg: 7, bonus: 6 }, { dmg: 9, bonus: 8 }),
  C('glass-shards', 'Glass Shards', 1, 'attack', 'uncommon', 'random', 'shards',
    'Deal {dmg} damage to a random enemy {hits} times.', { dmg: 3, hits: 3 }, { hits: 4 }),
  C('undertow', 'Undertow', 2, 'attack', 'uncommon', 'all', 'undertow',
    'Deal {dmg} damage to ALL enemies. Apply {weak} Weak to ALL.',
    { dmg: 8, weak: 1 }, { dmg: 11 }),
  C('venom-bloom', 'Venom Bloom', 1, 'skill', 'uncommon', 'enemy', 'bloom',
    'Apply {poison} Poison.', { poison: 6 }, { poison: 9 }),
  C('pressure', 'Crushing Pressure', 2, 'skill', 'uncommon', 'all', 'pressure',
    'Apply {poison} Poison and {vuln} Vulnerable to ALL enemies.',
    { poison: 3, vuln: 1 }, { poison: 4, vuln: 2 }),
  C('mirror-glass', 'Mirror Glass', 1, 'skill', 'uncommon', 'self', 'mirror',
    'Gain Block equal to your current Block, plus {block}.', { block: 2, doubleBlock: true }, { block: 5 }),
  C('second-wind', 'Second Wind', 1, 'skill', 'uncommon', 'self', 'wind',
    'Heal {heal} HP. Exhaust.', { heal: 6, exhaust: true }, { heal: 9 }),
  C('storm-lantern', 'Storm Lantern', 2, 'power', 'uncommon', 'self', 'storm',
    'At the start of your turn, deal {powerDmg} damage to a random enemy.',
    { power: 'storm', powerDmg: 4 }, { powerDmg: 6 }),
  C('tide-heart', 'Tide Heart', 1, 'power', 'uncommon', 'self', 'heart',
    'At the start of your turn, gain {powerBlock} Block.',
    { power: 'tideheart', powerBlock: 3 }, { powerBlock: 5 }),
  C('blood-bait', 'Blood Bait', 0, 'skill', 'uncommon', 'self', 'bait',
    'Lose {selfHarm} HP. Gain {energy} Glow and draw {draw}. Exhaust.',
    { selfHarm: 3, energy: 2, draw: 1, exhaust: true }, { draw: 2 }),

  // ---- rare ----
  C('bell-toll', 'Toll the Deep Bell', 3, 'attack', 'rare', 'all', 'bell',
    'Deal {dmg} damage to ALL enemies. Apply {vuln} Vulnerable to ALL.',
    { dmg: 16, vuln: 2 }, { dmg: 20, vuln: 3 }),
  C('leviathan', 'Leviathan Strike', 2, 'attack', 'rare', 'enemy', 'leviathan',
    'Deal {dmg} damage {hits} times.', { dmg: 8, hits: 3 }, { dmg: 10 }),
  C('abyss-gaze', 'Gaze of the Abyss', 2, 'skill', 'rare', 'enemy', 'eye',
    'Triple the target\'s Poison. Apply {weak} Weak.', { triplePoison: true, weak: 2 }, { cost: 1 }),
  C('pharos', 'Pharos Beacon', 3, 'power', 'rare', 'self', 'beacon',
    'Gain {energyEach} extra Glow every turn.', { power: 'pharos', energyEach: 1 }, { cost: 2 }),
  C('glass-armada', 'Glass Armada', 2, 'skill', 'rare', 'self', 'armada',
    'Gain {block} Block. Draw {draw} cards. Gain {energy} Glow.',
    { block: 8, draw: 2, energy: 1 }, { block: 11, draw: 3 }),
  C('drowned-choir', 'Drowned Choir', 2, 'power', 'rare', 'self', 'choir',
    'Whenever you play an Attack, apply {choirPoison} Poison to ALL enemies.',
    { power: 'choir', choirPoison: 1 }, { choirPoison: 2 }),
  C('final-flare', 'Final Flare', 0, 'attack', 'rare', 'all', 'finalflare',
    'Deal {dmg} damage to ALL enemies. Exhaust.', { dmg: 12, exhaust: true }, { dmg: 17 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function cardFx(card) {
  const def = CARD_BY_ID[card.id];
  return card.up ? { ...def.fx, ...def.up } : def.fx;
}

export function cardCost(card) {
  const fx = cardFx(card);
  return fx.cost ?? CARD_BY_ID[card.id].cost;
}

export function cardName(card) {
  return CARD_BY_ID[card.id].name + (card.up ? '+' : '');
}

export function cardText(card) {
  const fx = cardFx(card);
  return CARD_BY_ID[card.id].text.replace(/\{(\w+)\}/g, (_, key) =>
    `<b>${fx[key] ?? ''}</b>`);
}

let uidCounter = 1;
export function makeCard(id, up = false) {
  return { uid: uidCounter++, id, up };
}

export function starterDeck() {
  return [
    ...Array.from({ length: 5 }, () => makeCard('jab')),
    ...Array.from({ length: 4 }, () => makeCard('ward')),
    makeCard('flare'),
  ];
}

// Reward rolls: rarity odds improve after elites and deeper floors.
export function rollRewardCards(rng, count, floor, elite = false) {
  const pool = { common: [], uncommon: [], rare: [] };
  for (const card of CARDS) if (pool[card.rarity]) pool[card.rarity].push(card.id);
  const rareChance = (elite ? 0.16 : 0.04) + floor * 0.006;
  const uncommonChance = 0.34;
  const chosen = new Set();
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 80) {
    const roll = rng.next();
    const rarity = roll < rareChance ? 'rare'
      : roll < rareChance + uncommonChance ? 'uncommon' : 'common';
    const id = rng.pick(pool[rarity]);
    if (chosen.has(id)) continue;
    chosen.add(id);
    out.push(makeCard(id));
  }
  return out;
}
