'use strict';
// Ícones, itens e chão (tiles 16x16) desenhados em pixel nativo.

const T = 24;

// ---------- Ícones em grade ----------
const ICONE = (() => {
  const g = (rows, pal, opt) => grade(rows, pal, opt);
  const I = {};
  I.coracao = g(['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#ec3d5c', w: '#ffc2cf' });
  I.coracaoV = g(['.rr.rr.', 'r..r..r', 'r.....r', '.r...r.', '..r.r..', '...r...'], { r: '#ec3d5c' }, { contorno: false, margem: 0 });
  I.coracaoG = g(['..rrr...rrr..', '.rwwrr.rrrrr.', 'rrwrrrrrrrrrr', 'rrrrrrrrrrrrr', 'rrrrrrrrrrrrR', '.rrrrrrrrrrR.', '..rrrrrrrrR..', '...rrrrrRR...', '....rrrRR....', '.....rRR.....', '......R......'], { r: '#ec3d5c', w: '#ffc2cf', R: '#b02848' });
  I.estrela = g(['...y...', '...y...', '.yyyyy.', 'yyywyyy', '.yyyyy.', '.yy.yy.', 'y.....y'], { y: '#ffd25e', w: '#fff7cc' });
  I.exclama = g(['.wwwww.', 'wwwrwww', 'wwwrwww', 'wwwrwww', 'wwwwwww', 'wwwrwww', '.wwwww.', '...w...', '..w....'], { w: '#fff7ec', r: '#e0443e' });
  I.interroga = g(['.wwwww.', 'wwrrrww', 'wwwwrww', 'wwwrrww', 'wwwrwww', 'wwwwwww', '.wwrww.', '...w...', '..w....'], { w: '#fff7ec', r: '#4a6fd9' });
  I.nota = g(['...kkk', '...k.k', '...k.k', '...k..', '.kkk..', 'kkkk..', '.kk...'], { k: '#7b4ab8' });
  I.zz = g(['kkk...', '..k...', '.k.kkk', 'kkk..k', '....k.', '...kkk'], { k: '#8fe3ef' });
  I.gota = g(['..b..', '.bbb.', 'bbwbb', 'bbbbb', '.bbb.'], { b: '#3fb6d9', w: '#c8f4ff' });
  I.raiva = g(['r.r.r', '.rrr.', 'rr.rr', '.rrr.', 'r.r.r'], { r: '#e0443e' });
  I.brilho = g(['..w..', '..w..', 'wwyww', '..w..', '..w..'], { w: '#fff7ec', y: '#ffd25e' }, { contorno: false, margem: 0 });
  I.setaB = g(['wwwww', '.www.', '..w..'], { w: '#fff7ec' });
  I.mao = g(['...ss....', '...ss....', '...ss....', '...sssss.', '.s.sssssS', '.ssssssss', '..ssssss.', '..sssss..'], { s: '#f2b38a', S: '#d98763' });
  I.camera = g(['..kkk....', 'kkkkkkkkk', 'kwwkkkkrk', 'kwkkkkkkk', 'kkkkkkkkk', 'kkkkkkkkk'], { k: '#4e4a62', w: '#8fe3ef', r: '#e0443e' });
  I.album = g(['rrrrrrrr.', 'rwwwwwwrr', 'rwppppwrr', 'rwppppwrr', 'rwwwwwwrr', 'rwwhhwwrr', 'rrrrrrrrr', '.RRRRRRRR'], { r: '#c4504a', R: '#8a2e34', w: '#fff7ec', p: '#8fe3ef', h: '#ec3d5c' });
  I.som = g(['...k...', '..kk.w.', 'kkkk..w', 'kkkk.w.', 'kkkk..w', '..kk.w.', '...k...'], { k: '#fff7ec', w: '#ffd25e' });
  I.mudo = g(['...k...', '..kk...', 'kkkkr.r', 'kkkk.r.', 'kkkkr.r', '..kk...', '...k...'], { k: '#fff7ec', r: '#e0443e' });
  return I;
})();

