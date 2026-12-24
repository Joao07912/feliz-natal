'use strict';
// Núcleo: tela em resolução nativa baixa, escala inteira, entrada, cenas, fonte bitmap.

const N = {
  W: 216, H: 400, S: 1, t: 0, dt: 0, cena: null, cv: null, ctx: null,
  shake: 0, pausa: false
};

// ---------- Paleta (quente, saturada; contornos em vinho escuro em vez de preto) ----------
const C = {
  ink: '#1e1220', ink2: '#33202f', vinho: '#4c2235',
  branco: '#fff7ec', creme: '#f6e3c4', areia: '#e8c48f', bege: '#c9a074',
  pele: '#f2b38a', pele2: '#d98763', pele3: '#b5664a', peleM: '#c98a5e', peleM2: '#a3633f', peleE: '#8a5536', peleE2: '#663a24',
  verm: '#e0443e', verm2: '#a82d36', verm3: '#6e1d2c', rosa: '#f07aa0', rosa2: '#c4507c', rosa3: '#ffb3c8',
  lar: '#f28c38', lar2: '#c25e24', ouro: '#ffd25e', ouro2: '#e8a33a', ouro3: '#b8732a',
  verde: '#6fbf4a', verde2: '#3f8f3c', verde3: '#24603a', verde4: '#163f2e', lima: '#b3e05a',
  agua: '#3fb6d9', agua2: '#2779b0', agua3: '#1d4f86', ciano: '#8fe3ef',
  azul: '#4a6fd9', azul2: '#33459e', azul3: '#232a66', roxo: '#7b4ab8', roxo2: '#55308a', roxo3: '#331d5c',
  noite: '#1a1838', noite2: '#2a2557', lilas: '#b48ae0', lilas2: '#8a62c0',
  cinza: '#a8a2b0', cinza2: '#76708a', cinza3: '#4e4a62', cinza4: '#35324a',
  mad: '#b8703f', mad2: '#8a4b2c', mad3: '#5e2f1f', mad4: '#d8955a',
  pedra: '#c9b8a8', pedra2: '#9c8a80', pedra3: '#6e5e5c'
};

// ---------- Cor ----------
const COR = {
  rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; },
  hex(r, g, b) { return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1); },
  mix(a, b, t) { const A = COR.rgb(a), B = COR.rgb(b); return COR.hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); },
  esc(a, t) { return COR.mix(a, C.ink, t); },
  clara(a, t) { return COR.mix(a, '#fff8e8', t); }
};

// ---------- Canvas utilitários ----------
// Arte em alta: a imagem tem k pixels reais por pixel lógico; width/height ficam lógicos.
function marcarHD(c, k, w, h) {
  Object.defineProperty(c, 'width', { value: w, configurable: true, writable: true });
  Object.defineProperty(c, 'height', { value: h, configurable: true, writable: true });
  c._k = k; return c;
}
function telaHD(w, h, fn) { return tela(w, h, fn, Math.min(4, N.S || 1)); }
function tela(w, h, fn, k) {
  k = k || 1;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  if (k > 1) { x.scale(k, k); marcarHD(c, k, w, h); }
  if (fn) fn(x, c);
  return c;
}
(() => {
  const P = CanvasRenderingContext2D.prototype, di = P.drawImage;
  P.drawImage = function (im, a, b, c, d, e, f, g, h) {
    const k = im && im._k;
    if (!k) return arguments.length === 3 ? di.call(this, im, a, b) : arguments.length === 5 ? di.call(this, im, a, b, c, d) : di.call(this, im, a, b, c, d, e, f, g, h);
    const sm = this.imageSmoothingEnabled; this.imageSmoothingEnabled = true; this.imageSmoothingQuality = 'high';
    if (arguments.length === 3) di.call(this, im, 0, 0, im.width * k, im.height * k, a, b, im.width, im.height);
    else if (arguments.length === 5) di.call(this, im, 0, 0, im.width * k, im.height * k, a, b, c, d);
    else di.call(this, im, a * k, b * k, c * k, d * k, e, f, g, h);
    this.imageSmoothingEnabled = sm;
  };
})();
// retângulo / pixel numa cor
CanvasRenderingContext2D.prototype.r = function (x, y, w, h, c) { if (c) this.fillStyle = c; this.fillRect(x | 0, y | 0, w | 0, h | 0); };
CanvasRenderingContext2D.prototype.p = function (x, y, c) { if (c) this.fillStyle = c; this.fillRect(x | 0, y | 0, 1, 1); };
// linha de pixels (Bresenham)
CanvasRenderingContext2D.prototype.ln = function (x0, y0, x1, y1, c) {
  x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; if (c) this.fillStyle = c;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { this.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
};
// elipse cheia pixelada
CanvasRenderingContext2D.prototype.el = function (cx, cy, rx, ry, c) {
  if (c) this.fillStyle = c;
  for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + .5) * (ry + .5))))); this.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
};
// dither 50% num retângulo
CanvasRenderingContext2D.prototype.dit = function (x, y, w, h, c, fase) {
  if (c) this.fillStyle = c; fase = fase || 0;
  for (let j = 0; j < h; j++) for (let i = (j + fase) & 1; i < w; i += 2) this.fillRect(x + i, y + j, 1, 1);
};

