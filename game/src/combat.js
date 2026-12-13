// The combat engine. Pure state transitions on (run, combat); every
// visible consequence is also pushed as an event so the renderer can
// float damage numbers and shake the right creature.

import { CARD_BY_ID, cardFx, cardCost } from './content-cards.js';
import { FOES, RELIC_BY_ID } from './content-foes.js';

let enemyUid = 1;

export function relicHooks(run) {
  const hooks = {};
  for (const id of run.relics) {
    for (const [k, v] of Object.entries(RELIC_BY_ID[id]?.hooks ?? {})) {
      hooks[k] = (hooks[k] ?? 0) + v;
    }
  }
  return hooks;
}

function rollIntent(rng, foe) {
  const def = FOES[foe.defId];
  let move = rng.weighted(def.moves.map((m) => [m, m.w ?? 1]));
  if (foe.lastMove === move && foe.repeat >= 2) {
    move = def.moves.find((m) => m !== move) ?? move;
  }
  foe.repeat = foe.lastMove === move ? (foe.repeat ?? 0) + 1 : 0;
  foe.lastMove = move;
  foe.intent = { ...move };
}

export function intentLabel(foe) {
  const m = foe.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    const dmg = Math.max(0, m.dmg + foe.str);
    return m.hits > 1 ? `${dmg}×${m.hits}` : `${dmg}`;
  }
  if (m.kind === 'defend') return `${m.block}`;
  if (m.kind === 'buff') return `+${m.str} STR`;
  const bits = [];
  if (m.weak) bits.push(`${m.weak} Weak`);
  if (m.frail) bits.push(`${m.frail} Frail`);
  if (m.vuln) bits.push(`${m.vuln} Vuln`);
  return bits.join(' · ');
}

export function startCombat(run, foeIds, rng) {
  const hooks = relicHooks(run);
  const combat = {
    enemies: foeIds.map((defId) => {
      const def = FOES[defId];
      const hp = rng.int(def.hp[0], def.hp[1]) + Math.floor(run.floor * 0.4);
      return {
        uid: enemyUid++, defId, name: def.name, art: def.art,
        hp, maxHp: hp, block: 0, str: 0, poison: 0, weak: 0, vuln: 0,
        thorns: def.thorns ?? 0, elite: !!def.elite, boss: !!def.boss,
        intent: null, lastMove: null, repeat: 0, dead: false,
      };
    }),
    draw: rng.shuffle(run.deck),
    hand: [], discard: [], exhaust: [],
    energy: 0, maxEnergy: 3 + (hooks.energyEach ?? 0),
    block: hooks.startBlock ?? 0,
    str: hooks.startStr ?? 0,
    weak: 0, frail: 0, vuln: 0,
    powers: {}, turn: 0, over: null,
    log: [],
  };
  for (const foe of combat.enemies) rollIntent(rng, foe);
  return combat;
}

export function drawCards(combat, rng, count, events) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.draw.length) {
      if (!combat.discard.length) return;
      combat.draw = rng.shuffle(combat.discard);
      combat.discard = [];
      events.push({ type: 'shuffle' });
    }
    combat.hand.push(combat.draw.pop());
  }
}

export function startPlayerTurn(run, combat, rng, events) {
  const hooks = relicHooks(run);
  combat.turn++;
  combat.block = combat.turn === 1 ? combat.block : 0;
  combat.energy = combat.maxEnergy + (combat.powers.pharos ?? 0);
  if (combat.turn === 1 && hooks.startEnergy) combat.energy += hooks.startEnergy;
  if (combat.powers.tideheart) combat.block += combat.powers.tideheart;
  if (combat.powers.storm) {
    const alive = combat.enemies.filter((e) => !e.dead);
    if (alive.length) {
      const target = rng.pick(alive);
      events.push({ type: 'power', text: 'Storm Lantern strikes!' });
      damageEnemy(run, combat, target, combat.powers.storm, events, true);
    }
  }
  const drawCount = 5 + (combat.turn === 1 ? (hooks.drawFirst ?? 0) : 0);
  drawCards(combat, rng, drawCount, events);
  checkOver(run, combat);
}