// ---------- Itens (coletáveis da casa e outros) ----------
const ITEM = (() => {
  const P = {
    escova: [['......ww', '.....www', '....wwb.', '...bbb..', '..bbb...', '.bbb....', 'bbb.....', 'bb......'], { w: '#fff7ec', b: '#4a6fd9' }],
    chinelo: [['.yyyy...', 'yyyyyy..', 'yybbyy..', 'yybyyy..', '.yyyyy..', '.yyyyy..', '..yyyy..', '..yyy...'], { y: '#ffd25e', b: '#3a5098' }],
    carregador: [['ww......', 'wwww....', 'ww.k....', '...k....', '....k...', '.....kk.', '......kk', '.......k'], { w: '#fff7ec', k: '#4e4a62' }],
    moletom: [['..gggg..', '.gggggg.', 'gggwwggg', 'gg.gg.gg', 'gg.gg.gg', '.gggggg.', '.gGGGGg.', '.gggggg.'], { g: '#76708a', G: '#4e4a62', w: '#fff7ec' }],
    caneca: [['.wwwww..', '.wrrrw..', '.wwwwwww', '.wrwrw.w', '.wwwwwww', '.wwwww..', '..www...'], { w: '#fff7ec', r: '#e0443e' }],
    algodao: [['.ppp.', 'ppPpp', 'pPppp', 'ppppP', '.ppp.', '..w..', '..w..', '..w..'], { p: '#ffb3c8', P: '#f07aa0', w: '#e8c48f' }],
    presente: [['..r.r...', '...r....', 'gggrgggg', 'gggrgggg', 'rrrrrrrr', 'gggrgggg', 'gggrgggg', 'gggrgggg'], { g: '#3f8f3c', r: '#e0443e' }],
    panetone: [['..bbbb..', '.bbbbbb.', 'bbybbybb', 'yyyyyyyy', 'pppppppp', 'pPpPpPpP', 'pppppppp'], { b: '#b8703f', y: '#ffd25e', p: '#f07aa0', P: '#c4504a' }],
    bilhete: [['wwwwwww', 'wkkkkkw', 'wwwwwww', 'wkkkkww', 'wwwwwww', 'wkkwrrw', 'wwwwrrw'], { w: '#fff7ec', k: '#9c8a80', r: '#ec3d5c' }]
  };
  const I = {};
  for (const k in P) I[k] = grade(P[k][0], P[k][1]);
  return I;
})();

// ---------- Pelúcias ----------
const PELUCIA = (() => {
  const kuromi = grade([
    '.k............k.',
    '.kk..........kk.',
    '.kkk.kkkkkk.kkk.',
    '..kkkkkkkkkkkk..',
    '..kkkkkpkkkkkk..',
    '..kkkkpppkkkkk..',
    '.kkkkkkpkkkkkkk.',
    '.kwwwwwwwwwwwwk.',
    '.kwwkwwwwwwkwwk.',
    '.kwwkwwwwwwkwwk.',
    '.kwwwwwrwwwwwwk.',
    '..kwwbwwwwbwwk..',
    '...kwwwwwwwwk...',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '...kkkwwwwkkk...',
    '....kk....kk....'
  ], { k: '#2e2638', w: '#fff7ec', p: '#f07aa0', r: '#e0443e', b: '#ffb3c8' });
  const kitty = grade([
    '..ww........ww..',
    '.wwww......wwww.',
    '.wwwwwwwwwwwwwwr',
    'wwwwwwwwwwwwwrrr',
    'wwwwwwwwwwwwwwrr',
    'wwwwwwwwwwwwwwww',
    'wwwkwwwwwwwkwwww',
    'wwwkwwwwwwwkwww.',
    'kkwwwwwyywwwwwkk',
    'wwwwwwwwwwwwwwww',
    '.wwwwwwwwwwwwww.',
    '..wwwwwwwwwwww..',
    '...rrrrrrrrrr...',
    '..rrrrrrrrrrrr..',
    '.wwrrrrrrrrrrww.',
    '.wwrrrrrrrrrrww.',
    '...rrrrrrrrrr...',
    '...wwww..wwww...'
  ], { w: '#fff7ec', k: '#2e2638', y: '#ffd25e', r: '#e0443e' });
  return { kuromi, kitty };
})();