function flipH(c) { return tela(c.width, c.height, x => { x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); }, c._k); }

// Contorno automático: pixel vazio vizinho de pixel cheio vira versão escura do vizinho.
function contorno(c, forca) {
  forca = forca == null ? 0.78 : forca;
  const w = c.width, h = c.height, x = c.getContext('2d'), d = x.getImageData(0, 0, w, h), s = d.data, o = new Uint8ClampedArray(s);
  const ink = COR.rgb(C.ink);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4; if (s[k + 3] > 0) continue;
    let viz = -1;
    for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const kk = (jj * w + ii) * 4; if (s[kk + 3] > 200) { viz = kk; if (b === -1) break; } }
    if (viz < 0) continue;
    o[k] = s[viz] + (ink[0] - s[viz]) * forca; o[k + 1] = s[viz + 1] + (ink[1] - s[viz + 1]) * forca; o[k + 2] = s[viz + 2] + (ink[2] - s[viz + 2]) * forca; o[k + 3] = 255;
  }
  d.data.set(o); x.putImageData(d, 0, 0); return c;
}

// Sprite a partir de grade de caracteres. pal: { letra: cor }. '.' = vazio.
function grade(rows, pal, opt) {
  opt = opt || {};
  const m = opt.margem == null ? 1 : opt.margem;
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = tela(w + m * 2, h + m * 2, x => {
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.' || ch === ' ') continue; const col = pal[ch]; if (!col) continue; x.p(i + m, j + m, col); } });
  });
  if (opt.contorno !== false) contorno(c, opt.forca);
  return c;
}

