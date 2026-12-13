// Screen builders: pure functions from game state to HTML strings.
// main.js owns the state and binds every [data-act] click by delegation.

import { CARD_BY_ID, CARD_TYPES, cardCost, cardName, cardText } from './content-cards.js';
import { RELIC_BY_ID } from './content-foes.js';
import { creatureSvg, motifSvg, NODE_GLYPHS, NODE_LABELS } from './art.js';
import { intentLabel } from './combat.js';
import { MAP_ROWS, reachableFrom } from './mapgen.js';

export const esc = (s) => String(s).replace(/[&<>"]/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(card, opts = {}) {
  const def = CARD_BY_ID[card.id];
  const cost = cardCost(card);
  const classes = ['card', `rarity-${def.rarity}`, `type-${def.type}`,
    opts.cls ?? '', opts.selected ? 'selected' : '',
    opts.unaffordable ? 'unaffordable' : ''].join(' ');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const act = opts.act ? ` data-act="${opts.act}" data-uid="${card.uid}"` : '';
  return `<div class="${classes}"${style}${act} role="button" tabindex="-1"
      title="${esc(def.name)} — ${esc(def.text.replace(/\{(\w+)\}/g, ''))}">
    <div class="card-cost">${cost}</div>
    <div class="card-name">${esc(cardName(card))}</div>
    <div class="card-art">${motifSvg(def.art)}</div>
    <div class="card-type">${CARD_TYPES[def.type]}${def.target === 'all' ? ' · ALL' : ''}</div>
    <div class="card-text">${cardText(card)}</div>
    ${opts.price != null ? `<div class="card-price">🪙 ${opts.price}</div>` : ''}
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ''}
  </div>`;
}

export function topBar(S) {
  const { run } = S;
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.desc)}">${r.glyph}</span>`;
  }).join('');
  return `<header id="topbar">
    <div class="brand">🏮 ABYSSAL LANTERN</div>
    <div class="stat hp" title="Health">♥ ${run.hp}<span class="dim">/${run.maxHp}</span></div>
    <div class="stat gold" title="Gold">🪙 ${run.gold}</div>
    <div class="stat" title="Depth">▼ Depth ${run.floor + 1}</div>
    <div class="relics">${relics || '<span class="dim small">no relics yet</span>'}</div>
    <div class="spacer"></div>
    <button class="chip" data-act="view-deck" title="View your deck (D)">🂠 Deck ${run.deck.length}</button>
    <button class="chip" data-act="view-map" title="View the descent map">🗺 Map</button>
    <div class="stat dim small">seed ${S.seed}</div>
  </header>`;
}

