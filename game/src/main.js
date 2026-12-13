// Abyssal Lantern — game state machine and input.
// Screens are built by screens.js; combat rules live in combat.js;
// this file decides what happens next and paces the animations.

import { makeRng, seedFromText } from './rng.js';
import { CARD_BY_ID, makeCard, rollRewardCards, starterDeck } from './content-cards.js';
import { EVENTS, encounterFor, rollRelic } from './content-foes.js';
import { generateMap, reachableFrom } from './mapgen.js';
import {
  startCombat, startPlayerTurn, playCard, enemyAct, endPlayerTurn, relicHooks,
} from './combat.js';
import {
  topBar, combatScreen, mapScreen, rewardScreen, shopScreen, restScreen,
  eventScreen, messageScreen, endScreen, titleScreen, modalHtml,
} from './screens.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const SEED = seedParam != null ? seedFromText(seedParam) : (Math.random() * 1e9) >>> 0;

const S = {
  screen: 'title', seed: seedParam ?? SEED, rng: makeRng(SEED),
  run: null, map: null, currentId: null, combat: null,
  selectedUid: null, reward: null, shop: null, event: null,
  message: null, modal: null, restMode: null, busy: false,
  stats: { floors: 0, kills: 0, cardsPlayed: 0 },
};

const app = document.getElementById('app');
const fxLayer = document.getElementById('fx');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function newRun() {
  S.rng = makeRng(SEED);
  S.run = {
    hp: 78, maxHp: 78, gold: 99, floor: 0,
    deck: starterDeck(), relics: [],
  };
  S.map = generateMap(S.rng);
  S.currentId = null;
  S.combat = null;
  S.selectedUid = null;
  S.modal = null;
  S.stats = { floors: 0, kills: 0, cardsPlayed: 0 };
}

function render() {
  const screens = {
    title: () => titleScreen(S),
    map: () => mapScreen(S),
    combat: () => combatScreen(S),
    reward: () => rewardScreen(S),
    shop: () => shopScreen(S),
    rest: () => restScreen(S),
    event: () => eventScreen(S),
    message: () => messageScreen(S),
    victory: () => endScreen(S),
    defeat: () => endScreen(S),
  };
  const bar = S.screen === 'title' ? '' : topBar(S);
  app.innerHTML = bar + screens[S.screen]() + modalHtml(S);
}

let toastTimer = null;
function toast(text) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    document.getElementById('stage').appendChild(el);
  }
  el.textContent = text;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2300);
}

// Floating combat numbers, positioned over the creature they hit.
function showEvents(events) {
  const stage = document.getElementById('stage');
  const stageRect = stage.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  for (const ev of events) {
    if (ev.type === 'play') sfx.card();
    if (ev.type === 'dmg' && ev.amount > 0) (ev.target === 'player' ? sfx.hurt : sfx.hit)();
    if (ev.type === 'block') sfx.block();
    if (ev.type === 'poison') sfx.poison();
    const targetEl = ev.target != null
      ? app.querySelector(`[data-foe="${ev.target}"]`) : null;
    if (!targetEl) continue;
    if (ev.type === 'dmg' || ev.type === 'poison') {
      targetEl.classList.remove('shake');
      void targetEl.offsetWidth;
      targetEl.classList.add('shake');
    }
    let text = null, cls = '';
    if (ev.type === 'dmg') {
      text = ev.amount > 0 ? `-${ev.amount}` : 'blocked';
      cls = ev.amount > 0 ? 'dmg' : 'blocked';
      if (ev.blocked > 0 && ev.amount > 0) text += ` (🛡${ev.blocked})`;
    } else if (ev.type === 'poison') { text = `☠ -${ev.amount}`; cls = 'poison'; }
    else if (ev.type === 'heal') { text = `+${ev.amount} ♥`; cls = 'heal'; }
    else if (ev.type === 'block') { text = `🛡 +${ev.amount}`; cls = 'blocked'; }
    else if (ev.type === 'status') { text = ev.text; cls = 'status'; }
    else if (ev.type === 'death') { text = '☠ sunk'; cls = 'status'; }
    if (!text) continue;
    const rect = targetEl.getBoundingClientRect();
    const floater = document.createElement('div');
    floater.className = `floater ${cls}`;
    floater.textContent = text;
    floater.style.left = `${(rect.left + rect.width / 2 - stageRect.left) / scale + (Math.random() * 44 - 22)}px`;
    floater.style.top = `${(rect.top - stageRect.top) / scale + 66}px`;
    fxLayer.appendChild(floater);
    setTimeout(() => floater.remove(), 1200);
  }
}