// ---------- RNG ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeIO = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// ---------- Fonte bitmap (feita à mão; 7px de altura de maiúscula, acentos desenhados) ----------
const FONTE = (() => {
  // linhas separadas por '/', 9 linhas: 0-6 corpo de maiúscula, 2-6 minúscula, 7-8 descendente
  const G = {
    A: '.11./1..1/1..1/1111/1..1/1..1/1..1', B: '111./1..1/1..1/111./1..1/1..1/111.', C: '.111/1.../1.../1.../1.../1.../.111',
    D: '111./1..1/1..1/1..1/1..1/1..1/111.', E: '1111/1.../1.../111./1.../1.../1111', F: '1111/1.../1.../111./1.../1.../1...',
    G: '.111/1.../1.../1.11/1..1/1..1/.111', H: '1..1/1..1/1..1/1111/1..1/1..1/1..1', I: '111/.1./.1./.1./.1./.1./111',
    J: '..11/...1/...1/...1/1..1/1..1/.11.', K: '1..1/1.1./11../1.../11../1.1./1..1', L: '1.../1.../1.../1.../1.../1.../1111',
    M: '1...1/11.11/1.1.1/1.1.1/1...1/1...1/1...1', N: '1..1/11.1/11.1/1.11/1.11/1..1/1..1', O: '.11./1..1/1..1/1..1/1..1/1..1/.11.',
    P: '111./1..1/1..1/111./1.../1.../1...', Q: '.11./1..1/1..1/1..1/1..1/1.1./.1.1', R: '111./1..1/1..1/111./1.1./1..1/1..1',
    S: '.111/1.../1.../.11./...1/...1/111.', T: '11111/..1../..1../..1../..1../..1../..1..', U: '1..1/1..1/1..1/1..1/1..1/1..1/.11.',
    V: '1...1/1...1/1...1/.1.1./.1.1./..1../..1..', W: '1...1/1...1/1.1.1/1.1.1/1.1.1/11.11/1...1', X: '1..1/1..1/.11./.11./.11./1..1/1..1',
    Y: '1...1/1...1/.1.1./..1../..1../..1../..1..', Z: '1111/...1/..1./.1../1.../1.../1111',
    a: '/' + '/.111/...1/.111/1..1/.111', b: '1.../1.../111./1..1/1..1/1..1/111.', c: '//.11/1../1../1../.11', d: '...1/...1/.111/1..1/1..1/1..1/.111',
    e: '//.11./1..1/1111/1.../.111', f: '.11/1../111/1../1../1../1..', g: '//.111/1..1/1..1/.111/...1/...1/.11.', h: '1.../1.../111./1..1/1..1/1..1/1..1',
    i: '1/./1/1/1/1/1', j: '.1/../.1/.1/.1/.1/.1/.1/1.', k: '1.../1.../1..1/1.1./11../1.1./1..1', l: '1./1./1./1./1./1./.1',
    m: '//1111./1.1.1/1.1.1/1.1.1/1.1.1', n: '//111./1..1/1..1/1..1/1..1', o: '//.11./1..1/1..1/1..1/.11.', p: '//111./1..1/1..1/1..1/111./1.../1...',
    q: '//.111/1..1/1..1/1..1/.111/...1/...1', r: '//1.11/11../1.../1.../1...', s: '//.111/1.../.11./...1/111.', t: '1../1../111/1../1../1../.11',
    u: '//1..1/1..1/1..1/1..1/.111', v: '//1..1/1..1/1..1/.11./.11.', w: '//1...1/1.1.1/1.1.1/1.1.1/.1.1.', x: '//1..1/1..1/.11./1..1/1..1',
    y: '//1..1/1..1/1..1/1..1/.111/...1/.11.', z: '//1111/..1./.1../1.../1111',
    '0': '.11./1..1/1.11/11.1/1..1/1..1/.11.', '1': '.1./11./.1./.1./.1./.1./111', '2': '.11./1..1/...1/..1./.1../1.../1111', '3': '111./...1/...1/.11./...1/...1/111.',
    '4': '1..1/1..1/1..1/1111/...1/...1/...1', '5': '1111/1.../111./...1/...1/1..1/.11.', '6': '.11./1.../1.../111./1..1/1..1/.11.', '7': '1111/...1/..1./..1./.1../.1../.1..',
    '8': '.11./1..1/1..1/.11./1..1/1..1/.11.', '9': '.11./1..1/1..1/.111/...1/...1/.11.',
    '.': '//////1', ',': '//////1/1', '!': '1/1/1/1/1//1', '?': '.11./1..1/...1/..1./.1..//.1..', ':': '//1///1', ';': '//1///1/1',
    '-': '///111', '+': '//.1./111/.1.', '(': '.1/1./1./1./1./1./.1', ')': '1./.1/.1/.1/.1/.1/1.', "'": '1/1', '"': '1.1/1.1',
    '/': '...1/...1/..1./.1../.1../1.../1...', '♥': '/.1.1./11111/11111/.111./..1..', '*': '//1.1/.1./1.1', '%': '1..1/...1/..1./.1../1.../1..1',
    '#': './.1.1/11111/.1.1./11111/.1.1.', '>': '/1../.1./..1./.1./1..', '<': '/..1/.1./1../.1./..1', '=': '///111//111', '_': '//////1111',
    '♪': '..11/..11/..1./..1./.11./111./.1..', '★': '/..1../.111./11111/.111./.1.1.', '…': '//////1.1.1', '$': '.1../.111/1.../.11./...1/111./.1..',
    '·': '////1', '&': '.1../1.1./1.1./.1../1.11/1..1/.11.', '~': '///.1.1/1.1.', '°': '11/11', '→': '//..1./1111/..1.', '←': '//.1../1111/.1..', '▶': '/1.../11../111./11../1...', '◀': '/...1/..11/.111/..11/...1', '↑': '.1./111/1.1/.1./.1./.1.', '↓': '.1./.1./.1./1.1/111/.1.'
  };
  const AC = { 'á': ['a', '´'], 'à': ['a', '`'], 'â': ['a', '^'], 'ã': ['a', '~'], 'é': ['e', '´'], 'ê': ['e', '^'], 'í': ['i', '´'], 'ó': ['o', '´'], 'ô': ['o', '^'], 'õ': ['o', '~'], 'ú': ['u', '´'], 'ü': ['u', '¨'], 'ç': ['c', '¸'],
    'Á': ['A', '´'], 'À': ['A', '`'], 'Â': ['A', '^'], 'Ã': ['A', '~'], 'É': ['E', '´'], 'Ê': ['E', '^'], 'Í': ['I', '´'], 'Ó': ['O', '´'], 'Ô': ['O', '^'], 'Õ': ['O', '~'], 'Ú': ['U', '´'], 'Ç': ['C', '¸'] };
  const mapa = {};
  for (const k in G) {
    const rows = G[k].split('/'); while (rows.length < 9) rows.push('');
    const w = Math.max(1, ...rows.map(r => r.length));
    mapa[k] = { w, px: rows.map(r => r.padEnd(w, '.')) };
  }
  // acentos: construir glifos (linha -2..-1 para maiúsculas, 0..1 para minúsculas)
  for (const ch in AC) {
    const [b, a] = AC[ch]; const g = mapa[b]; const w = g.w; const up = b === b.toUpperCase();
    const px = g.px.map(r => r); const top = up ? [] : null;
    const marca = { '´': [[w - 2, 0], [w - 1, -1]], '`': [[0, -1], [1, 0]], '^': [[w / 2 - 1 | 0, 0], [w / 2 | 0, -1], [Math.ceil(w / 2), 0]], '~': [[0, 0], [1, -1], [2, 0], [3, -1]], '¨': [[0, 0], [w - 1, 0]], '¸': [[1, 8], [2, 8]] }[a];
    mapa[ch] = { w, px, extra: marca.map(([x, y]) => [Math.min(w - 1, Math.max(0, x)), a === '¸' ? y : (up ? y - 2 : y + 1)]) };
  }
  mapa[' '] = { w: 2, px: [] };
  const cache = {};
  function glifo(ch, cor) {
    const k = ch + cor; if (cache[k]) return cache[k];
    const g = mapa[ch] || mapa['?'];
    const c = tela(g.w, 12, x => { x.fillStyle = cor; g.px.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') x.fillRect(i, j + 2, 1, 1); }); (g.extra || []).forEach(([i, j]) => x.fillRect(i, j + 2, 1, 1)); });
    return cache[k] = c;
  }
  function larg(s) { let w = 0; for (const ch of s) { const g = mapa[ch] || mapa['?']; w += g.w + 1; } return Math.max(0, w - 1); }
  // desenha texto; y = topo da maiúscula. opt: {sombra, borda, centro, dir}
  function txt(ctx, s, x, y, cor, opt) {
    opt = opt || {}; s = String(s);
    if (opt.centro) x -= larg(s) / 2; else if (opt.dir) x -= larg(s);
    x = Math.round(x); y = Math.round(y);
    if (opt.borda) { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) txt(ctx, s, x + a, y + b, opt.borda, {}); }
    else if (opt.sombra) txt(ctx, s, x, y + 1, opt.sombra, {});
    let cx = x;
    for (const ch of s) { const g = mapa[ch] || mapa['?']; ctx.drawImage(glifo(ch, cor), cx, y - 2); cx += g.w + 1; }
    return cx;
  }
  function quebrar(s, w) {
    const out = [];
    for (const par of String(s).split('\n')) {
      let lin = '';
      for (const pal of par.split(' ')) { const t = lin ? lin + ' ' + pal : pal; if (larg(t) > w && lin) { out.push(lin); lin = pal; } else lin = t; }
      out.push(lin);
    }
    return out;
  }
  return { txt, larg, quebrar, ALT: 11 };
})();

// ---------- Entrada ----------
const ENT = {
  teclas: {}, ap: {}, dx: 0, dy: 0,
  stick: null, // {id, ox, oy, x, y}
  botoes: [], // {id, x, y, r, apertado, justo}
  toque: { down: false, x: 0, y: 0, justo: false, solto: false, id: null, ox: 0, oy: 0 },
  usouToque: false
};
(function () {
  const K = ENT.teclas;
  addEventListener('keydown', e => { if (!K[e.code]) ENT.ap[e.code] = true; K[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); AUDIO && AUDIO.init(); });
  addEventListener('keyup', e => { K[e.code] = false; });
  ENT.tecla = c => !!ENT.ap[c];
  ENT.acao = () => ENT.ap.Space || ENT.ap.Enter || ENT.ap.KeyZ || ENT.ap.KeyE || ENT.btnJusto('A');
  ENT.voltar = () => ENT.ap.Escape || ENT.ap.KeyX || ENT.btnJusto('B');
  ENT.btnJusto = id => { const b = ENT.botoes.find(b => b.id === id); return b && b.justo; };
  ENT.btnSeg = id => { const b = ENT.botoes.find(b => b.id === id); return b && b.apertado; };
})();
function coordLogica(e) { const r = N.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * N.W, y: (e.clientY - r.top) / r.height * N.H }; }
function instalarToque() {
  const cv = N.cv, T = ENT.toque;
  const ativos = {};
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); AUDIO.init(); ENT.usouToque = e.pointerType !== 'mouse' || ENT.usouToque;
    const p = coordLogica(e); cv.setPointerCapture(e.pointerId);
    // botões virtuais
    const b = ENT.botoes.find(b => b.vis !== false && Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 9);
    if (b) { b.apertado = true; b.justo = true; ativos[e.pointerId] = { b }; return; }
    const ocupado = (typeof UI !== 'undefined' && UI.ocupado()) || (typeof MUNDO !== 'undefined' && MUNDO.cutscene);
    if (N.cena && N.cena.usaStick && !ocupado && p.x < N.W * 0.6 && p.y > N.H * 0.35 && !ENT.stick) { ENT.stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y }; ativos[e.pointerId] = { s: 1 }; return; }
    T.down = true; T.justo = true; T.x = T.ox = p.x; T.y = T.oy = p.y; T.id = e.pointerId; T.t0 = N.t; ativos[e.pointerId] = { t: 1 };
  });
  cv.addEventListener('pointermove', e => {
    const a = ativos[e.pointerId]; if (!a) return; const p = coordLogica(e);
    if (a.s && ENT.stick) { ENT.stick.x = p.x; ENT.stick.y = p.y; const dx = p.x - ENT.stick.ox, dy = p.y - ENT.stick.oy, d = Math.hypot(dx, dy); if (d > 22) { ENT.stick.ox = p.x - dx / d * 22; ENT.stick.oy = p.y - dy / d * 22; } }
    if (a.t) { T.x = p.x; T.y = p.y; }
  });
  const fim = e => {
    const a = ativos[e.pointerId]; if (!a) return; delete ativos[e.pointerId];
    if (a.b) a.b.apertado = false;
    if (a.s) ENT.stick = null;
    if (a.t) { T.down = false; T.solto = true; }
  };
  cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
  cv.addEventListener('contextmenu', e => e.preventDefault());
}
function lerDirecao() {
  const K = ENT.teclas; let dx = 0, dy = 0;
  if (K.ArrowLeft || K.KeyA) dx -= 1; if (K.ArrowRight || K.KeyD) dx += 1; if (K.ArrowUp || K.KeyW) dy -= 1; if (K.ArrowDown || K.KeyS) dy += 1;
  if (ENT.stick) { const sx = ENT.stick.x - ENT.stick.ox, sy = ENT.stick.y - ENT.stick.oy, d = Math.hypot(sx, sy); if (d > 3) { dx = sx / Math.max(d, 14); dy = sy / Math.max(d, 14); } }
  const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
  ENT.dx = dx; ENT.dy = dy;
}
function limparEntrada() { ENT.ap = {}; ENT.toque.justo = false; ENT.toque.solto = false; ENT.botoes.forEach(b => b.justo = false); }