// ---------- Chão ----------
// Desenha uma camada estática de chão para um mapa inteiro.
const CHAO = (() => {
  const h = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // letra do mapa -> chave no atlas
  const ALIAS = { g: 'g', f: 'f', c: 'c', p: 'p', r: 'r', z: 'z', t: 't', j: 'j', a: 'a', w: 'w', d: 'D', K: 'M', M: 'M', A: 'A', L: 'M', X: 'X', B: 'A', C: 'X', Q: 'K', H: 'M' };
  const GRAMA = 'gf', PISO_RUA = 'rz';
  function tile(x, chave, var_, X, Y) {
    const lst = ASSETS.json.tiles[chave]; if (!lst) return false;
    const [sx, sy] = lst[var_ % lst.length];
    x.drawImage(ASSETS.img.tiles, sx, sy, T, T, X, Y, T, T); return true;
  }
  function variante(ch, i, j) {
    const r = h(i, j, 7);
    if (ch === 'g') return r < .05 ? 6 : (h(i, j, 3) * 6) | 0;   // grama: flor rara
    if ('KMLHdBAXC'.includes(ch)) return 0;   // pisos internos: padrão contínuo
    return (r * 8) | 0;
  }
  function vizinhos(M, i, j) { const g = (a, b) => (M.chao[b] && M.chao[b][a]) || ''; return { N: g(i, j - 1), S: g(i, j + 1), O: g(i - 1, j), L: g(i + 1, j) }; }

  function renderizar(M) {
    const H = M.chao.length, W = M.chao[0].length;
    return tela(W * T, H * T, x => {
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const ch = M.chao[j][i], X = i * T, Y = j * T, nb = vizinhos(M, i, j);
        if (ch === '#') { // topo de parede
          x.r(X, Y, T, T, '#2e1e28');
          if (nb.S && nb.S !== '#') { x.r(X, Y + T - 6, T, 6, '#4a3040'); x.r(X, Y + T - 6, T, 1, '#6a4a58'); }
          if (nb.N && nb.N !== '#') x.r(X, Y, T, 2, '#1e1218');
          if (nb.O && nb.O !== '#') x.r(X, Y, 2, T, '#3e2a36');
          if (nb.L && nb.L !== '#') x.r(X + T - 2, Y, 2, T, '#1e1218');
          continue;
        }
        if (ch === 'P') { // parede (face): tipo do cômodo vem do mapa
          const tipo = (M.paredeTipo && M.paredeTipo(i, j)) || 'h';
          tile(x, (nb.S === 'P' ? 'P' : 'p') + tipo, 0, X, Y); continue;
        }
        const k = ALIAS[ch];
        if (!k || !tile(x, k, variante(ch, i, j), X, Y)) { x.r(X, Y, T, T, M.fundo || '#1a1838'); continue; }
        if (M.pisoTipo && ch !== 'D') { const pt = M.pisoTipo(i, j); if (pt) tile(x, pt, variante(ch, i, j), X, Y); }
        if (ch === 'D') { x.r(X + 3, Y + 4, T - 6, T - 6, '#8a2e34'); x.r(X + 4, Y + 5, T - 8, T - 8, '#c4504a'); FONTE.txt(x, '♥', X + T / 2, Y + 8, '#ffd25e', { centro: true }); }
      }
      if (M.texturas) texturizar(x, M, W, H);
      // transições: franja de grama, meio-fio, borda de água
      if (!M.texturas)
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const ch = M.chao[j][i], X = i * T, Y = j * T, nb = vizinhos(M, i, j);
        if (ch === '#' || ch === 'P' || M.interior) continue;
        if (!GRAMA.includes(ch) && ch !== 'w') for (const s of 'NSLO') if (GRAMA.includes(nb[s])) tile(x, 'bg' + s, (i + j) & 1, X, Y);
        if (!M.texturas && (ch === 'c' || ch === 'p' || ch === 'j')) for (const s of 'NSLO') if (PISO_RUA.includes(nb[s])) tile(x, 'mf' + s, 0, X, Y);
        if (ch === 'w') for (const s of 'NSLO') if (nb[s] && nb[s] !== 'w' && nb[s] !== 'd') tile(x, 'ba' + s, 0, X, Y);
      }
    }, 2);
  }
  // chão da vila com o atlas novo (img/mini/chao_vila.png, peças 64x64): autotile de grama, praça, rua, meio-fio e canteiro
  const CV = ["grama0","grama1","grama2","grama3","gNW","gN","gNE","gW","gE","gSW","gS","gSE","pedra","giNW","giNE","giSW","giSE","pr0","pr1","pr2","pr3","mos0","mos1","mos2","mos3","mos4","mos5","mos6","mos7","bordaH","bordaV","bordaC","bordaX","asf0","asf1","cim0","cim1","mfS","mfN","mfE","mfW","qSE","qSW","qNE","qNW","fNW","fN","fNE","fW","f","fE","fSW","fS","fSE","dec0","dec1","dec2","dec3"];
  function texturizar(x, M, W, H) {
    const at = ASSETS.mini.chao_vila, tx = M.texturas; if (!at) return;
    const pc = (n, X, Y, w, hh, fx, fy) => {
      const k = CV.indexOf(n), sx = (k % 8) * 64, sy = (k >> 3) * 64; w = w || T; hh = hh || T;
      if (!fx && !fy) { x.drawImage(at, sx, sy, 64, 64, X, Y, w, hh); return; }
      x.save(); x.translate(X + (fx ? w : 0), Y + (fy ? hh : 0)); x.scale(fx ? -1 : 1, fy ? -1 : 1); x.drawImage(at, sx, sy, 64, 64, 0, 0, w, hh); x.restore();
    };
    const ch = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? null : M.chao[j][i];
    const verde = (i, j) => { const c = ch(i, j); return c === null || c === 'g' || c === 'f'; };
    const rua = (i, j) => { const c = ch(i, j); return c === 'r' || c === 'z'; };
    const praca = (i, j) => tx.praca && i >= tx.praca[0] && i <= tx.praca[2] && j >= tx.praca[1] && j <= tx.praca[3];
    const grama = (i, j, X, Y) => {
      const n = !verde(i, j - 1), s = !verde(i, j + 1), w = !verde(i - 1, j), e = !verde(i + 1, j);
      let p = null;
      if (n) p = w ? 'gNW' : e ? 'gNE' : 'gN'; else if (s) p = w ? 'gSW' : e ? 'gSE' : 'gS'; else if (w) p = 'gW'; else if (e) p = 'gE';
      else if (!verde(i - 1, j - 1)) p = 'giNW'; else if (!verde(i + 1, j - 1)) p = 'giNE'; else if (!verde(i - 1, j + 1)) p = 'giSW'; else if (!verde(i + 1, j + 1)) p = 'giSE';
      if (p) { pc(p, X, Y); return false; }
      const r = h(i, j, 11); pc(r < .06 ? 'grama2' : r < .14 ? 'grama3' : h(i, j, 12) < .5 ? 'grama0' : 'grama1', X, Y); return true;
    };
    const livres = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const c = ch(i, j), X = i * T, Y = j * T;
      if (c === 'g') { if (grama(i, j, X, Y)) livres.push([X, Y, i, j]); }
      else if (c === 'f') {
        grama(i, j, X, Y);
        const n = ch(i, j - 1) !== 'f', s = ch(i, j + 1) !== 'f', w = ch(i - 1, j) !== 'f', e = ch(i + 1, j) !== 'f';
        pc('f' + (n ? 'N' : s ? 'S' : '') + (w ? 'W' : e ? 'E' : ''), X, Y);
      } else if (c === 'r') pc(h(i, j, 5) < .5 ? 'asf0' : 'asf1', X, Y);
      else if (c === 'c' || c === 'j') {
        if (praca(i, j)) {
          const [x0, y0, x1, y1] = tx.praca, bx = i === x0 || i === x1, by = j === y0 || j === y1;
          if (bx && by) pc('bordaC', X, Y, T, T, i === x1, j === y1);
          else if (bx) pc('bordaV', X, Y); else if (by) pc('bordaH', X, Y);
          else { const a = i - x0 - 1, b = j - y0 - 1, k = CV.indexOf('mos' + (((a >> 1) & 3) + 4 * ((b >> 1) & 1))); x.drawImage(at, (k % 8) * 64 + (a & 1) * 32, (k >> 3) * 64 + (b & 1) * 32, 32, 32, X, Y, T, T); }
        } else pc('pedra', X, Y);
      }
    }
    // meio-fio: peça centrada na divisa calçada/rua; quinas por cima
    const T2 = T / 2;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const c = ch(i, j); if (c !== 'c' && c !== 'j') continue; const X = i * T, Y = j * T;
      if (rua(i, j + 1)) pc('mfS', X, Y + T2); if (rua(i, j - 1)) pc('mfN', X, Y - T2);
      if (rua(i + 1, j)) pc('mfE', X + T2, Y); if (rua(i - 1, j)) pc('mfW', X - T2, Y);
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const c = ch(i, j); if (c !== 'c' && c !== 'j') continue; const X = i * T, Y = j * T;
      const d = T * 9 / 64;   // a curva da arte tem o meio-fio 9px mais pra fora que a peça reta
      if (rua(i, j + 1) && rua(i + 1, j)) pc('qSE', X + T2 - d, Y + T2 - d); if (rua(i, j + 1) && rua(i - 1, j)) pc('qSW', X - T2 + d, Y + T2 - d);
      if (rua(i, j - 1) && rua(i + 1, j)) pc('qNE', X + T2 - d, Y - T2 + d); if (rua(i, j - 1) && rua(i - 1, j)) pc('qNW', X - T2 + d, Y - T2 + d);
    }
    // faixa de pedestre e faixa tracejada por cima do asfalto
    const mi = n => ASSETS.mini[n];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (ch(i, j) !== 'z') continue; const X = i * T, Y = j * T;
      let i0 = i, j0 = j; while (ch(i0 - 1, j) === 'z') i0--; while (ch(i, j0 - 1) === 'z') j0--;
      pc('asf0', X, Y);
      const im = mi(ch(i0 - 1, j) === 'r' ? 'tex_zebraH' : 'tex_zebraV'); if (!im) continue;
      const sw = im.width / 2, sh = im.height / 2; x.drawImage(im, ((i - i0) & 1) * sw, ((j - j0) & 1) * sh, sw, sh, X, Y, T, T);
    }
    x.fillStyle = '#e6e2d6';
    for (const [x0, y, x1] of tx.linhasH || []) for (let X = x0; X < x1; X += 28) { const i = Math.floor((X + 8) / T), j = Math.floor(y / T); if (ch(i, j) === 'z' || ch(i, j - 1) === 'z' || ch(i, j) !== 'r' && ch(i, j - 1) !== 'r') continue; x.fillRect(X + 2, y - 1, 14, 2); }
    for (const [xx, y0, y1] of tx.linhasV || []) for (let Y = y0; Y < y1; Y += 28) { const i = Math.floor(xx / T), j = Math.floor((Y + 8) / T); if (ch(i, j) === 'z' || ch(i - 1, j) === 'z' || ch(i - 1, j) !== 'r' || ch(i, j - 1) === 'c' && ch(i, j) !== 'r') continue; x.fillRect(xx - 1, Y + 2, 2, 14); }
    // tufinhos, florzinhas e pedrinhas soltas na grama
    for (const [X, Y, i, j] of livres) { const r = h(i, j, 21); if (r < .09) pc('dec' + ((h(i, j, 22) * 4) | 0), X + (h(i, j, 23) - .5) * 8, Y + (h(i, j, 24) - .5) * 6); }
  }
  // quadro animado da água (desenhado por cima a cada frame)
  function agua(ctx, M, cx, cy, t) {
    const lst = ASSETS.json.tiles.w; const fr = Math.floor(t * 3) % lst.length; const [sx, sy] = lst[fr];
    const x0 = Math.max(0, Math.floor(cx / T)), y0 = Math.max(0, Math.floor(cy / T)), x1 = Math.min(M.W, x0 + Math.ceil(N.W / T) + 2), y1 = Math.min(M.H, y0 + Math.ceil(N.H / T) + 2);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) if (M.chao[j][i] === 'w') {
      ctx.drawImage(ASSETS.img.tiles, sx, sy, T, T, i * T - cx, j * T - cy, T, T);
      const nb = vizinhos(M, i, j);
      for (const s of 'NSLO') if (nb[s] && nb[s] !== 'w' && nb[s] !== 'd') { const [bx, by] = ASSETS.json.tiles['ba' + s][0]; ctx.drawImage(ASSETS.img.tiles, bx, by, T, T, i * T - cx, j * T - cy, T, T); }
    }
  }
  return { renderizar, agua, h };
})();