// ---------- run flow ----------

function enterNode(id) {
  const node = S.map.nodes.get(id);
  if (!node) return;
  node.visited = true;
  S.currentId = id;
  S.run.floor = node.row;
  S.stats.floors = Math.max(S.stats.floors, node.row + 1);
  S.selectedUid = null;
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    beginFight(node.type);
  } else if (node.type === 'rest') {
    S.screen = 'rest'; S.restMode = null; render();
  } else if (node.type === 'shop') {
    openShop(); S.screen = 'shop'; render();
  } else if (node.type === 'event') {
    S.event = S.rng.pick(EVENTS); S.screen = 'event'; render();
  } else if (node.type === 'treasure') {
    const relic = rollRelic(S.rng, S.run.relics);
    const gold = S.rng.int(35, 70);
    S.run.gold += gold;
    if (relic) gainRelic(relic);
    sfx.coin();
    S.message = {
      title: '◆ A Cache in the Silt',
      body: `Half-buried in black sand: ${gold} gold${relic ? ' and a relic wrapped in oilcloth' : ''}. The trench provides, occasionally, and always at a price you have not seen yet.`,
    };
    S.screen = 'message'; render();
  }
}

function gainRelic(id) {
  S.run.relics.push(id);
  if (id === 'hull-plate') { S.run.maxHp += 12; S.run.hp += 12; }
}

function beginFight(kind) {
  const foes = encounterFor(S.rng, S.run.floor, kind);
  S.combat = startCombat(S.run, foes, S.rng);
  S.combat.kind = kind;
  const events = [];
  startPlayerTurn(S.run, S.combat, S.rng, events);
  S.screen = 'combat';
  if (kind === 'boss') sfx.bell();
  render();
  showEvents(events);
}

async function afterCombat() {
  const kind = S.combat.kind;
  S.stats.kills += S.combat.enemies.length;
  if (S.combat.over === 'defeat') {
    sfx.lose();
    await sleep(1100);
    S.screen = 'defeat'; render();
    return;
  }
  if (kind === 'boss') {
    sfx.win(); sfx.bell();
    await sleep(1100);
    S.screen = 'victory'; render();
    return;
  }
  const hooks = relicHooks(S.run);
  let gold = kind === 'elite' ? S.rng.int(55, 85) : S.rng.int(18, 38);
  gold = Math.round(gold * (1 + (hooks.goldBonus ?? 0)));
  S.run.gold += gold;
  let healed = 0;
  if (hooks.healAfter) {
    healed = Math.min(hooks.healAfter, S.run.maxHp - S.run.hp);
    S.run.hp += healed;
  }
  let relic = null;
  if (kind === 'elite') {
    relic = rollRelic(S.rng, S.run.relics);
    if (relic) gainRelic(relic);
  }
  const choices = 3 + (hooks.extraChoice ?? 0);
  S.reward = {
    title: kind === 'elite' ? '☠ Elite Sunk!' : '⚔ Victory',
    gold, relic, healed,
    cards: rollRewardCards(S.rng, choices, S.run.floor, kind === 'elite'),
  };
  sfx.coin();
  S.screen = 'reward';
  render();
}

function openShop() {
  const hooks = relicHooks(S.run);
  const discount = 1 - (hooks.discount ?? 0);
  const price = (base) => Math.round(base * discount);
  const cards = rollRewardCards(S.rng, 3, S.run.floor + 2).map((card) => ({
    card, sold: false,
    price: price({ common: 55, uncommon: 85, rare: 150 }[CARD_BY_ID[card.id].rarity]),
  }));
  const relicId = rollRelic(S.rng, S.run.relics);
  S.shop = {
    cards,
    relic: relicId ? { id: relicId, price: price(160) } : null,
    removePrice: price(75), removed: false,
  };
}