// ---------- Cenas e transição em dither (Bayer 4x4) ----------
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TRANS = { a: 0, alvo: 0, cb: null, cor: C.noite, vel: 3 };
function trocarCena(nova, cor) {
  if (TRANS.ocupado) return;
  TRANS.ocupado = true; TRANS.cor = cor || C.noite; TRANS.alvo = 1;
  TRANS.cb = () => { if (N.cena && N.cena.sair) N.cena.sair(); N.cena = nova; ENT.stick = null; if (nova.entrar) nova.entrar(); TRANS.alvo = 0; TRANS.ocupado = false; };
}
function cenaDireta(nova) { N.cena = nova; if (nova.entrar) nova.entrar(); }
function desenharTrans(ctx) {
  if (TRANS.a <= 0) return;
  const lim = TRANS.a * 16; ctx.fillStyle = TRANS.cor;
  if (TRANS.a >= 1) { ctx.fillRect(0, 0, N.W, N.H); return; }
  // blocos de 2px para leitura de pixel grosso
  for (let y = 0; y < N.H; y += 2) for (let x = 0; x < N.W; x += 2) if (BAYER[((y >> 1) & 3) * 4 + ((x >> 1) & 3)] < lim) ctx.fillRect(x, y, 2, 2);
}

// ---------- Partículas ----------
const PART = {
  lista: [],
  add(o) { this.lista.push(Object.assign({ vx: 0, vy: 0, g: 0, vida: 1, t: 0, cor: C.branco, tam: 1, tipo: 'px' }, o)); },
  burst(x, y, n, cores, f) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (f || 40) * (.4 + Math.random() * .8); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: 80, vida: .5 + Math.random() * .5, cor: cores[i % cores.length] }); } },
  coracoes(x, y, n) { for (let i = 0; i < n; i++) this.add({ x: x + (Math.random() - .5) * 10, y, vx: (Math.random() - .5) * 14, vy: -18 - Math.random() * 14, vida: 1 + Math.random() * .6, tipo: 'cor', cor: i % 2 ? C.rosa : C.verm }); },
  update(dt) { for (const p of this.lista) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } this.lista = this.lista.filter(p => p.t < p.vida); },
  draw(ctx, ox, oy) {
    ox = ox || 0; oy = oy || 0;
    for (const p of this.lista) {
      const x = Math.round(p.x - ox), y = Math.round(p.y - oy), k = 1 - p.t / p.vida;
      if (p.tipo === 'cor') { ctx.drawImage(ICONE.coracao, x - 3, y - 3); }
      else if (p.tipo === 'brilho') { const s = k > .5 ? 2 : 1; ctx.r(x - s, y, s * 2 + 1, 1, p.cor); ctx.r(x, y - s, 1, s * 2 + 1, p.cor); }
      else ctx.r(x, y, p.tam, p.tam, p.cor);
    }
  }
};

