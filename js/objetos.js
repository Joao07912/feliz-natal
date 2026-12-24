'use strict';
// Objetos do cenário vindos do atlas img/obj.png (manifesto img/obj.json).
// Cada um: { img, frames[], fps, fw, fh (pegada em tiles), luzes, porta, col, chao, parede, passagem }
// A imagem é desenhada com a base alinhada ao fundo da pegada e centralizada nela.

const OBJ = (() => {
  function sombra(x, cx, cy, rx, ry) { x.globalAlpha = .26; x.el(cx, cy, rx, ry, '#1a1030'); x.globalAlpha = 1; }

  // arte nova do mapa (img/mapa.png): mesma pegada e colisão do objeto antigo, letreiros e portas reposicionados
  const HD_BASE = { posteNatal: 'poste', posteLaco: 'poste' };
  const HD_EXTRA = {
    loja: { porta: { dx: 32 }, texto: { txt: 'LOJA DO JAPONÊS', x: 0, y: -84, cor: '#8a2e34' } },
    padaria: { porta: { dx: 20 }, texto: { txt: 'PADARIA', x: 0, y: -82, cor: '#7a4a1a' } },
    servico: { texto: { txt: 'N. 24', x: 0, y: -55, cor: '#2e3a5a' } },
    casaLarissa: { porta: { dx: 4 } },
    portal: { texto: { x: 0, y: -80, cor: '#5a3a2a' } },
    placa: { texto: { x: 0, y: -31, cor: '#fff7ec' } },
    banca: { texto: null },
    poste: { luzes: [{ x: 0, y: -56, r: 40, cor: '#ffd890' }] },
    posteLaco: { luzes: [{ x: 0, y: -56, r: 40, cor: '#ffd890' }] },
    posteNatal: { fps: 1.6, luzes: [{ x: 0, y: -60, r: 44, cor: '#ffd890' }] },
    fonte: { fps: 6 }
  };

  // nome antigo + opções -> nome no atlas
  function resolver(nome, o) {
    o = o || {};
    const s = o.seed || 0;
    switch (nome) {
      case 'arvore': return 'arvore' + (s % 4);
      case 'arbusto': return 'arbusto' + (o.flor === '#ffd25e' ? 2 : o.flor ? 0 : (s % 3));
      case 'palmeira': return 'palmeira' + (s % 3);
      case 'flamboyant': return s % 2 ? 'macieira' : 'flamboyant';
      case 'vaso': return o.flor === '#ffd25e' ? 'vasoAmarelo' : o.flor === '#f07aa0' ? 'vasoRosa' : 'vaso';
      case 'cerca': return 'cerca' + Math.min(4, o.n || 3);
      case 'carro': return o.cor === '#ffd25e' ? 'carroAmarelo' : o.cor === '#e0443e' ? 'carroVermelho' : 'carroAzul';
      case 'caminhonete': return o.cor === '#e0443e' ? 'caminhoneteVermelha' : 'caminhoneteAzul';
      case 'cercaArena': return o.vert ? 'cercaArenaV' + o.n : 'cercaArena' + o.n;
      case 'prateleira': return 'prateleira' + ((s || 0) % 4);
      case 'quadro': return o.foto ? 'quadroFoto' : o.azul ? 'quadroAzul' : 'quadro';
      case 'arvoreNatal': return o.grande === false ? 'arvoreNatalP' : 'arvoreNatal';
      case 'portal': return o.fw === 6 ? 'portal6' : 'portal';
      case 'tapete': return o.tipo || 'tapeteQuarto';
      case 'item': return 'item_' + o.id;
    }
    return nome;
  }

  function fazerDe(nome, o) {
    o = o || {};
    const chave = resolver(nome, o);
    if (chave === 'kittyNova') { const im = ASSETS.img.kittyObj, f = ASSETS.recorte('kittyObj', 0, 0, im.naturalWidth / 4, im.naturalHeight / 4); return { nome: chave, img: f, frames: [f], fps: 0, fw: 2, fh: 1, luzes: [], col: [7, 6, 34, 16], chao: false, parede: false, passagem: false }; }
    const hd = ASSETS.json.mapa && ASSETS.json.mapa[chave];
    let m = ASSETS.json.obj[chave] || (hd && ASSETS.json.obj[HD_BASE[chave]]); if (!m) throw new Error('objeto ' + chave);
    const ihVelho = m.q[0][3];
    if (hd) m = Object.assign({}, m, HD_EXTRA[chave] || {});
    let frames = hd ? hd.q.map(([x, y, w, h]) => ASSETS.recorte('mapa', x, y, w, h)) : m.q.map(([x, y, w, h]) => ASSETS.recorte('obj', x, y, w, h));
    const tx = m.texto && (o.txt || m.texto.txt);
    if (tx) frames = frames.map(f => { const c = tela(f.width, f.height, x => x.drawImage(f, 0, 0), f._k); const cx = c.getContext('2d'); FONTE.txt(cx, tx, f.width / 2 + m.texto.x, f.height + m.texto.y, m.texto.cor, { centro: true }); return c; });
    let col = m.col;
    if (col) { const fh = m.fh * T, ih = frames[0].height; if (col[1] + col[3] > fh + 2) col = [col[0], Math.max(0, col[1] - (ihVelho - fh)), col[2], col[3]]; }
    return {
      nome: chave, img: frames[0], frames, fps: m.fps || 0, fw: m.fw, fh: m.fh,
      luzes: m.luzes || [], porta: m.porta, col, chao: !!m.chao, parede: !!m.parede, passagem: !!m.passagem
    };
  }
  const cache = {};
  function fazer(nome, o) { const k = nome + JSON.stringify(o || {}); return cache[k] || (cache[k] = fazerDe(nome, o)); }
  function quadro(d, t) { return d.frames.length > 1 ? d.frames[Math.floor(t * (d.fps || 4)) % d.frames.length] : d.img; }

  // varal de luzes (desenhado por cima, entre dois pontos)
  const hdCache = {};
  function hdq(n, k) { const q = ASSETS.json.mapa && ASSETS.json.mapa[n]; if (!q) return null; const c = n + k; return hdCache[c] || (hdCache[c] = ASSETS.recorte('mapa', ...q.q[k % q.q.length])); }
  function varal(x, x1, y1, x2, y2, t, seed) {
    const cores = ['#ff5a5a', '#ffd25e', '#7ae07a', '#5ad1ff', '#ff8ad8'];
    const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1)));
    const sag = n * .12, pt = p => [x1 + (x2 - x1) * p, y1 + (y2 - y1) * p + Math.sin(p * Math.PI) * sag];
    for (let i = 0; i <= n; i++) { const [px, py] = pt(i / n); x.p(px, py, '#2a2030'); }
    const hd = hdq('lamp0', 0);
    for (let i = 5; i < n - 3; i += 10) {
      const [px, py] = pt(i / n), k = (i / 10 | 0) + (seed || 0), cor = k % 5;
      const on = ((t * 1.6 + k * .37) % 2) < 1.4;
      if (hd) { const im = hdq(on ? 'lamp' + cor : 'lampOff' + cor, 0); x.drawImage(im, Math.round(px - im.width / 2), Math.round(py + 5 - im.height / 2)); continue; }
      const cc = cores[cor]; x.r(px - 1, py + 1, 2, 2, on ? cc : COR.esc(cc, .55));
    }
    const est = hdq('estrela', Math.floor(t * 2));
    if (est && n > 40) { const [px, py] = pt(.5); x.p(px, py + 1, '#2a2030'); x.drawImage(est, Math.round(px - est.width / 2), Math.round(py + 1)); }
  }
  function bandeirinhas(x, x1, y1, x2, y2, seed) {
    const cores = ['#e0443e', '#ffd25e', '#4a6fd9', '#3f8f3c', '#f07aa0', '#fff7ec'];
    const n = Math.round(Math.hypot(x2 - x1, y2 - y1)); const sag = n * .1;
    for (let i = 0; i <= n; i++) { const p = i / n; const px = x1 + (x2 - x1) * p, py = y1 + (y2 - y1) * p + Math.sin(p * Math.PI) * sag; x.p(px, py, '#5a4a3a'); if (i % 9 === 2) { const cc = cores[((i / 9 | 0) + (seed || 0)) % 6]; x.r(px, py + 1, 6, 4, cc); x.r(px, py + 1, 6, 1, COR.clara(cc, .3)); x.r(px + 1, py + 5, 4, 1, cc); x.r(px + 2, py + 6, 2, 1, COR.esc(cc, .2)); } }
  }
  return { fazer, quadro, varal, bandeirinhas, sombra, hdq };
})();