function applyEventFx(fx) {
  const notes = [];
  if (fx.gold) {
    if (fx.gold < 0 && S.run.gold < -fx.gold) return 'You cannot afford that.';
    S.run.gold += fx.gold;
    notes.push(fx.gold > 0 ? `+${fx.gold} gold` : `${fx.gold} gold`);
  }
  if (fx.hp) { S.run.hp = Math.max(1, S.run.hp + fx.hp); notes.push(`${fx.hp} HP`); }
  if (fx.heal) {
    const healed = Math.min(fx.heal, S.run.maxHp - S.run.hp);
    S.run.hp += healed; notes.push(`healed ${healed} HP`);
  }
  if (fx.maxHp) { S.run.maxHp += fx.maxHp; notes.push(`+${fx.maxHp} Max HP`); }
  if (fx.relic) {
    const relic = rollRelic(S.rng, S.run.relics);
    if (relic) { gainRelic(relic); notes.push('a relic joins your belt'); }
  }
  if (fx.rareCard) {
    const [card] = rollRewardCards(S.rng, 1, 12, true);
    S.run.deck.push(card);
    notes.push(`${CARD_BY_ID[card.id].name} added to your deck`);
  }
  if (fx.upgradeRandom) {
    const plain = S.rng.shuffle(S.run.deck.filter((c) => !c.up));
    plain.slice(0, fx.upgradeRandom).forEach((c) => { c.up = true; });
    notes.push(`${Math.min(fx.upgradeRandom, plain.length)} cards upgraded`);
  }
  if (fx.gamble) {
    if (S.rng.chance(0.5)) { S.run.gold += 90; notes.push('the skeleton bows: +90 gold'); }
    else { S.run.hp = Math.max(1, S.run.hp - 10); notes.push('it wins: -10 HP'); }
  }
  return notes.length ? `Result: ${notes.join(' · ')}.` : 'You move on, lantern held high.';
}

// ---------- combat actions ----------

function tryPlayCard(cardUid) {
  if (S.busy || S.screen !== 'combat') return;
  const card = S.combat.hand.find((c) => c.uid === cardUid);
  if (!card) return;
  const def = CARD_BY_ID[card.id];
  if (def.target === 'enemy') {
    S.selectedUid = S.selectedUid === cardUid ? null : cardUid;
    render();
    return;
  }
  resolvePlay(cardUid, null);
}

async function resolvePlay(cardUid, targetUid) {
  const events = [];
  const ok = playCard(S.run, S.combat, cardUid, targetUid, S.rng, events);
  if (!ok) { toast('Not enough Glow for that card.'); return; }
  S.stats.cardsPlayed++;
  S.selectedUid = null;
  render();
  showEvents(events);
  if (S.combat.over) {
    S.busy = true;
    await sleep(950);
    S.busy = false;
    afterCombat();
  }
}

async function endTurn() {
  if (S.busy || S.screen !== 'combat' || S.combat.over) return;
  S.busy = true;
  S.selectedUid = null;
  endPlayerTurn(S.run, S.combat);
  render();
  for (const foe of S.combat.enemies) {
    if (foe.dead || S.combat.over) continue;
    await sleep(640);
    const events = [];
    enemyAct(S.run, S.combat, foe, S.rng, events);
    render();
    showEvents(events);
  }
  if (S.combat.over) {
    await sleep(950);
    S.busy = false;
    afterCombat();
    return;
  }
  await sleep(420);
  const events = [];
  startPlayerTurn(S.run, S.combat, S.rng, events);
  S.busy = false;
  render();
  showEvents(events);
  if (S.combat.over) afterCombat();
}

// ---------- click delegation ----------