export function damageEnemy(run, combat, foe, base, events, ignoreStr = false) {
  if (foe.dead) return 0;
  let dmg = base + (ignoreStr ? 0 : combat.str);
  if (!ignoreStr && combat.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (foe.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked;
  const dealt = dmg - blocked;
  foe.hp -= dealt;
  events.push({ type: 'dmg', target: foe.uid, amount: dealt, blocked });
  if (foe.hp <= 0 && !foe.dead) {
    foe.dead = true;
    foe.hp = 0;
    events.push({ type: 'death', target: foe.uid, name: foe.name });
    combat.log.push(`${foe.name} sinks into the dark.`);
  }
  return dealt;
}

export function damagePlayer(run, combat, base, events, source = null) {
  let dmg = Math.max(0, base);
  if (combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.block, dmg);
  combat.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  events.push({ type: 'dmg', target: 'player', amount: dealt, blocked });
  if (source && relicHooks(run).thorns && !source.dead) {
    damageEnemy(run, combat, source, relicHooks(run).thorns, events, true);
  }
  if (run.hp <= 0) { run.hp = 0; combat.over = 'defeat'; }
  return dealt;
}

function applyPoison(run, combat, foe, stacks, events) {
  foe.poison += stacks + (relicHooks(run).poisonBonus ?? 0);
  events.push({ type: 'status', target: foe.uid, text: `☠ ${foe.poison}` });
}

export function playCard(run, combat, cardUid, targetUid, rng, events) {
  const index = combat.hand.findIndex((c) => c.uid === cardUid);
  if (index === -1 || combat.over) return false;
  const card = combat.hand[index];
  const def = CARD_BY_ID[card.id];
  const fx = cardFx(card);
  const cost = cardCost(card);
  if (cost > combat.energy) return false;

  const alive = combat.enemies.filter((e) => !e.dead);
  let target = alive.find((e) => e.uid === targetUid) ?? null;
  if (def.target === 'enemy' && !target) return false;

  combat.energy -= cost;
  combat.hand.splice(index, 1);
  events.push({ type: 'play', cardId: card.id, name: def.name });
  combat.log.push(`You play ${def.name}.`);

  if (fx.selfHarm) {
    run.hp = Math.max(1, run.hp - fx.selfHarm);
    events.push({ type: 'dmg', target: 'player', amount: fx.selfHarm, blocked: 0 });
  }
  if (fx.block) {
    let gain = fx.block + (fx.doubleBlock ? combat.block : 0);
    if (combat.frail > 0) gain = Math.floor(gain * 0.75);
    combat.block += gain;
    events.push({ type: 'block', target: 'player', amount: gain });
  }
  if (fx.str) {
    combat.str += fx.str;
    events.push({ type: 'status', target: 'player', text: `+${fx.str} STR` });
  }
  if (fx.heal) {
    run.hp = Math.min(run.maxHp, run.hp + fx.heal);
    events.push({ type: 'heal', target: 'player', amount: fx.heal });
  }
  if (fx.energy) combat.energy += fx.energy;
  if (fx.power) {
    const key = fx.power;
    const value = fx.powerDmg ?? fx.powerBlock ?? fx.energyEach ?? fx.choirPoison ?? 1;
    combat.powers[key] = (combat.powers[key] ?? 0) + value;
    events.push({ type: 'status', target: 'player', text: def.name });
  }

  const targets = def.target === 'all' ? alive
    : def.target === 'random' ? [null]
    : target ? [target] : [];

  if (fx.triplePoison && target) {
    target.poison *= 3;
    events.push({ type: 'status', target: target.uid, text: `☠ ${target.poison}` });
  }
  for (const t of targets) {
    const hits = fx.hits ?? 1;
    for (let h = 0; h < hits; h++) {
      const foe = t ?? rng.pick(combat.enemies.filter((e) => !e.dead));
      if (!foe) break;
      if (fx.dmg) {
        let base = fx.dmg;
        if (fx.bonus && foe.poison > 0) base += fx.bonus;
        damageEnemy(run, combat, foe, base, events);
        if (foe.thorns && !foe.dead) damagePlayer(run, combat, foe.thorns, events);
      }
    }
    const foe = t;
    if (foe && !foe.dead) {
      if (fx.poison) applyPoison(run, combat, foe, fx.poison, events);
      if (fx.weak) { foe.weak += fx.weak; events.push({ type: 'status', target: foe.uid, text: `${fx.weak} Weak` }); }
      if (fx.vuln) { foe.vuln += fx.vuln; events.push({ type: 'status', target: foe.uid, text: `${fx.vuln} Vuln` }); }
    }
  }
  if (def.type === 'attack' && combat.powers.choir) {
    for (const foe of combat.enemies.filter((e) => !e.dead)) {
      applyPoison(run, combat, foe, combat.powers.choir, events);
    }
  }
  if (fx.draw) drawCards(combat, rng, fx.draw, events);

  if (def.type === 'power' || fx.exhaust) combat.exhaust.push(card);
  else combat.discard.push(card);

  checkOver(run, combat);
  return true;
}

export function checkOver(run, combat) {
  if (combat.enemies.every((e) => e.dead)) combat.over = 'victory';
  if (run.hp <= 0) combat.over = 'defeat';
  return combat.over;
}

// Enemy phase, one foe at a time so the renderer can pace it.
export function enemyAct(run, combat, foe, rng, events) {
  if (foe.dead || combat.over) return;
  foe.block = 0;
  if (foe.poison > 0) {
    foe.hp -= foe.poison;
    events.push({ type: 'poison', target: foe.uid, amount: foe.poison });
    foe.poison = Math.max(0, foe.poison - 1);
    if (foe.hp <= 0) {
      foe.dead = true; foe.hp = 0;
      events.push({ type: 'death', target: foe.uid, name: foe.name });
      combat.log.push(`${foe.name} dissolves in venom.`);
      checkOver(run, combat);
      return;
    }
  }
  const move = foe.intent;
  events.push({ type: 'enemyAct', target: foe.uid, kind: move.kind });
  if (move.kind === 'attack') {
    const hits = move.hits ?? 1;
    for (let h = 0; h < hits; h++) {
      let dmg = move.dmg + foe.str;
      if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
      damagePlayer(run, combat, dmg, events, foe);
      if (combat.over) break;
    }
    combat.log.push(`${foe.name} strikes for ${move.dmg + foe.str}${hits > 1 ? `×${hits}` : ''}.`);
  } else if (move.kind === 'defend') {
    foe.block += move.block;
    events.push({ type: 'block', target: foe.uid, amount: move.block });
    combat.log.push(`${foe.name} braces behind its shell.`);
  } else if (move.kind === 'buff') {
    foe.str += move.str;
    events.push({ type: 'status', target: foe.uid, text: `+${move.str} STR` });
    combat.log.push(`${foe.name} swells with strength.`);
  } else if (move.kind === 'debuff') {
    if (move.weak) combat.weak += move.weak;
    if (move.frail) combat.frail += move.frail;
    if (move.vuln) combat.vuln += move.vuln;
    events.push({ type: 'status', target: 'player', text: intentLabel(foe) });
    combat.log.push(`${foe.name} dims your lantern.`);
  }
  if (foe.weak > 0) foe.weak--;
  if (foe.vuln > 0) foe.vuln--;
  rollIntent(rng, foe);
  checkOver(run, combat);
}

export function endPlayerTurn(run, combat) {
  combat.discard.push(...combat.hand);
  combat.hand = [];
  if (combat.weak > 0) combat.weak--;
  if (combat.frail > 0) combat.frail--;
  if (combat.vuln > 0) combat.vuln--;
}