function statusPills(list) {
  return list.filter(Boolean).map(([label, cls]) =>
    `<span class="pill ${cls}">${label}</span>`).join('');
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <span>${hp} / ${maxHp}</span></div>`;
}

const INTENT_ICONS = { attack: '⚔', defend: '🛡', buff: '⬆', debuff: '🌀' };

export function combatScreen(S) {
  const { run, combat } = S;
  const targeting = S.selectedUid != null &&
    CARD_BY_ID[combat.hand.find((c) => c.uid === S.selectedUid)?.id]?.target === 'enemy';

  const enemies = combat.enemies.map((foe) => {
    if (foe.dead) return `<div class="foe dead" data-foe="${foe.uid}">
      <div class="foe-name dim">${esc(foe.name)}</div><div class="sunk">sunk</div></div>`;
    const intent = foe.intent;
    return `<div class="foe ${targeting ? 'targetable' : ''} ${foe.boss ? 'boss' : ''}"
        data-act="target-foe" data-uid="${foe.uid}">
      <div class="intent intent-${intent.kind}" title="Intent: ${intent.kind}">
        ${INTENT_ICONS[intent.kind]} ${esc(intentLabel(foe))}
      </div>
      <div class="foe-art">${creatureSvg(foe.art)}</div>
      <div class="foe-name">${esc(foe.name)}${foe.elite ? ' <span class="elite-tag">ELITE</span>' : ''}</div>
      ${hpBar(foe.hp, foe.maxHp, 'foe-hp')}
      <div class="pills">${statusPills([
        foe.block > 0 && [`🛡 ${foe.block}`, 'block'],
        foe.poison > 0 && [`☠ ${foe.poison} Poison`, 'poison'],
        foe.str !== 0 && [`${foe.str > 0 ? '+' : ''}${foe.str} STR`, 'str'],
        foe.weak > 0 && [`${foe.weak} Weak`, 'debuff'],
        foe.vuln > 0 && [`${foe.vuln} Vuln`, 'debuff'],
        foe.thorns > 0 && [`🌵 ${foe.thorns}`, 'thorns'],
      ])}</div>
    </div>`;
  }).join('');

  const n = combat.hand.length;
  const hand = combat.hand.map((card, i) => {
    const rot = (i - (n - 1) / 2) * 4.5;
    const lift = Math.abs(i - (n - 1) / 2) * 7;
    return cardHtml(card, {
      act: 'play-card', key: i + 1,
      selected: card.uid === S.selectedUid,
      unaffordable: cardCost(card) > combat.energy,
      style: `transform: rotate(${rot}deg) translateY(${lift}px); z-index:${i + 1}`,
    });
  }).join('');

  const log = combat.log.slice(-4).map((l) => `<div>${esc(l)}</div>`).join('');
  const powers = Object.keys(combat.powers).length
    ? `<div class="pills">${Object.entries(combat.powers).map(([k, v]) =>
        `<span class="pill power">✦ ${k} ${v}</span>`).join('')}</div>` : '';

  return `<section id="combat">
    <div id="combat-log">${log}</div>
    <div id="arena">
      <div id="keeper" data-foe="player">
        <div class="foe-art keeper-art">${creatureSvg('keeper')}</div>
        <div class="foe-name">The Lantern Keeper</div>
        ${hpBar(run.hp, run.maxHp, 'keeper-hp')}
        <div class="pills">${statusPills([
          combat.block > 0 && [`🛡 ${combat.block} Block`, 'block'],
          combat.str !== 0 && [`${combat.str > 0 ? '+' : ''}${combat.str} STR`, 'str'],
          combat.weak > 0 && [`${combat.weak} Weak`, 'debuff'],
          combat.frail > 0 && [`${combat.frail} Frail`, 'debuff'],
          combat.vuln > 0 && [`${combat.vuln} Vuln`, 'debuff'],
        ])}</div>
        ${powers}
      </div>
      <div id="foes">${enemies}</div>
    </div>
    <div id="hand-row">
      <div class="pile" data-act="view-draw" title="Draw pile">
        <div class="pile-card draw-pile">🂠</div><span>Draw ${combat.draw.length}</span>
      </div>
      <div id="energy-orb" title="Glow: energy to play cards">
        <div class="energy-num">${combat.energy}<span>/${combat.maxEnergy + (combat.powers.pharos ?? 0)}</span></div>
        <div class="energy-label">GLOW</div>
      </div>
      <div id="hand">${hand || '<div class="dim hand-empty">No cards in hand</div>'}</div>
      <div id="turn-box">
        <div class="turn-label">Turn ${combat.turn}</div>
        <button id="end-turn" data-act="end-turn" ${S.busy ? 'disabled' : ''}>End Turn ⏎</button>
        <div class="hint">${targeting ? 'Choose a target…' : 'Click a card · keys 1–9 · Space ends turn'}</div>
      </div>
      <div class="pile-stack">
        <div class="pile small" data-act="view-discard" title="Discard pile">
          <div class="pile-card discard-pile">🂠</div><span>Discard ${combat.discard.length}</span>
        </div>
        <div class="pile small" data-act="view-exhaust" title="Exhausted cards">
          <div class="pile-card exhaust-pile">✦</div><span>Exhaust ${combat.exhaust.length}</span>
        </div>
      </div>
    </div>
  </section>`;
}

export function mapScreen(S, overlay = false) {
  const { map, currentId } = S;
  const reachable = new Set(overlay ? [] : reachableFrom(map, currentId));
  const W = 640, H = 628;
  const pos = (node) => ({
    x: 70 + node.col * 125 + node.jitter * 60,
    y: 28 + node.row * 45,
  });
  let lines = '';
  for (const node of map.nodes.values()) {
    const a = pos(node);
    for (const nextId of node.next) {
      const b = pos(map.nodes.get(nextId));
      const hot = node.id === currentId && reachable.has(nextId);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        class="map-line ${hot ? 'hot' : ''} ${node.visited && map.nodes.get(nextId).visited ? 'walked' : ''}"/>`;
    }
  }
  const nodes = [...map.nodes.values()].map((node) => {
    const p = pos(node);
    const state = node.id === currentId ? 'current'
      : reachable.has(node.id) ? 'reachable'
      : node.visited ? 'visited' : '';
    const act = reachable.has(node.id) && !overlay
      ? ` data-act="enter-node" data-id="${node.id}"` : '';
    return `<div class="map-node type-${node.type} ${state}"${act}
        style="left:${p.x}px; top:${p.y}px"
        title="${NODE_LABELS[node.type]} — depth ${node.row + 1}">
      <span class="node-glyph">${NODE_GLYPHS[node.type]}</span>
      ${node.type === 'boss' ? '<span class="boss-label">THE DROWNED BELL</span>' : ''}
    </div>`;
  }).join('');

  const legend = ['fight', 'elite', 'rest', 'shop', 'event', 'treasure', 'boss']
    .map((t) => `<div class="legend-row"><span class="legend-dot type-${t}">${NODE_GLYPHS[t]}</span>${NODE_LABELS[t]}</div>`)
    .join('');

  return `<section id="map-screen">
    <aside id="map-side">
      <h2>The Descent</h2>
      <p class="dim">Twelve depths of drowned rooms, then the Bell that
      tolls for the trench. Choose your route: elites guard relics,
      rest sites mend and sharpen, and every card you take stays in
      your deck for the whole run.</p>
      ${legend}
      <p class="dim small">Glowing rooms are reachable. The run ends
      when the Bell falls — or when your lantern goes out.</p>
      ${overlay ? '<button class="big-btn" data-act="close-modal">Back</button>' : ''}
    </aside>
    <div id="map-board" style="width:${W}px;height:${H}px">
      <svg width="${W}" height="${H}">${lines}</svg>
      ${nodes}
      <div class="depth-tag" style="top:20px">shallows</div>
      <div class="depth-tag" style="bottom:8px">the trench floor</div>
    </div>
  </section>`;
}