const actions = {
  'start-run': () => { newRun(); S.screen = 'map'; render(); },
  'new-run': () => {
    const url = new URL(location.href);
    url.searchParams.set('seed', String((Math.random() * 1e9) >>> 0));
    url.searchParams.delete('shot');
    location.href = url.toString();
  },
  'enter-node': (el) => enterNode(el.dataset.id),
  'leave-room': () => { S.screen = 'map'; S.modal = null; render(); },
  'play-card': (el) => tryPlayCard(Number(el.dataset.uid)),
  'target-foe': (el) => {
    if (S.selectedUid != null) resolvePlay(S.selectedUid, Number(el.dataset.uid));
  },
  'end-turn': () => endTurn(),
  'take-card': (el) => {
    const card = S.reward.cards.find((c) => c.uid === Number(el.dataset.uid));
    if (card) S.run.deck.push(card);
    sfx.card();
    S.screen = 'map'; render();
    toast(`${CARD_BY_ID[card.id].name} added to your deck.`);
  },
  'skip-card': () => { S.screen = 'map'; render(); },
  'buy-card': (el) => {
    const item = S.shop.cards.find((i) => i.card.uid === Number(el.dataset.uid));
    if (!item || item.sold) return;
    if (S.run.gold < item.price) { toast('Not enough gold.'); return; }
    S.run.gold -= item.price;
    item.sold = true;
    S.run.deck.push(item.card);
    sfx.coin(); render();
  },
  'buy-relic': () => {
    if (!S.shop.relic) return;
    if (S.run.gold < S.shop.relic.price) { toast('Not enough gold.'); return; }
    S.run.gold -= S.shop.relic.price;
    gainRelic(S.shop.relic.id);
    S.shop.relic = null;
    sfx.coin(); render();
  },
  'shop-remove': () => {
    S.modal = { title: '✂ Remove a card from your deck', cards: S.run.deck, act: 'shop-remove-card' };
    render();
  },
  'shop-remove-card': (el) => {
    const uid = Number(el.dataset.uid);
    S.run.deck = S.run.deck.filter((c) => c.uid !== uid);
    S.run.gold -= S.shop.removePrice;
    S.shop.removed = true;
    S.modal = null;
    render();
    toast('Card removed. The deck breathes easier.');
  },
  'rest-heal': () => {
    const heal = Math.floor(S.run.maxHp * 0.3);
    S.run.hp = Math.min(S.run.maxHp, S.run.hp + heal);
    S.screen = 'map'; render();
    toast(`Rested. Healed ${heal} HP.`);
  },
  'rest-upgrade': () => { S.restMode = 'upgrade'; render(); },
  'rest-back': () => { S.restMode = null; render(); },
  'upgrade-card': (el) => {
    const card = S.run.deck.find((c) => c.uid === Number(el.dataset.uid));
    if (card) card.up = true;
    S.restMode = null;
    S.screen = 'map'; render();
    toast(`${CARD_BY_ID[card.id].name}+ — sharper now.`);
  },
  'event-choice': (el) => {
    const choice = S.event.choices[Number(el.dataset.i)];
    if (choice.fx.removeCard) {
      if (S.run.gold < 50) { toast('Not enough gold.'); return; }
      S.run.gold -= 50;
      S.modal = { title: '✂ The gambler takes a card', cards: S.run.deck, act: 'event-remove-card' };
      render();
      return;
    }
    const result = applyEventFx(choice.fx);
    S.message = { title: S.event.title, body: result };
    S.screen = 'message'; render();
  },
  'event-remove-card': (el) => {
    const uid = Number(el.dataset.uid);
    S.run.deck = S.run.deck.filter((c) => c.uid !== uid);
    S.modal = null;
    S.message = { title: 'The Drowned Gambler', body: 'It fans your deck, plucks one card, and shuffles it into its own. Fair is fair.' };
    S.screen = 'message'; render();
  },
  'view-deck': () => {
    S.modal = { title: `🂠 Your Deck — ${S.run.deck.length} cards`, cards: S.run.deck };
    render();
  },
  'view-draw': () => {
    S.modal = { title: `Draw pile — ${S.combat.draw.length} cards (shuffled)`, cards: [...S.combat.draw].sort((a, b) => a.id.localeCompare(b.id)) };
    render();
  },
  'view-discard': () => {
    S.modal = { title: `Discard pile — ${S.combat.discard.length} cards`, cards: S.combat.discard };
    render();
  },
  'view-exhaust': () => {
    S.modal = { title: `Exhausted — ${S.combat.exhaust.length} cards`, cards: S.combat.exhaust };
    render();
  },
  'view-map': () => {
    if (S.screen === 'map') return;
    S.modal = { kind: 'map' };
    render();
  },
  'close-modal': (el, event) => {
    if (el.id === 'modal-backdrop' && event.target !== el) return;
    S.modal = null; render();
  },
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-act]');
  if (!el) return;
  const handler = actions[el.dataset.act];
  if (handler) handler(el, event);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (S.modal) { S.modal = null; render(); }
    else if (S.selectedUid != null) { S.selectedUid = null; render(); }
    return;
  }
  if (S.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    actions['start-run'](); return;
  }
  if (S.screen !== 'combat' || S.modal) return;
  if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); endTurn(); }
  else if (/^[1-9]$/.test(event.key)) {
    const card = S.combat.hand[Number(event.key) - 1];
    if (card) tryPlayCard(card.uid);
  } else if (event.key.toLowerCase() === 'd') actions['view-deck']();
});

