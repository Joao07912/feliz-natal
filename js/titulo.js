'use strict';
// Tela de título: praça à noite, árvore, os dois no banco, título em pixel grande.

const TITULO = (() => {
  const cena = { t: 0, usaStick: false, botoes: [] };
  let fundo = null, fw = 0, fh = 0;
  function textoGrande(txt, cor, borda, s) {
    const w = FONTE.larg(txt) + 4, h = 14;
    const c = tela(w, h, x => FONTE.txt(x, txt, 2, 3, cor, { borda }));
    return tela(w * s, h * s, x => x.drawImage(c, 0, 0, w * s, h * s));
  }
  function montarFundo() {
    fw = N.W; fh = N.H;
    fundo = telaHD(fw, fh, x => {
      // céu em faixas com dither
      const cores = ['#120f2a', '#1a1838', '#241f4a', '#33295c', '#4a3470', '#6a3f7e', '#8a4a7e'];
      const hz = Math.round(fh * .57);
      for (let y = 0; y < hz; y++) { const k = y / hz * (cores.length - 1), i = Math.floor(k), f = k - i; x.r(0, y, fw, 1, cores[i]); if (f > .5 && i + 1 < cores.length) for (let xx = (y & 1); xx < fw; xx += 2) x.p(xx, y, cores[i + 1]); }
      // lua
      x.el(fw - 14, 26, 7, 7, '#fff2c8'); x.el(fw - 16, 24, 2, 1, '#e8d8a8'); x.el(fw - 12, 29, 1, 1, '#e8d8a8'); x.p(fw - 18, 27, '#e8d8a8');
      // casas ao fundo
      const r = rng(5);
      for (let i = -1; i < fw / 30 + 1; i++) { const hx = i * 30 + ri(r, -4, 4), hh = ri(r, 26, 44), hy = hz - hh; const c = ['#3a2a5a', '#44306a', '#2e2450'][i & 1 ? 1 : (i % 3 === 0 ? 2 : 0)]; x.r(hx, hy, 28, hh + 2, c); x.r(hx - 2, hy - 5, 32, 6, '#5a2e4a'); for (let k = 0; k < 2; k++) if (r() < .8) { x.r(hx + 5 + k * 12, hy + 8, 6, 6, '#ffd98a'); x.r(hx + 5 + k * 12, hy + 8, 6, 2, '#fff0c0'); } }
      // chão: calçada portuguesa
      const l = ASSETS.json.tiles.j; for (let y = hz; y < fh; y += T) for (let xx = 0; xx < fw; xx += T) { const [sx, sy] = l[((xx + y) / T) % l.length | 0]; x.drawImage(ASSETS.img.tiles, sx, sy, T, T, xx, y, T, T); }
      x.globalAlpha = .35; x.r(0, hz, fw, fh - hz, '#1a1838'); x.globalAlpha = 1;
    });
  }
  let arv, banco, poste;
  cena.entrar = () => { cena.t = 0; AUDIO.musica('titulo'); };
  cena.update = dt => {
    cena.t += dt;
    if (fw !== N.W || fh !== N.H) montarFundo();
    for (const b of cena.botoes) if (ENT.toque.justo && ENT.toque.x > b.x - 4 && ENT.toque.x < b.x + b.w + 4 && ENT.toque.y > b.y - 3 && ENT.toque.y < b.y + (b.h || 15) + 3) { AUDIO.init(); AUDIO.sfx('ok'); b.fn(); return; }
    if ((ENT.ap.Enter || ENT.ap.Space) && cena.botoes[0]) { AUDIO.init(); AUDIO.sfx('ok'); cena.botoes[0].fn(); }
  };
  let buf = null;
  function cenario(ctx) {
    if (!arv) { arv = OBJ.fazer('arvoreNatal'); banco = OBJ.fazer('banco'); poste = OBJ.fazer('poste'); }
    if (!fundo || fw !== N.W || fh !== N.H) montarFundo();
    ctx.drawImage(fundo, 0, 0);
    const t = N.t, hz = Math.round(N.H * .57);
    for (let i = 0; i < 40; i++) { const sx = (i * 73.3) % N.W, sy = 16 + (i * 41.7) % (hz - 46); const tw = Math.sin(t * 2 + i * 1.3); if (tw > -.3) ctx.p(sx, sy, tw > .7 ? '#fff7ec' : '#8a84c0'); if (tw > .95) { ctx.p(sx - 1, sy, '#8a84c0'); ctx.p(sx + 1, sy, '#8a84c0'); } }
    // estrela cadente
    const sc = (t * .35) % 4; if (sc < 1) { const sx = N.W * .2 + sc * 120, sy = 30 + sc * 40; for (let k = 0; k < 8; k++) ctx.p(sx - k * 2, sy - k, k < 2 ? '#fff7ec' : '#8a84c0'); }
    // postes e varal
    const pxL = 18, pxR = N.W - 18;
    ctx.drawImage(poste.img, pxL - 8, hz + 40 - 62); ctx.drawImage(poste.img, pxR - 8, hz + 40 - 62);
    OBJ.varal(ctx, pxL, hz - 14, pxR, hz - 14, t, 0);
    OBJ.varal(ctx, 0, 8, N.W, 12, t, 3);
    // árvore
    const ax = N.W / 2, ay = hz + 34;
    for (const [r, a] of [[46, .05], [36, .06], [26, .08]]) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a + Math.sin(t * 2) * .01; ctx.el(ax, ay - 50, r * 1.6, Math.round(r * 1.3), '#ffc870'); ctx.restore(); }
    const ai = OBJ.quadro(arv, t); ctx.drawImage(ai, ax - ai.width / 2, ay - ai.height);
    // banco com os dois
    const bx = N.W / 2, by = hz + 82;
    ctx.drawImage(banco.img, bx - 20, by - 26);
    const L = PERS.de('larissa').baixo[0], Jj = PERS.de('joao').baixo[0];
    OBJ.sombra(ctx, bx - 10, by + 2, 9, 3); OBJ.sombra(ctx, bx + 10, by + 2, 9, 3);
    ctx.drawImage(Jj, bx - 26, by - 47); ctx.drawImage(L, bx - 6, by - 47);
    if (Math.random() < N.dt * 1.2) PART.coracoes(bx, by - 54, 1);
    PART.update(N.dt); PART.draw(ctx);
    // gato
    const gt = BICHO_ART.gato('#f28c38', '#c25e24'); ctx.drawImage(Math.floor(t) % 3 ? gt.senta : gt.senta2, bx + 28, by - 10);
  }
  // arte da tela de título (img/mini/titulo.webp), com os botões dela
  function palcoT() { const r = N.W / N.H, s = r < .75 ? Math.max(N.H / 1344, N.W / 756) : N.H / 1344; return { s, ox: (N.W - 756 * s) / 2, oy: (N.H - 1344 * s) / 2 }; }
  cena.draw = ctx => {
    const im = ASSETS.mini.titulo, P = palcoT(), X = v => P.ox + v * P.s, Y = v => P.oy + v * P.s;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    laterais(ctx, im, P, 756, 1344);
    ctx.drawImage(im, P.ox, P.oy, 756 * P.s, 1344 * P.s);
    ctx.imageSmoothingEnabled = false;
    const t = N.t;
    for (let i = 0; i < 18; i++) { const sx = X((i * 97.3) % 756), sy = Y(20 + (i * 61.7) % 460); const tw = Math.sin(t * 2 + i * 1.7); if (tw > .75) { ctx.r(sx, sy, 1, 1, '#fff7ec'); ctx.r(sx - 1, sy, 3, 1, '#c8c0ff'); ctx.r(sx, sy - 1, 1, 3, '#c8c0ff'); } }
    if (Math.random() < N.dt * 1.1) PART.coracoes(X(378), Y(905), 1);
    PART.update(N.dt); PART.draw(ctx);
    const s = SAVE.ler();
    const B = [[145, 1150, 612, 1218], [145, 1232, 612, 1300]];
    cena.botoes = [];
    if (cena.t > .5) {
      const add = (r, fn) => { const b = { x: X(r[0]), y: Y(r[1]), w: (r[2] - r[0]) * P.s, h: (r[3] - r[1]) * P.s, fn }; cena.botoes.push(b); if (ENT.toque.down && ENT.toque.x > b.x && ENT.toque.x < b.x + b.w && ENT.toque.y > b.y && ENT.toque.y < b.y + b.h) { ctx.globalAlpha = .25; ctx.r(b.x, b.y, b.w, b.h, '#1a1030'); ctx.globalAlpha = 1; } };
      add(B[0], () => iniciarJogo(s && s.mapa ? s : null));
      add(B[1], () => { SAVE.apagar(); iniciarJogo(null); });
    }
    if (cena.t < .6) { ctx.globalAlpha = 1 - cena.t / .6; ctx.r(0, 0, N.W, N.H, '#1a1838'); ctx.globalAlpha = 1; }
  };
  return cena;
})();