// ---------- Save ----------
const SAVE = {
  k: 'natal-larissa-v2',
  ler() { try { return JSON.parse(localStorage.getItem(this.k)); } catch (e) { return null; } },
  gravar(o) { try { localStorage.setItem(this.k, JSON.stringify(o)); } catch (e) { } },
  apagar() { try { localStorage.removeItem(this.k); } catch (e) { } }
};

// ---------- Loop ----------
function redimensionar() {
  const dpr = window.devicePixelRatio || 1, dw = innerWidth * dpr, dh = innerHeight * dpr;
  N.S = Math.max(1, Math.round(Math.min(dw / 185, dh / 290)));
  N.W = Math.ceil(dw / N.S); N.H = Math.ceil(dh / N.S);
  N.cv.width = N.W * N.S; N.cv.height = N.H * N.S;
  N.cv.style.width = (N.W * N.S / dpr) + 'px'; N.cv.style.height = (N.H * N.S / dpr) + 'px';
  N.ctx.imageSmoothingEnabled = false;
  if (N.cena && N.cena.resize) N.cena.resize();
}
function iniciarNucleo() {
  N.cv = document.getElementById('tela'); N.ctx = N.cv.getContext('2d', { alpha: false });
  redimensionar(); addEventListener('resize', redimensionar);
  instalarToque();
  let ult = performance.now();
  function quadro(agora) {
    const dt = Math.max(0, Math.min(0.05, (agora - ult) / 1000)); ult = agora; N.dt = dt; N.t += dt;
    lerDirecao();
    if (TRANS.a !== TRANS.alvo) { TRANS.a += Math.sign(TRANS.alvo - TRANS.a) * dt * TRANS.vel; if ((TRANS.alvo === 1 && TRANS.a >= 1) || (TRANS.alvo === 0 && TRANS.a <= 0)) { TRANS.a = TRANS.alvo; if (TRANS.alvo === 1 && TRANS.cb) { const cb = TRANS.cb; TRANS.cb = null; cb(); } } }
    const ctx = N.ctx; ctx.setTransform(N.S, 0, 0, N.S, 0, 0); ctx.imageSmoothingEnabled = false;
    try {
    if (N.cena) { if (!TRANS.ocupado || TRANS.a < 1) N.cena.update(dt); ctx.save(); if (N.shake > 0) { N.shake -= dt; ctx.translate(Math.round((Math.random() - .5) * 3), Math.round((Math.random() - .5) * 3)); } N.cena.draw(ctx); ctx.restore(); }
    desenharTrans(ctx);
    } catch (e) { console.error(e); }
    limparEntrada();
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}

// no PC as telas em pé ficam no meio; as laterais mostram a mesma arte desfocada e escura
const LATERAIS = {};
function laterais(ctx, im, P, w, h) {
  if (P.ox <= 0) return;
  w = w || im.width; h = h || im.height;
  const ch = im.src || im, chave = (im.src || w + 'x' + h) + '|' + N.W + 'x' + N.H;
  let c = LATERAIS[chave];
  if (!c) {
    c = LATERAIS[chave] = document.createElement('canvas');
    c.width = Math.ceil(N.W / 2); c.height = Math.ceil(N.H / 2);
    const x = c.getContext('2d'), s = Math.max(c.width / w, c.height / h);
    x.filter = 'blur(5px) brightness(.5) saturate(.85)';
    x.drawImage(im, (c.width - w * s) / 2, (c.height - h * s) / 2, w * s, h * s);
  }
  const a = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(c, 0, 0, N.W, N.H);
  ctx.globalAlpha = .5; ctx.fillStyle = '#000';
  ctx.fillRect(P.ox - 3, P.oy, 3, N.H); ctx.fillRect(P.ox + w * P.s, P.oy, 3, N.H);
  ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = a;
}
