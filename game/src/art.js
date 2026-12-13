// All art is hand-drawn inline SVG: the Keeper, the trench creatures,
// and the little motifs printed on cards. No image files, no network.

const grad = (u, stops) =>
  `<defs><linearGradient id="g${u}" x1="0" y1="0" x2="0" y2="1">` +
  stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('') +
  `</linearGradient></defs>`;

const eye = (x, y, r = 5, c = '#ffe9a8') =>
  `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="${c}" opacity=".25"/>` +
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>` +
  `<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#10131c"/>`;

const teeth = (x, y, n, w, h, flip = 1) =>
  Array.from({ length: n }, (_, i) =>
    `<path d="M${x + i * w} ${y} l${w / 2} ${h * flip} l${w / 2} ${-h * flip} Z" fill="#e8e4d2"/>`).join('');

const CREATURES = {
  keeper: (u) => `
    ${grad(u, [[0, '#3d6b7a'], [1, '#16262e']])}
    <path d="M100 18 C66 30 54 74 50 148 L150 148 C146 74 134 30 100 18Z" fill="url(#g${u})"/>
    <path d="M100 18 C66 30 54 74 50 148 L74 148 C76 84 84 44 100 18Z" fill="#0e1b21" opacity=".55"/>
    <ellipse cx="100" cy="58" rx="27" ry="31" fill="#0a1218"/>
    ${eye(90, 56, 4, '#ffd98a')}${eye(110, 56, 4, '#ffd98a')}
    <path d="M62 96 Q100 112 138 96 L134 118 Q100 130 66 118Z" fill="#274b57"/>
    <path d="M132 92 Q158 84 164 104" stroke="#8a6b3f" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="166" cy="116" r="26" fill="#ffca6a" opacity=".28"/>
    <rect x="154" y="100" width="24" height="32" rx="5" fill="#2b2118" stroke="#c9a35c" stroke-width="3"/>
    <circle cx="166" cy="116" r="8" fill="#ffe6a8"/>
    <path d="M154 100 L166 88 L178 100" fill="none" stroke="#c9a35c" stroke-width="3"/>`,

  eel: (u) => `
    ${grad(u, [[0, '#4f8f7b'], [1, '#173d33']])}
    <path d="M14 118 C60 60 84 138 128 84 C146 62 160 52 186 54 C196 55 196 74 184 80
             C150 96 138 140 96 136 C56 132 40 140 14 132Z" fill="url(#g${u})"/>
    <path d="M40 108 C76 74 96 124 132 84" stroke="#9fe8c8" stroke-width="4" fill="none" opacity=".6"/>
    <path d="M84 92 L70 62 L104 78Z" fill="#2c6650"/>
    <path d="M120 108 L112 140 L140 118Z" fill="#2c6650"/>
    ${eye(172, 64, 5, '#b8ffd9')}
    ${teeth(158, 80, 4, 7, 9)}`,

  jelly: (u) => `
    ${grad(u, [[0, '#c9a7eb'], [1, '#5b3a8a']])}
    ${Array.from({ length: 7 }, (_, i) => {
      const x = 52 + i * 16;
      return `<path d="M${x} 78 C${x - 12} 104 ${x + 12} 122 ${x - 4} 150" stroke="#a97fd6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`;
    }).join('')}
    <path d="M38 82 C38 34 66 14 100 14 C134 14 162 34 162 82 C138 70 122 88 100 76 C78 88 62 70 38 82Z" fill="url(#g${u})" opacity=".92"/>
    <ellipse cx="100" cy="46" rx="34" ry="20" fill="#e9d5ff" opacity=".35"/>
    ${eye(84, 56, 4, '#f3e8ff')}${eye(116, 56, 4, '#f3e8ff')}
    <circle cx="66" cy="36" r="4" fill="#ffe9a8"/><circle cx="132" cy="30" r="3" fill="#ffe9a8"/>
    <circle cx="104" cy="24" r="3" fill="#ffe9a8"/>`,

  crab: (u) => `
    ${grad(u, [[0, '#b0623f'], [1, '#5e2c1c']])}
    ${[0, 1, 2].map((i) => `
      <path d="M52 ${104 + i * 12} L18 ${118 + i * 12} L10 146" stroke="#7a3d24" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M148 ${104 + i * 12} L182 ${118 + i * 12} L190 146" stroke="#7a3d24" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')}
    <ellipse cx="100" cy="92" rx="58" ry="42" fill="url(#g${u})"/>
    <path d="M52 78 Q100 56 148 78" stroke="#e09a6a" stroke-width="5" fill="none" opacity=".7"/>
    <circle cx="34" cy="52" r="24" fill="#8a4a2b"/><path d="M34 52 L14 30 L44 34Z" fill="#a85a34"/>
    <circle cx="166" cy="52" r="24" fill="#8a4a2b"/><path d="M166 52 L186 30 L156 34Z" fill="#a85a34"/>
    <path d="M84 56 L80 34 M116 56 L120 34" stroke="#7a3d24" stroke-width="5" stroke-linecap="round"/>
    ${eye(80, 30, 5, '#ffd9a8')}${eye(120, 30, 5, '#ffd9a8')}
    <path d="M78 108 Q100 118 122 108" stroke="#2e160d" stroke-width="5" fill="none" stroke-linecap="round"/>`,

  snail: (u) => `
    ${grad(u, [[0, '#d9c9a3'], [1, '#8a744a']])}
    <path d="M22 140 C40 112 84 104 128 112 C162 118 182 128 184 140Z" fill="#b8c4b0"/>
    <circle cx="92" cy="78" r="58" fill="url(#g${u})"/>
    <path d="M92 78 m-44 0 a44 44 0 1 1 44 44 a32 32 0 1 0 -32 -32 a20 20 0 1 1 20 20 a10 10 0 1 0 -10 -10"
      stroke="#6e5836" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M150 116 C164 92 168 76 164 56 M166 118 C182 98 188 84 186 66" stroke="#b8c4b0" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${eye(163, 50, 5, '#fff3cf')}${eye(186, 60, 5, '#fff3cf')}`,

  squid: (u) => `
    ${grad(u, [[0, '#e08bb0'], [1, '#7c3560']])}
    ${Array.from({ length: 6 }, (_, i) => {
      const x = 58 + i * 17;
      return `<path d="M${x} 96 C${x - 16} 120 ${x + 14} 132 ${x - 6} 152" stroke="#b45d8c" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    }).join('')}
    <path d="M100 6 C138 34 146 74 138 104 L62 104 C54 74 62 34 100 6Z" fill="url(#g${u})"/>
    <path d="M62 44 C36 40 26 58 34 76 C48 70 58 60 62 44Z" fill="#a04a78"/>
    <path d="M138 44 C164 40 174 58 166 76 C152 70 142 60 138 44Z" fill="#a04a78"/>
    ${eye(80, 82, 7, '#ffe3f0')}${eye(120, 82, 7, '#ffe3f0')}
    <circle cx="100" cy="34" r="5" fill="#ffd9ec" opacity=".8"/>`,

  urchin: (u) => `
    ${grad(u, [[0, '#5a4a7a'], [1, '#241a3a']])}
    ${Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      const x1 = 100 + Math.cos(a) * 40, y1 = 82 + Math.sin(a) * 40;
      const x2 = 100 + Math.cos(a) * 74, y2 = 82 + Math.sin(a) * 70;
      return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#3a2c58" stroke-width="6" stroke-linecap="round"/>`;
    }).join('')}
    <circle cx="100" cy="82" r="46" fill="url(#g${u})"/>
    <circle cx="100" cy="82" r="46" fill="none" stroke="#8a74c4" stroke-width="3" opacity=".6"/>
    ${eye(100, 76, 9, '#e6dcff')}
    <path d="M82 106 Q100 114 118 106" stroke="#cbbcf2" stroke-width="4" fill="none" stroke-linecap="round"/>`,

  angler: (u) => `
    ${grad(u, [[0, '#54687e'], [1, '#1c2735']])}
    <path d="M28 96 C28 52 66 30 112 36 C156 42 184 66 186 92 C184 122 148 142 104 142
             C60 142 28 128 28 96Z" fill="url(#g${u})"/>
    <path d="M40 108 C80 128 140 126 178 100 C160 132 60 140 40 108Z" fill="#0f1824"/>
    ${teeth(52, 112, 9, 13, 14, -1)}${teeth(58, 96, 8, 13, 12)}
    <path d="M96 38 C104 12 132 4 152 14" stroke="#8aa2ba" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="156" cy="16" r="20" fill="#ffe9a8" opacity=".3"/>
    <circle cx="156" cy="16" r="8" fill="#ffe9a8"/>
    ${eye(74, 66, 6, '#ffe9a8')}
    <path d="M30 84 L6 62 L12 104Z" fill="#33465c"/>
    <path d="M118 128 L104 152 L140 140Z" fill="#33465c"/>`,

  warden: (u) => `
    ${grad(u, [[0, '#7a8a5a'], [1, '#33402a']])}
    <path d="M52 78 L20 118 L38 132 L62 100Z" fill="#46543a"/>
    <path d="M148 78 L180 118 L162 132 L138 100Z" fill="#46543a"/>
    <path d="M100 12 C132 12 148 44 150 92 L158 126 L42 126 L50 92 C52 44 68 12 100 12Z" fill="url(#g${u})"/>
    <path d="M42 126 L158 126 L164 142 L36 142Z" fill="#57684a"/>
    <circle cx="100" cy="148" r="10" fill="#2c3824"/>
    <path d="M62 52 Q100 36 138 52" stroke="#b9c99a" stroke-width="5" fill="none" opacity=".7"/>
    ${eye(82, 74, 5, '#eaf5c8')}${eye(118, 74, 5, '#eaf5c8')}
    <path d="M78 104 L92 96 L104 108 L118 98" stroke="#1e2818" stroke-width="5" fill="none" stroke-linecap="round"/>`,

  bellboss: (u) => `
    ${grad(u, [[0, '#8a6f4d'], [1, '#3a2c1c']])}
    ${Array.from({ length: 5 }, (_, i) => {
      const x = 44 + i * 28;
      return `<path d="M${x} 118 C${x - 14} 134 ${x + 12} 142 ${x - 4} 156" stroke="#54402a" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    }).join('')}
    <circle cx="100" cy="14" r="10" fill="none" stroke="#c9a35c" stroke-width="6"/>
    <path d="M100 22 C140 22 158 58 160 100 L170 124 L30 124 L40 100 C42 58 60 22 100 22Z" fill="url(#g${u})"/>
    <path d="M30 124 L170 124 L176 138 L24 138Z" fill="#6e5836"/>
    <path d="M58 44 Q100 30 142 44 M50 84 Q100 68 150 84" stroke="#d9bc82" stroke-width="5" fill="none" opacity=".65"/>
    <path d="M118 30 L106 58 L124 76 L108 104" stroke="#241a10" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${eye(78, 66, 7, '#ffe9a8')}
    <ellipse cx="100" cy="128" rx="34" ry="10" fill="#120d08"/>`,
};

let artUid = 0;
export function creatureSvg(kind, cls = '') {
  const draw = CREATURES[kind] ?? CREATURES.eel;
  return `<svg class="creature ${cls}" viewBox="0 0 200 160" aria-hidden="true">${draw(++artUid)}</svg>`;
}

// Card motifs: one bold glyph-path per theme, drawn in a glowing disc.
const MOTIFS = {
  harpoon: 'M30 78 L74 30 M74 30 l-16 2 M74 30 l-2 16 M38 70 l-8 14',
  hooks: 'M36 26 v34 a12 12 0 0 0 24 0 M64 26 v34 a12 12 0 0 0 24 0',
  sting: 'M50 16 C62 36 62 54 50 84 C38 54 38 36 50 16Z M50 84 v8',
  wave: 'M14 44 q12 -16 24 0 t24 0 t24 0 M14 66 q12 -16 24 0 t24 0 t24 0',
  shell: 'M50 50 m-30 0 a30 30 0 1 1 30 30 a20 20 0 1 0 -20 -20 a10 10 0 1 1 10 10',
  gull: 'M16 58 q18 -22 34 -4 q16 -18 34 4 M50 54 v22 M42 84 h16',
  anchor: 'M50 18 v56 M32 34 h36 M24 56 a26 26 0 0 0 52 0 M24 56 l-6 -12 M24 56 l12 -4 M76 56 l6 -12 M76 56 l-12 -4',
  salt: 'M30 30 l40 40 M70 30 L30 70 M50 18 v64 M18 50 h64',
  oil: 'M50 16 C64 38 72 50 72 64 a22 22 0 1 1 -44 0 C28 50 36 38 50 16Z',
  breath: 'M20 40 h44 a12 12 0 1 0 -12 -12 M14 62 h56 a12 12 0 1 1 -12 12',
  barnacle: 'M28 78 a14 14 0 0 1 4 -27 a18 18 0 0 1 34 -6 a14 14 0 0 1 12 33Z',
  wick: 'M50 84 V52 M50 52 C40 40 40 28 50 16 C60 28 60 40 50 52Z',
  eel: 'M16 66 C36 36 52 84 72 48 C78 38 84 34 90 36 M84 30 l8 6 -10 4',
  shards: 'M30 84 L44 30 L54 62 L66 22 L76 84 M22 84 h60',
  undertow: 'M50 50 m-34 0 a34 34 0 1 1 34 34 a22 22 0 1 0 -22 -22',
  bloom: 'M50 84 V56 M50 56 C34 52 26 38 30 24 C44 26 52 38 50 56 C48 38 56 26 70 24 C74 38 66 52 50 56Z',
  pressure: 'M50 18 v30 M34 36 l16 16 16 -16 M20 74 h60 M28 86 h44',
  mirror: 'M50 16 a26 32 0 1 0 0.01 0 M50 80 v10 M36 92 h28',
  wind: 'M14 50 q26 -26 52 0 q-26 20 -52 0 M30 72 q20 -16 40 0',
  storm: 'M54 14 L30 54 h18 L42 88 L72 44 H52Z',
  heart: 'M50 84 C22 62 20 38 36 28 C46 22 50 30 50 36 C50 30 54 22 64 28 C80 38 78 62 50 84Z',
  bait: 'M50 18 v30 M50 48 a16 16 0 1 1 -16 16 M34 64 l-8 10',
  bell: 'M50 20 C66 20 72 38 73 58 L78 72 H22 L27 58 C28 38 34 20 50 20Z M42 84 a8 8 0 0 0 16 0',
  leviathan: 'M14 62 C30 34 62 26 88 44 C72 50 70 62 80 74 C54 84 26 80 14 62Z M68 46 h.01',
  eye: 'M12 50 C30 26 70 26 88 50 C70 74 30 74 12 50Z M50 50 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0',
  beacon: 'M42 88 L50 34 L58 88 M34 88 h32 M50 34 L18 20 M50 34 L82 20 M50 34 V14',
  armada: 'M28 70 L36 44 H64 L72 70 M50 44 V22 M50 22 l16 8 -16 6 M18 82 q10 -8 20 0 t20 0 t20 0',
  choir: 'M36 78 V30 l34 -8 v44 M36 78 a10 8 0 1 1 -0.01 0 M70 66 a10 8 0 1 1 -0.01 0',
  flare: 'M50 12 L58 40 L86 32 L64 52 L84 72 L56 64 L50 90 L44 64 L16 72 L36 52 L14 32 L42 40Z',
  finalflare: 'M50 8 L57 38 L88 26 L65 48 L90 66 L59 62 L66 92 L50 68 L34 92 L41 62 L10 66 L35 48 L12 26 L43 38Z',
  ward: 'M50 14 L80 26 V50 C80 72 66 84 50 92 C34 84 20 72 20 50 V26Z M50 30 v44',
};

export function motifSvg(art) {
  const d = MOTIFS[art] ?? MOTIFS.flare;
  return `<svg class="motif" viewBox="0 0 100 100" aria-hidden="true">` +
    `<path d="${d}" fill="none" stroke="currentColor" stroke-width="5" ` +
    `stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export const NODE_GLYPHS = {
  fight: '⚔', elite: '☠', rest: '🔥', shop: '⚖', event: '?',
  treasure: '◆', boss: '♛', start: '⚓',
};

export const NODE_LABELS = {
  fight: 'Fight', elite: 'Elite', rest: 'Rest', shop: 'Shop',
  event: 'Unknown', treasure: 'Treasure', boss: 'The Drowned Bell',
};