export function rewardScreen(S) {
  const r = S.reward;
  const cards = r.cards.map((card) =>
    cardHtml(card, { act: 'take-card', cls: 'big' })).join('');
  return `<section class="center-screen">
    <h1 class="screen-title">${r.title}</h1>
    <div class="reward-loot">
      ${r.gold ? `<span class="loot">🪙 +${r.gold} gold</span>` : ''}
      ${r.relic ? `<span class="loot">${RELIC_BY_ID[r.relic].glyph}
        <b>${esc(RELIC_BY_ID[r.relic].name)}</b> — ${esc(RELIC_BY_ID[r.relic].desc)}</span>` : ''}
      ${r.healed ? `<span class="loot">♥ healed ${r.healed}</span>` : ''}
    </div>
    <p class="dim">Add a card to your deck (${S.run.deck.length} cards), or skip to keep it lean.</p>
    <div class="card-row">${cards}</div>
    <button class="big-btn ghost" data-act="skip-card">Skip card →</button>
  </section>`;
}

export function shopScreen(S) {
  const shop = S.shop;
  const cards = shop.cards.map((item) => item.sold
    ? '<div class="card big sold-out">SOLD</div>'
    : cardHtml(item.card, { act: 'buy-card', cls: 'big', price: item.price })).join('');
  const relic = shop.relic
    ? `<div class="shop-relic" data-act="buy-relic">
         <div class="shop-relic-glyph">${RELIC_BY_ID[shop.relic.id].glyph}</div>
         <b>${esc(RELIC_BY_ID[shop.relic.id].name)}</b>
         <p>${esc(RELIC_BY_ID[shop.relic.id].desc)}</p>
         <div class="card-price">🪙 ${shop.relic.price}</div>
       </div>`
    : '<div class="shop-relic sold-out">SOLD</div>';
  return `<section class="center-screen">
    <h1 class="screen-title">⚖ The Tide-Market</h1>
    <p class="dim">A crab in spectacles weighs your gold. “No refunds below the thermocline.”</p>
    <div class="card-row">${cards}${relic}</div>
    <div class="btn-row">
      <button class="big-btn" data-act="shop-remove" ${shop.removed || S.run.gold < shop.removePrice ? 'disabled' : ''}>
        ✂ Remove a card — 🪙 ${shop.removePrice}</button>
      <button class="big-btn ghost" data-act="leave-room">Leave →</button>
    </div>
  </section>`;
}

export function restScreen(S) {
  if (S.restMode === 'upgrade') {
    const cards = S.run.deck.filter((c) => !c.up).map((card) =>
      cardHtml(card, { act: 'upgrade-card', cls: 'mini' })).join('');
    return `<section class="center-screen">
      <h1 class="screen-title">🔥 Sharpen by Lanternlight</h1>
      <p class="dim">Choose a card to upgrade for the rest of the run.</p>
      <div class="card-grid">${cards || '<p class="dim">Every card is already upgraded.</p>'}</div>
      <button class="big-btn ghost" data-act="rest-back">← Back</button>
    </section>`;
  }
  const heal = Math.floor(S.run.maxHp * 0.3);
  return `<section class="center-screen">
    <h1 class="screen-title">🔥 A Dry Alcove</h1>
    <p class="dim">For once, the water stops at the doorway. Your lantern
    burns steady. Rest, or work?</p>
    <div class="choice-row">
      <button class="choice-card" data-act="rest-heal">
        <div class="choice-glyph">♥</div><b>Rest</b>
        <p>Heal ${heal} HP (30% of max).</p></button>
      <button class="choice-card" data-act="rest-upgrade">
        <div class="choice-glyph">⚒</div><b>Sharpen</b>
        <p>Upgrade a card in your deck.</p></button>
    </div>
  </section>`;
}