// ---------- stage dressing: fit-to-window, bubbles, light rays ----------

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

function dressStage() {
  const rng = makeRng(SEED ^ 0x9e3779b9);
  const layer = document.getElementById('bubbles');
  let html = '';
  for (let i = 0; i < 42; i++) {
    const size = rng.int(3, 13);
    html += `<span class="bubble" style="left:${rng.int(0, 1270)}px;bottom:-20px;` +
      `width:${size}px;height:${size}px;animation-duration:${rng.int(9, 22)}s;` +
      `animation-delay:-${rng.int(0, 20)}s"></span>`;
  }
  for (const left of [180, 520, 900]) {
    html += `<span class="ray" style="left:${left}px"></span>`;
  }
  layer.innerHTML = html;
}

// ---------- deterministic screenshot setups (?shot=…&seed=N) ----------

function shotSetup(kind) {
  newRun();
  const { run } = S;
  run.hp = 54; run.maxHp = 78; run.gold = 187; run.floor = 5;
  run.relics = ['brass-compass', 'venom-vial', 'wide-wick', 'hull-plate'];
  run.deck.push(
    makeCard('twin-hooks'), makeCard('brine-sting', true), makeCard('venom-bloom'),
    makeCard('undertow'), makeCard('tide-step'), makeCard('eel-whip'),
    makeCard('storm-lantern'), makeCard('shell-crack'),
  );
  // Walk a visited path down to depth 6 so the map tells a story.
  let nodeId = reachableFrom(S.map, null)[0];
  for (let row = 0; row <= 5; row++) {
    const node = S.map.nodes.get(nodeId);
    node.visited = true;
    S.currentId = nodeId;
    nodeId = node.next[0];
  }
  S.stats = { floors: 6, kills: 9, cardsPlayed: 47 };

  if (kind === 'map') {
    S.screen = 'map';
  } else if (kind === 'combat') {
    S.combat = startCombat(run, ['paleAngler', 'choirJelly'], S.rng);
    S.combat.kind = 'elite';
    const c = S.combat;
    c.turn = 3; c.energy = 3; c.block = 8; c.str = 1;
    const handIds = ['brine-sting', 'undertow', 'ward', 'eel-whip', 'oil-slick'];
    c.hand = handIds.map((id) => {
      const i = c.draw.findIndex((card) => card.id === id);
      return i >= 0 ? c.draw.splice(i, 1)[0] : makeCard(id);
    });
    c.discard = c.draw.splice(0, 4);
    c.exhaust = [makeCard('blood-bait')];
    const [angler, jelly] = c.enemies;
    angler.hp = 61; angler.poison = 7; angler.vuln = 1;
    angler.intent = { kind: 'attack', dmg: 11 };
    jelly.hp = 19; jelly.block = 8;
    jelly.intent = { kind: 'debuff', frail: 1 };
    c.log = [
      'The Pale Angler dims its lure, waiting.',
      'You play Venom Bloom. ☠ 7 Poison.',
      'Choir Jelly braces behind a shell of light.',
    ];
    S.screen = 'combat';
  } else if (kind === 'reward') {
    S.reward = {
      title: '☠ Elite Sunk!',
      gold: 84, relic: 'second-lantern', healed: 0,
      cards: [makeCard('leviathan'), makeCard('glass-armada'), makeCard('drowned-choir')],
    };
    S.screen = 'reward';
  } else if (kind === 'end') {
    run.hp = 23; run.gold = 142; run.floor = 12;
    run.relics.push('second-lantern');
    run.deck.push(makeCard('leviathan'), makeCard('abyss-gaze', true), makeCard('final-flare'));
    S.stats = { floors: 13, kills: 21, cardsPlayed: 118 };
    S.screen = 'victory';
  }
}

dressStage();
fitStage();
const shot = params.get('shot');
if (shot) shotSetup(shot);
render();
