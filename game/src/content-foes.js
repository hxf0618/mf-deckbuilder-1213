// Enemies, relics and events: the things that live in the trench.
// An enemy is a move table; the combat engine rolls its next intent from
// the table, so the icon above its head is always the truth.

const F = (id, name, art, hp, moves, extra = {}) =>
  ({ id, name, art, hp, moves, ...extra });

export const FOES = {
  gloamEel: F('gloamEel', 'Gloam Eel', 'eel', [21, 26], [
    { kind: 'attack', dmg: 6, w: 3 },
    { kind: 'attack', dmg: 4, hits: 2, w: 2 },
    { kind: 'debuff', weak: 1, w: 1 },
  ]),
  choirJelly: F('choirJelly', 'Choir Jelly', 'jelly', [18, 23], [
    { kind: 'attack', dmg: 5, w: 2 },
    { kind: 'debuff', frail: 1, w: 2 },
    { kind: 'defend', block: 8, w: 1 },
  ]),
  rustCrab: F('rustCrab', 'Rust Crab', 'crab', [28, 35], [
    { kind: 'attack', dmg: 8, w: 3 },
    { kind: 'defend', block: 10, w: 2 },
    { kind: 'attack', dmg: 11, w: 1 },
  ]),
  paleSnail: F('paleSnail', 'Pale Snail', 'snail', [25, 32], [
    { kind: 'defend', block: 12, w: 2 },
    { kind: 'attack', dmg: 7, w: 2 },
    { kind: 'buff', str: 2, w: 1 },
  ]),
  inkSquid: F('inkSquid', 'Ink Squid', 'squid', [23, 30], [
    { kind: 'attack', dmg: 4, hits: 2, w: 3 },
    { kind: 'debuff', weak: 2, w: 1 },
    { kind: 'attack', dmg: 9, w: 2 },
  ]),
  urchinSaint: F('urchinSaint', 'Urchin Saint', 'urchin', [33, 40], [
    { kind: 'attack', dmg: 10, w: 2 },
    { kind: 'buff', str: 3, w: 1 },
    { kind: 'defend', block: 9, w: 2 },
  ], { thorns: 2 }),
  // elites
  paleAngler: F('paleAngler', 'The Pale Angler', 'angler', [70, 80], [
    { kind: 'attack', dmg: 11, w: 3 },
    { kind: 'attack', dmg: 5, hits: 3, w: 2 },
    { kind: 'debuff', vuln: 2, w: 1 },
    { kind: 'buff', str: 2, w: 1 },
  ], { elite: true }),
  bellWarden: F('bellWarden', 'Bell Warden', 'warden', [78, 88], [
    { kind: 'attack', dmg: 13, w: 2 },
    { kind: 'defend', block: 16, w: 2 },
    { kind: 'attack', dmg: 7, hits: 2, w: 2 },
  ], { elite: true }),
  // boss
  drownedBell: F('drownedBell', 'The Drowned Bell', 'bellboss', [138, 150], [
    { kind: 'attack', dmg: 14, w: 3 },
    { kind: 'attack', dmg: 6, hits: 3, w: 2 },
    { kind: 'debuff', weak: 1, frail: 1, w: 1 },
    { kind: 'buff', str: 2, w: 1 },
    { kind: 'defend', block: 18, w: 1 },
  ], { boss: true }),
};

// Encounter tables by depth: [foe ids, weight]
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['drownedBell'];
  if (kind === 'elite') return [rng.pick(['paleAngler', 'bellWarden'])];
  const early = [
    [['gloamEel'], 3], [['choirJelly'], 2], [['rustCrab'], 2],
    [['gloamEel', 'choirJelly'], 2], [['paleSnail'], 2],
  ];
  const mid = [
    [['inkSquid'], 3], [['rustCrab', 'choirJelly'], 2],
    [['urchinSaint'], 2], [['gloamEel', 'gloamEel'], 2],
    [['inkSquid', 'choirJelly'], 2], [['paleSnail', 'gloamEel'], 2],
  ];
  const late = [
    [['urchinSaint', 'inkSquid'], 3], [['rustCrab', 'rustCrab'], 2],
    [['inkSquid', 'inkSquid'], 2], [['urchinSaint', 'choirJelly'], 2],
    [['paleSnail', 'inkSquid'], 2],
  ];
  const table = floor <= 3 ? early : floor <= 7 ? mid : late;
  return rng.weighted(table);
}

const R = (id, name, glyph, desc, hooks) => ({ id, name, glyph, desc, hooks });