export function eventScreen(S) {
  const ev = S.event;
  const choices = ev.choices.map((choice, i) =>
    `<button class="choice-card wide" data-act="event-choice" data-i="${i}">
       <b>${esc(choice.label)}</b><p>${esc(choice.hint)}</p></button>`).join('');
  return `<section class="center-screen">
    <h1 class="screen-title">? ${esc(ev.title)}</h1>
    <p class="event-body">${esc(ev.body)}</p>
    <div class="choice-col">${choices}</div>
  </section>`;
}

export function messageScreen(S) {
  return `<section class="center-screen">
    <h1 class="screen-title">${esc(S.message.title)}</h1>
    <p class="event-body">${esc(S.message.body)}</p>
    <button class="big-btn" data-act="leave-room">Descend →</button>
  </section>`;
}

export function endScreen(S) {
  const { run, stats } = S;
  const won = S.screen === 'victory';
  const deckList = [...run.deck]
    .sort((a, b) => cardName(a).localeCompare(cardName(b)))
    .map((card) => `<span class="deck-chip rarity-${CARD_BY_ID[card.id].rarity}">${esc(cardName(card))}</span>`)
    .join('');
  const relics = run.relics.map((id) =>
    `<span class="deck-chip">${RELIC_BY_ID[id].glyph} ${esc(RELIC_BY_ID[id].name)}</span>`).join('');
  return `<section class="center-screen end-screen">
    <div class="end-art">${creatureSvg(won ? 'keeper' : 'bellboss')}</div>
    <h1 class="screen-title ${won ? 'win' : 'lose'}">
      ${won ? '🔔 The Bell Falls Silent' : '🕯 The Lantern Goes Out'}</h1>
    <p class="event-body">${won
      ? 'The last toll rolls across the trench floor and dies. Above you, impossibly far, the surface is getting lighter. You kept the light. That was the whole job.'
      : 'The water closes over the glass. Somewhere below, the Bell tolls once, politely, and the trench keeps your deck.'}</p>
    <div class="stat-grid">
      <div><b>${stats.floors}</b><span>depths descended</span></div>
      <div><b>${stats.kills}</b><span>creatures sunk</span></div>
      <div><b>${stats.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
      <div><b>${run.relics.length}</b><span>relics carried</span></div>
      <div><b>${run.gold}</b><span>gold unspent</span></div>
    </div>
    <div class="end-deck"><div class="dim small">FINAL DECK</div>${deckList}</div>
    ${relics ? `<div class="end-deck"><div class="dim small">RELICS</div>${relics}</div>` : ''}
    <button class="big-btn" data-act="new-run">↻ New Descent</button>
  </section>`;
}

export function titleScreen(S) {
  return `<section id="title-screen">
    <div class="title-art">${creatureSvg('keeper')}</div>
    <h1 class="game-title">ABYSSAL<br>LANTERN</h1>
    <p class="tagline">A roguelike deckbuilder in a drowned trench.
    Twelve depths of branching rooms, a deck you build card by card,
    and a bell at the bottom that must not toll.</p>
    <div class="howto">
      <div>🂠 <b>Build</b> — win fights, draft 1 of 3 cards, sharpen at rest sites</div>
      <div>⚔ <b>Read intents</b> — every creature shows its next move; block, poison or burst</div>
      <div>🏮 <b>Glow</b> — 3 energy a turn, draw 5, discard the rest. Keys 1–9, Space ends turn</div>
    </div>
    <button class="big-btn huge" data-act="start-run">Begin the Descent ▼</button>
    <p class="dim small">seed ${S.seed} · add ?seed=N to the address for a repeatable run</p>
  </section>`;
}

export function modalHtml(S) {
  if (!S.modal) return '';
  if (S.modal.kind === 'map') {
    return `<div id="modal-backdrop"><div id="modal-box wide">
      ${mapScreen(S, true)}</div></div>`;
  }
  const { title, cards, act } = S.modal;
  const grid = cards.length
    ? cards.map((card) => cardHtml(card, { cls: 'mini', act })).join('')
    : '<p class="dim">Nothing here.</p>';
  return `<div id="modal-backdrop" data-act="close-modal">
    <div id="modal-box">
      <div class="modal-head"><h2>${esc(title)}</h2>
        <button class="chip" data-act="close-modal">✕ Close</button></div>
      <div class="card-grid">${grid}</div>
    </div></div>`;
}