export const RELICS = [
  R('brass-compass', 'Brass Compass', '🧭', 'Start each combat with 6 Block.', { startBlock: 6 }),
  R('salt-heart', 'Salt Heart', '🧂', 'Heal 4 HP after each combat.', { healAfter: 4 }),
  R('wide-wick', 'Wide Wick', '🕯', 'Draw 1 extra card on the first turn of combat.', { drawFirst: 1 }),
  R('iron-keel', 'Iron Keel', '⚓', 'Start each combat with 1 Strength.', { startStr: 1 }),
  R('pearl-purse', 'Pearl Purse', '🦪', 'Gain 25% more gold from combat.', { goldBonus: 0.25 }),
  R('barnacle-crown', 'Barnacle Crown', '👑', 'Gain 2 Thorns.', { thorns: 2 }),
  R('storm-bottle', 'Storm Bottle', '🍾', 'Start each combat with 1 extra Glow.', { startEnergy: 1 }),
  R('deep-lens', 'Deep Lens', '🔭', 'Card rewards offer 4 cards instead of 3.', { extraChoice: 1 }),
  R('tide-ledger', 'Tide Ledger', '📖', 'Shop prices are 20% lower.', { discount: 0.2 }),
  R('venom-vial', 'Venom Vial', '🧪', 'Your Poison applies 1 extra stack.', { poisonBonus: 1 }),
  R('hull-plate', 'Hull Plate', '🛡', 'Raise Max HP by 12.', { maxHp: 12 }),
  R('second-lantern', 'Second Lantern', '🏮', 'Gain 1 extra Glow every turn.', { energyEach: 1 }),
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function rollRelic(rng, owned) {
  const pool = RELICS.filter((r) => !owned.includes(r.id));
  return pool.length ? rng.pick(pool).id : null;
}

export const EVENTS = [
  {
    id: 'shrine', title: 'A Shrine of Teeth',
    body: 'A ring of shark teeth circles a still pool. Something glints at the bottom. The water is very cold, and very patient.',
    choices: [
      { label: 'Reach in', hint: 'Lose 8 HP. Gain a relic.', fx: { hp: -8, relic: true } },
      { label: 'Leave an offering', hint: 'Pay 40 gold. Heal 18 HP.', fx: { gold: -40, heal: 18 } },
      { label: 'Walk away', hint: 'Nothing happens.', fx: {} },
    ],
  },
  {
    id: 'wreck', title: 'The Sunken Post',
    body: 'A mail satchel from a ship that sank a century ago. The letters inside are dry. One envelope has your name on it, in your handwriting.',
    choices: [
      { label: 'Open it', hint: 'Add a random rare card to your deck.', fx: { rareCard: true } },
      { label: 'Burn it unread', hint: 'Gain 60 gold from the satchel clasp.', fx: { gold: 60 } },
      { label: 'Leave it', hint: 'Nothing happens.', fx: {} },
    ],
  },
  {
    id: 'choir', title: 'The Rehearsal',
    body: 'Jellyfish drift in a slow circle, humming a chord that makes your lantern flame lean toward them. They seem to be waiting for a fourth voice.',
    choices: [
      { label: 'Hum along', hint: 'Upgrade 2 random cards.', fx: { upgradeRandom: 2 } },
      { label: 'Cover your ears', hint: 'Heal 12 HP in the quiet.', fx: { heal: 12 } },
    ],
  },
  {
    id: 'gambler', title: 'The Drowned Gambler',
    body: 'A skeleton in a fine coat sits at a stone table, shuffling a deck that never gets wet. It gestures at the empty chair.',
    choices: [
      { label: 'Play a hand', hint: '50%: gain 90 gold. 50%: lose 10 HP.', fx: { gamble: true } },
      { label: 'Buy its deck', hint: 'Pay 50 gold. Remove a card from your deck.', fx: { gold: -50, removeCard: true } },
      { label: 'Decline', hint: 'Nothing happens.', fx: {} },
    ],
  },
  {
    id: 'garden', title: 'A Garden of Glass',
    body: 'Glass flowers grow from the silt, each holding a bead of light. Picking one would be easy. The garden might not mind. Gardens rarely say.',
    choices: [
      { label: 'Pick a flower', hint: 'Raise Max HP by 6 and heal 6.', fx: { maxHp: 6, heal: 6 } },
      { label: 'Pick them all', hint: 'Gain 75 gold. Lose 6 HP to the thorns.', fx: { gold: 75, hp: -6 } },
    ],
  },
];
