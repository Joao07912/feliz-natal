'use strict';
// Minijogos + carta final + créditos. Cada jogo: { titulo, dica, iniciar(), update(dt), draw(ctx), fim? , estrelas }

const CENA_MUNDO = { update: dt => MUNDO.update(dt), draw: c => MUNDO.draw(c), usaStick: true, entrar: () => { if (!POMBA_RES.manter) document.body.classList.remove('flashback'); } };
const POMBA_RES = { espantadas: 0, manter: false };

const MINI = (() => {
  const J = {};
  const toque = () => ENT.toque.justo || ENT.ap.Space || ENT.ap.Enter;
  const segurando = () => ENT.toque.down || ENT.teclas.Space || ENT.teclas.Enter;
  const spr = (id, dir, q) => PERS.de(id)[dir || 'baixo'][q || 0];
  function pisoAtlas(x, W, H, k) { const l = ASSETS.json.tiles[k]; for (let j = 0; j < H; j += T) for (let i = 0; i < W; i += T) { const [sx, sy] = l[(i * 7 + j * 3) / T % l.length | 0]; x.drawImage(ASSETS.img.tiles, sx, sy, T, T, i, j, T, T); } }
  // posiciona como os sprites antigos (18x28): mesmo centro e mesma linha dos pés
  function desP(ctx, img, x, y) { ctx.drawImage(img, Math.round(x - 7), Math.round(y - 21)); }
  function desenharGrande(ctx, img, x, y, s) { ctx.drawImage(img, Math.round(x), Math.round(y), img.width * s, img.height * s); }
  function barra(ctx, x, y, w, h, k, cor, fundo) { ctx.r(x - 1, y - 1, w + 2, h + 2, C.ink); ctx.r(x, y, w, h, fundo || '#4c2235'); ctx.r(x, y, Math.round(w * clamp(k, 0, 1)), h, cor); ctx.r(x, y, Math.round(w * clamp(k, 0, 1)), 1, COR.clara(cor, .4)); }
  function ceu(ctx, a, b, h) { h = h || N.H; for (let y = 0; y < h; y += 2) { ctx.r(0, y, N.W, 2, COR.mix(a, b, y / h)); } }

  // ---------- quadro comum: intro -> jogo -> resultado ----------
  // escala: a cena do jogo é desenhada num buffer menor e ampliada (pixel maior); HUD fica em 1x
  function comEscala(s, fn) {
    if (s === 1) return fn(N.W, N.H);
    const W0 = N.W, H0 = N.H, T = ENT.toque, t0 = [T.x, T.y, T.ox, T.oy];
    N.W = Math.ceil(W0 / s); N.H = Math.ceil(H0 / s); T.x /= s; T.y /= s; T.ox /= s; T.oy /= s;
    try { return fn(N.W, N.H); } finally { N.W = W0; N.H = H0; [T.x, T.y, T.ox, T.oy] = t0; }
  }
  function jogar(nome, cb) {
    const novo = () => { const g = J[nome](); g.nome = nome; g.s = g.escala || 1; return g; };
    const cena = { fase: 'intro', t: 0, g: novo(), buf: null };
    cena.usaStick = !!cena.g.usaStick;
    cena.update = dt => {
      const g = cena.g; cena.t += dt;
      if (cena.fase === 'intro') { if (cena.t > .5 && (toque() || ENT.acao())) { cena.fase = 'jogo'; cena.t = 0; AUDIO.sfx('ok'); document.body.classList.toggle('cores-vivas', !!g.semSepia); if (!g.iniciado) comEscala(g.s, () => g.iniciar && g.iniciar()); g.iniciado = true; AUDIO.musica(g.musica || 'mini'); } return; }
      if (cena.fase === 'jogo') { comEscala(g.s, () => { g.update(dt); PART.update(dt); }); if (g.acabou) { cena.fase = 'fim'; cena.t = 0; AUDIO.sfx(g.ok !== false ? 'fanfarra' : 'erro'); } return; }
      comEscala(g.s, () => PART.update(dt));
      if (cena.fase === 'fim' && cena.t > .8 && (toque() || ENT.acao())) {
        if (g.ok === false && g.repetir !== false) { cena.g = novo(); cena.fase = 'intro'; cena.t = .4; PART.lista = []; AUDIO.sfx('ok'); return; }
        AUDIO.sfx('ok'); PART.lista = []; document.body.classList.remove('cores-vivas');
        trocarCena(CENA_MUNDO); setTimeout(() => { AUDIO.musicaMapa(MUNDO.M.id, MUNDO.hora); cb && cb(g.ok !== false); }, 380);
      }
    };
    cena.draw = ctx => {
      const g = cena.g;
      if (!g.iniciado && g.iniciar) { comEscala(g.s, () => g.iniciar()); g.iniciado = true; }
      if (g.s === 1) { g.draw(ctx); PART.draw(ctx); }
      else {
        comEscala(g.s, (bw, bh) => {
          if (!cena.buf || cena.buf.width !== bw || cena.buf.height !== bh) cena.buf = tela(bw, bh);
          const b = cena.buf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); g.draw(b); PART.draw(b);
        });
        ctx.drawImage(cena.buf, 0, 0, cena.buf.width * g.s, cena.buf.height * g.s);
      }
      if (g.hud && cena.fase !== 'intro') g.hud(ctx);
      if (cena.fase === 'intro') cartaoIntro(ctx, g, cena.t);
      if (cena.fase === 'fim') cartaoFim(ctx, g, cena.t);
    };
    PART.lista = [];
    trocarCena(cena);
  }
  // fala curta por cima do minigame: tira o 'L:'/'J:', pinta pela pessoa e quebra a linha
  function falaHud(ctx, msg, y) {
    const m = /^([JL]):\s*(.*)$/.exec(msg), t = m ? m[2] : msg, cor = m ? (m[1] === 'L' ? '#ffb4cf' : '#a9d0ff') : '#fff7ec';
    const linhas = FONTE.quebrar(t, N.W - 16);
    linhas.forEach((l, i) => rotulo(ctx, l, N.W / 2, y + (i - (linhas.length - 1) / 2) * 11, cor, { centro: true }));
  }
  const rotulo = (ctx, t, x, y, cor, opt) => FONTE.txt(ctx, t, x, y, cor || '#fff7ec', Object.assign({ borda: C.ink }, opt || {}));
  function cartaoIntro(ctx, g, t) {
    const k = easeOut(t / .4);
    ctx.globalAlpha = .55 * k; ctx.r(0, 0, N.W, N.H, '#1a1030'); ctx.globalAlpha = 1;
    const w = Math.min(N.W - 20, 196); const linhas = FONTE.quebrar(ENT.usouToque ? g.dica.replace(/\s*\(No PC:[^)]*\)/, '') : g.dica, w - 20);
    const h = 52 + linhas.length * 11 + 22, x = (N.W - w) >> 1, y = Math.round((N.H - h) / 2 + (1 - k) * 14);
    UI.caixa(ctx, x, y, w, h);
    ctx.r(x + 2, y + 2, w - 4, 20, '#ec3d5c'); FONTE.txt(ctx, g.selo || 'LEMBRANÇA', N.W / 2, y + 4, '#ffd0dc', { centro: true }); FONTE.txt(ctx, g.titulo, N.W / 2, y + 13, '#fff7ec', { centro: true });
    linhas.forEach((l, i) => FONTE.txt(ctx, l, x + 10, y + 30 + i * 11, '#5e2f3a'));
    UI.botao(ctx, x + 20, y + h - 22, w - 40, ENT.usouToque ? 'Toque pra começar' : 'Espaço pra começar', '#ec3d5c', ENT.toque.down);
  }
  function cartaoFim(ctx, g, t) {
    const k = easeOut(t / .4);
    ctx.globalAlpha = .55 * k; ctx.r(0, 0, N.W, N.H, '#1a1030'); ctx.globalAlpha = 1;
    const w = Math.min(N.W - 20, 196); const linhas = FONTE.quebrar(g.msgFim || '', w - 20);
    const h = 66 + linhas.length * 11 + 22, x = (N.W - w) >> 1, y = Math.round((N.H - h) / 2 + (1 - k) * 14);
    UI.caixa(ctx, x, y, w, h);
    const ok = g.ok !== false;
    FONTE.txt(ctx, ok ? (g.tituloFim || 'Muito bem!') : (g.tituloFim || 'Quase!'), N.W / 2, y + 8, ok ? '#c4304a' : '#5e2f3a', { centro: true });
    const est = ok ? (g.estrelas || 3) : 0;
    for (let i = 0; i < 3; i++) { const sx = N.W / 2 - 22 + i * 15, sy = y + 22 - (t * 4 > i && i < est ? Math.round(Math.max(0, 1 - (t * 4 - i)) * 6) : 0); if (i < est && t * 4 > i) ctx.drawImage(ICONE.estrela, sx, sy); else ctx.globalAlpha = .3, ctx.drawImage(ICONE.estrela, sx, y + 22), ctx.globalAlpha = 1; }
    linhas.forEach((l, i) => FONTE.txt(ctx, l, x + 10, y + 40 + i * 11, '#5e2f3a'));
    UI.botao(ctx, x + 20, y + h - 22, w - 40, ok ? 'Continuar' : 'Tentar de novo', ok ? '#ec3d5c' : '#8a6a7a', ENT.toque.down);
  }

  // =====================================================================
  // PALCO: as telas de referência (756x1344) mapeadas na tela do celular
  // =====================================================================
  const MIM = n => ASSETS.mini[n], MJ = n => ASSETS.json.mini[n] || [0, 0, 0, 0];
  function palco() {
    const r = N.W / N.H, s = r < .75 ? Math.max(N.H / 1344, N.W / 756) : N.H / 1344;
    const ox = (N.W - 756 * s) / 2, oy = (N.H - 1344 * s) / 2;
    return { s, ox, oy, x: v => ox + v * s, y: v => oy + v * s, ix: v => (v - ox) / s, iy: v => (v - oy) / s };
  }
  function suave(ctx, fn) { const a = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; fn(); ctx.imageSmoothingEnabled = a; }
  function fundoP(ctx, P, nome) {
    const im = MIM(nome); if (!im) return;
    suave(ctx, () => {
      laterais(ctx, im, P);
      ctx.drawImage(im, P.ox, P.oy, im.width * P.s, im.height * P.s);
    });
  }
  // sprite recortado da tela: na posição original
  function spOrig(ctx, P, nome) { const im = MIM(nome), m = MJ(nome); suave(ctx, () => ctx.drawImage(im, P.x(m[2]), P.y(m[3]), m[0] * P.s, m[1] * P.s)); }
  // centrado em cx com a base em by (coordenadas da tela de referência), largura w (ou tamanho natural)
  function spCB(ctx, P, nome, cx, by, w, alfa) {
    const im = MIM(nome); if (!im) return; const m = MJ(nome); w = w || m[0]; const h = w * m[1] / m[0];
    suave(ctx, () => { if (alfa !== undefined) ctx.globalAlpha = alfa; ctx.drawImage(im, P.x(cx - w / 2), P.y(by - h), w * P.s, h * P.s); ctx.globalAlpha = 1; });
  }
  // sprite na posição original, girado em volta de um pivô
  function spRot(ctx, P, nome, px, py, ang) {
    const im = MIM(nome), m = MJ(nome);
    ctx.save(); ctx.translate(P.x(px), P.y(py)); ctx.rotate(ang);
    suave(ctx, () => ctx.drawImage(im, (m[2] - px) * P.s, (m[3] - py) * P.s, m[0] * P.s, m[1] * P.s)); ctx.restore();
  }
  // personagem (folha em alta) com os pés em (cx, by), altura alt na tela de referência
  function persP(ctx, P, img, cx, by, alt) { alt = (alt || 165) * P.s; const w = alt * img.width / 46, h = alt * img.height / 46; ctx.drawImage(img, Math.round(P.x(cx) - w / 2), Math.round(P.y(by) - h + alt * 2 / 46), w, h); }
  const toqueP = P => ({ x: P.ix(ENT.toque.x), y: P.iy(ENT.toque.y) });
  // no PC: teclas 1..n escolhem a bandeja/pote
  const numTecla = n => { for (let i = 0; i < n; i++) if (ENT.ap['Digit' + (i + 1)] || ENT.ap['Numpad' + (i + 1)]) return i; return -1; };
  const etiquetaNum = (ctx, P, i, x, y) => { if (ENT.usouToque) return; const X = Math.round(P.x(x)), Y = Math.round(P.y(y)); ctx.r(X - 5, Y - 5, 11, 11, '#3a2416'); ctx.r(X - 4, Y - 4, 9, 9, '#fff6df'); FONTE.txt(ctx, String(i + 1), X + 1, Y - 2, '#3a2416', { centro: true }); };
  const dentro = (p, r) => p.x > r[0] && p.x < r[2] && p.y > r[1] && p.y < r[3];
  function retP(ctx, P, x0, y0, x1, y1, cor) { ctx.fillStyle = cor; ctx.fillRect(P.x(x0), P.y(y0), (x1 - x0) * P.s, (y1 - y0) * P.s); }

  // =====================================================================
  // HAMBÚRGUER: montar o lanche  ->  preparar o molho  ->  mexer
  // =====================================================================
  J.hamburguer = () => {
    const g = { titulo: 'Um litro de molho', dica: 'Corte a cebola, caramelize na frigideira (sem queimar!), faça o molho, vire a carne no ponto e monte o lanche na ordem certa. (No PC: Espaço, F pro fogo, teclas 1 a 3 e 1 a 6.)', etapa: -1, t: 0, pilha: ['pao_base'], cai: null, erros: 0, molho: [0, 0, 0], mix: 0, gotas: [], musica: 'cozinha' };
    const ORDEM = ['carne', 'queijo', 'cebola', 'bacon', 'molho_blob', 'pao_topo'];
    const NOME = { carne: 'CARNE', queijo: 'MUSSARELA', cebola: 'CEBOLA', bacon: 'BACON', molho_blob: 'MOLHO', pao_topo: 'PÃO DE CIMA' };
    const BAND = [['pao', 95, 968, 258, 1090], ['carne', 292, 968, 462, 1090], ['queijo', 498, 968, 668, 1090], ['cebola', 95, 1112, 258, 1238], ['bacon', 292, 1112, 462, 1238], ['molho_blob', 498, 1112, 668, 1238]];
    const ESP = { pao_base: 46, carne: 48, queijo: 20, cebola: 30, bacon: 26, molho_blob: 20, pao_topo: 0 };
    const LARG = { pao_base: 236, pao_topo: 240, carne: 228, queijo: 246, cebola: 214, bacon: 232, molho_blob: 196 };
    const POTE = [[212, 372, 308, 598], [328, 372, 424, 598], [444, 372, 542, 598]];
    const CORM = ['#c8302a', '#e8b020', '#f4ecd2'], GX = [[241, 285], [357, 400], [474, 518]], GY0 = 1070, GY1 = 1298;
    const topo = () => 832 - g.pilha.reduce((s, k) => s + ESP[k], 0);
    const fala = (t, d) => { g.msg = t; g.tmsg = d || 1.6; };
    // ordem: cebola -> molho -> mexer -> montar o lanche (já com o molho) -> pronto
    const SEQ = [-1, 4, 1, 2, 5, 0, 3];
    // ---------- molho: pote vira na tigela, o jato da cor certa cai e o nível sobe ----------
    const MOL = ['ketchup', 'mostarda', 'maionese'], RACK = [260, 377, 494], RACK_Y = 598, PK = .9;
    const TG = { cx: 378, by: 935, w: 318 };
    const boca = () => { const m = MJ('tigela_boca'), k = TG.w / MJ('tigela0')[0], top = TG.by - MJ('tigela0')[1] * k; return { cx: TG.cx - TG.w / 2 + m[0] * k, cy: top + m[1] * k, rx: m[2] * k, ry: m[3] * k }; };
    const nivel = () => Math.min(1, g.molho.reduce((a, b) => a + b, 0) / 3);
    const superficie = () => { const b = boca(), L = nivel(), e = .7 + .3 * L; return { cx: b.cx, cy: b.cy + (1 - L) * 62, rx: b.rx * e * .96, ry: b.ry * e * .92 }; };
    const MS = { pour: null, monte: [], resp: [], tg: 0 };
    function corMistura() { const C = [[200, 48, 42], [232, 176, 32], [244, 236, 210]], s = g.molho.reduce((a, b) => a + b, 0) || 1; return 'rgb(' + [0, 1, 2].map(k => Math.round(C.reduce((a, c, i) => a + c[k] * g.molho[i], 0) / s)).join(',') + ')'; }
    function molhoUpdate(dt) {
      const P = palco(), tp = toqueP(P), nt = numTecla(3);
      const tocou = ENT.toque.justo ? RACK.findIndex(x => Math.abs(tp.x - x) < 56 && tp.y > RACK_Y - 240 && tp.y < RACK_Y + 10) : -1;
      const ini = nt >= 0 ? nt : tocou;
      if (ini >= 0 && !MS.pour) { MS.pour = { i: ini, fase: 'vira', t: 0, min: .35, tecla: nt >= 0 ? 'Digit' + (nt + 1) : null }; AUDIO.sfx('pega'); }
      const p = MS.pour; if (!p) return;
      p.t += dt;
      const segura = p.tecla ? (ENT.teclas[p.tecla] || ENT.teclas['Numpad' + (p.i + 1)]) : ENT.toque.down;
      if (p.fase === 'vira' && p.t >= .28) { p.fase = 'jorra'; p.t = 0; }
      else if (p.fase === 'jorra') {
        g.molho[p.i] = Math.min(1.05, g.molho[p.i] + dt * .36);
        MS.tg -= dt; if (MS.tg <= 0) { MS.tg = .09; const u = (p.i - 1) * .12 + (Math.random() - .5) * .5, v = (Math.random() - .5) * .6; MS.monte.push({ i: p.i, u, v, n: Math.random() < .5 ? 0 : Math.random() < .7 ? 1 : 2, t: 0 }); if (MS.monte.length > 46) MS.monte.shift(); MS.resp.push({ i: p.i, u, v, t: 0 }); if (Math.random() < .5) AUDIO.sfx('molho', .5); }
        if (g.molho[p.i] > 1) { g.molho[p.i] = 1; g.erros += .5; fala('L: Amor, transbordou!'); p.fase = 'volta'; p.t = 0; }
        else if (!segura && p.t >= p.min) { p.fase = 'volta'; p.t = 0; }
        const n = g.molho.reduce((a, b) => a + b, 0);
        if (n >= 1.2 && n < 1.4 && !g.f1) { g.f1 = 1; fala('J: Mais um pouquinho, né amor?'); }
      } else if (p.fase === 'volta' && p.t >= .25) { MS.pour = null; if (g.molho.every(m => m >= .6)) { fala('L: Pronto: um litro de molho. Agora mexe!', 2); g.espera = 1; } }
      for (const r of MS.resp) r.t += dt; MS.resp = MS.resp.filter(r => r.t < .35);
      for (const m of MS.monte) m.t += dt;
    }
    // posição do pote: no suporte -> sobe e gira -> de cabeça pra baixo em cima da tigela
    function poteEm(i, k) {
      const x0 = RACK[i], y0 = RACK_Y - 245 * PK / 2, x1 = TG.cx + (i - 1) * 26, y1 = 528;
      const e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      return { x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e - Math.sin(Math.PI * e) * 60, a: Math.PI * e };
    }
    function molhoDraw(ctx, P) {
      fundoP(ctx, P, 'molho2');
      // medidores
      for (let i = 0; i < 3; i++) { const h = (GY1 - GY0) * g.molho[i]; retP(ctx, P, GX[i][0], GY1 - h, GX[i][1], GY1, CORM[i]); retP(ctx, P, GX[i][0], GY1 - h, GX[i][1], GY1 - h + 5, '#ffffff55'); for (const a of [.6, .8]) retP(ctx, P, GX[i][0] - 6, GY1 - (GY1 - GY0) * a - 2, GX[i][1] + 6, GY1 - (GY1 - GY0) * a + 2, '#3f8f3c'); }
      // potes no suporte
      for (let i = 0; i < 3; i++) if (!MS.pour || MS.pour.i !== i) spCB(ctx, P, 'pote_' + MOL[i] + '_pe', RACK[i], RACK_Y, 110 * PK);
      if (g.etapa === 1) RACK.forEach((x, i) => etiquetaNum(ctx, P, i, x, RACK_Y + 14));
      // tigela: fundo, molho dentro, borda da frente por cima
      spCB(ctx, P, 'tigela0', TG.cx, TG.by, TG.w);
      const tot = g.molho.reduce((a, b) => a + b, 0), S = superficie(), mx = g.etapa === 2 ? g.mix : 0;
      if (tot > 0) {
        const b = boca();
        ctx.save(); ctx.beginPath(); ctx.ellipse(P.x(b.cx), P.y(b.cy), b.rx * P.s, b.ry * P.s, 0, 0, 7); ctx.clip();
        ctx.fillStyle = corMistura(); ctx.beginPath(); ctx.ellipse(P.x(S.cx), P.y(S.cy), S.rx * P.s, S.ry * P.s, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = .25; ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 3 * P.s; ctx.stroke(); ctx.globalAlpha = 1;
        const am = Math.max(0, 1 - mx * 2.5);
        if (am > 0) for (const m of [...MS.monte].sort((a, c) => a.v - c.v)) { const n = 'gota_' + MOL[m.i] + '_m' + m.n, mm = MJ(n), w = mm[0] * .42 * Math.min(1, .5 + m.t * 6); ctx.globalAlpha = am; spCB(ctx, P, n, S.cx + m.u * S.rx, S.cy + m.v * S.ry + mm[1] * .42 * .45, w); ctx.globalAlpha = 1; }
        if (g.etapa === 2) {
          const ws = S.rx * 2.05, giro = g.giro || 0;
          for (const [n, al] of [['molho_sup_redemoinho', Math.min(1, mx * 2.5) * (1 - Math.max(0, mx - .5) * 2)], ['molho_sup_rosa', Math.max(0, mx - .45) * 1.9]]) {
            if (al <= 0) continue; const m = MJ(n), hs = ws * m[1] / m[0];
            ctx.save(); ctx.globalAlpha = Math.min(1, al); ctx.translate(P.x(S.cx), P.y(S.cy)); ctx.scale(1, S.ry * 2 / hs); ctx.rotate(n === 'molho_sup_redemoinho' ? giro * .6 : 0);
            suave(ctx, () => ctx.drawImage(MIM(n), -ws / 2 * P.s, -hs / 2 * P.s, ws * P.s, hs * P.s)); ctx.restore();
          }
        }
        for (const r of MS.resp) { const n = 'gota_' + MOL[r.i] + '_resp', m = MJ(n), k = r.t / .35; ctx.globalAlpha = 1 - k; spCB(ctx, P, n, S.cx + r.u * S.rx, S.cy + r.v * S.ry + 6, m[0] * (.18 + k * .22)); ctx.globalAlpha = 1; }
        ctx.restore();
      }
      // jato da cor do pote até a superfície
      const p = MS.pour;
      if (p && p.fase === 'jorra') {
        const pos = poteEm(p.i, 1), bico = pos.y + 245 * PK / 2 - 4, fim = tot > 0 ? S.cy : boca().cy + 62, w = 26, seg = 169 * w / 48, q = Math.floor(N.t * 14) % 4;
        ctx.save(); ctx.beginPath(); ctx.rect(P.x(pos.x - w), P.y(bico), w * 2 * P.s, (fim - bico) * P.s); ctx.clip();
        for (let y = bico; y < fim; y += seg - 2) spCB(ctx, P, 'jato_' + MOL[p.i] + '_' + q, pos.x, y + seg, w);
        ctx.restore();
      }
      spCB(ctx, P, 'tigela_frente', TG.cx, TG.by, TG.w);
      if (g.etapa === 2) { const a = g.giro || 0; spCB(ctx, P, 'colher', TG.cx + Math.cos(a) * 60, 800 + Math.sin(a) * 18, 130); }
      // o pote em movimento por cima de tudo
      if (p) {
        const k = p.fase === 'vira' ? p.t / .28 : p.fase === 'volta' ? 1 - p.t / .25 : 1, pos = poteEm(p.i, Math.max(0, Math.min(1, k)));
        if (p.fase === 'jorra') { const est = Math.floor(N.t * 8) % 2 ? 'aperta' : 'pinga', n = 'pote_' + MOL[p.i] + '_' + est, m = MJ(n), vm = MJ('pote_' + MOL[p.i] + '_virado'); spCB(ctx, P, n, pos.x, pos.y + vm[1] * PK / 2 + (m[1] - vm[1]) * PK * (est === 'pinga' ? 1 : .5), m[0] * PK); }
        else { const n = 'pote_' + MOL[p.i] + '_pe', m = MJ(n); ctx.save(); ctx.translate(P.x(pos.x), P.y(pos.y)); ctx.rotate(pos.a); suave(ctx, () => ctx.drawImage(MIM(n), -m[0] * PK / 2 * P.s, -m[1] * PK / 2 * P.s, m[0] * PK * P.s, m[1] * PK * P.s)); ctx.restore(); }
      }
    }
    // ---------- etapa da frigideira: caramelizar a cebola ----------
    const FR = { cx: 378, cy: 742, esc: 1.03, botao: [377, 875], itens: { manteiga: [170, 1150, 190], tigela_cebola: [378, 1150, 175], acucareiro: [586, 1150, 160] } };
    const NOME_FOGO = ['DESLIGADO', 'BAIXO', 'MÉDIO', 'ALTO'];
    const f = { fase: 'fogo', fogo: 0, derr: 0, p: 0, queima: 0, quadro: 0, voo: null, usados: {}, bolhas: [], ouro: [], fum: [], acucar: [], giro: 0, mexendo: false, J: null, L: null, rT: 0, t: 0, aviso: 0 };
    const reage = (J, L, d) => { f.J = J; f.L = L; f.rT = d; };
    const panX = () => FR.cx + Math.sin(N.t * 30) * (f.queima > .65 ? 1.5 : 0);
    function usarItem(nome) {
      if (f.voo) return;
      const ok = (nome === 'manteiga' && f.fase === 'manteiga') || (nome === 'tigela_cebola' && f.fase === 'cebola') || (nome === 'acucareiro' && f.fase === 'acucar');
      if (!ok) { AUDIO.sfx('erro'); fala(f.fase === 'fogo' ? 'J: Primeiro liga o fogo, amor!' : f.fase === 'refoga' || f.fase === 'doura' ? 'J: Agora é mexer!' : 'J: Calma, ainda não!'); return; }
      const [x, y] = FR.itens[nome]; f.voo = { nome, x0: x, y0: y - 60, t: 0 }; f.usados[nome] = true; AUDIO.sfx('pega');
    }
    function pousar(nome) {
      if (nome === 'manteiga') { f.fase = 'derrete'; f.quadro = 1; fala('L: Manteiga! Agora deixa derreter.', 1.8); }
      if (nome === 'tigela_cebola') { f.fase = 'refoga'; f.quadro = 3; f.p = 0; fala('J: Agora mexe pra não grudar!', 1.8); }
      if (nome === 'acucareiro') { f.fase = 'polvilha'; f.t = 0; }
      for (let i = 0; i < 6; i++) bolha();
      AUDIO.sfx('molho'); N.shake = .05;
    }
    function bolha() { const a = Math.random() * 7, r = Math.random(); f.bolhas.push({ x: FR.cx + Math.cos(a) * r * 95, y: FR.cy + Math.sin(a) * r * 62, n: Math.floor(Math.random() * 3), t: 0, d: .4 + Math.random() * .4 }); }
    function queimou() {
      f.fase = 'queimou'; f.t = 0; g.erros += 1; AUDIO.sfx('erro'); N.shake = .3;
      reage('fog_J_susto', 'fog_L_tosse', 2.4); fala('L: Amor, QUEIMOU! *cof cof*', 2.2);
    }
    function friUpdate(dt) {
      f.t += dt; f.rT -= dt; if (f.rT <= 0) { f.J = f.L = null; }
      // fogo: botão (toque) ou F / setas
      const tb = toqueP(palco()); const noBotao = ENT.toque.justo && Math.hypot(tb.x - FR.botao[0], tb.y - FR.botao[1]) < 60;
      if (f.fase !== 'pronto' && f.fase !== 'queimou') {
        if (noBotao || ENT.ap.KeyF) { f.fogo = f.fogo % 3 + 1; if (f.fase === 'fogo') { f.fase = 'manteiga'; fala('L: Fogo médio é o segredo.', 1.8); f.fogo = 2; } AUDIO.sfx('tic'); }
        if (ENT.ap.ArrowUp && f.fogo) f.fogo = Math.min(3, f.fogo + 1);
        if (ENT.ap.ArrowDown && f.fogo) f.fogo = Math.max(1, f.fogo - 1);
      }
      // itens: toque, 1-3 ou Espaço
      if (!noBotao && ENT.toque.justo) for (const [n, [x, y, w]] of Object.entries(FR.itens)) if (!f.usados[n] && Math.abs(tb.x - x) < w / 2 + 10 && tb.y > y - 150 && tb.y < y + 20) usarItem(n);
      const nt = numTecla(3); if (nt >= 0) usarItem(['manteiga', 'tigela_cebola', 'acucareiro'][nt]);
      if ((ENT.ap.Space || ENT.ap.Enter) && !f.voo) { if (f.fase === 'fogo') { f.fogo = 2; f.fase = 'manteiga'; AUDIO.sfx('tic'); } else if (f.fase === 'manteiga') usarItem('manteiga'); else if (f.fase === 'cebola') usarItem('tigela_cebola'); else if (f.fase === 'acucar') usarItem('acucareiro'); }
      if (f.voo) { f.voo.t += dt / .55; if (f.voo.t >= 1) { const n = f.voo.nome; f.voo = null; pousar(n); } }
      // mexer: segurar em cima da frigideira (ou Espaço)
      const tp = toqueP(palco());
      f.mexendo = (f.fase === 'refoga' || f.fase === 'doura') && ((ENT.toque.down && tp.y < 920 && Math.hypot(tp.x - FR.botao[0], tp.y - FR.botao[1]) > 60) || ENT.teclas.Space || ENT.teclas.Enter);
      if (f.mexendo) { f.giro += dt * 8; if (Math.random() < dt * 6) AUDIO.sfx('molho', .3); }
      const calor = [0, .09, .15, .24][f.fogo];
      if (f.fase === 'derrete') { f.derr += dt * [0, .35, .55, .85][f.fogo]; if (f.derr >= 1) { f.quadro = 2; f.fase = 'cebola'; reage('fog_J_cheira', null, 1.6); fala('J: Hmm, cheiro de manteiga...', 1.8); } }
      if (f.fase === 'refoga' || f.fase === 'doura') {
        f.p += dt * calor * (f.mexendo ? 1 : .45);
        f.queima = Math.max(0, Math.min(1, f.queima + (f.mexendo ? -.4 : [0, .025, .07, .16][f.fogo] * (f.fase === 'doura' ? 1.4 : 1)) * dt));
        if (f.queima >= 1) queimou();
        else if (f.fase === 'refoga') { f.quadro = f.p < .55 ? 3 : 4; if (f.p >= 1) { f.fase = 'acucar'; fala('L: Tá transparente! Agora o açúcar.', 2); } }
        else { f.quadro = f.p < .45 ? 5 : f.p < .9 ? 6 : 7; if (f.p >= 1) { f.fase = 'pronto'; f.t = 0; f.fogo = 0; AUDIO.sfx('fanfarra'); reage('fog_J_cheira', 'fog_L_joia', 3); fala('L: Cebola caramelizada no ponto!', 2.4); for (let i = 0; i < 10; i++) f.ouro.push({ x: FR.cx + (Math.random() - .5) * 200, y: FR.cy + (Math.random() - .5) * 110, t: -i * .12 }); } }
        if (f.queima > .65 && f.rT <= 0) reage('fog_J_susto', 'fog_L_tosse', .5);
      } else f.queima = Math.max(0, f.queima - dt * .3);
      if (f.fase === 'polvilha') { if (Math.random() < .8) f.acucar.push({ x: FR.cx - 20 + (Math.random() - .5) * 60, y: FR.cy - 150, vy: 60 + Math.random() * 60, t: 0 }); if (f.t > 1.1) { f.fase = 'doura'; f.quadro = 5; f.p = 0; fala('J: Agora mexe até dourar!', 1.8); } }
      if (f.fase === 'queimou' && f.t > 2.4) { f.fase = 'cebola'; f.quadro = 2; f.queima = 0; f.p = 0; f.usados.tigela_cebola = false; f.usados.acucareiro = false; fala('J: Tudo bem, tem mais cebola. De novo!', 2); }
      if (f.fase === 'pronto' && f.t > 3 && !(g.espera > 0)) g.espera = .3;
      // partículas
      if (f.fogo && f.fase !== 'fogo' && f.fase !== 'manteiga' && Math.random() < dt * (2 + f.fogo * 2)) bolha();
      for (const b of f.bolhas) b.t += dt; f.bolhas = f.bolhas.filter(b => b.t < b.d);
      for (const s of f.acucar) { s.t += dt; s.y += s.vy * dt; s.vy += 400 * dt; } f.acucar = f.acucar.filter(s => s.y < FR.cy + 20);
      for (const o of f.ouro) o.t += dt; f.ouro = f.ouro.filter(o => o.t < 1);
      const fumo = f.fase === 'queimou' ? 3 : f.queima > .65 ? 2 : f.queima > .35 ? 1 : 0;
      if (fumo && Math.random() < dt * fumo * 2.5) f.fum.push({ x: FR.cx + (Math.random() - .5) * 120, y: FR.cy - 30, n: Math.min(2, fumo - 1 + (Math.random() < .3 ? 1 : 0)), t: 0 });
      for (const s of f.fum) { s.t += dt; s.y -= 55 * dt; } f.fum = f.fum.filter(s => s.t < 1.6);
    }
    function friDraw(ctx, P) {
      fundoP(ctx, P, 'fog_fundo');
      // os dois ficam atrás do fogão
      const resp = k => Math.sin(N.t * 2 + k) * 1.5;
      for (const [nome, base, cx, k] of [[f.L || 'ceb_L', 'ceb_L', 98, 0], [f.J || 'ceb_J', 'ceb_J', 662, 1]]) { const m = MJ(nome), tr = nome === 'fog_L_tosse' || nome === 'fog_J_susto' ? Math.sin(N.t * 22) * 1.5 : 0; suave(ctx, () => ctx.drawImage(MIM(nome), P.x(cx - m[0] / 2 + tr), P.y(800 - m[1] + resp(k)), m[0] * P.s, m[1] * P.s)); }
      spOrig(ctx, P, 'fog_frente');
      // fogo por baixo da frigideira
      if (f.fogo) { const fm = MJ('fogo0'), w = [0, 318, 352, 392][f.fogo]; spCB(ctx, P, 'fogo' + (Math.floor(N.t * 10) % 4), FR.cx - 8, 770 + w * fm[1] / fm[0] / 2, w, .95); }
      const c = MJ('fri_corpo'), fm = MJ('fri_0'), s = FR.esc, px = panX() - (c[0] + c[2]) / 2 * s, py = FR.cy - (c[1] + c[3]) / 2 * s;
      const im = f.fase === 'queimou' ? 'fri_queimada' : 'fri_' + f.quadro, mi = MJ(im);
      suave(ctx, () => ctx.drawImage(MIM(im), P.x(px), P.y(py + (fm[1] - mi[1]) * s), mi[0] * s * P.s, mi[1] * s * P.s));
      for (const b of f.bolhas) { const k = b.t / b.d, n = 'fri_bolha' + b.n, m = MJ(n), w = m[0] * .35 * (.5 + k); ctx.globalAlpha = 1 - k * k; spCB(ctx, P, n, b.x, b.y, w); ctx.globalAlpha = 1; }
      for (const s2 of f.acucar) retP(ctx, P, s2.x - 3, s2.y - 3, s2.x + 3, s2.y + 3, '#ffffff');
      if (f.fase === 'polvilha') { const ang = Math.sin(N.t * 25) * .25; const m = MJ('fri_colher_acucar'); ctx.save(); ctx.translate(P.x(FR.cx - 20), P.y(FR.cy - 170)); ctx.rotate(ang); suave(ctx, () => ctx.drawImage(MIM('fri_colher_acucar'), -m[0] * .35 * P.s, -m[1] * .35 * P.s, m[0] * .7 * P.s, m[1] * .7 * P.s)); ctx.restore(); }
      // espátula: gira quando mexe, descansa na beirada quando não
      if (f.fase === 'refoga' || f.fase === 'doura') { const m = MJ('fri_espatula'), w = m[0] * .62, h = m[1] * .62, a = f.giro; const x = f.mexendo ? FR.cx + Math.cos(a) * 62 : FR.cx + 92, y = f.mexendo ? FR.cy - 10 + Math.sin(a) * 30 : FR.cy - 20; ctx.save(); ctx.translate(P.x(x), P.y(y)); ctx.rotate(f.mexendo ? Math.sin(a) * .35 : .2); suave(ctx, () => ctx.drawImage(MIM('fri_espatula'), -w * .3 * P.s, -h * .75 * P.s, w * P.s, h * P.s)); ctx.restore(); }
      for (const o of f.ouro) if (o.t > 0) { const k = o.t; ctx.globalAlpha = Math.sin(Math.PI * k); spCB(ctx, P, 'fri_brilho_ouro', o.x, o.y - k * 30, 50 + k * 30); ctx.globalAlpha = 1; }
      for (const s2 of f.fum) { const n = 'fumaca' + s2.n, m = MJ(n); ctx.globalAlpha = Math.max(0, .85 * (1 - s2.t / 1.6)); spCB(ctx, P, n, s2.x, s2.y, m[0] * (.6 + s2.t * .3)); ctx.globalAlpha = 1; }
      // botão do fogo
      if (f.fogo) spCB(ctx, P, 'fri_botao' + (f.fogo - 1), FR.botao[0], FR.botao[1] + 33, 66);
      if (f.fase === 'fogo' && Math.floor(N.t * 3) % 2) { ctx.globalAlpha = .35; ctx.fillStyle = '#fff7ec'; ctx.beginPath(); ctx.arc(P.x(FR.botao[0]), P.y(FR.botao[1]), 40 * P.s, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      // itens no armário
      const quer = { manteiga: 'manteiga', cebola: 'tigela_cebola', acucar: 'acucareiro' }[f.fase];
      for (const [n, [x, y, w]] of Object.entries(FR.itens)) {
        if (f.usados[n]) { ctx.globalAlpha = .25; }
        if (n === quer && !f.voo) { ctx.globalAlpha = .25 + .2 * Math.sin(N.t * 5); ctx.fillStyle = '#fff2c0'; ctx.beginPath(); ctx.ellipse(P.x(x), P.y(y - 55), (w / 2 + 14) * P.s, 72 * P.s, 0, 0, 7); ctx.fill(); ctx.globalAlpha = f.usados[n] ? .25 : 1; }
        spCB(ctx, P, 'fri_' + n, x, y, w); ctx.globalAlpha = 1;
      }
      if (f.voo) { const v = f.voo, k = v.t, e = 1 - (1 - k) ** 2, x = v.x0 + (FR.cx - v.x0) * e, y = v.y0 + (FR.cy - 60 - v.y0) * e - Math.sin(Math.PI * k) * 220, w = FR.itens[v.nome][2] * (1 - .35 * k); spCB(ctx, P, 'fri_' + v.nome, x, y + 60, w); }
    }
    function friHud(ctx, P) {
      rotulo(ctx, 'CARAMELIZE A CEBOLA', N.W / 2, Math.round(P.y(300)), '#ffd25e', { centro: true });
      const toque = ENT.usouToque;
      const dica = { fogo: toque ? 'Toque no botão pra ligar o fogo' : 'F (ou Espaço) liga o fogo', manteiga: 'Coloque a manteiga', derrete: 'Esperando derreter...', cebola: 'Agora a cebola', refoga: toque ? 'Segure na frigideira pra mexer' : 'Segure Espaço pra mexer', acucar: 'Agora o açúcar', polvilha: 'Polvilhando...', doura: toque ? 'Mexa até dourar!' : 'Segure Espaço até dourar!', pronto: 'No ponto!', queimou: 'Queimou...' }[f.fase];
      rotulo(ctx, dica, N.W / 2, Math.round(P.y(975)), '#fff7ec', { centro: true });
      rotulo(ctx, 'FOGO ' + NOME_FOGO[f.fogo] + (toque ? '' : ' (F / setas)'), N.W / 2, Math.round(P.y(1185)), f.fogo === 3 ? '#ff9a7a' : '#bfe6ff', { centro: true });
      if (f.fase === 'refoga' || f.fase === 'doura' || f.fase === 'pronto' || f.fase === 'acucar' || f.fase === 'polvilha') {
        const pr = f.fase === 'refoga' ? f.p * .4 : f.fase === 'doura' ? .4 + f.p * .6 : f.fase === 'pronto' ? 1 : .4;
        const gr = ctx.createLinearGradient(P.x(150), 0, P.x(606), 0); gr.addColorStop(0, '#f0d8e8'); gr.addColorStop(.4, '#f6e9b0'); gr.addColorStop(.75, '#d8952e'); gr.addColorStop(1, '#7a3c12');
        retP(ctx, P, 146, 1226, 610, 1256, '#3a2416'); ctx.fillStyle = gr; ctx.fillRect(P.x(150), P.y(1230), 456 * pr * P.s, 22 * P.s);
        rotulo(ctx, 'PONTO', Math.round(P.x(80)), Math.round(P.y(1236)), '#ffd25e');
        retP(ctx, P, 146, 1274, 610, 1300, '#3a2416'); retP(ctx, P, 150, 1278, 150 + 456 * f.queima, 1296, f.queima > .65 ? '#ff4a3a' : '#ff9a5a');
        rotulo(ctx, 'QUEIMA', Math.round(P.x(80)), Math.round(P.y(1282)), '#ff9a7a');
        if (f.queima > .65 && Math.floor(N.t * 4) % 2) rotulo(ctx, 'TÁ QUEIMANDO! MEXE!', N.W / 2, Math.round(P.y(560)), '#ff6a5a', { centro: true });
      }
    }
    // ---------- etapa da chapa: virar a carne no ponto e derreter a mussarela ----------
    const CS = 430 / 301, KS = CS * .78, CX = 372, CY = 742, PB = CY + 48;
    const ch = { fase: 'poe', p: 0, t: 0, lados: [], fogo: 0, gotas: [], vap: [], fum: [], J: null, L: null, rT: 0, tg: 0 };
    const chReage = (J, L, d) => { ch.J = J; ch.L = L; ch.rT = d; };
    const VEL = [.24, .32], ZONA = [.72, 1];
    function chVirar() {
      const p = ch.p, q = p < ZONA[0] ? 'mal' : p <= ZONA[1] ? 'ponto' : 'queimou';
      ch.lados.push(q); AUDIO.sfx('pulo');
      if (q !== 'ponto') g.erros += 1;
      if (q === 'ponto') { chReage('fog_J_cheira', 'fog_L_joia', 1.8); fala(ch.lados.length === 1 ? 'J: Olha essa marquinha de grelha!' : 'L: No ponto! Agora a mussarela.', 1.8); PART.coracoes(palco().x(CX), palco().y(CY - 60), 3); }
      else if (q === 'mal') { chReage(null, 'fog_L_tosse', 1.4); fala('L: Tá crua ainda, amor!', 1.8); }
      else { chReage('fog_J_susto', 'fog_L_tosse', 2); fala('J: Ops... virou carvão.', 1.8); N.shake = .2; }
      ch.fase = 'vira'; ch.t = 0;
    }
    function chUpdate(dt) {
      ch.t += dt; ch.rT -= dt; if (ch.rT <= 0) { ch.J = null; ch.L = null; }
      if (ch.fase === 'poe') { if (ch.t > .5 && toque()) { ch.fase = 'cai'; ch.t = 0; ch.fogo = 2; AUDIO.sfx('tic'); } }
      else if (ch.fase === 'cai') { if (ch.t >= .45) { ch.fase = 'lado'; ch.t = 0; ch.p = 0; AUDIO.sfx('cai'); N.shake = .08; for (let i = 0; i < 8; i++) ch.gotas.push({ x: CX + (Math.random() - .5) * 200, y: CY, vx: (Math.random() - .5) * 260, vy: -200 - Math.random() * 200, t: 0, n: i % 3 }); } }
      else if (ch.fase === 'lado') {
        ch.p += dt * VEL[ch.lados.length];
        if (toque() && ch.t > .3) chVirar();
        else if (ch.p > 1.45) chVirar();
      } else if (ch.fase === 'vira') {
        if (ch.t >= .6) { if (ch.lados.length < 2) { ch.fase = 'lado'; ch.t = 0; ch.p = 0; AUDIO.sfx('cai'); } else { ch.fase = 'queijo'; ch.t = 0; ch.fogo = 1; AUDIO.sfx('pega'); } }
      } else if (ch.fase === 'queijo') { if (ch.t > 2.2) { ch.fase = 'pronto'; ch.t = 0; ch.fogo = 0; const bom = ch.lados.every(q => q === 'ponto'); AUDIO.sfx(bom ? 'fanfarra' : 'ok'); fala(bom ? 'L: Hambúrguer perfeito. Agora monta!' : 'J: Ficou... rústico. Bora montar!', 2); g.espera = 1.6; } }
      ch.tg -= dt;
      const chia = ch.fase === 'lado' || ch.fase === 'queijo';
      if (chia && ch.tg <= 0) { ch.tg = .12; ch.vap.push({ x: CX + (Math.random() - .5) * 220, y: CY - 10, t: 0, n: (Math.random() * 3) | 0 }); if (Math.random() < .35) ch.gotas.push({ x: CX + (Math.random() - .5) * 240, y: CY, vx: (Math.random() - .5) * 200, vy: -150 - Math.random() * 150, t: 0, n: (Math.random() * 3) | 0 }); if (Math.random() < .25) AUDIO.sfx('molho', .25); }
      if (ch.fase === 'lado' && ch.p > ZONA[1] && Math.random() < dt * 8) ch.fum.push({ x: CX + (Math.random() - .5) * 150, y: CY - 20, t: 0, n: (Math.random() * 3) | 0 });
      for (const o of ch.gotas) { o.t += dt; o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
      ch.gotas = ch.gotas.filter(o => o.t < .7);
      for (const o of ch.vap) { o.t += dt; o.y -= 70 * dt; } ch.vap = ch.vap.filter(o => o.t < 1);
      for (const o of ch.fum) { o.t += dt; o.y -= 90 * dt; o.x += Math.sin(o.t * 3 + o.n) * 20 * dt; } ch.fum = ch.fum.filter(o => o.t < 1.6);
    }
    function topoCarne() { const n = ch.lados.length, ult = ch.lados[n - 1]; if (ch.fase === 'lado' && n === 0) return ch.p < .35 ? 'ch_c0' : 'ch_c1'; return { mal: 'ch_c2', ponto: 'ch_c3', queimou: 'ch_c4' }[ult] || 'ch_c0'; }
    function chDraw(ctx, P) {
      fundoP(ctx, P, 'fog_fundo');
      const resp = k => Math.sin(N.t * 2 + k) * 1.5;
      for (const [nome, cx, k] of [[ch.L || 'ceb_L', 98, 0], [ch.J || 'ceb_J', 662, 1]]) { const m = MJ(nome), tr = nome === 'fog_L_tosse' || nome === 'fog_J_susto' ? Math.sin(N.t * 22) * 1.5 : 0; suave(ctx, () => ctx.drawImage(MIM(nome), P.x(cx - m[0] / 2 + tr), P.y(800 - m[1] + resp(k)), m[0] * P.s, m[1] * P.s)); }
      spOrig(ctx, P, 'fog_frente');
      if (ch.fogo) { const fm = MJ('fogo0'), w = [0, 318, 352][ch.fogo]; spCB(ctx, P, 'fogo' + (Math.floor(N.t * 10) % 4), CX - 8, 770 + w * fm[1] / fm[0] / 2, w, .95); }
      const cm = MJ('ch_chapa1'); spCB(ctx, P, ch.fase === 'poe' ? 'ch_chapa0' : 'ch_chapa1', CX + 36, CY + cm[1] * CS / 2, cm[0] * CS);
      const tr = ch.fase === 'lado' && ch.p > ZONA[1] ? Math.sin(N.t * 30) * 1.5 : 0;
      if (ch.fase === 'cai') { const k = Math.min(1, ch.t / .45), m = MJ('ch_c0'); spCB(ctx, P, 'ch_c0', CX, PB - (1 - k * k) * 420, m[0] * KS); }
      else if (ch.fase === 'lado' || (ch.fase === 'pronto' && false)) { const n = topoCarne(), m = MJ(n); spCB(ctx, P, n, CX + tr, PB, m[0] * KS); }
      else if (ch.fase === 'vira') {
        const q = Math.min(3, Math.floor(ch.t / .15)), n = 'ch_v' + q, m = MJ(n), dx = [46, 49, 65, 30][q] * KS, sobe = [0, 50, 80, 0][q];
        spCB(ctx, P, n, CX + dx, PB + [4, 0, 0, 8][q] - sobe, m[0] * KS);
      } else if (ch.fase === 'queijo' || ch.fase === 'pronto') {
        const q = ch.fase === 'pronto' ? 2 : Math.min(2, Math.floor(ch.t / .7)), n = 'ch_q' + q, m = MJ(n);
        if (ch.fase === 'queijo' && ch.t < .35) { const k = ch.t / .35; spCB(ctx, P, 'ch_q0', CX, PB + 8 - (1 - k) * 260, m[0] * KS); }
        else spCB(ctx, P, n, CX, PB + 8, m[0] * KS);
      }
      for (const o of ch.vap) { ctx.globalAlpha = .7 * (1 - o.t); spCB(ctx, P, 'ch_vapor' + o.n, o.x, o.y, MJ('ch_vapor' + o.n)[0] * (.9 + o.t)); }
      for (const o of ch.fum) { ctx.globalAlpha = .85 * (1 - o.t / 1.6); spCB(ctx, P, 'ch_fumo' + o.n, o.x, o.y, MJ('ch_fumo' + o.n)[0] * (1.1 + o.t * .6)); }
      ctx.globalAlpha = 1;
      for (const o of ch.gotas) spCB(ctx, P, 'ch_gota' + o.n, o.x, o.y, MJ('ch_gota' + o.n)[0] * .8);
      if (ch.fase === 'poe') { const m = MJ('ch_c0'), b = Math.sin(N.t * 4) * 8; spCB(ctx, P, 'ch_c0', CX, 1170 + b, m[0] * 1.1); }
      if (ch.fase === 'lado') spCB(ctx, P, 'ch_espatula', CX + 250, CY + 40, MJ('ch_espatula')[0] * 1.1);
    }
    function chHud(ctx, P) {
      rotulo(ctx, 'NA CHAPA', N.W / 2, Math.round(P.y(300)), '#ffd25e', { centro: true });
      const toq = ENT.usouToque;
      const dica = ch.fase === 'poe' ? (toq ? 'Toque pra colocar a carne' : 'Espaço pra colocar a carne') : ch.fase === 'lado' ? (toq ? 'Toque pra VIRAR na faixa verde!' : 'Espaço pra VIRAR na faixa verde!') : ch.fase === 'queijo' ? 'Derretendo a mussarela...' : '';
      if (dica) rotulo(ctx, dica, N.W / 2, Math.round(P.y(975)), '#fff7ec', { centro: true });
      if (ch.fase === 'lado') {
        const x0 = 150, x1 = 606, Wd = x1 - x0, MAXP = 1.45, px = v => x0 + Wd * Math.min(1, v / MAXP);
        const gr = ctx.createLinearGradient(P.x(x0), 0, P.x(x1), 0); gr.addColorStop(0, '#d8505a'); gr.addColorStop(.45, '#b86a3a'); gr.addColorStop(.6, '#8a4a22'); gr.addColorStop(.75, '#3a2010'); gr.addColorStop(1, '#141010');
        retP(ctx, P, x0 - 4, 1222, x1 + 4, 1262, '#3a2416'); ctx.fillStyle = gr; ctx.fillRect(P.x(x0), P.y(1226), Wd * P.s, 32 * P.s);
        retP(ctx, P, px(ZONA[0]), 1220, px(ZONA[1]), 1264, '#5dff7a66'); retP(ctx, P, px(ZONA[0]), 1220, px(ZONA[0]) + 3, 1264, '#5dff7a'); retP(ctx, P, px(ZONA[1]) - 3, 1220, px(ZONA[1]), 1264, '#5dff7a');
        const ix = px(ch.p); retP(ctx, P, ix - 4, 1210, ix + 4, 1274, '#fff7ec');
        rotulo(ctx, ch.lados.length ? 'LADO 2' : 'LADO 1', N.W / 2, Math.round(P.y(1180)), '#bfe6ff', { centro: true });
        if (ch.p > ZONA[1] && Math.floor(N.t * 4) % 2) rotulo(ctx, 'TÁ QUEIMANDO! VIRA!', N.W / 2, Math.round(P.y(560)), '#ff6a5a', { centro: true });
      }
    }
    // ---------- etapa da cebola (abre o minigame, como na v1) ----------
    const CB = { x0: 236, by: 846, esc: .92, alvos: [172, 150, 128, 106, 86], olhos: [[604, 652], [648, 652]] };
    const c = { corte: 0, fase: 'corta', faca: 'paira', ft: 0, kx: 0, ard: 0, txt: [], suco: [], gotas: [], aneis: [], riT: 0, flash: 0, tg: 0, t: 0 };
    const alvoX = () => CB.x0 + CB.alvos[Math.min(c.corte, 4)] * CB.esc;
    const pairaX = () => alvoX() + Math.sin(c.t * (2.3 + c.corte * .32)) * (70 + c.ard * 34) + Math.sin(c.t * 13) * c.ard * 7;
    const QUAL = [['PERFEITO!', '#ffd25e', 12], ['BOM!', '#bff59a', 28], ['TORTO!', '#ff9a7a', 1e9]];
    function impacto() {
      const d = Math.abs(c.kx - alvoX()), q = QUAL.find(q => d < q[2]);
      if (q[0] === 'TORTO!') g.erros += .4; else if (q[0] === 'PERFEITO!') for (let i = 0; i < 6; i++) c.suco.push({ x: alvoX(), y: CB.by - 110, vx: (Math.random() - .5) * 260, vy: -260 - Math.random() * 160, t: 0, cor: '#ffd25e', s: 7 });
      c.txt.push({ s: q[0], cor: q[1], x: alvoX(), y: CB.by - 230, t: 0 });
      for (let i = 0; i < 12; i++) c.suco.push({ x: c.kx, y: CB.by - 70 - Math.random() * 60, vx: (Math.random() - .3) * 300, vy: -180 - Math.random() * 220, t: 0, cor: i % 3 ? '#f6e8f4' : '#c46aa6', s: 5 + Math.random() * 5 });
      c.corte++; c.flash = .16; N.shake = .1; AUDIO.sfx('corte');
      c.ard = Math.min(1, c.ard + .17 + (q[0] === 'TORTO!' ? .12 : 0));
      if (c.corte === 2) { c.riT = 1.8; fala('L: Já tá chorando, amor? Hahaha!', 2); }
      if (c.corte === 4) fala('J: Não tô chorando... é a cebola que tá forte...', 2.4);
    }
    function soltarAneis() {
      c.fase = 'aneis'; c.t2 = 0; AUDIO.sfx('pega'); N.shake = .08;
      for (let i = 0; i < 7; i++) { const a = -Math.PI * (.15 + .7 * i / 6); c.aneis.push({ x: CB.x0 + 150, y: CB.by - 80, vx: Math.cos(a) * (220 + Math.random() * 120), vy: Math.sin(a) * (300 + Math.random() * 120), r: 0, vr: (Math.random() - .5) * 9, chao: CB.by - 8 - Math.random() * 40, n: i % 3, t: 0 }); }
      c.riT = 2.4; fala('L: Meu chorãozinho. Deixa eu enxugar essas lágrimas.', 2.6);
    }
    function cebUpdate(dt) {
      c.t += dt; c.riT -= dt; c.flash -= dt; if (c.fase !== 'corta') c.ard = Math.max(0, c.ard - dt * .12);
      for (const x of c.txt) { x.t += dt; x.y -= 60 * dt; } c.txt = c.txt.filter(x => x.t < .9);
      for (const p of c.suco) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } c.suco = c.suco.filter(p => p.y < CB.by + 10 && p.t < 1.2);
      // lágrimas do João
      if (c.ard > .34) { c.tg -= dt; if (c.tg <= 0) { c.tg = .5 - c.ard * .3; const o = CB.olhos[Math.random() < .5 ? 0 : 1]; c.gotas.push({ x: o[0], y: o[1], vy: 40, t: 0 }); } }
      for (const p of c.gotas) { p.t += dt; p.vy += 260 * dt; p.y += p.vy * dt; } c.gotas = c.gotas.filter(p => p.t < .9);
      if (c.fase === 'corta') {
        if (c.faca === 'paira') { c.kx = pairaX(); if (toque()) { c.faca = 'desce'; c.ft = 0; } }
        else { c.ft += dt; if (c.faca === 'desce' && c.ft >= .11) { c.faca = 'sobe'; c.ft = 0; impacto(); } else if (c.faca === 'sobe' && c.ft >= .3) { c.faca = 'paira'; c.ft = 0; c.t = Math.asin(Math.max(-1, Math.min(1, (c.kx - alvoX()) / (70 + c.ard * 34)))) / (2.3 + c.corte * .32); if (c.corte >= 5) { c.fase = 'pronta'; c.t2 = 0; } } }
      } else if (c.fase === 'pronta') { c.t2 += dt; if (c.t2 > .4 && toque()) soltarAneis(); }
      else if (c.fase === 'aneis') {
        c.t2 += dt;
        for (const a of c.aneis) { a.t += dt; if (a.y < a.chao || a.vy < 0) { a.vy += 1100 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.r += a.vr * dt; } else { a.y = a.chao; a.vx *= .8; a.vr *= .8; } }
        if (c.t2 > 2.2 && !(g.espera > 0)) { g.espera = .6; fala('L: Agora pra frigideira!', 1.6); }
      }
    }
    function cebDraw(ctx, P) {
      fundoP(ctx, P, 'ceb_fundo');
      // os dois: respiração lenta, troca pras reações
      const resp = k => Math.sin(N.t * 2 + k) * 1.5;
      for (const [nome, ox, oy, alt] of [[c.riT > 0 ? 'ceb_L_ri' : 'ceb_L', 50, 568, 0], [c.ard > .34 ? 'ceb_J_chora' : 'ceb_J', 564, 555, 1]]) {
        const m = MJ(nome === 'ceb_L_ri' ? 'ceb_L' : nome === 'ceb_J_chora' ? 'ceb_J' : nome), base = MJ(nome);
        ctx.fillStyle = 'rgba(70,35,15,.28)'; ctx.beginPath(); ctx.ellipse(P.x(ox + m[0] / 2), P.y(oy + m[1] - 4), m[0] * .42 * P.s, 9 * P.s, 0, 0, 7); ctx.fill();
        const tremido = nome === 'ceb_L_ri' ? Math.sin(N.t * 18) * 1.2 : 0;
        suave(ctx, () => ctx.drawImage(MIM(nome), P.x(ox + (m[0] - base[0]) / 2 + tremido), P.y(oy + m[1] - base[1] + resp(alt)), base[0] * P.s, base[1] * P.s));
      }
      for (const p of c.gotas) { ctx.globalAlpha = Math.max(0, 1 - p.t / .9); retP(ctx, P, p.x - 4, p.y - 6, p.x + 4, p.y + 6, '#8fd8ff'); retP(ctx, P, p.x - 2, p.y - 4, p.x, p.y - 1, '#ffffff'); ctx.globalAlpha = 1; }
      // cebola (quadros da animação, raiz fixa à esquerda) ou os anéis espalhados
      const q = c.fase === 'aneis' ? 5 : Math.min(5, c.corte), m = MJ('ceb_q' + q), w = m[0] * CB.esc;
      if (c.fase !== 'aneis' || c.t2 < .08) spCB(ctx, P, 'ceb_q' + q, CB.x0 + w / 2, CB.by, w);
      else { spCB(ctx, P, 'ceb_q0', CB.x0 + 60 * CB.esc, CB.by, 120 * CB.esc, 0); for (const a of [...c.aneis].sort((a, b) => a.y - b.y)) { const n = 'ceb_rodela' + a.n, mm = MJ(n), ww = mm[0] * .8, hh = mm[1] * .8; ctx.save(); ctx.translate(P.x(a.x), P.y(a.y - hh / 2)); ctx.rotate(a.r * .15); suave(ctx, () => ctx.drawImage(MIM(n), -ww / 2 * P.s, -hh / 2 * P.s, ww * P.s, hh * P.s)); ctx.restore(); } }
      if (c.fase === 'pronta' && Math.floor(N.t * 3) % 2) { ctx.globalAlpha = .18; spCB(ctx, P, 'ceb_q5', CB.x0 + w / 2, CB.by, w); ctx.globalAlpha = 1; }
      // linha do próximo corte
      if (c.fase === 'corta') { const ax = alvoX(), on = Math.sin(N.t * 9) > 0; for (let y = CB.by - 190; y < CB.by - 8; y += 16) retP(ctx, P, ax - 2, y, ax + 2, y + 9, on ? '#ffffff' : '#ffd25e'); }
      if (c.flash > 0) { ctx.globalAlpha = c.flash / .16; retP(ctx, P, c.kx - 4, CB.by - 190, c.kx + 4, CB.by - 6, '#ffffff'); ctx.globalAlpha = 1; }
      // faca: paira, desce rápido, sobe devagar
      if (c.fase === 'corta' || c.faca !== 'paira') {
        const fm = MJ('ceb_faca'), fw = fm[0] * .62, fh = fm[1] * .62, alto = CB.by - 190, baixo = CB.by - 14;
        const k = c.faca === 'desce' ? (c.ft / .11) ** 2 : c.faca === 'sobe' ? 1 - (1 - (1 - c.ft / .3) ** 3) : 0;
        const tip = alto + (baixo - alto) * k + (c.faca === 'paira' ? Math.sin(N.t * 4) * 4 : 0);
        ctx.fillStyle = 'rgba(60,30,10,' + (.12 + k * .2) + ')'; ctx.beginPath(); ctx.ellipse(P.x(c.kx), P.y(CB.by - 6), (14 + (1 - k) * 10) * P.s, 5 * P.s, 0, 0, 7); ctx.fill();
        spCB(ctx, P, 'ceb_faca', c.kx, tip, fw);
      }
      for (const p of c.suco) retP(ctx, P, p.x - p.s / 2, p.y - p.s / 2, p.x + p.s / 2, p.y + p.s / 2, p.cor);
      // olho ardendo: borda da tela embaçada de lágrima
      if (c.ard > .2) { const gr = ctx.createRadialGradient(N.W / 2, N.H / 2, Math.min(N.W, N.H) * .3, N.W / 2, N.H / 2, Math.max(N.W, N.H) * .75); gr.addColorStop(0, 'rgba(170,215,255,0)'); gr.addColorStop(1, 'rgba(170,215,255,' + (c.ard - .2) * .55 + ')'); ctx.fillStyle = gr; ctx.fillRect(0, 0, N.W, N.H); }
    }
    function cebHud(ctx, P) {
      rotulo(ctx, 'CORTE A CEBOLA', N.W / 2, Math.round(P.y(940)), '#ffd25e', { centro: true });
      for (let i = 0; i < 5; i++) spCB(ctx, P, 'ceb_rodela' + (i % 3), 378 + (i - 2) * 92, 1070, 74, i < c.corte ? 1 : .28);
      const dica = c.fase === 'corta' ? (ENT.usouToque ? 'Toque quando a faca passar na linha' : 'Espaço quando a faca passar na linha') : c.fase === 'pronta' ? (ENT.usouToque ? 'Toque pra soltar os anéis!' : 'Espaço pra soltar os anéis!') : 'Cebola pronta!';
      rotulo(ctx, dica, N.W / 2, Math.round(P.y(1130)), '#fff7ec', { centro: true });
      rotulo(ctx, 'ARDÊNCIA', Math.round(P.x(150)), Math.round(P.y(1205)), '#bfe6ff');
      retP(ctx, P, 330, 1196, 610, 1226, '#3a2416'); retP(ctx, P, 334, 1200, 334 + 272 * c.ard, 1222, c.ard > .7 ? '#ff7a8a' : '#8fd8ff');
      for (const x of c.txt) { ctx.globalAlpha = Math.max(0, 1 - x.t / .9); rotulo(ctx, x.s, Math.round(P.x(x.x)), Math.round(P.y(x.y)), x.cor, { centro: true }); ctx.globalAlpha = 1; }
    }
    g.update = dt => {
      g.t += dt; if (g.tmsg > 0) g.tmsg -= dt; if (g.chora > 0) g.chora -= dt;
      const P = palco();
      if (g.espera > 0) { g.espera -= dt; if (g.espera <= 0) { g.espera = 0; g.etapa = SEQ[SEQ.indexOf(g.etapa) + 1]; g.t = 0; if (g.etapa === 3) AUDIO.sfx('fanfarra'); } return; }
      if (g.etapa === -1) cebUpdate(dt);
      else if (g.etapa === 4) friUpdate(dt);
      else if (g.etapa === 5) chUpdate(dt);
      else if (g.etapa === 0) {
        if (g.cai) { g.cai.v += 1500 * dt; g.cai.y += g.cai.v * dt; if (g.cai.y >= topo()) { g.pilha.push(g.cai.tipo); g.cai = null; AUDIO.sfx('pega'); N.shake = .05; if (g.pilha.length === 7) { fala('L: Ficou lindo! E com o NOSSO molho.', 2); g.espera = 1.4; } } }
        else if (ENT.toque.justo || numTecla(6) >= 0) {
          const nt = numTecla(6), p = toqueP(P), b = nt >= 0 ? BAND[nt] : BAND.find(r => dentro(p, r.slice(1)));
          if (b) {
            const certo = ORDEM[g.pilha.length - 1]; const tipo = b[0] === 'pao' ? (certo === 'pao_topo' ? 'pao_topo' : 'pao') : b[0];
            if (tipo === certo) { g.cai = { tipo, y: 260, v: 0 }; AUDIO.sfx('ok'); if (tipo === 'cebola') { g.chora = 3; fala('J: Tô bem. É alergia.', 2.2); } }
            else { g.erros++; AUDIO.sfx('erro'); N.shake = .15; fala(tipo === 'pao' ? 'L: O pão de cima é no final, amor!' : 'J: Ainda não, amor! Agora é ' + NOME[certo].toLowerCase() + '.'); }
          }
        }
      } else if (g.etapa === 1) {
        molhoUpdate(dt);
      } else if (g.etapa === 2) {
        if (segurando()) { g.mix += dt * .38; g.giro = (g.giro || 0) + dt * 7; if (Math.random() < .3) AUDIO.sfx('molho', .4); }
        if (g.mix >= 1) { g.mix = 1; g.espera = 1.2; fala('J: Molho nunca é demais! Agora monta o lanche.', 2); }
      } else if (g.etapa === 3) {
        if (Math.random() < .3) PART.coracoes(palco().x(378), palco().y(560), 1);
        if (g.t > 2.6) { g.acabou = true; g.estrelas = g.erros < 1 ? 3 : g.erros < 3 ? 2 : 1; g.tituloFim = 'Hambúrguer do zero!'; g.msgFim = 'Pão, carne, mussarela, cebola caramelizada (com lágrimas), bacon... e um litro de molho, porque tem coisa que não muda.'; }
      }
      for (const d of g.gotas) { if (d.t > 0) { d.t -= dt; continue; } d.vy += 900 * dt; d.x += d.vx * dt * .55; d.y += d.vy * dt; }
      g.gotas = g.gotas.filter(d => d.y < 790);
      if (g.aperto) { g.aperto.t -= dt; if (g.aperto.t <= 0) g.aperto = null; }
    };
    function pilha(ctx, P, extra) {
      let y = 832;
      for (const k of g.pilha) { spCB(ctx, P, k, 378, y + (k === 'pao_topo' ? 6 : k === 'pao_base' ? 6 : 16), LARG[k]); y -= ESP[k]; }
      if (g.cai) spCB(ctx, P, g.cai.tipo === 'pao' ? 'pao_topo' : g.cai.tipo, 378, g.cai.y + 16, LARG[g.cai.tipo] || 230);
      if (extra) for (let i = 0; i < 7; i++) { const dx = -95 + i * 32, len = (14 + (i * 7) % 5 * 8) * Math.min(1, g.t * 1.5); retP(ctx, P, 378 + dx, 700, 378 + dx + 12, 700 + len, i % 2 ? '#e8806a' : '#f0a090'); }
    }
    g.draw = ctx => {
      const P = palco();
      if (g.etapa === -1) cebDraw(ctx, P);
      else if (g.etapa === 4) friDraw(ctx, P);
      else if (g.etapa === 5) chDraw(ctx, P);
      else if (g.etapa === 0 || g.etapa === 3) {
        fundoP(ctx, P, 'hamb'); pilha(ctx, P, g.etapa === 3);
        if (g.etapa === 0) BAND.forEach((b, i) => etiquetaNum(ctx, P, i, b[1] + 14, b[2] + 14));
        if (g.chora > 0) for (let i = 0; i < 2; i++) { const k = (N.t * 1.6 + i * .5) % 1; ctx.drawImage(ICONE.gota, Math.round(P.x(605 + i * 46)), Math.round(P.y(650 + k * 60))); }
        if (g.etapa === 0 && !g.cai) { const certo = ORDEM[g.pilha.length - 1]; const b = BAND.find(r => r[0] === (certo === 'pao_topo' ? 'pao' : certo)); if (b && g.t > 6 && Math.floor(N.t * 3) % 2) { ctx.globalAlpha = .35; retP(ctx, P, b[1], b[2], b[3], b[4], '#fff7ec'); ctx.globalAlpha = 1; } }
      } else molhoDraw(ctx, P);
    };
    g.hud = ctx => {
      const P = palco();
      if (g.etapa === 5) { chHud(ctx, P); if (g.tmsg > 0) falaHud(ctx, g.msg, Math.round(P.y(420))); return; }
      if (g.etapa === 4) { friHud(ctx, P); if (g.tmsg > 0) falaHud(ctx, g.msg, Math.round(P.y(420))); return; }
      if (g.etapa === -1) { cebHud(ctx, P); if (g.tmsg > 0) falaHud(ctx, g.msg, Math.round(P.y(470))); return; }
      const k = g.etapa === 0 ? (g.pilha.length - 1) / 6 : g.etapa === 1 ? g.molho.reduce((a, m) => a + Math.min(m, .6), 0) / 1.8 : g.etapa === 2 ? g.mix : 1;
      retP(ctx, P, 119, 93, 119 + 518 * k, 110, g.etapa === 0 ? '#c03a7a' : '#e8805a');
      if (g.etapa === 0 && !g.cai && g.pilha.length < 7) { const t = 'Agora: ' + NOME[ORDEM[g.pilha.length - 1]]; rotulo(ctx, t, N.W / 2, Math.round(P.y(918)), '#ffd25e', { centro: true }); }
      if (g.etapa === 1) rotulo(ctx, ENT.usouToque ? 'Segure num pote até a faixa verde' : 'Segure 1, 2 ou 3 até a faixa verde', N.W / 2, Math.round(P.y(1028)), '#fff7ec', { centro: true });
      if (g.etapa === 2) rotulo(ctx, 'Segure pra mexer', N.W / 2, Math.round(P.y(632)), '#fff7ec', { centro: true });
      if (g.etapa === 3) rotulo(ctx, '1 LITRO DE MOLHO!', N.W / 2, Math.round(P.y(360)), '#ffd25e', { centro: true });
      if (g.tmsg > 0) falaHud(ctx, g.msg, Math.round(P.y(g.etapa === 0 ? 400 : 680)));
    };
    return g;
  };

  // =====================================================================
  // CAMINHADA
  // =====================================================================
  J.caminhada = () => {
    const g = { titulo: 'Te levo no serviço', dica: 'Todo dia de manhã, a pé, de mãos dadas até a escola. Pule o que tiver no caminho, espere quando precisar e chegue antes das 7h!', musica: 'caminhada', tut: true, t: 0, x: 0, y: 0, vy: 0, hora: 6 * 60 + 30, flores: 0, tropeco: 0, espera: 0, fase: 'anda', ft: 0, ev: [], fala: null, tf: 0, falaProx: 6, feed: [] };
    const PS = 1.9, PT = 30, FY = 30 + 575 * 1.9, S0 = 30 + 548 * 1.9, S1 = 30 + 612 * 1.9, PX = 200, V = 250, TW = 1493 * PS, D = 3 * 1493 * PS + 1700, PW = 2986 * PS, MIN = 30 / (D / V + 18);
    // percurso: pedaços de rua (1 = esquina com semáforo, 2 = esquina com bicicleta), obstáculos no chão e flores
    const TIPO = [0, 1, 2, 0], ZX = 680 * PS, EW = 150 * PS;
    const ladrilho = k => ({ esq: TIPO[k] || 0, esp: k % 2 === 1 });
    (() => {
      const zonas = [];
      TIPO.forEach((t, k) => { if (t) { const x0 = k * TW + (k % 2 ? (1493 - 830) * PS : ZX); g.ev.push({ tipo: t === 1 ? 'sem' : 'bike', x: x0, k, st: 0 }); zonas.push([x0 - 420, x0 + EW + 260]); } });
      g.ev.push({ tipo: 'dog', x: TW * .55, st: 0 }); zonas.push([TW * .55 - 300, TW * .55 + 700]);
      g.ev.push({ tipo: 'dog', x: TW * 3.35, st: 0 }); zonas.push([TW * 3.35 - 300, TW * 3.35 + 700]);
      const livre = x => !zonas.some(z => x > z[0] && x < z[1]);
      const tipos = ['poca', 'cone', 'buraco', 'galho'];
      for (let x = 760; x < D - 600; x += 430 + Math.random() * 260) {
        if (!livre(x)) continue;
        if (Math.random() < .72) { g.ev.push({ tipo: tipos[(Math.random() * 4) | 0], x }); if (Math.random() < .45) g.ev.push({ tipo: 'flor', x, alto: true }); }
        else g.ev.push({ tipo: 'flor', x, alto: false });
      }
    })();
    const VY = PT + 350 * PS, CARS = [['cm_carF_verm', 'cm_carT_verm'], ['cm_carF_azul', 'cm_carT_azul'], ['cm_kombiF', 'cm_kombiT']];
    const OB = n => { const m = MJ('cm_o_' + n); return { w: m[0] * PS, h: m[1] * PS, y: PT + m[3] * PS }; };
    const meia = n => Math.min(OB(n).w * .25, 62) + 12;
    const FALAS = ['J: É o melhor caminho do meu dia.', 'L: Amanhã você me busca também?', 'J: Bom dia, vizinha!', 'L: Olha que céu bonito hoje.', 'J: Cinco minutinhos a mais de mãos dadas.', 'L: Não solta a minha mão, hein.'];
    const dizer = (m, d) => { g.fala = m; g.tf = d || 2.2; };
    function feed(t, cor) { g.feed.push({ t, cor, k: 0 }); }
    const esperando = () => (ENT.toque.down && ENT.toque.x < N.W / 2) || ENT.teclas.ArrowLeft || ENT.teclas.KeyA || ENT.teclas.KeyS || ENT.teclas.ShiftLeft || ENT.teclas.ArrowDown;
    const pulou = () => (ENT.toque.justo && ENT.toque.x >= N.W / 2) || ENT.ap.Space || ENT.ap.ArrowUp || ENT.ap.KeyW;
    function tropecar(msg) {
      if (g.tropeco > 0) return;
      g.tropeco = .9; AUDIO.sfx('erro'); N.shake = .15; dizer(msg, 1.8); feed('SOLTOU A MÃO!', '#ff8a8a');
    }
    function acabar() {
      g.acabou = true; const atraso = g.hora > 7 * 60;
      g.estrelas = 1 + (atraso ? 0 : 1) + (g.flores >= 6 ? 1 : 0); g.tituloFim = 'Chegamos!';
      g.msgFim = (atraso ? 'Uns minutinhos atrasada, mas valeu cada passo. ' : 'Chegou na hora! ') + 'Sem carro e sem pressa: só a gente, de mãos dadas. ' + g.flores + ' flores no caminho.';
    }
    g.update = dt => {
      if (g.tut) { if (toque() || ENT.acao() || pulou()) { g.tut = false; AUDIO.sfx('tic'); } return; }
      g.t += dt; if (g.fase === 'anda') g.hora += dt * MIN; if (g.tf > 0) g.tf -= dt; if (g.tropeco > 0) g.tropeco -= dt;
      for (const f of g.feed) f.k += dt; g.feed = g.feed.filter(f => f.k < .9);
      if (g.fase === 'chegou') { g.ft += dt; if (g.ft > 4.8) acabar(); return; }
      // pulo
      if (pulou() && g.y === 0 && g.tropeco <= 0) { g.vy = -1080; AUDIO.sfx('pulo'); }
      g.vy += 2100 * dt; g.y = Math.min(0, g.y + g.vy * dt); if (g.y === 0) g.vy = 0;
      const para = esperando() && g.y === 0;
      g.espera = para ? g.espera + dt : 0;
      const vel = g.tropeco > 0 ? 60 : para ? 0 : g.y < 0 ? V * 1.45 : V;
      g.x += vel * dt;
      const px = g.x + PX;
      for (const e of g.ev) {
        const rel = e.x - px;
        if (e.tipo === 'sem') {
          if (!e.st && rel < 330) { e.st = 1; e.vt = 3.2 + Math.random() * .8; e.carros = []; e.pc = 0; }
          if (e.st === 1) { e.vt -= dt; e.pc -= dt; if (e.pc <= 0 && e.vt > 1.7) { const k = (Math.random() * 3) | 0, vem = Math.random() < .55; e.carros.push({ k: 0, n: CARS[k][vem ? 0 : 1], vem }); e.pc = .6 + Math.random() * .4; } if (e.vt <= 0) { e.st = 2; AUDIO.sfx('ok'); feed('VERDE! PODE IR', '#7ae07a'); } }
          if (e.carros) { for (const q of e.carros) q.k += dt / 1.5; e.carros = e.carros.filter(q => q.k < 1.25); }
          if (e.st === 1 && rel < 70 && rel > -EW + 20 && !e.bateu) { e.bateu = true; AUDIO.sfx('apito'); tropecar('L: Amor, tá vermelho!'); g.hora += 2; feed('BIIII! VERMELHO!', '#ff7a7a'); }
        } else if (e.tipo === 'dog') {
          if (!e.st && rel < 560) { e.st = 1; e.t = 0; }
          if (e.st === 1) { e.t += dt; e.x += 95 * dt; if (e.t > 3.2) e.st = 2; if (Math.abs(e.x - px) < 95 && g.y > -60 && !e.bateu) { e.bateu = true; tropecar('J: Oi, cachorrinho! Licença!'); } }
        } else if (e.tipo === 'bike') {
          if (!e.st && rel < 560) { e.st = 1; e.t = 0; AUDIO.sfx('tic'); }
          if (e.st === 1) { e.t += dt; if (e.t > 2.6) e.st = 2; const k = e.t / 2.2; if (k > .6 && k < 1 && rel < 70 && rel > -EW + 20 && !e.bateu) { e.bateu = true; tropecar('L: Cuidado com a bicicleta!'); } }
        } else if (e.tipo === 'flor') {
          if (!e.ok && Math.abs(rel) < 60 && (e.alto ? g.y < -90 : g.y > -70)) { e.ok = true; g.flores++; AUDIO.sfx('pega'); const P = palco(); PART.coracoes(P.x(PX), P.y(FY - 260 + g.y), 1); }
        } else if (!e.feito && Math.abs(rel) < meia(e.tipo) + 25) {
          if (g.y > -Math.min(OB(e.tipo).h * .4, 40)) { e.feito = true; tropecar({ poca: 'J: Opa! Molhei o tênis.', cone: 'L: Olha o cone, amor!', buraco: 'J: Quase caí no buraco!', galho: 'L: Cuidado com o galho!' }[e.tipo]); }
          else if (rel < 0) e.feito = true;
        }
      }
      g.falaProx -= dt; if (g.falaProx <= 0 && g.tf <= 0) { dizer(FALAS[(Math.random() * FALAS.length) | 0], 2.4); g.falaProx = 7 + Math.random() * 4; }
      if (g.x >= D) { g.fase = 'chegou'; g.ft = 0; AUDIO.sfx('fanfarra'); if (g.flores) dizer('J: Pra você. Bom trabalho, professora.', 2.4); }
    };
    const sp = (ctx, P, nome, cx, by, w, o) => {
      const im = MIM(nome); if (!im) return; o = o || {}; const m = MJ(nome), h = w * m[1] / m[0];
      ctx.save(); if (o.a !== undefined) ctx.globalAlpha = o.a; ctx.translate(P.x(cx), P.y(by)); if (o.flip) ctx.scale(-1, 1);
      suave(ctx, () => ctx.drawImage(im, -w / 2 * P.s, -h * (o.ay === undefined ? 1 : o.ay) * P.s, w * P.s, h * P.s)); ctx.restore();
    };
    function quadro() {
      if (g.fase === 'chegou') return g.ft < 1.8 && g.flores ? 9 : g.ft < 3.2 ? 10 : 11;
      if (g.tropeco > 0) return 8;
      if (g.y < 0) return g.vy < -250 ? 4 : 5;
      if (g.espera > 0) return g.espera > 1.4 ? 7 : 6;
      return -1;
    }
    // perspectiva da rua transversal: k 0 = no fundo, 1 = perto da câmera
    function persp(k) { const d = Math.pow(clamp(k, 0, 1.3), 1.8); return { y: VY + (S1 + 140 - VY) * d, f: d }; }
    const meio = e => e.x + EW / 2;
    function carro(ctx, P, e, q, frente) {
      const kk = q.vem ? q.k : 1.25 - q.k, base = persp(kk).y; if ((base > FY + 10) !== frente) return;
      const sx = meio(e) - g.x + (q.vem ? -1 : 1) * .15 * (base - VY), w = .28 * (base - VY);
      if (w > 3) sp(ctx, P, q.n, sx, base, w);
    }
    function bikeDraw(ctx, P, e, frente) {
      const base = persp(e.t / 2.2).y; if ((base > FY + 10) !== frente) return;
      const w = .13 * (base - VY); if (w > 3) sp(ctx, P, 'cm_bikeF', meio(e) - g.x - .12 * (base - VY), base, w);
    }
    // acende a luz do semáforo desenhado na esquina
    function luz(ctx, P, e) {
      const k = e.k, esp = k % 2 === 1, lx = k * TW + (esp ? (1493 - 665) : 665) * PS - g.x, ly = PT + (e.st === 2 ? 477 : 464) * PS, cor = e.st === 2 ? '#5dff7a' : '#ff4a4a';
      const pul = .55 + .45 * Math.sin(g.t * 8);
      ctx.save(); ctx.globalAlpha = .35 * pul; ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(P.x(lx), P.y(ly), 30 * P.s, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(P.x(lx), P.y(ly), 8 * P.s, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    g.draw = ctx => {
      const P = palco(), cam = g.x;
      ctx.fillStyle = '#a4d2ea'; ctx.fillRect(0, 0, N.W, N.H);
      const gr = ctx.createLinearGradient(0, 0, 0, P.y(PT)); gr.addColorStop(0, '#6fb2e0'); gr.addColorStop(1, '#a4d2ea'); ctx.fillStyle = gr; ctx.fillRect(0, 0, N.W, P.y(PT) + 1);
      ctx.fillStyle = '#868583'; ctx.fillRect(0, P.y(PT + 640 * PS) - 1, N.W, N.H);
      const im = MIM('cm_pan');
      { const x0 = P.ix(0), x1 = P.ix(N.W), es = MIM('cm_esq2'), pa = MIM('cm_pan');
        for (let k = Math.floor((cam + x0) / TW); k * TW - cam < x1; k++) {
          const l = ladrilho(k), X = P.x(k * TW - cam), Wd = TW * P.s + 1, Hd = 640 * PS * P.s;
          suave(ctx, () => {
            ctx.save(); ctx.translate(X + (l.esp ? Wd : 0), P.y(PT)); if (l.esp) ctx.scale(-1, 1);
            if (l.esq && es) ctx.drawImage(es, 0, 0, Wd, Hd); else if (pa) ctx.drawImage(pa, 0, 0, 1493, 640, 0, 0, Wd, Hd);
            ctx.restore();
          });
        } }
      // escola no fim
      sp(ctx, P, 'cm_escola', D + PX + 380 - cam, FY - 20, 760);
      // eventos
      for (const e of g.ev) {
        const sx = e.x - cam; if (sx < P.ix(0) - 450 || sx > P.ix(N.W) + 450) continue;
        if (e.tipo === 'sem' || e.tipo === 'bike') {
          if (e.tipo === 'sem') { for (const q of e.carros || []) carro(ctx, P, e, q, false); luz(ctx, P, e); }
          else if (e.st === 1) { bikeDraw(ctx, P, e, false); if (e.t < .9 && Math.floor(e.t * 6) % 2 === 0) rotulo(ctx, 'TRIM TRIM!', Math.round(P.x(sx + EW / 2)), Math.round(P.y(VY + 60)), '#ffd25e', { centro: true }); }
        } else if (e.tipo === 'dog') { if (e.st !== 2) sp(ctx, P, 'cm_dog' + (Math.floor(g.t * 6) & 1), sx, FY + 6, 200, { a: e.t > 2.6 ? clamp(1 - (e.t - 2.6) / .6, 0, 1) : 1 }); }
        else if (e.tipo === 'flor') { if (!e.ok) { if (e.alto) sp(ctx, P, 'cm_flor', sx, FY - 210 + Math.sin(g.t * 4 + e.x) * 6, 66); else { const o = OB('flor'); sp(ctx, P, 'cm_o_flor', sx, o.y + o.h, o.w); } } }
        else if (!(e.feito && e.tipo === 'cone')) { const o = OB(e.tipo); sp(ctx, P, 'cm_o_' + e.tipo, sx, o.y + o.h, o.w); }
      }
      // casal
      ctx.globalAlpha = .25; ctx.el(Math.round(P.x(PX)), Math.round(P.y(FY + 12)), Math.round(130 * P.s * (1 + g.y / 500)), Math.max(2, Math.round(16 * P.s)), '#1a1020'); ctx.globalAlpha = 1;
      const qd = quadro(); if (qd < 0) sp(ctx, P, 'cmW_' + (Math.floor(g.x / 34) % 8), PX + 4, FY + 10 + g.y, 368, { ay: 325 / 360 }); else sp(ctx, P, 'cmC_' + qd, PX, FY + 10 + g.y, 360);
      for (const e of g.ev) { if (e.tipo === 'sem') for (const q of e.carros || []) carro(ctx, P, e, q, true); else if (e.tipo === 'bike' && e.st === 1) bikeDraw(ctx, P, e, true); }
    };
    g.hud = ctx => {
      const P = palco(), top = Math.round(Math.max(P.y(30), 10)), bx = Math.round(Math.max(P.x(40), 8)), bw = Math.round(Math.min(P.x(716), N.W - 8) - bx);
      const h = Math.floor(g.hora), hh = Math.floor(h / 60), mm = h % 60, atr = g.hora > 7 * 60;
      ctx.r(bx, top, 44, 17, C.ink); ctx.r(bx + 1, top + 1, 42, 15, atr ? '#ffd0d0' : '#fff7ec');
      FONTE.txt(ctx, hh + ':' + String(mm).padStart(2, '0'), bx + 22, top + 4, atr ? '#c4304a' : '#3a1f2a', { centro: true });
      const fl = MIM('cm_flor'); if (fl) suave(ctx, () => ctx.drawImage(fl, bx + bw - 30, top, 12, 15)); rotulo(ctx, String(g.flores), bx + bw - 16, top + 4);
      const px0 = bx + 52, pw = bw - 92; ctx.r(px0, top + 6, pw, 5, C.ink); ctx.r(px0 + 1, top + 7, Math.round((pw - 2) * clamp(g.x / D, 0, 1)), 3, '#ec3d5c');
      rotulo(ctx, 'escola', px0 + pw, top + 13, '#fff7ec', { dir: true });
      if (g.tf > 0 && g.fala) falaHud(ctx, g.fala, Math.round(P.y(330)));
      for (const f of g.feed) rotulo(ctx, f.t, N.W / 2, Math.round(P.y(260) - f.k * 10), f.cor, { centro: true });
      // dica contextual
      if (g.fase === 'anda' && !g.tut) {
        const px = g.x + PX; let dica = null;
        for (const e of g.ev) { const rel = e.x - px; if (rel < -60 || rel > 520) continue; if (e.tipo === 'sem' && e.st === 1) dica = 'SEGURE ESPERAR: VERMELHO!'; else if (e.tipo === 'dog' && e.st === 1) dica = 'ESPERE O CACHORRINHO'; else if (e.tipo === 'bike' && e.st === 1 && e.t < 1.9) dica = 'ESPERE A BICICLETA'; if (dica) break; }
        if (dica) rotulo(ctx, dica, N.W / 2, Math.round(P.y(420)), '#ffd25e', { centro: true });
        // botões
        const by = Math.round(Math.min(P.y(1272), N.H - 22)), pc = !ENT.usouToque, w = Math.round(N.W / 2 - 12);
        const esp = esperando(), pul = g.y < 0;
        ctx.r(6, by - 10, w, 22, C.ink); ctx.r(7, by - 9, w - 2, 20, esp ? '#ffd25e' : dica ? '#f2b84a' : '#5a5470');
        FONTE.txt(ctx, pc ? '← ESPERAR' : 'ESPERAR (segure)', 6 + w / 2, by - 3, '#fff', { centro: true, borda: C.ink });
        ctx.r(N.W - 6 - w, by - 10, w, 22, C.ink); ctx.r(N.W - 5 - w, by - 9, w - 2, 20, pul ? '#7ae07a' : '#4a8a5a');
        FONTE.txt(ctx, pc ? 'ESPAÇO PULAR' : 'PULAR', N.W - 6 - w / 2, by - 3, '#fff', { centro: true, borda: C.ink });
      }
      if (g.tut) tutorial(ctx, P);
    };
    function tutorial(ctx, P) {
      ctx.globalAlpha = .86; ctx.r(0, 0, N.W, N.H, '#0c0820'); ctx.globalAlpha = 1;
      const pc = !ENT.usouToque, cx = Math.round(N.W / 2), lw = Math.min(N.W - 12, 200);
      let y = Math.max(8, Math.round(P.y(672) - 120));
      FONTE.txt(ctx, 'COMO JOGAR', cx, y, '#ffd25e', { centro: true, borda: C.ink }); y += 18;
      const bloco = (cor, nome, txt) => { const w = FONTE.larg(nome) + 14; ctx.r(cx - (w >> 1), y, w, 15, C.ink); ctx.r(cx - (w >> 1) + 1, y + 1, w - 2, 13, cor); FONTE.txt(ctx, nome, cx, y + 2, '#fff', { centro: true, borda: C.ink }); y += 18; for (const l of FONTE.quebrar(txt, lw)) { FONTE.txt(ctx, l, cx, y, '#fff7ec', { centro: true }); y += 11; } y += 8; };
      bloco('#4a8a5a', pc ? 'ESPAÇO: PULAR' : 'PULAR (direita)', 'Pule poças, cones, buracos e galhos. Flores no alto: pule pra pegar!');
      bloco('#f2b84a', pc ? '← SEGURE: ESPERAR' : 'ESPERAR (segure, esquerda)', 'Pare no sinal vermelho, pro cachorrinho e pra bicicleta passarem.');
      for (const l of FONTE.quebrar('O relógio não para! Chegue na escola antes das 7h.', lw)) { FONTE.txt(ctx, l, cx, y, '#ffd2e2', { centro: true }); y += 12; }
      y += 10;
      if (Math.floor(performance.now() / 450) % 2 === 0) FONTE.txt(ctx, pc ? 'ESPAÇO PRA COMEÇAR' : 'TOQUE PRA COMEÇAR', cx, y, '#ffd25e', { centro: true, borda: C.ink });
    }
    return g;
  };

  // =====================================================================
  // PRAÇA à noite
  // =====================================================================
  // cantos de grama da pombapraça; os de cima da arte têm o HUD desenhado, então uso os de baixo espelhados
  function cantos(x, W, H, s) {
    x.imageSmoothingEnabled = true;
    for (let i = 0; i < 4; i++) {
      const fonte = 2 + (i & 1), im = MIM('canto' + fonte), m = MJ('canto' + fonte); if (!im) continue;
      const w = m[0] * s, h = m[1] * s, px = i & 1 ? W - w : 0;
      if (i & 2) x.drawImage(im, px, H - h, w, h);
      else { x.save(); x.translate(px, h); x.scale(1, -1); x.drawImage(im, 0, 0, w, h); x.restore(); }
    }
    x.imageSmoothingEnabled = false;
  }
  J.praca = () => {
    // linhas (de baixo pra cima): pé da Larissa em cada uma. c = calçada/canteiro (seguro), f = faixa de carro
    const ROWS = [[1195, 'c'], [1018, 'f'], [895, 'f'], [728, 'c'], [585, 'f'], [458, 'f'], [314, 'fim']];
    const FAIXA = {
      1: { d: 1, v: 150, gap: [2.0, 3.0], tipos: ['car_verm', 'kombi', 'vt', 'car_azul'] },
      2: { d: -1, v: 200, gap: [1.7, 2.5], tipos: ['moto', 'car_amar', 'vt', 'moto'] },
      4: { d: 1, v: 175, gap: [1.8, 2.7], tipos: ['vt', 'car_azul', 'kombi'] },
      5: { d: -1, v: 230, gap: [1.6, 2.4], tipos: ['moto', 'vt', 'car_verm', 'vt'] }
    };
    const LARG = { vt: 224, car_verm: 196, car_azul: 200, car_amar: 190, kombi: 228, moto: 136 }, PASSO = 84, LH = 166;
    const intervalo = F => (F.gap[0] + Math.random() * (F.gap[1] - F.gap[0])) * 1.75;
    const BANCOS = [126, 210, 546], JX = 395, JY = 314;
    const g = { titulo: 'Nosso primeiro encontro', dica: 'Atravesse as ruas até o João no banco. Toque pra pular pra frente (ou pros lados). Cuidado com as viaturas da ronda e com o holofote do canteiro: se esconda atrás das moitas e da árvore!', t: 0, pegos: 0, carros: [], cor: [], poeira: [], row: 0, x: 378, musica: 'tensa', prox: {}, comb: null, combT: 7 };
    for (const k in FAIXA) g.prox[k] = 0;
    const yRow = r => ROWS[r][0], seguro = r => ROWS[r][1] !== 'f';
    function novoCarro(k, x, rapido) {
      const F = FAIXA[k], tipo = rapido ? 'vt' : F.tipos[Math.floor(Math.random() * F.tipos.length)];
      const w = LARG[tipo]; g.carros.push({ k: +k, tipo, w, x: x != null ? x : (F.d > 0 ? -w / 2 - 10 : 756 + w / 2 + 10), v: rapido ? 330 : F.v, d: F.d, rapido, f: Math.random() * 4 });
    }
    g.iniciar = () => {
      for (const k in FAIXA) { let x = Math.random() * 200; while (x < 756) { novoCarro(k, x); x += FAIXA[k].v * intervalo(FAIXA[k]); } g.prox[k] = Math.random() * 1.5; }
      const ks = Object.keys(FAIXA); for (let i = 0; i < 4; i++) g.cor.push({ row: +ks[(i * 2 + 1) % ks.length], x: 42 + PASSO * Math.floor(Math.random() * 9), ph: Math.random() * 6 });
    };
    function pular(dr, dc) {
      if (g.hop || g.pego || g.fim) return;
      const r = clamp(g.row + dr, 0, ROWS.length - 1); let x = clamp(g.x + dc * PASSO, 42, 714);
      if (r === 3 && x > 630) x = 630;
      if (r === g.row && x === g.x) return;
      g.hop = { r0: g.row, x0: g.x, r, x, t: 0, dir: dr > 0 ? 'up' : dr < 0 ? 'down' : dc > 0 ? 'dir' : 'esq' }; AUDIO.sfx('pulo');
    }
    function pegar(tipo, carro) {
      if (g.pego) return;
      g.pegos++; g.pego = { t: 0, tipo, carro, lado: g.x < 378 ? 1 : -1 }; N.shake = .35;
      AUDIO.sfx(tipo === 'car' ? 'bate' : 'apito'); g.hop = null;
    }
    const ly = () => g.hop ? yRow(g.hop.r0) + (yRow(g.hop.r) - yRow(g.hop.r0)) * easeOut(g.hop.t / .2) : yRow(g.row);
    const lx = () => g.hop ? g.hop.x0 + (g.hop.x - g.hop.x0) * easeOut(g.hop.t / .2) : g.x;
    // setinhas na tela pro celular: ◀ ▶ à esquerda, ▲ ▼ à direita
    const setas = () => { const R = clamp(Math.min(N.W, N.H) * .075, 14, 30), y = N.H - R * 1.5; return [
      { dr: 0, dc: -1, x: R * 1.5 + 10, y: y - R * .9, r: R, a: Math.PI }, { dr: 0, dc: 1, x: R * 3.9 + 10, y: y - R * .9, r: R, a: 0 },
      { dr: 1, dc: 0, x: N.W - R * 1.6 - 10, y: y - R * 2.4, r: R * 1.15, a: -Math.PI / 2 }, { dr: -1, dc: 0, x: N.W - R * 1.6 - 10, y: y - 4, r: R, a: Math.PI / 2 }]; };
    const setaToque = () => setas().find(b => Math.hypot(ENT.toque.x - b.x, ENT.toque.y - b.y) < b.r * 1.35);
    const escondida = () => g.row === 3 && !g.hop && BANCOS.some(b => Math.abs(g.x - b) < 30);
    g.update = dt => {
      g.t += dt;
      const P = palco();
      // entrada
      if (!g.fim && !g.pego) {
        if (ENT.ap.ArrowUp || ENT.ap.KeyW || ENT.ap.Space) pular(1, 0);
        else if (ENT.ap.ArrowDown || ENT.ap.KeyS) pular(-1, 0);
        else if (ENT.ap.ArrowLeft || ENT.ap.KeyA) pular(0, -1);
        else if (ENT.ap.ArrowRight || ENT.ap.KeyD) pular(0, 1);
        else if (ENT.toque.justo && setaToque()) { const b = setaToque(); pular(b.dr, b.dc); }
        else if (ENT.toque.justo) { const p = toqueP(P), dx = p.x - g.x, dy = p.y - (yRow(g.row) - 80); if (Math.abs(dx) > 100 && Math.abs(dy) < 120) pular(0, Math.sign(dx)); else if (dy > 120) pular(-1, 0); else pular(1, 0); }
      }
      if (g.hop) { g.hop.t += dt; if (g.hop.t >= .2) { g.row = g.hop.r; g.x = g.hop.x; g.poeira.push({ x: g.x, y: yRow(g.row), t: 0 }); g.hop = null; if (seguro(g.row)) g.salvo = g.row; } }
      // trânsito
      for (const k in FAIXA) {
        const F = FAIXA[k], parado = g.pego && g.pego.row === +k;
        if (g.comb && g.comb.k === +k) continue;
        if (!parado) { g.prox[k] -= dt; if (g.prox[k] <= 0) { novoCarro(k); g.prox[k] = intervalo(F); } }
      }
      // comboio de viaturas
      g.combT -= dt;
      if (!g.comb && g.combT <= 0 && !g.fim) { const ks = Object.keys(FAIXA).map(Number); g.comb = { k: ks[Math.floor(Math.random() * ks.length)], t: 0, n: 0 }; AUDIO.sfx('apito'); }
      if (g.comb) {
        const c = g.comb; c.t += dt;
        if (c.t > 1.4 && c.n < 3 && c.t > 1.4 + c.n * .45) { novoCarro(c.k, null, true); c.n++; }
        if (c.t > 4) { g.comb = null; g.combT = 7 + Math.random() * 4; }
      }
      for (const c of g.carros) {
        const alvoV = g.pego && g.pego.row === c.k ? 0 : c.v;
        c.vel = c.vel == null ? c.v : c.vel + (alvoV - c.vel) * Math.min(1, dt * (alvoV ? 2 : 7));
        c.x += c.d * c.vel * dt;
      }
      // ninguém atravessa o carro da frente
      for (const k in FAIXA) {
        const fila = g.carros.filter(c => c.k === +k).sort((a, b) => (b.x - a.x) * FAIXA[k].d);
        for (let i = 1; i < fila.length; i++) { const a = fila[i - 1], c = fila[i], min = (a.w + c.w) / 2 + 18; if ((a.x - c.x) * c.d < min) { c.x = a.x - c.d * min; c.vel = Math.min(c.vel, a.vel || a.v); } }
      }
      g.carros = g.carros.filter(c => c.x > -260 && c.x < 1016);
      // colisão
      if (g.imune > 0) g.imune -= dt;
      if (!g.pego && !g.fim && !(g.imune > 0)) {
        const r = g.hop ? (g.hop.t > .1 ? g.hop.r : g.hop.r0) : g.row, x = lx();
        if (ROWS[r][1] === 'f') for (const c of g.carros) if (c.k === r && Math.abs(c.x - x) < c.w * .42 + 22) { pegar(c.tipo === 'vt' ? 'vt' : 'car', c); g.pego.row = r; break; }
        // holofote
        if (!g.pego && r === 3 && !escondida()) { const hx = holofoteX(); if (Math.abs(hx - x) < 80) { pegar('luz'); g.pego.row = 3; } }
      }
      if (g.pego) {
        const p = g.pego; p.t += dt;
        if (p.t > (p.tipo === 'car' ? 1.3 : 2.1)) { g.row = p.tipo === 'luz' ? 0 : (g.salvo || 0); g.salvo = g.row; g.pego = null; g.imune = 1.6; g.poeira.push({ x: g.x, y: yRow(g.row), t: 0 }); }
      }
      // corações
      for (const c of g.cor) if (!c.ok && !g.hop && c.row === g.row && Math.abs(c.x - g.x) < 50) { c.ok = true; AUDIO.sfx('pega'); PART.coracoes(P.x(c.x), P.y(yRow(c.row) - 80), 4); }
      for (const p of g.poeira) p.t += dt; g.poeira = g.poeira.filter(p => p.t < .3);
      // chegou
      if (!g.fim && g.row === ROWS.length - 1 && !g.hop) { g.fim = { t: 0, x0: g.x }; AUDIO.sfx('fanfarra'); }
      if (g.fim) {
        const f = g.fim; f.t += dt;
        if (f.t > 1.2 && Math.random() < .25) PART.coracoes(P.x(JX), P.y(JY - 170), 1);
        if (f.t > 4 && !g.acabou) { g.acabou = true; const h = g.cor.filter(c => c.ok).length; g.estrelas = Math.max(1, 3 - Math.min(2, g.pegos)); if (h === 4 && g.estrelas < 3) g.estrelas++; g.msgFim = 'Você chegou! Ele tentando parecer calmo, você rindo de nervoso. ' + (g.pegos ? 'Foi parada ' + g.pegos + 'x, mas valeu.' : 'Nenhuma viatura te pegou!'); g.tituloFim = 'Que bom que você veio'; }
      }
    };
    const holofoteX = () => 330 + Math.sin(g.t * .75) * 290;
    // sprite: centrado em x, base em by, largura w, espelhado
    function sp(ctx, P, n, x, by, w, vira, al) {
      const im = MIM(n); if (!im) return; const m = MJ(n), h = w * m[1] / m[0];
      ctx.save(); if (al !== undefined) ctx.globalAlpha = al; ctx.translate(P.x(x), P.y(by)); if (vira) ctx.scale(-1, 1);
      suave(ctx, () => ctx.drawImage(im, -w / 2 * P.s, -h * P.s, w * P.s, h * P.s)); ctx.restore();
    }
    const larW = n => { const m = MJ(n); return LH * m[0] / m[1]; };
    g.draw = ctx => {
      const P = palco();
      fundoP(ctx, P, 'rua_fundo');
      ctx.save(); ctx.beginPath(); ctx.rect(P.x(0), P.y(0), 756 * P.s, 1344 * P.s); ctx.clip();
      // holofote da viatura parada na calçada do meio
      const hx = holofoteX(), fy = yRow(3);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createLinearGradient(P.x(650), P.y(625), P.x(hx), P.y(fy)); gr.addColorStop(0, 'rgba(255,240,170,.55)'); gr.addColorStop(1, 'rgba(255,230,150,.18)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(P.x(650), P.y(625)); ctx.lineTo(P.x(hx - 90), P.y(fy - 4)); ctx.lineTo(P.x(hx + 90), P.y(fy - 4)); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,236,160,.35)'; ctx.beginPath(); ctx.ellipse(P.x(hx), P.y(fy - 10), 92 * P.s, 32 * P.s, 0, 0, 7); ctx.fill(); ctx.restore();
      // corações
      for (const c of g.cor) if (!c.ok) { const b = Math.sin(N.t * 3 + c.ph) * 5; sp(ctx, P, Math.floor(N.t * 3 + c.ph) % 2 ? 'cor1' : 'cor0', c.x, yRow(c.row) - 46 + b, 54); }
      // alerta de comboio
      if (g.comb && g.comb.t < 1.6) { const k = g.comb.k, F = FAIXA[k], ax = F.d > 0 ? 40 : 716, on = Math.floor(N.t * 8) % 2; sp(ctx, P, on ? 'alerta1' : 'alerta0', ax, yRow(k) - 20, 80); if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; sp(ctx, P, Math.floor(N.t * 4) % 2 ? 'brilho_verm' : 'brilho_azul', ax, yRow(k) + 14, 120, false, .6); ctx.restore(); } }
      // lista por profundidade
      const lista = [];
      for (const c of g.carros) {
        const freando = g.pego && g.pego.carro === c && c.tipo === 'vt' && g.pego.t < .8;
        const n = c.tipo === 'vt' ? (freando ? 'vt_freia' : 'vt' + (Math.floor(N.t * 8 + c.f) % 4)) : c.tipo === 'moto' ? 'moto' + (Math.floor(N.t * 6 + c.f) % 2) : c.tipo;
        const by = yRow(c.k) + 30;
        lista.push({ y: by, f: () => {
          if (c.rapido) sp(ctx, P, 'riscos', c.x - c.d * (c.w * .62), by - 40, 140, c.d > 0, .8);
          sp(ctx, P, n, c.x, by, c.w, c.d < 0);
          if (c.tipo === 'vt' && (c.rapido || Math.floor(N.t * 4 + c.f) % 2)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; sp(ctx, P, Math.floor(N.t * 8 + c.f) % 2 ? 'brilho_verm' : 'brilho_azul', c.x - c.d * 12, by - 70, 72, false, .55); ctx.restore(); }
        } });
      }
      lista.push({ y: yRow(3) - 4, f: () => sp(ctx, P, 'vt_holofote', 700, yRow(3) - 4, 220, true) });
      // João no banco
      if (!g.fim || g.fim.t < .6) {
        const n = g.fim ? 'jb_acena' : g.row >= 9 ? 'jb_acena' : g.t < 20 ? 'jb_tranq' : g.t < 35 ? 'jb_relogio' : 'jb_nervoso';
        lista.push({ y: JY, f: () => sp(ctx, P, n, JX, JY, 206) });
      }
      // Larissa
      if (g.fim) {
        const f = g.fim;
        if (f.t < .6) { const x = f.x0 + (JX - 60 - f.x0) * easeOut(f.t / .6); lista.push({ y: JY + 2, f: () => sp(ctx, P, 'ru_corre', x, JY + 4, larW('ru_corre'), x > JX - 60) }); }
        else if (f.t < 3) lista.push({ y: JY + 2, f: () => { const n = 'ru_abraco' + (Math.floor(f.t * 2.5) % 2); sp(ctx, P, n, JX, JY + 6, larW(n) * 1.05); } });
        else lista.push({ y: JY + 2, f: () => sp(ctx, P, 'ru_maos_dadas', JX, JY + 6, larW('ru_maos_dadas') * 1.05) });
      } else {
        let n, vira = false, x = lx(), by = ly();
        if (g.pego) n = g.pego.tipo === 'car' ? 'ru_tonta' : 'ru_maos';
        else if (g.hop) { const q = Math.min(3, Math.floor(g.hop.t / .2 * 4)); const lado = g.hop.dir === 'dir' || g.hop.dir === 'esq'; n = (lado ? 'ru_lado' : 'ru_up') + q; vira = g.hop.dir === 'esq'; by -= Math.sin(Math.PI * g.hop.t / .2) * 26; }
        else if (escondida()) n = 'ru_esconde';
        else if (g.comb && g.comb.t < 1.6 && seguro(g.row)) n = 'ru_nervosa';
        else n = 'ru_up3';
        lista.push({ y: ly(), f: () => { OBJ.sombra(ctx, P.x(x), P.y(ly()), 22 * P.s, 6 * P.s); sp(ctx, P, n, x, by, larW(n) * (n === 'ru_esconde' ? 1.1 : 1), vira, g.imune > 0 && Math.floor(N.t * 12) % 2 ? .4 : 1); } });
      }
      lista.sort((a, b) => a.y - b.y); for (const l of lista) l.f();
      for (const p of g.poeira) sp(ctx, P, 'poeira' + Math.min(2, Math.floor(p.t / .1)), p.x, p.y + 8, 96, false, .9);
      // abordagem
      if (g.pego && g.pego.tipo !== 'car') {
        const p = g.pego, k = easeOut(p.t / .35), px = g.x + p.lado * (150 + (1 - k) * 80), by = yRow(g.row) + 2;
        const n = p.t < .9 ? 'pol_apito' : p.t < 1.6 ? 'pol_pare' : 'pol_ri';
        sp(ctx, P, n, px, by, LH * .9 * MJ(n)[0] / MJ(n)[1] * 1.08, p.lado < 0, k);
        if (p.t < .9) sp(ctx, P, 'notas', px - p.lado * 32, by - LH * .78 - Math.sin(N.t * 10) * 4, 96, p.lado > 0, k);
        if (p.t > .3) { const s = 1 + Math.max(0, .55 - (p.t - .3)) * 1.4; ctx.save(); ctx.translate(N.W / 2, P.y(700)); ctx.rotate(-.12); sp(ctx, { x: v => v, y: v => v, s: P.s }, 'parada', 0, 120 * P.s * s / 2, 330 * s, false, Math.min(1, (p.t - .3) * 5)); ctx.restore(); }
      }
      ctx.restore();
      if (g.pego && g.pego.tipo === 'car') { const p = g.pego; rotulo(ctx, 'BIIIII!', Math.round(P.x(g.x)), Math.round(P.y(yRow(g.row) - LH - 20 - p.t * 20)), '#ffd25e', { centro: true }); }
    };
    g.hud = ctx => {
      const P = palco();
      rotulo(ctx, 'PARADAS ' + g.pegos + '   ♥ ' + g.cor.filter(c => c.ok).length + '/4', Math.round(Math.max(6, P.x(24))), ENT.usouToque ? Math.round(Math.max(P.y(70), 30)) : Math.round(P.y(1320)));
      if (g.t < 3.5 && !g.fim) rotulo(ctx, ENT.usouToque ? 'Use as setinhas pra pular!' : 'Setas pra pular!', N.W / 2, Math.round(P.y(30)), '#fff7ec', { centro: true });
      if (ENT.usouToque && !g.fim) for (const b of setas()) {
        const on = ENT.toque.down && Math.hypot(ENT.toque.x - b.x, ENT.toque.y - b.y) < b.r * 1.35;
        ctx.save(); ctx.globalAlpha = on ? .9 : .6; ctx.fillStyle = on ? '#ffd25e' : '#1a1030'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = .95; ctx.lineWidth = 2; ctx.strokeStyle = '#fff7ec'; ctx.stroke();
        ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillStyle = on ? '#1a1030' : '#fff7ec'; ctx.beginPath(); ctx.moveTo(b.r * .5, 0); ctx.lineTo(-b.r * .3, -b.r * .45); ctx.lineTo(-b.r * .3, b.r * .45); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      if (g.comb && g.comb.t < 1.6) rotulo(ctx, 'COMBOIO DE VIATURAS!', N.W / 2, Math.round(P.y(30)), '#ff8a8a', { centro: true });
    };
    return g;
  };

  // =====================================================================
  // POMBAS: só a Larissa, pombas voando pra cima dela
  // =====================================================================
  J.pombas = () => {
    const g = { titulo: 'O ataque das pombas', dica: 'As pombas vieram atrás da pipoca. Toque nelas antes que cheguem em você e espante o máximo que conseguir!', t: 0, pombas: [], prox: .8, espantadas: 0, bicadas: 0, fase: 0, chefe: null, combo: 0, comboT: 0, textos: [], penas: [], legenda: '', musica: 'agito', repetir: false, abana: 0, ai: 0 };
    let fundo = null;
    const alvo = () => [N.W / 2, Math.round(N.H * .64)];
    const LEG = ['Ela riu da sua cara.', 'Ela tá ficando BRAVA.', 'Ela te encarou.', 'Não adianta...', 'É o destino.'];
    const PW = 36, CW = 84, LH = 62;
    // desenha um sprite da pasta mini com largura w (px lógicos), centrado em x; ancora 'c' (meio) ou 'b' (base)
    function sp(ctx, n, x, y, w, vira, anc, rot, al) {
      const im = MIM(n); if (!im) return; const m = MJ(n), h = w * m[1] / m[0];
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (rot) ctx.rotate(rot); if (vira) ctx.scale(-1, 1); if (al !== undefined) ctx.globalAlpha = al;
      suave(ctx, () => ctx.drawImage(im, -w / 2, anc === 'b' ? -h : -h / 2, w, h)); ctx.restore();
    }
    function penas(x, y, n, f) { for (let i = 0; i < n; i++) g.penas.push({ x, y, vx: (Math.random() - .5) * 60 * (f || 1), vy: -20 - Math.random() * 40 * (f || 1), r: Math.random() * 6, vr: (Math.random() - .5) * 6, n: 'pena' + (i % 3), t: 0, w: 7 + Math.random() * 5 }); }
    function nova(chefe) {
      const lado = Math.random() < .5 ? -1 : 1, [ax, ay] = alvo();
      const p = { x: lado < 0 ? -20 : N.W + 20, y: N.H * (.1 + Math.random() * .5), vel: 26 + Math.random() * 14 + g.t * .8, fuga: 0, chefe, vida: chefe ? 6 : 1, ph: Math.random() * 6, f: Math.random() * 4, est: 'voa', t: 0 };
      // umas pousam no chão e vão andando até a pipoca
      if (!chefe && g.t > 3 && Math.random() < .4) { p.est = 'desce'; p.chao = ay - 4 + (Math.random() - .5) * 30; p.pousaX = ax + lado * (N.W * .22 + Math.random() * N.W * .15); }
      if (chefe) { p.x = N.W / 2; p.y = -40; p.vel = 22; p.est = 'chega'; }
      g.pombas.push(p); return p;
    }
    function espantar(p) {
      p.fuga = .01; p.est = 'esp'; p.t = 0; g.espantadas++; g.combo++; g.comboT = 1.2; AUDIO.sfx('asa');
      penas(p.x, p.y, 3); g.textos.push({ x: p.x, y: p.y - 18, t: 0, s: g.combo > 1 ? 'X' + g.combo : 'XÔ!' });
    }
    g.update = dt => {
      g.t += dt; g.comboT -= dt; if (g.comboT <= 0) g.combo = 0;
      for (const tx of g.textos) { tx.t += dt; tx.y -= 18 * dt; }
      g.textos = g.textos.filter(tx => tx.t < .8);
      for (const p of g.penas) { p.t += dt; p.vy = Math.min(p.vy + 50 * dt, 22); p.vx *= Math.pow(.4, dt); p.x += (p.vx + Math.sin(p.t * 5 + p.r) * 14) * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
      g.penas = g.penas.filter(p => p.t < 2.4);
      if (g.legT > 0) { g.legT -= dt; if (g.legT <= 0) g.legenda = ''; }
      if (g.abana > 0) g.abana -= dt; if (g.ai > 0) g.ai -= dt; if (g.impacto) { g.impacto.t += dt; if (g.impacto.t > .25) g.impacto = null; }
      const [ax, ay] = alvo();
      if (g.fase === 0) {
        if (g.t > g.prox) { nova(false); g.prox = g.t + Math.max(.45, 1.3 - g.t * .05); }
        if (g.espantadas >= 10 || g.t > 15) { g.fase = 1; g.chefe = nova(true); N.shake = .4; g.legenda = '...a POMBA CHEFE chegou. Ela não tem medo de nada.'; g.legT = 3; AUDIO.sfx('apito'); }
      }
      if (g.fase === 2) {
        g.fimT -= dt; g.corre = (g.corre || 0) + dt;
        if (g.fimT <= 0 && !g.acabou) { const e = g.espantadas; POMBA_RES.espantadas = e; g.acabou = true; g.estrelas = e >= 10 ? 3 : e >= 6 ? 2 : 1; g.tituloFim = 'A pomba venceu.'; g.msgFim = 'Você espantou ' + e + ' pombas. Mas a chefe ninguém segura. E o amor tava trabalhando...'; }
      }
      if (ENT.toque.justo && g.fase !== 2) {
        const x = ENT.toque.x, y = ENT.toque.y; let best = null, bd = 24;
        for (const p of g.pombas) { if (p.fuga) continue; const d = Math.hypot(p.x - x, p.y - y) / (p.chefe ? 2.4 : 1.4); if (d < bd) { bd = d; best = p; } }
        g.abana = .35; g.lado = x < ax ? 0 : 1;
        if (best && best.chefe && best.est !== 'mira' && best.est !== 'mergulho') {
          best.vida--; best.vel += 6; N.shake = .15; AUDIO.sfx('erro'); g.impacto = { x, y, t: 0, w: 34 }; penas(best.x, best.y, 2, 1.4);
          best.est = 'tapa'; best.t = 0; best.depois = best.vida <= 3 ? 'brava' : 'ri';
          g.legenda = LEG[Math.min(4, Math.max(0, 5 - best.vida))]; g.legT = 2;
        } else if (best && !best.chefe) { g.impacto = { x, y, t: 0, w: 20 }; espantar(best); }
      }
      for (const p of g.pombas) {
        p.t += dt;
        if (p.fuga) { p.fuga += dt; if (p.fuga > .15) { p.y -= 100 * dt; p.x += (p.x < ax ? -1 : 1) * 70 * dt; } continue; }
        if (p.chefe) {
          const hx = ax, hy = ay - 78;
          if (p.est === 'chega') { p.y += 40 * dt; p.x = ax + Math.sin(p.t * 1.5) * 20; if (p.y >= N.H * .16) { p.est = 'estufa'; p.t = 0; } continue; }
          if (p.est === 'estufa') { if (p.t > 1.1) { p.est = 'voa'; p.t = 0; } continue; }
          if (p.est === 'tapa') { if (p.t > .3) { p.est = p.depois; p.t = 0; } continue; }
          if (p.est === 'ri' || p.est === 'brava') { if (p.t > .7) { p.est = 'voa'; p.t = 0; } continue; }
          if (p.est === 'voa') { p.y += p.vel * .35 * dt; p.x = ax + Math.sin(g.t * 1.2) * 26; p.dirE = Math.cos(g.t * 1.2) < 0; if (p.y >= hy || p.vida <= 0) { p.est = 'mira'; p.t = 0; AUDIO.sfx('apito'); } continue; }
          if (p.est === 'mira') { if (p.t > .6) { p.est = 'mergulho'; p.t = 0; p.x0 = p.x; p.y0 = p.y; } continue; }
          if (p.est === 'mergulho') {
            const k = Math.min(1, p.t / .32); p.x = p.x0 + (ax - p.x0) * k; p.y = p.y0 + (ay - 26 - p.y0) * k * k;
            if (k >= 1) { p.est = 'pousa'; p.t = 0; g.fase = 2; g.fimT = 5.2; g.corre = 0; N.shake = 1; g.bicadas += 5; AUDIO.sfx('ai'); AUDIO.sfx('asa'); penas(ax, ay - 30, 10, 2); g.impacto = { x: ax, y: ay - 30, t: 0, w: 60 }; for (const q of g.pombas) if (!q.chefe && !q.fuga) { q.fuga = .01; q.est = 'esp'; q.t = 0; } }
            continue;
          }
          if (p.est === 'pousa') { p.y = Math.min(ay + 8, p.y + 80 * dt); continue; }
          continue;
        }
        if (p.est === 'desce') {
          const dx = p.pousaX - p.x, dy = p.chao - p.y, d = Math.hypot(dx, dy); p.dirE = dx < 0;
          if (d < 4) { p.est = 'anda'; p.t = 0; p.y = p.chao; } else { const v = Math.max(p.vel * 1.4, 40); p.x += dx / d * v * dt; p.y += dy / d * v * dt; }
          continue;
        }
        if (p.est === 'anda') {
          const dx = ax - p.x; p.dirE = dx < 0;
          if (Math.abs(dx) < 16) { p.fuga = .01; p.est = 'esp'; p.t = 0; g.bicadas++; N.shake = .3; g.ai = .6; AUDIO.sfx('bate'); penas(ax, ay - 30, 4); continue; }
          const bica = (p.t % 1.6) > 1.1; if (!bica) p.x += Math.sign(dx) * 14 * dt;
          continue;
        }
        const dx = ax - p.x, dy = ay - 30 - p.y, d = Math.hypot(dx, dy);
        p.dirE = dx < 0;
        if (d < 10) { p.fuga = .01; p.est = 'esp'; p.t = 0; g.bicadas++; N.shake = .3; g.ai = .6; AUDIO.sfx('bate'); penas(ax, ay - 30, 4); continue; }
        const sw = Math.sin(g.t * 4 + p.ph) * 12;
        p.x += (dx / d * p.vel - dy / d * sw * .3) * dt; p.y += (dy / d * p.vel + dx / d * sw * .3) * dt;
      }
      g.pombas = g.pombas.filter(p => p.fuga < 2.2);
    };
    function quadroPomba(p) {
      if (p.chefe) {
        const e = p.est;
        if (e === 'chega' || e === 'voa') return ['pc_voa' + (Math.floor(N.t * 7 + p.f) % 4), false];
        if (e === 'estufa') return ['pc_estufa', false]; if (e === 'tapa') return ['pc_tapa', false]; if (e === 'ri') return ['pc_ri', false]; if (e === 'brava') return ['pc_brava', false];
        if (e === 'mira') return ['pc_mira', true]; if (e === 'mergulho') return [p.t > .24 ? 'pc_garra' : 'pc_mergulho', true]; return ['pc_pousa', true];
      }
      if (p.est === 'esp') return [p.t < .15 ? 'pb_esp0' : 'pb_esp' + (1 + Math.floor(p.t * 10) % 3), false];
      if (p.est === 'anda') return [(p.t % 1.6) > 1.1 ? 'pb_chao1' : 'pb_chao' + [0, 2][Math.floor(p.t * 5) % 2], false];
      return ['pb_voa' + (Math.floor(N.t * 12 + p.f) % 4), true];
    }
    g.draw = ctx => {
      const [ax, ay] = alvo(), P = palco();
      if (!fundo || fundo.width !== N.W || fundo.height !== N.H) fundo = telaHD(N.W, N.H, x => { pisoAtlas(x, N.W, N.H, 'c'); cantos(x, N.W, N.H, P.s); });
      ctx.drawImage(fundo, 0, 0);
      // pipoca derrubada (o motivo de tudo)
      OBJ.sombra(ctx, ax - 22, ay + 1, 12, 2); sp(ctx, 'pipoca', ax - 24, ay + 3, 30, true, 'b');
      const ch = g.chefe;
      if (ch && !ch.fuga && g.fase === 1) { const k = clamp((ch.y + 40) / (ay + 40), 0, 1); ctx.globalAlpha = .35 * k; OBJ.sombra(ctx, ax, ay, 6 + k * 16, 2 + k * 3); ctx.globalAlpha = 1; }
      const lista = [];
      // Larissa
      if (g.fase === 2) {
        const k = g.corre, x = ax + Math.max(0, k - .5) * 120;
        if (k > 2.3) { const a = Math.min(1, (k - 2.3) * 3), cx = ax + 62, m = MJ('lp_celular'); lista.push({ y: ay + 20, f: () => { OBJ.sombra(ctx, cx, ay + 14, 9, 3); sp(ctx, 'lp_celular', cx + Math.sin(N.t * 30) * .8, ay + 16 + (1 - a) * 6, LH * m[0] / m[1], false, 'b', 0, a); } }); }
        else lista.push({ y: ay, f: () => { if (k < .5) sp(ctx, 'lp_descabelada', ax, ay + 2, LH * 218 / 338 * 1.05, false, 'b'); else { OBJ.sombra(ctx, x, ay, 8, 2); sp(ctx, 'lp_corre', x, ay + 2 - Math.abs(Math.sin(k * 14)) * 3, LH * 242 / 310, false, 'b'); } } });
      } else {
        const perto = g.pombas.some(p => !p.fuga && Math.hypot(p.x - ax, p.y - (ay - 30)) < (p.chefe ? 60 : 34)) || (ch && (ch.est === 'mira' || ch.est === 'mergulho'));
        const n = g.ai > 0 ? 'lp_descabelada' : g.abana > 0 ? 'lp_abana' + g.lado : perto ? 'lp_protege' : 'lp_abana' + (Math.floor(g.t * 2.5) % 2), m = MJ(n);
        lista.push({ y: ay, f: () => { OBJ.sombra(ctx, ax, ay, 9, 3); sp(ctx, n, ax + (g.ai > 0 ? Math.sin(N.t * 50) * 1.5 : 0), ay + 2, LH * m[0] / m[1] * (n === 'lp_descabelada' ? .93 : 1), false, 'b'); } });
      }
      for (const p of g.pombas) {
        const [n, olhaDir] = quadroPomba(p), vira = olhaDir ? p.dirE : !p.dirE, w = p.chefe ? CW : PW;
        const noChao = p.est === 'anda' || (p.chefe && p.est === 'pousa');
        if (noChao) lista.push({ y: p.y, f: () => { OBJ.sombra(ctx, p.x, p.y, p.chefe ? 22 : 7, 2); sp(ctx, n, p.x, p.y + 2, w * .82, olhaDir ? p.dirE : !p.dirE, 'b'); } });
        else lista.push({ y: p.y + 400, f: () => sp(ctx, n, p.x, p.y, w, n.startsWith('pb_voa') ? !p.dirE : vira, 'c') });
      }
      lista.sort((a, b) => a.y - b.y); for (const l of lista) l.f();
      for (const p of g.penas) sp(ctx, p.n, p.x, p.y, p.w, false, 'c', p.r, Math.min(1, 2.4 - p.t));
      if (g.impacto) { const k = g.impacto.t / .25; sp(ctx, 'impacto', g.impacto.x, g.impacto.y, g.impacto.w * (.6 + k * .6), false, 'c', 0, 1 - k); }
      for (const tx of g.textos) { ctx.globalAlpha = Math.max(0, 1 - tx.t / .8); rotulo(ctx, tx.s, Math.round(tx.x), Math.round(tx.y), '#ffd84a', { centro: true }); ctx.globalAlpha = 1; }
    };
    g.hud = ctx => {
      rotulo(ctx, 'ESPANTADAS ' + g.espantadas, 8, N.H - 16, '#fff7ec');
      if (g.fase === 2) rotulo(ctx, g.corre > 2.3 ? 'Ligando pro João' + '...'.slice(0, 1 + Math.floor(N.t * 3) % 3) : 'AAAAAH! ELA ME ATACOU!! AMOOOR!', N.W / 2, 24, g.corre > 2.3 ? '#ffb4cf' : '#ff8a8a', { centro: true });
      else if (g.legenda) rotulo(ctx, g.legenda, N.W / 2, 24, g.fase === 1 ? '#ff8a8a' : '#fff7ec', { centro: true });
      else if (g.fase === 1) rotulo(ctx, 'A POMBA CHEFE!', N.W / 2, 24, '#ff8a8a', { centro: true });
      else if (g.t < 3) rotulo(ctx, 'Toque nas pombas!', N.W / 2, 24, '#fff7ec', { centro: true });
    };
    return g;
  };

  // =====================================================================
  // CORES
  // =====================================================================
  J.cores = () => {
    const FORMAS = ['caneca', 'meia', 'urso', 'bola', 'caderno', 'pente', 'garrafa'];
    const SLOTS = [[145, 405], [297, 405], [460, 405], [620, 405], [145, 535], [620, 535], [145, 668], [297, 668], [460, 668], [620, 668], [145, 792], [297, 792], [460, 792], [620, 792]];
    const NOMECOR = ['VERMELHO', 'BRANCO', 'AZUL', 'ROSA', 'VERDE', 'PRETO'], HEX = ['#e0443e', '#f4efe8', '#4a6fd9', '#f07aa0', '#3f8f3c', '#2a2430'];
    const VEZ = [
      { q: 'L', sec: 5, item: 'pre_camisa', rev: 'pre_camisa_aberta', cx: 'verm', re: 'pre_J_camisa', fx: ['J: Uma camiseta preta com um carro vermelho nas costas!', 'J: Vou usar até desbotar.'] },
      { q: 'J', sec: 0, item: 'pre_quadro', rev: 'pre_quadro', cx: 'verm', re: 'pre_L_quadro', ex: 0, fx: ['L: Um quadro nosso...', 'L: Vermelho, ainda. Vai direto pra parede do quarto.'] },
      { q: 'L', sec: 4, item: 'pre_alien', rev: 'pre_alien', cx: 'verde', re: 'pre_J_alien', ex: 4, fx: ['J: O alienzinho de três olhos!', 'J: Ooooooh. Ele me escolheu.'] },
      { q: 'J', sec: 2, item: 'pre_stitch', rev: 'pre_stitch', cx: 'verde', re: 'pre_L_stitch', ex: 2, fx: ['L: Um Stitch pequenininho!', 'L: Vou apertar ele pra sempre.'] },
      { q: 'L', sec: 1, item: 'pre_carrinho', rev: 'pre_carrinho', cx: 'branca', re: 'pre_J_carrinho', fx: ['J: Um carrinho branco!', 'J: Vai morar do lado do computador.'] },
      { q: 'J', sec: 1, gig: true, rev: 'pre_kitty', cx: 'branca', re: 'pre_L_surpresa', fx: ['L: JOÃO?! ELA É DO MEU TAMANHO!', 'J: A roleta deu branco. Eu não tive escolha.'] }
    ];
    const SEG = Math.PI * 2 / 6, TEMPO = 7;
    const foto = new Image(); foto.onerror = () => { foto.onerror = null; foto.src = 'fotos/1.jpg'; }; foto.src = 'fotos/quadro.jpg';
    const g = { titulo: 'A roleta dos presentes', semSepia: true, dica: 'A roleta sorteia uma cor. Ache na prateleira o presente daquela cor antes do tempo acabar. Primeiro a Larissa escolhe, depois o João!', vez: 0, fase: 'gira', t: 0, itens: [], erros: 0, perdeu: 0, giro: 0, musica: 'loja' };
    const V = () => VEZ[g.vez];
    function novaVez() {
      const v = V(); g.fase = 'gira'; g.t = 0; g.g0 = g.giro; g.linha = 0;
      const c = MJ('rol_fatias')[v.sec] * Math.PI / 180; let f = -c + (Math.random() - .5) * .55 * SEG; while (f < g.g0 + Math.PI * 5) f += Math.PI * 2; g.g1 = f;
      if (v.gig) { g.itens = []; return; }
      const alvo = Math.floor(Math.random() * SLOTS.length), cores = [0, 1, 2, 3, 4, 5].filter(c => c !== v.ex);
      g.itens = SLOTS.map(([x, y], i) => i === alvo ? { x, y, nome: v.item, alvo: true } : { x, y, nome: 'cor_' + FORMAS[(i * 3 + g.vez * 2) % FORMAS.length] + '_' + cores[Math.floor(Math.random() * cores.length)] });
    }
    g.iniciar = () => novaVez();
    function proxima() { g.vez++; if (g.vez >= VEZ.length) { g.acabou = true; g.estrelas = g.erros + g.perdeu * 2 === 0 ? 3 : g.erros + g.perdeu * 2 < 4 ? 2 : 1; g.tituloFim = 'Não tive escolha!'; g.msgFim = 'Camiseta, alienzinho e carrinho pra ele. Quadro, Stitch e uma Hello Kitty do seu tamanho pra você. Agora alguém tem que carregar ela até em casa.'; } else novaVez(); }
    g.update = dt => {
      g.t += dt;
      const v = V(); if (!v) return;
      for (const i of g.itens) if (i.err > 0) i.err -= dt;
      if (g.bate > 0) g.bate -= dt;
      if (g.fase === 'gira') {
        g.giro = g.g0 + (g.g1 - g.g0) * easeOut(g.t / 2.4);
        g.vel = g.t < 2.4 ? (g.g1 - g.g0) * 3 * Math.pow(1 - g.t / 2.4, 2) / 2.4 : 0;
        const tk = Math.floor((g.giro + .5) / SEG); if (tk !== g.tick) { g.tick = tk; g.bate = .07; AUDIO.sfx('tic'); }
        if (g.t >= 2.6) { AUDIO.sfx('ok'); g.t = 0; g.fase = v.gig ? 'suspense' : 'acha'; g.tempo = TEMPO; }
      } else if (g.fase === 'suspense') {
        if (g.t > 2.2) { g.fase = 'abre'; g.t = 0; }
      } else if (g.fase === 'acha') {
        g.tempo -= dt;
        if (ENT.toque.justo) {
          const p = toqueP(palco()), it = g.itens.find(i => Math.abs(i.x - p.x) < 70 && p.y > i.y - 100 && p.y < i.y + 14);
          if (it && it.alvo) { it.ok = true; AUDIO.sfx('pega'); const P = palco(); PART.burst(P.x(it.x), P.y(it.y - 40), 12, [HEX[v.sec], '#ffd25e', '#fff7ec'], 32); g.fase = 'achou'; g.t = 0; }
          else if (it) { g.tempo -= 1.2; g.erros++; AUDIO.sfx('erro'); it.err = .4; }
        }
        if (g.fase === 'acha' && g.tempo <= 0) { g.perdeu++; AUDIO.sfx('erro'); g.fase = 'achou'; g.t = 0; g.tarde = true; }
      } else if (g.fase === 'achou') {
        if (g.t > (g.tarde ? 1.6 : .7)) { g.fase = 'abre'; g.t = 0; g.tarde = false; }
      } else if (g.fase === 'abre') {
        if (!g.estourou && g.t > .9) { g.estourou = true; AUDIO.sfx(v.gig ? 'fanfarra' : 'ok'); const P = palco(); PART.burst(P.x(378), P.y(v.gig ? 760 : 850), v.gig ? 30 : 18, ['#ffd25e', '#fff7ec', '#ff8ad8'], v.gig ? 60 : 44); }
        if (g.t > 1.6 && Math.random() < (v.gig ? .25 : .08)) PART.coracoes(N.W / 2, N.H * .45, 1);
        if (g.t > 1.5 && g.linha === 0) g.linha = 1;
        if (g.t > 3.4 && g.linha === 1) g.linha = 2;
        if (toque() && g.t > 2) { if (g.linha < 2) { g.linha = 2; g.t = Math.max(g.t, 3.4); } else { g.estourou = false; proxima(); } }
        else if (g.t > 7.5) { g.estourou = false; proxima(); }
      }
    };
    function caixaQ(t) { return t < .7 ? 0 : t < .85 ? 1 : t < 1.15 ? 2 : 3; }
    g.draw = ctx => {
      const P = palco(), v = V() || VEZ[VEZ.length - 1];
      fundoP(ctx, P, 'cores2');
      roleta(ctx, P);
      for (const it of g.itens) {
        const sh = it.err > 0 ? Math.sin(N.t * 60) * 5 : 0, m = MJ(it.nome);
        let w = it.alvo ? Math.min(96, m[0] * 74 / m[1]) : null;
        if (it.alvo && g.fase === 'achou') { const k = easeOut(g.t / .5); w *= 1 + .25 * Math.sin(k * Math.PI); }
        const pisca = it.alvo && g.tarde && Math.floor(N.t * 8) % 2;
        if (it.alvo && it.nome === 'pre_quadro') quadroFoto(ctx, P, it.x + sh, it.y, w);
        else spCB(ctx, P, it.nome, it.x + sh, it.y, w, pisca ? .35 : 1);
        if (it.ok) ctx.drawImage(ICONE.coracao, Math.round(P.x(it.x) - 4), Math.round(P.y(it.y - 92)));
      }
      if (g.fase === 'suspense') {
        const k = easeOut(g.t / .5); ctx.globalAlpha = .5 * k; ctx.r(0, 0, N.W, N.H, '#1a1030'); ctx.globalAlpha = 1;
        spCB(ctx, P, 'caixa_branca_0', 378 + (g.t > 1.2 ? Math.sin(N.t * 50) * 4 : 0), 1060 + (1 - k) * 60, 480, k);
      }
      if (g.fase === 'abre') revelar(ctx, P, v, g.t);
    };
    function roleta(ctx, P) {
      const RX = 378, RY = 140, AW = 184, DW = AW * MJ('rol_disco')[0] / MJ('rol_aro')[0];
      spCB(ctx, P, 'rol_pe', RX, 266, 104);
      const disco = (n, al) => { const m = MJ(n), w = DW, h = w * m[1] / m[0]; ctx.save(); ctx.globalAlpha = al; ctx.translate(P.x(RX), P.y(RY)); ctx.rotate(g.giro); suave(ctx, () => ctx.drawImage(MIM(n), -w / 2 * P.s, -h / 2 * P.s, w * P.s, h * P.s)); ctx.restore(); };
      const b = clamp(((g.vel || 0) - 3) / 6, 0, 1);
      disco('rol_disco', 1); if (b > 0) disco('rol_borrado', b);
      const parou = g.fase !== 'gira' || g.t > 2.4, aceso = parou && Math.floor(N.t * 4) % 2 === 0;
      const am = MJ('rol_aro'); spCB(ctx, P, 'rol_aro', RX, RY + AW * am[1] / am[0] / 2, AW);
      if (aceso) { const m = MJ('rol_aceso'), w = AW * m[0] / am[0]; spCB(ctx, P, 'rol_aceso', RX, RY + w * m[1] / m[0] / 2, w); }
      const pn = g.bate > 0 ? 'rol_pont1' : 'rol_pont0', pm = MJ(pn), pw = 26 * pm[0] / MJ('rol_pont0')[0];
      spCB(ctx, P, pn, RX, RY - AW / 2 + 22, pw);
    }
    function quadroFoto(ctx, P, cx, by, w) {
      const m = MJ('pre_quadro'), f = MJ('pre_quadro_furo'), e = w / m[0], h = m[1] * e, x0 = cx - w / 2, y0 = by - h;
      if (foto.complete && foto.naturalWidth) {
        const fx = x0 + f[0] * e, fy = y0 + f[1] * e, fw = (f[2] - f[0]) * e, fh = (f[3] - f[1]) * e, s = Math.max(fw / foto.naturalWidth, fh / foto.naturalHeight);
        ctx.save(); ctx.beginPath(); ctx.rect(P.x(fx), P.y(fy), fw * P.s, fh * P.s); ctx.clip();
        suave(ctx, () => ctx.drawImage(foto, P.x(fx + fw / 2 - foto.naturalWidth * s / 2), P.y(fy + fh / 2 - foto.naturalHeight * s / 2), foto.naturalWidth * s * P.s, foto.naturalHeight * s * P.s)); ctx.restore();
      }
      spCB(ctx, P, 'pre_quadro', cx, by, w);
    }
    function revelar(ctx, P, v, t) {
      ctx.globalAlpha = Math.min(.68, t * 2.5); ctx.r(0, 0, N.W, N.H, '#1a1030'); ctx.globalAlpha = 1;
      const q = caixaQ(t), bw = v.gig ? 480 : 300, bby = v.gig ? 1060 : 1010;
      const tr = q === 0 && t > .25 ? Math.sin(N.t * 46) * 3 : 0;
      if (q >= 2) { ctx.globalAlpha = Math.min(1, (t - .85) * 3) * (.55 + .1 * Math.sin(N.t * 4)); const r = (v.gig ? 380 : 230) * P.s; const gr = ctx.createRadialGradient(P.x(378), P.y(bby - 200), 0, P.x(378), P.y(bby - 200), r); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = gr; ctx.fillRect(P.x(378) - r, P.y(bby - 200) - r, r * 2, r * 2); ctx.globalAlpha = 1; }
      spCB(ctx, P, 'caixa_' + v.cx + '_' + q, 378 + tr, bby, bw);
      if (t > .95) {
        const k = easeOut((t - .95) / .6), m = MJ(v.rev), alt = v.gig ? 500 : v.rev === 'pre_camisa_aberta' ? 200 : 230;
        let w = m[0] * alt / m[1]; if (w > 420) w = 420;
        const by = (bby - bw * .45) + (v.gig ? 850 - (bby - bw * .45) : 760 - (bby - bw * .45)) * k + Math.sin(N.t * 2.4) * 6 * k;
        const ww = w * (.35 + .65 * k);
        if (v.rev === 'pre_quadro') quadroFoto(ctx, P, 378, by, ww); else spCB(ctx, P, v.rev, 378, by, ww);
      }
      if (t > 1.3) {
        const k = easeOut((t - 1.3) / .5), lado = v.q === 'L' ? 1 : -1, m = MJ(v.re), h = v.gig ? 300 : 330, w = m[0] * h / m[1];
        spCB(ctx, P, v.re, 378 + lado * 220 + lado * (1 - k) * 40, 1262, w, k);
      }
    }
    g.hud = ctx => {
      const P = palco(), v = V(); if (!v) return;
      rotulo(ctx, 'Presente ' + (g.vez + 1) + '/6', Math.round(Math.max(6, P.x(28))), Math.round(P.y(28)));
      const quem = v.q === 'L' ? 'Vez da Larissa' : 'Vez do João', cq = v.q === 'L' ? '#ffb4cf' : '#a9d0ff';
      if (g.fase === 'abre') { if (g.linha) falaHud(ctx, v.fx[g.linha - 1], Math.round(P.y(1300))); if (g.t > 2.2) rotulo(ctx, ENT.usouToque ? 'toque >' : 'Z >', N.W - 8, Math.round(P.y(1300)) - 14, '#ffd25e', { dir: true }); return; }
      if (g.fase === 'suspense') { falaHud(ctx, 'J: Branco? Eu já sei exatamente o que eu quero...', Math.round(P.y(1300))); return; }
      if (g.fase === 'gira') { FONTE.txt(ctx, 'Girando...', N.W / 2, Math.round(P.y(490) - 4), '#6a4a3a', { centro: true }); rotulo(ctx, quem, N.W / 2, Math.round(P.y(960)), cq, { centro: true }); return; }
      FONTE.txt(ctx, NOMECOR[v.sec] + '!', N.W / 2, Math.round(P.y(490) - 4), COR.esc(HEX[v.sec] === '#f4efe8' ? '#9a8a80' : HEX[v.sec], .2), { centro: true });
      rotulo(ctx, quem + ': ache algo ' + NOMECOR[v.sec].toLowerCase(), N.W / 2, Math.round(P.y(960)), cq, { centro: true });
      if (g.fase === 'acha') retP(ctx, P, 116, 1280, 116 + 525 * clamp(g.tempo / TEMPO, 0, 1), 1298, '#f2c040');
      if (g.fase === 'achou') rotulo(ctx, g.tarde ? 'Tava aqui!' : 'Achou!', N.W / 2, Math.round(P.y(1000)), g.tarde ? '#ff8a8a' : '#7ae07a', { centro: true });
    };
    return g;
  };

  // =====================================================================
  // RODA-GIGANTE
  // =====================================================================
  J.roda = () => {
    const g = { titulo: 'A roda-gigante', dica: 'O João inventou de balançar a cabine lá no alto... Ajude ele a balançar na medida certa: divertido, mas sem deixar a Larissa brava!', tut: true, cedo: 0, t: 0, fase: 'sobe', prog: 0, ang: .05, vel: .3, div: 0, medo: 0, medoMax: 0, vento: null, proxVento: 7, fogos: [], proxFogo: 0, fala: null, falaT: 0, cd: 0, bal: 0, freio: 0, ft: 0, jt: 1, jSorri: false, zt: 0, zAnt: 1 };
    const DUR = 32, K = 9, PIV = [378, 250], CW = 600;
    const amp = () => Math.hypot(g.ang, g.vel / 3);
    const zona = a => a < .13 ? 0 : a < .34 ? 1 : 2;
    const estado = () => { const a = amp(); return zona(a) === 2 ? 'freia' : a < .04 || Math.abs(g.ang) > a * .6 ? 'bal' : 'espera'; };
    const dizer = (m, d) => { g.fala = m; g.falaT = d || 2.4; };
    const FOTO = new Image(); FOTO.src = 'fotos/4.jpg';
    const CORES = ['ouro', 'rosa', 'azul', 'roxo'];
    function fogo() { g.fogos.push({ c: CORES[(Math.random() * 4) | 0], x: 110 + Math.random() * 536, y1: 140 + Math.random() * 380, w: 230 + Math.random() * 130, t: 0 }); AUDIO.sfx('lanca'); }
    function acabar(ok) {
      g.acabou = true; g.ok = ok;
      if (!ok) { g.tituloFim = 'JOÃO!!!'; g.msgFim = 'Ela ficou brava de verdade. Balança com mais carinho dessa vez.'; return; }
      g.estrelas = 1 + (g.div >= .75 ? 1 : 0) + (g.fotoBoa ? 1 : 0);
      g.tituloFim = 'Lá no alto!';
      g.msgFim = g.fotoBoa ? 'Selfie no topo, com fogos e tudo. Eu, morrendo de medo de altura, sorrindo do seu lado.' : 'Na foto eu saí de olho arregalado. Mas saiu a gente lá no alto, e é isso que importa.';
    }
    g.update = dt => {
      if (g.tut) { if (toque()) { g.tut = false; AUDIO.sfx('tic'); } return; }
      if (g.cedo > 0) g.cedo -= dt;
      g.t += dt; if (g.falaT > 0) g.falaT -= dt; if (g.cd > 0) g.cd -= dt; if (g.bal > 0) g.bal -= dt; if (g.freio > 0) g.freio -= dt;
      for (const f of g.fogos) f.t += dt; g.fogos = g.fogos.filter(f => f.t < 2.2);
      if (g.fase !== 'sobe') { g.proxFogo -= dt; if (g.proxFogo <= 0) { fogo(); g.proxFogo = .45 + Math.random() * .7; } }
      if (g.fase === 'sobe') {
        g.prog = Math.min(1, g.prog + dt / DUR);
        g.vel += -g.ang * K * dt; g.vel *= Math.pow(.78, dt); g.ang += g.vel * dt;
        // rajada de vento: aviso, depois empurra
        g.proxVento -= dt;
        if (!g.vento && g.proxVento <= 0 && g.prog < .9) { g.vento = { t: 0, lado: Math.random() < .5 ? -1 : 1 }; dizer('Lá vem vento!', 1.3); }
        if (g.vento) { const v = g.vento, t0 = v.t; v.t += dt; if (t0 < 1.3 && v.t >= 1.3) AUDIO.sfx('asa'); if (v.t > 1.3 && v.t < 2) g.vel += v.lado * 1.7 * dt; if (v.t > 2.6) { g.vento = null; g.proxVento = 5 + Math.random() * 3.5; } }
        if (toque()) {
          const e = estado();
          if (e === 'bal') { g.vel += (amp() < .04 ? (Math.random() < .5 ? -1 : 1) : -Math.sign(g.ang)) * .55; g.bal = .4; AUDIO.sfx('balanco'); }
          else if (e === 'freia') { g.vel *= .45; g.ang *= .8; g.freio = .4; AUDIO.sfx('tic'); }
          else g.cedo = .6;
        }
        const a = amp(), z = zona(a);
        if (z !== g.zAnt) { g.zt = 0; g.zAnt = z; } else g.zt += dt;
        if (z === 1) g.div = Math.min(1, g.div + dt / 17); else if (z === 0 && g.t > 4) g.div = Math.max(0, g.div - dt * .012);
        g.medo = clamp(g.medo + (z === 2 ? (a - .34) * 2.5 + .1 : -.08) * dt, 0, 1); g.medoMax = Math.max(g.medoMax, g.medo);
        if (g.cd <= 0) {
          if (g.medo > .72) { dizer('L: JOÃO, PARA AGORA!'); g.cd = 3; }
          else if (z === 2 && g.zt > .6) { dizer(['L: Devagar, João!', 'L: Tá muito alto pra isso!', 'J: Relaxa, eu tô no controle! ...acho.'][(Math.random() * 3) | 0]); g.cd = 4; }
          else if (z === 0 && g.zt > 2.5 && g.t > 5) { dizer(['L: Só isso? Balança, medroso!', 'L: Tá parado demais, amor.', 'J: Eu tô balançando... por dentro.'][(Math.random() * 3) | 0]); g.cd = 5; }
          else if (z === 1 && g.bal > 0 && Math.random() < .3) { dizer(['L: Iuhuu!', 'L: HAHAHA de novo!', 'J: Olha eu, corajoso!'][(Math.random() * 3) | 0], 1.6); g.cd = 3.5; }
        }
        if (g.medo >= 1) { acabar(false); return; }
        if (g.prog >= 1) { g.fase = 'topo'; g.ft = 0; g.proxFogo = .3; dizer('L: Olha a vista lá de cima...', 2.6); }
      } else {
        g.vel += -g.ang * K * dt; g.vel *= Math.pow(.12, dt); g.ang += g.vel * dt; g.ft += dt;
        if (g.fase === 'topo') {
          if (g.ft > 2.6 && g.ft - dt <= 2.6) dizer('J: ...não olha pra baixo, não olha pra baixo', 2.4);
          if (g.ft > 5.2) { g.fase = 'selfie'; g.ft = 0; dizer('L: Selfie! Sorri, João!', 2.2); }
        } else if (g.fase === 'selfie') {
          g.jt -= dt; if (g.jt <= 0) { g.jSorri = !g.jSorri; g.jt = g.jSorri ? .8 + Math.random() * .5 : .9 + Math.random() * .9; }
          if (toque() || g.ft > 14) { g.fase = 'foto'; g.ft = 0; g.fotoBoa = g.jSorri; AUDIO.sfx(g.fotoBoa ? 'ok' : 'tic'); dizer(g.fotoBoa ? 'L: Ficou perfeita!' : 'L: Você saiu de olho arregalado! HAHAHA', 2.6); }
        } else if (g.fase === 'foto') {
          if (g.ft > 3.4 && Math.random() < .2) PART.coracoes(N.W / 2, N.H * .45, 1);
          if (g.ft > 6) acabar(true);
        }
      }
    };
    // personagens conforme a situação
    function poses() {
      if (g.fase === 'foto' && g.ft > 3.4) return 11;
      if (g.fase === 'selfie' || g.fase === 'foto') return (g.fase === 'foto' ? g.fotoBoa : g.jSorri) ? 10 : 9;
      if (g.fase === 'topo') return g.ft > 2.6 ? 8 : 7;
      const z = zona(amp()), vento = g.vento && g.vento.t < 2;
      if (g.medo > .6) return 6;
      if (z === 2 || vento) return 5;
      if (g.bal > 0) return g.vel > 0 ? 3 : 2;
      if (z === 0) return g.t > 5 && g.zt > 2 ? 4 : 0;
      return 1;
    }
    const img = (ctx, P, nome, x, y, w, o) => {
      const im = MIM(nome); if (!im) return; o = o || {}; const m = MJ(nome), h = w * m[1] / m[0];
      ctx.save(); if (o.a !== undefined) ctx.globalAlpha = o.a; ctx.translate(x * P.s, y * P.s); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1);
      suave(ctx, () => ctx.drawImage(im, -w * (o.ax === undefined ? .5 : o.ax) * P.s, -h * (o.ay === undefined ? .5 : o.ay) * P.s, w * P.s, h * P.s)); ctx.restore();
    };
    function fundo(ctx, P, nome, py, cx, a) {
      const im = MIM(nome); if (!im || a <= 0) return; const vh = 560, sw = vh * 756 / 1344, sx = clamp(cx - sw / 2, 0, im.width - sw), sy = py * (im.height - vh);
      ctx.globalAlpha = a; suave(ctx, () => ctx.drawImage(im, sx, sy, sw, vh, P.x(0), P.y(0), 756 * P.s, 1344 * P.s)); ctx.globalAlpha = 1;
    }
    g.draw = ctx => {
      const P = palco();
      ctx.r(0, 0, N.W, N.H, '#141030');
      ctx.save(); ctx.beginPath(); ctx.rect(P.x(0), P.y(0), 756 * P.s, 1344 * P.s); ctx.clip();
      const kb = clamp((g.prog - .42) / .22, 0, 1);
      fundo(ctx, P, 'rg_baixo', 1 - clamp(g.prog / .6, 0, 1), 378, 1);
      fundo(ctx, P, 'rg_alto', .85 - .55 * clamp((g.prog - .42) / .58, 0, 1), 480, kb);
      // fogos (atrás da roda)
      ctx.save(); ctx.translate(P.x(0), P.y(0));
      for (const f of g.fogos) {
        if (f.t < .7) { const k = easeOut(f.t / .7); img(ctx, P, 'fw_' + f.c + '_0', f.x, lerp(1150, f.y1, k), 26); }
        else { const q = f.t < 1 ? 1 : f.t < 1.5 ? 2 : 3, a = q === 3 ? clamp(1 - (f.t - 1.5) / .7, 0, 1) : 1; img(ctx, P, 'fw_' + f.c + '_' + q, f.x, f.y1 + (q === 3 ? (f.t - 1.5) * 40 : 0), f.w * (q === 1 ? .7 : 1), { a }); }
      }
      // pedaço da roda girando atrás da cabine
      const R = 760, sA = R / 445, hub = [PIV[0] - R * .5, PIV[1] + R * .866], rot = (-60 + 131) * Math.PI / 180 + g.t * .05;
      const aro = MIM('rg_aro'); if (aro) for (let q = 0; q < 4; q++) { ctx.save(); ctx.translate(hub[0] * P.s, hub[1] * P.s); ctx.rotate(rot + q * Math.PI / 2); suave(ctx, () => ctx.drawImage(aro, -444 * sA * P.s, -446 * sA * P.s, 687 * sA * P.s, 680 * sA * P.s)); ctx.restore(); }
      // cabine balançando no gancho
      ctx.save(); ctx.translate(PIV[0] * P.s, PIV[1] * P.s); ctx.rotate(g.ang * .55);
      img(ctx, P, 'rgC_' + poses(), 0, -8, CW, { ay: 0 });
      ctx.restore();
      // vento
      if (g.vento) {
        const v = g.vento;
        if (v.t < 1.3 && Math.floor(v.t * 6) % 2 === 0) img(ctx, P, 'rg_aviso', 378 - v.lado * 290, 330, 120);
        if (v.t > 1.1 && v.t < 2.3) { const k = (v.t - 1.1) / 1.2; img(ctx, P, 'rg_vento' + (Math.floor(v.t * 8) & 1), 378 + v.lado * lerp(-520, 520, k), 520, 260, { flip: v.lado < 0 }); }
      }
      ctx.restore(); ctx.restore();
      // medidor de balanço (ponteiro: azul parado, verde divertido, vermelho medo)
      if (g.fase === 'sobe') {
        const a = amp(), fr = a < .13 ? a / .13 * .3 : a < .34 ? .3 + (a - .13) / .21 * .4 : .7 + Math.min(1, (a - .34) / .16) * .3;
        spCB(ctx, P, 'rg_medidor', 378, 1250, 300);
        const mh = 300 * 123 / 216, py = 1250 - mh * .1;
        ctx.save(); ctx.translate(P.x(378), P.y(py)); ctx.rotate(-Math.PI + fr * Math.PI + Math.PI / 4); const pm = MIM('rg_ponteiro'); if (pm) suave(ctx, () => ctx.drawImage(pm, -12 * 1.6 * P.s, -56 * 1.6 * P.s, 68 * 1.6 * P.s, 69 * 1.6 * P.s)); ctx.restore();
      }
      // flash e polaroid
      if (g.fase === 'foto') {
        if (g.ft < .35) { ctx.globalAlpha = 1 - g.ft / .35; ctx.r(0, 0, N.W, N.H, '#ffffff'); ctx.globalAlpha = 1; spCB(ctx, P, 'rg_flash' + (g.ft < .15 ? 0 : 1), 250, 560, 260); }
        if (g.ft > .4) {
          const k = easeOut(clamp((g.ft - .4) / .6, 0, 1)), k2 = easeOut(clamp((g.ft - 3.2) / .6, 0, 1)), w = lerp(470, 250, k2), h = w * 183 / 169, cx = lerp(378, 560, k2), cy = lerp(lerp(1600, 640, k), 1110, k2);
          ctx.save(); ctx.translate(P.x(cx), P.y(cy)); ctx.rotate(-.06);
          if (FOTO.complete && FOTO.naturalWidth) { const hx = w * .7, hy = h * .5, r = Math.max(hx / FOTO.naturalWidth, hy / FOTO.naturalHeight), sw = hx / r, sh = hy / r;
            suave(ctx, () => ctx.drawImage(FOTO, (FOTO.naturalWidth - sw) / 2, (FOTO.naturalHeight - sh) / 2, sw, sh, -hx / 2 * P.s, (-h / 2 + h * .17) * P.s, hx * P.s, hy * P.s)); }
          const pm = MIM('rg_polaroid'); if (pm) suave(ctx, () => ctx.drawImage(pm, -w / 2 * P.s, -h / 2 * P.s, w * P.s, h * P.s));
          ctx.restore();
        }
      }
    };
    // selo com texto (pílula colorida)
    function selo(ctx, txt, x, y, cor, pisca) {
      if (pisca && Math.floor(g.t * 6) % 2) return;
      const w = FONTE.larg(txt) + 12;
      ctx.r(Math.round(x - w / 2), y - 3, w, 13, C.ink); ctx.r(Math.round(x - w / 2) + 1, y - 2, w - 2, 11, cor);
      FONTE.txt(ctx, txt, Math.round(x), y, '#1a1030', { centro: true });
    }
    g.hud = ctx => {
      const P = palco();
      if (g.fase === 'sobe') {
        // diversão (coração) em cima
        const bx = Math.round(Math.max(P.x(40), 8)), by = Math.round(Math.max(P.y(36), 16)), bw = Math.round(Math.min(P.x(716), N.W - 8) - bx);
        ctx.r(bx, by, bw, 9, C.ink); ctx.r(bx + 1, by + 1, bw - 2, 7, '#3a2840'); ctx.r(bx + 1, by + 1, Math.round((bw - 2) * g.div), 7, '#ff6a9a');
        rotulo(ctx, 'DIVERSÃO ' + Math.round(g.div * 100) + '%', bx, by + 11);
        rotulo(ctx, 'ALTURA ' + Math.round(g.prog * 100) + '%', bx + bw, by + 11, '#fff7ec', { dir: true });
        // nome da zona embaixo do medidor
        const a = amp(), z = zona(a);
        rotulo(ctx, ['PARADO DEMAIS', 'DIVERTIDO!', 'ALTO DEMAIS!'][z], N.W / 2, Math.round(P.y(1272)), ['#7ab8ff', '#7ae07a', '#ff7a7a'][z], { centro: true });
        if (g.vento && g.vento.t < 1.3) selo(ctx, 'VENTO!', N.W / 2, Math.round(P.y(470)), '#a9d0ff', true);
        if (g.medo > .05) rotulo(ctx, 'LARISSA BRAVA ' + Math.round(g.medo * 100) + '%', N.W / 2, by + 24, '#ff8a8a', { centro: true });
        else rotulo(ctx, 'Meta: DIVERSÃO 100%', N.W / 2, by + 24, '#ffd2e2', { centro: true });
        if (!g.tut) {
          const e = estado(), pc = !ENT.usouToque;
          if (e === 'bal') botao(ctx, P, (pc ? 'ESPAÇO' : 'TOQUE') + ': BALANÇA!', '#5fd36a', 1, true);
          else if (e === 'freia') botao(ctx, P, (pc ? 'ESPAÇO' : 'TOQUE') + ': FREIA!', '#ff6a6a', 1, true);
          else botao(ctx, P, g.cedo > 0 ? 'CEDO! ESPERA...' : 'ESPERA...', '#8a8494', clamp(Math.abs(g.ang) / (amp() * .6 || 1), 0, 1), false);
        }
      }
      if (g.falaT > 0 && g.fala && g.fala !== 'Lá vem vento!' && !g.tut) falaHud(ctx, g.fala, Math.round(P.y(955)));
      if (g.fase === 'selfie') botao(ctx, P, g.jSorri ? (ENT.usouToque ? 'TOQUE' : 'ESPAÇO') + ': FOTO!' : 'ESPERA ELE SORRIR...', g.jSorri ? '#5fd36a' : '#8a8494', 1, g.jSorri);
      if (g.tut) tutorial(ctx, P);
    };
    // botão grande que diz o que fazer agora (enche enquanto espera)
    function botao(ctx, P, txt, cor, cheio, pulsa) {
      const w = Math.round(Math.min(Math.max(P.s * 560, FONTE.larg(txt) + 20), N.W - 8)), h = 21, x = Math.round(N.W / 2 - w / 2), y = Math.round(P.y(1090) - h / 2);
      const pul = pulsa ? Math.round((Math.sin(g.t * 14) + 1)) : 0;
      if (pulsa) ctx.r(x - 1 - pul, y - 1 - pul, w + 2 + pul * 2, h + 2 + pul * 2, COR.clara(cor, .35));
      ctx.r(x, y, w, h, C.ink); ctx.r(x + 1, y + 1, w - 2, h - 2, '#3a3448');
      ctx.r(x + 1, y + 1, Math.round((w - 2) * cheio), h - 2, cor);
      FONTE.txt(ctx, txt, Math.round(N.W / 2), y + 5, '#fff', { centro: true, borda: C.ink });
    }
    // explicação antes de começar
    function tutorial(ctx, P) {
      ctx.globalAlpha = .85; ctx.r(0, 0, N.W, N.H, '#0c0820'); ctx.globalAlpha = 1;
      const pc = !ENT.usouToque, cx = Math.round(N.W / 2), lw = Math.min(N.W - 12, 200), t = pc ? 'ESPAÇO' : 'TOQUE';
      let y = Math.max(8, Math.round(P.y(1344 / 2) - 130));
      FONTE.txt(ctx, 'COMO JOGAR', cx, y, '#ffd25e', { centro: true, borda: C.ink }); y += 18;
      FONTE.txt(ctx, 'Olhe o botão embaixo:', cx, y, '#fff7ec', { centro: true }); y += 16;
      for (const [c, n, d] of [['#5fd36a', 'VERDE', t + ' pra balançar'], ['#8a8494', 'CINZA', 'espere a hora'], ['#ff6a6a', 'VERMELHO', t + ' pra frear']]) {
        const w = FONTE.larg(n) + 14; ctx.r(cx - (w >> 1), y, w, 15, C.ink); ctx.r(cx - (w >> 1) + 1, y + 1, w - 2, 13, c);
        FONTE.txt(ctx, n, cx, y + 2, '#fff', { centro: true, borda: C.ink }); FONTE.txt(ctx, d, cx, y + 17, '#fff7ec', { centro: true }); y += 34;
      }
      y += 2;
      for (const l of FONTE.quebrar('Balançar na medida enche a DIVERSÃO. Balançar demais deixa a Larissa BRAVA. No topo, tire a selfie quando o João sorrir!', lw)) { FONTE.txt(ctx, l, cx, y, '#ffd2e2', { centro: true }); y += 12; }
      y += 8;
      if (Math.floor(performance.now() / 450) % 2 === 0) FONTE.txt(ctx, (pc ? 'ESPAÇO' : 'TOQUE') + ' PRA COMEÇAR', cx, y, '#ffd25e', { centro: true, borda: C.ink });
    }
    return g;
  };

  // =====================================================================
  // PAREDE: o vídeo do notebook, imitando a pose antes da parede chegar
  // =====================================================================
  J.parede = () => {
    const g = { titulo: 'A parede', selo: 'NO NOTEBOOK', dica: 'Lembra do vídeo da parede? Ela vem vindo no notebook com o buraco de uma pose. Escolha a pose certa antes dela chegar. Na última... o João aguenta a Larissa nas costas. Toque sem parar!', musica: 'agito', t: 0, vidas: 3, n: 0, pose: 0, poseAnt: 0, tPose: 1, fase: 'pausa', ft: 0, z: 0, dur: 4, alvo: 1, ops: [], fala: null, tf: 0, forca: 1, passou: [], pts: [], tCarta: [9, 9, 9], tPerde: 9, tTic: 0, flashV: 0, carimbo: null, tc: 0 };
    const POSES = [1, 2, 3, 4, 5, 7, 11], TOTAL = 7, PLANK = 8, KS = 1.72, CX = 378, BY = 1010;
    const ordem = POSES.slice().sort(() => Math.random() - .5).slice(0, TOTAL - 1).concat([PLANK]);
    let PX0 = 28, PY0 = 64, PW = 700, PH = 394, HOR = PY0 + PH * .37, CHAO = PY0 + PH + 6, VW = 756;
    function layout() { const P = palco(); VW = Math.min(756, N.W / P.s); PW = Math.min(700, VW - 30); PH = PW * 394 / 700; PX0 = 378 - PW / 2; PY0 = Math.max(64, P.iy(30)); HOR = PY0 + PH * .37; CHAO = PY0 + PH + 6; }
    const WW = 448, WH = 252, parede = document.createElement('canvas'); parede.width = WW; parede.height = WH;
    const silh = {};
    function silhueta(q, cor) {
      const ch = q + cor; if (silh[ch]) return silh[ch];
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), m = MJ('pw_' + q), im = MIM('pw_' + q);
      if (im) { x.drawImage(im, m[2], m[3], m[0], m[1]); x.globalCompositeOperation = 'source-in'; x.fillStyle = cor; x.fillRect(0, 0, 256, 256); }
      return (silh[ch] = c);
    }
    const diz = (t, d) => { g.fala = t; g.tf = d || 1.5; };
    const mudar = q => { if (q === g.pose) return; g.poseAnt = g.pose; g.pose = q; g.tPose = 0; };
    const carimbo = (t, cor) => { g.carimbo = { t, cor }; g.tc = 0; };
    const pt = o => g.pts.push(Object.assign({ t: 0, vida: 1, vx: 0, vy: 0, gr: 0, tam: 6 }, o));
    function nova() {
      g.alvo = ordem[g.n]; g.z = 0; g.fase = 'vem'; g.ft = 0; g.forca = 1; g.tTic = 0;
      g.dur = g.alvo === PLANK ? 6.5 : 4.4 - g.n * .3;
      const outros = POSES.filter(q => q !== g.alvo).sort(() => Math.random() - .5);
      g.ops = [g.alvo, outros[0], outros[1]].sort(() => Math.random() - .5);
      if (g.alvo === PLANK) diz('L: Ih... é AQUELA.', 1.8);
      mudar(0);
    }
    function respingo() {
      for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 260 + Math.random() * 320; pt({ x: PX0 + PW / 2 + (Math.random() - .5) * 160, y: CHAO - 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 900, vida: .9, cor: Math.random() < .5 ? '#bfefff' : '#5ec8ff', tam: 5 + Math.random() * 6, tela: true }); }
    }
    function confete() {
      const cs = ['#ffd25e', '#ff7aa0', '#7ad8ff', '#b8ff5a', '#ffffff'];
      for (let i = 0; i < 30; i++) pt({ x: PX0 + Math.random() * PW, y: PY0 + 10, vx: (Math.random() - .5) * 120, vy: 40 + Math.random() * 120, gr: 160, vida: 1.6, cor: cs[i % 5], tam: 5 + Math.random() * 4, tela: true, gira: Math.random() * 6 });
    }
    function bateu() {
      g.vidas--; g.tPerde = 0; g.fase = 'caiu'; g.ft = 0; mudar(g.pose === PLANK || g.pose === 9 ? 10 : 12); AUDIO.sfx('cai'); N.shake = .3; g.flashV = 1;
      carimbo(g.pose === 10 ? 'DESABOU!' : 'BATEU!', '#ff5a6a'); if (g.pose !== 10) respingo();
      diz(g.pose === 10 ? 'J: Morri. Pode chamar a ambulância.' : ['L: Hahaha, a parede ganhou!', 'J: Essa foi culpa sua.', 'L: Foi não!'][g.vidas % 3], 1.8);
    }
    function botoes() {
      const gap = 12, w = Math.min(196, (VW - 36 - gap * 2) / 3), h = Math.min(150, w * .8), y = 1190, xs = [CX - w - gap, CX, CX + w + gap];
      return g.ops.map((q, i) => ({ q, x: xs[i], y, w, h }));
    }
    function fim() {
      g.fase = 'fim'; g.ft = 0; AUDIO.sfx('fanfarra'); confete(); diz('L: Você quase morreu. De novo.', 2.4);
      g.estrelas = Math.max(1, g.vidas); g.tituloFim = 'Passamos na parede!';
      g.msgFim = 'Igual daquela vez no notebook: eu em flexão, você nas minhas costas, e os dois rindo no chão no final.';
    }
    g.update = dt => {
      layout();
      g.t += dt; g.ft += dt; g.tf -= dt; g.tPose += dt; g.tPerde += dt; g.tc += dt; g.flashV = Math.max(0, g.flashV - dt * 3);
      for (let i = 0; i < 3; i++) g.tCarta[i] += dt;
      for (const q of g.pts) { q.t += dt; q.vy += q.gr * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      g.pts = g.pts.filter(q => q.t < q.vida);
      const P = palco();
      if (g.fase === 'pausa') {
        if (g.ft < dt * 1.5) carimbo(g.n === 0 ? 'PRONTOS?' : g.alvo === PLANK || g.n === TOTAL - 1 ? 'A ÚLTIMA!' : 'PRÓXIMA!', '#ffd25e');
        if (g.ft > 1.2) nova(); return;
      }
      if (g.fase === 'vem') {
        g.z = Math.min(1, g.ft / g.dur);
        if (g.z > .72) { g.tTic -= dt; if (g.tTic <= 0) { AUDIO.sfx('tic'); g.tTic = .32 - (g.z - .72) * .6; } }
        let esc = -1;
        if (ENT.toque.justo) { const t = toqueP(P); botoes().forEach((b, i) => { if (Math.abs(t.x - b.x) < b.w / 2 + 8 && Math.abs(t.y - b.y) < b.h / 2 + 14) esc = i; }); }
        if (ENT.ap.Digit1 || ENT.ap.ArrowLeft) esc = 0; if (ENT.ap.Digit2 || ENT.ap.ArrowDown) esc = 1; if (ENT.ap.Digit3 || ENT.ap.ArrowRight) esc = 2;
        const naPrancha = g.pose === PLANK || g.pose === 9;
        if (esc >= 0 && !(naPrancha && g.ops[esc] === PLANK)) { g.tCarta[esc] = 0; if (g.ops[esc] !== g.pose) { mudar(g.ops[esc]); AUDIO.sfx('blip', 1); } if (g.ops[esc] === PLANK) diz('L: Sobe! Digo... desce!', 1.4); }
        else if (naPrancha && toque()) { g.forca = Math.min(1, g.forca + .085); AUDIO.sfx('tic'); }
        if (naPrancha) {
          g.forca -= dt * .3;
          if (g.pose === PLANK && g.forca < .4) { mudar(9); diz('J: Tô... morrendo...', 1.4); }
          if (g.pose === 9 && g.forca > .55) mudar(PLANK);
          if (g.pose === 9) {
            if (Math.random() < dt * 1.1) diz(['L: Aguenta, amor!', 'J: Por que eu topei isso?', 'L: Você consegue!', 'J: Minhas costas...'][Math.floor(Math.random() * 4)], 1.2);
            if (Math.random() < dt * 6) pt({ x: CX - 120 + Math.random() * 30, y: BY - 150, vx: (Math.random() - .5) * 90, vy: -60, gr: 500, vida: .6, cor: '#9fe0ff', tam: 7, gota: true });
          }
          if (g.forca <= 0) { bateu(); return; }
        }
        if (g.z >= 1) {
          const ok = g.pose === g.alvo || (g.alvo === PLANK && g.pose === 9);
          if (ok) { g.fase = 'passou'; g.ft = 0; g.passou.push(g.n); AUDIO.sfx('ok'); AUDIO.sfx('pega'); confete(); carimbo(g.alvo === PLANK ? 'CONSEGUIMOS!' : 'PASSOU!', '#b8ff5a'); PART.coracoes(N.W / 2, N.H * .62, 5); diz(g.alvo === PLANK ? 'L: PASSAMOOOS!' : ['L: Passou!', 'J: Perfeito!', 'L: Somos bons nisso!', 'J: Nem encostou!', 'L: Profissionais!', 'J: Treinamos muito. Ou não.'][g.n % 6], 1.4); }
          else bateu();
        }
      } else if (g.fase === 'passou') {
        if (g.alvo === PLANK) { if (g.ft > 1) mudar(10); if (g.ft > 1.1 && g.ft - dt <= 1.1) diz('J: Eu... preciso deitar. Pra sempre.', 2); if (g.ft > 3.4) { mudar(14); fim(); } return; }
        if (g.ft > 1.2) { g.n++; g.fase = 'pausa'; g.ft = 0; mudar(0); }
      } else if (g.fase === 'caiu') {
        if (g.ft > .7 && g.pose === 12) mudar(13);
        if (g.ft > 2) {
          if (g.vidas <= 0) { g.acabou = true; g.ok = false; g.tituloFim = 'A parede venceu!'; g.msgFim = 'Hahaha! Bora de novo, dessa vez sem rir no meio.'; return; }
          if (g.alvo !== PLANK) g.n++;
          g.fase = 'pausa'; g.ft = 0; mudar(0);
        }
      } else if (g.fase === 'fim') {
        if (Math.random() < .25) PART.coracoes(N.W / 2, N.H * .6, 1);
        if (g.ft > 2.8) { g.acabou = true; g.ok = true; }
      }
    };
    function desenhaParede() {
      const c = parede.getContext('2d'), W = WW, H = WH, r = 22;
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
      const caixa = (x, y, w, h, rr) => { c.beginPath(); c.moveTo(x + rr, y); c.arcTo(x + w, y, x + w, y + h, rr); c.arcTo(x + w, y + h, x, y + h, rr); c.arcTo(x, y + h, x, y, rr); c.arcTo(x, y, x + w, y, rr); c.closePath(); };
      c.fillStyle = '#1f6a3c'; caixa(0, 8, W, H - 8, r); c.fill();
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d6ff7a'); gr.addColorStop(.55, '#8ff05a'); gr.addColorStop(1, '#3fc46e');
      c.fillStyle = gr; caixa(0, 0, W, H - 10, r); c.fill();
      c.save(); caixa(0, 0, W, H - 10, r); c.clip();
      c.fillStyle = 'rgba(255,255,255,.16)'; for (let y = 14; y < H; y += 22) c.fillRect(0, y, W, 5);
      c.fillStyle = 'rgba(0,60,20,.10)'; for (let x = 0; x < W; x += 56) c.fillRect(x, 0, 3, H);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 0, W, 6);
      c.restore();
      c.lineWidth = 6; c.strokeStyle = '#0f3a22'; caixa(3, 3, W - 6, H - 16, r - 2); c.stroke();
      c.fillStyle = '#e8fff0'; for (const [x, y] of [[18, 16], [W - 18, 16], [18, H - 30], [W - 18, H - 30]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
      const e = (H - 18) * .9 / 256, x0 = W / 2 - 128 * e, y0 = H - 14 - 250 * e;
      const borda = silhueta(g.alvo, '#0f3a22');
      const anel = [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [5, 5], [-5, 5], [5, -5], [-5, -5]];
      for (const [dx, dy] of anel) c.drawImage(borda, x0 + dx * 1.5, y0 + dy * 1.5, 256 * e, 256 * e);
      c.globalCompositeOperation = 'destination-out';
      for (const [dx, dy] of anel) c.drawImage(borda, x0 + dx, y0 + dy + 4, 256 * e, 256 * e);
      c.globalCompositeOperation = 'source-over';
    }
    function sp(ctx, P, q, al, dy, sy) {
      const n = 'pw_' + q, m = MJ(n), im = MIM(n); if (!im || al <= 0) return;
      const k = KS, x0 = CX - 128 * k, y0 = BY - 250 * k, h = m[1] * k * (sy || 1), y = y0 + m[3] * k + m[1] * k - h + (dy || 0);
      ctx.globalAlpha = al;
      suave(ctx, () => ctx.drawImage(im, P.x(x0 + m[2] * k), P.y(y), m[0] * k * P.s, h * P.s));
      ctx.globalAlpha = 1;
    }
    g.draw = ctx => {
      const P = palco();
      layout();
      fundoP(ctx, P, 'pw_fundo');
      const hue = (g.t * 40) % 360, luz = ctx.createRadialGradient(P.x(CX), P.y(PY0 + PH), 10, P.x(CX), P.y(PY0 + PH), 620 * P.s);
      luz.addColorStop(0, 'hsla(' + hue + ',90%,65%,.22)'); luz.addColorStop(1, 'hsla(' + hue + ',90%,65%,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = luz; ctx.fillRect(0, 0, N.W, N.H); ctx.restore();
      const vin = ctx.createRadialGradient(N.W / 2, P.y(900), N.W * .3, N.W / 2, P.y(900), N.H * .75); vin.addColorStop(0, 'rgba(20,8,30,0)'); vin.addColorStop(1, 'rgba(20,8,30,.45)'); ctx.fillStyle = vin; ctx.fillRect(0, 0, N.W, N.H);
      const pulo = g.tPose < .22 && g.pose !== 10 && g.pose !== 12 && g.pose !== 13 ? -Math.sin(g.tPose / .22 * Math.PI) * 14 : 0;
      const resp = g.pose === 0 ? 1 + Math.sin(g.t * 2.6) * .01 : 1;
      ctx.globalAlpha = .3 - Math.abs(pulo) * .008; ctx.fillStyle = '#1a0c10'; ctx.beginPath(); ctx.ellipse(P.x(CX), P.y(BY - 8), (200 + pulo) * P.s, 24 * P.s, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      const tr = g.pose === 9 ? Math.sin(g.t * 40) * 2 : 0, k = Math.min(1, g.tPose / .14);
      if (k < 1) sp(ctx, P, g.poseAnt, 1 - k, 0, 1);
      ctx.save(); ctx.translate(tr * P.s, 0); sp(ctx, P, g.pose, k, pulo, resp); ctx.restore();
      for (const q of g.pts) if (q.gota) { ctx.globalAlpha = 1 - q.t / q.vida; ctx.fillStyle = q.cor; ctx.fillRect(P.x(q.x), P.y(q.y), q.tam * P.s, q.tam * 1.4 * P.s); ctx.globalAlpha = 1; }
      // notebook
      const x = P.x(PX0), y = P.y(PY0), w = PW * P.s, h = PH * P.s, b = 12 * P.s;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - b + 3, y - b + 5, w + b * 2, h + b * 2.4);
      ctx.fillStyle = '#26232e'; ctx.fillRect(x - b, y - b, w + b * 2, h + b * 2.2);
      ctx.fillStyle = '#3a3646'; ctx.fillRect(x - b, y - b, w + b * 2, 2);
      ctx.fillStyle = '#5a5668'; ctx.fillRect(x + w / 2 - 2, y - b * .65, 3, 3);
      ctx.fillStyle = '#8f8a9e'; ctx.beginPath(); ctx.moveTo(x - b * 2.2, y + h + b * 1.9); ctx.lineTo(x + w + b * 2.2, y + h + b * 1.9); ctx.lineTo(x + w + b * 1.2, y + h + b * 1.2); ctx.lineTo(x - b * 1.2, y + h + b * 1.2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      const pal = MIM('pw_palco'); if (pal) suave(ctx, () => ctx.drawImage(pal, x, y, w, h));
      const viva = g.fase === 'vem' || (g.fase === 'caiu' && g.ft < .6) || (g.fase === 'passou' && g.ft < .7);
      if (viva) {
        desenhaParede();
        const zz = g.fase === 'vem' ? g.z : g.fase === 'passou' ? 1 + g.ft * 1.4 : 1;
        const e = .07 + .93 * Math.pow(zz, 2.3), vw = PW * .9 * e * P.s, vh = vw * WH / WW;
        const base = P.y(HOR + (CHAO - HOR) * Math.min(1.15, e)), vx = x + w / 2 - vw / 2, vy = base - vh;
        ctx.globalAlpha = .35 * Math.min(1, e * 2); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x + w / 2, base - 2, vw * .52, vh * .06 + 2, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = g.fase === 'passou' ? Math.max(0, 1 - g.ft / .7) : 1;
        const tremor = g.fase === 'caiu' ? Math.sin(g.ft * 60) * 4 * (1 - g.ft / .6) * P.s : 0;
        suave(ctx, () => ctx.drawImage(parede, vx + tremor, vy, vw, vh)); ctx.globalAlpha = 1;
        if (g.fase === 'vem' && g.z > .72) { const a = (Math.sin(g.t * 18) + 1) / 2 * (g.z - .72) * 2.2; ctx.strokeStyle = 'rgba(255,70,90,' + a + ')'; ctx.lineWidth = 6 * P.s; ctx.strokeRect(x + 3 * P.s, y + 3 * P.s, w - 6 * P.s, h - 6 * P.s); }
      }
      for (const q of g.pts) if (q.tela) {
        ctx.globalAlpha = Math.min(1, 2 * (1 - q.t / q.vida)); ctx.fillStyle = q.cor;
        if (q.gira != null) { ctx.save(); ctx.translate(P.x(q.x), P.y(q.y)); ctx.rotate(q.gira + q.t * 8); ctx.fillRect(-q.tam * P.s / 2, -q.tam * P.s / 4, q.tam * P.s, q.tam * P.s / 2); ctx.restore(); }
        else ctx.fillRect(P.x(q.x), P.y(q.y), q.tam * P.s, q.tam * P.s);
        ctx.globalAlpha = 1;
      }
      if (g.flashV > 0) { ctx.globalAlpha = g.flashV * .45; ctx.fillStyle = '#ff3a4a'; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
      ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let yy = y; yy < y + h; yy += 3) ctx.fillRect(x, yy, w, 1);
      const br = ctx.createLinearGradient(x, y, x + w, y + h); br.addColorStop(0, 'rgba(255,255,255,.10)'); br.addColorStop(.4, 'rgba(255,255,255,0)'); ctx.fillStyle = br; ctx.fillRect(x, y, w, h);
      ctx.restore();
    };
    g.hud = ctx => {
      const P = palco();
      for (let i = 0; i < 3; i++) {
        const perdendo = i === g.vidas && g.tPerde < .5, viva = i < g.vidas;
        if (!viva && !perdendo) { ctx.globalAlpha = .3; ctx.drawImage(ICONE.coracaoV, 8 + i * 10, 6); ctx.globalAlpha = 1; continue; }
        if (perdendo) { const kk = g.tPerde / .5; ctx.globalAlpha = 1 - kk; ctx.drawImage(ICONE.coracao, 8 + i * 10, 6 - Math.round(kk * 6)); ctx.globalAlpha = .3 * kk; ctx.drawImage(ICONE.coracaoV, 8 + i * 10, 6); ctx.globalAlpha = 1; }
        else ctx.drawImage(ICONE.coracao, 8 + i * 10, 6);
      }
      rotulo(ctx, 'PAREDE ' + Math.min(TOTAL, g.n + 1) + '/' + TOTAL, N.W - 6, 5, '#ffd25e', { dir: true });
      for (let i = 0; i < TOTAL; i++) { const xx = N.W - 6 - (TOTAL - i) * 5, cor = g.passou.includes(i) ? '#b8ff5a' : i < g.n ? '#ff5a6a' : i === g.n ? '#ffd25e' : '#4a3a50'; ctx.r(xx, 15, 3, 3, cor); }
      if (g.carimbo && g.tc < 1.1) {
        const kk = easeOut(Math.min(1, g.tc / .18)), al = g.tc > .8 ? 1 - (g.tc - .8) / .3 : 1, cy = Math.round(P.y(PY0 + PH * .45));
        ctx.globalAlpha = al; ctx.save(); ctx.translate(N.W / 2, cy); const sc = Math.round((3.2 - 1.2 * kk) * 4) / 4; ctx.scale(sc, sc);
        rotulo(ctx, g.carimbo.t, 0, -4, g.carimbo.cor, { centro: true }); ctx.restore(); ctx.globalAlpha = 1;
      }
      const ativo = g.fase === 'vem';
      if (g.fase !== 'pausa') botoes().forEach((bt, i) => {
        const pr = g.tCarta[i] < .12 ? 2 : 0, sel = ativo && (g.pose === bt.q || (bt.q === PLANK && g.pose === 9));
        const x = Math.round(P.x(bt.x - bt.w / 2)) + pr / 2, y = Math.round(P.y(bt.y - bt.h / 2)) - (sel ? 2 : 0) + pr, w = Math.round(bt.w * P.s) - pr, h = Math.round(bt.h * P.s) - pr;
        ctx.globalAlpha = ativo ? 1 : .45;
        ctx.r(x + 1, y + 2, w, h, 'rgba(0,0,0,.35)');
        ctx.r(x, y - 1, w, h + 2, C.ink); ctx.r(x - 1, y, w + 2, h, C.ink);
        ctx.r(x, y, w, h, sel ? '#ffd25e' : '#fff3e0'); ctx.r(x, y, w, 2, sel ? '#fff0b0' : '#ffffff'); ctx.r(x, y + h - 3, w, 3, sel ? '#e0a830' : '#e8d2bc');
        const n = 'pw_' + bt.q, m = MJ(n), im = MIM(n);
        if (im) { const e = Math.min((w - 8) / m[0], (h - 10) / m[1]); suave(ctx, () => ctx.drawImage(im, x + w / 2 - m[0] * e / 2, y + h - 5 - m[1] * e, m[0] * e, m[1] * e)); }
        if (!ENT.usouToque) { ctx.r(x + 2, y + 2, 9, 10, C.ink); rotulo(ctx, String(i + 1), x + 4, y + 3, '#ffd25e'); }
        ctx.globalAlpha = 1;
      });
      if (ativo && (g.pose === PLANK || g.pose === 9)) {
        const bx = Math.round(P.x(170)), by = Math.round(P.y(1070)), bw = Math.round(416 * P.s), baixa = g.forca < .4, pul = baixa && Math.sin(g.t * 16) > 0;
        rotulo(ctx, (ENT.usouToque ? 'TOQUE' : 'ESPAÇO') + ' SEM PARAR! FORÇA DO JOÃO', N.W / 2, by - 12, pul ? '#ff8a9a' : '#fff7ec', { centro: true });
        ctx.r(bx - 2, by - 2, bw + 4, 10, C.ink); ctx.r(bx - 1, by - 1, bw + 2, 8, '#3a2a40');
        const fw = Math.round(bw * Math.max(0, g.forca)); ctx.r(bx, by, fw, 6, baixa ? '#ff4a5a' : g.forca < .65 ? '#ffc04a' : '#7ad86a'); ctx.r(bx, by, fw, 2, 'rgba(255,255,255,.45)');
        for (let s = 1; s < 8; s++) ctx.r(bx + Math.round(bw * s / 8), by, 1, 6, 'rgba(0,0,0,.25)');
      }
      if (g.fala && g.tf > 0) falaHud(ctx, g.fala, Math.round(P.y(520)));
    };
    return g;
  };

  // =====================================================================
  // MIRANTE: o vidro lá no alto de São Paulo
  // =====================================================================
  J.mirante = () => {
    const g = { titulo: 'Lá no alto', dica: 'A caixa de vidro no topo do prédio, com São Paulo inteira embaixo. Segure pra Larissa andar até a beirada e solte quando o medo encher, pro João acalmar. Depois é tirar as fotos!', musica: 'noite', t: 0, fase: 'entra', p: 0, medo: 0, passo: 0, nPasso: 0, panico: 0, panicos: 0, quedas: 0, fotos: [], flash: 0, balao: null, tb: 0, q: 1, ft: 0, coracao: 0, acertos: 0, a: 0, va: 0, timer: 0, olhou: false };
    const K0 = 1.85, K1 = 2.1, FX = 378, FY = 1262;
    const TABOM = ['L: Tá bom...', 'L: Tá bom, tá bom...', 'L: Tá bom, tá bom, tá bom...', 'L: TÁ BOM!', 'L: Tá bom... tá bom...'];
    const diz = (t, d) => { g.balao = t; g.tb = d || 1.6; };
    function par(ctx, P, q, ax, by, k, al) {
      const n = 'sk_' + (q - 1), m = MJ(n), im = MIM(n); if (!im) return;
      const x0 = ax - 128 * k, y0 = by - 250 * k;
      if (al != null) ctx.globalAlpha = al;
      suave(ctx, () => ctx.drawImage(im, P.x(x0 + m[2] * k), P.y(y0 + m[3] * k), m[0] * k * P.s, m[1] * k * P.s));
      ctx.globalAlpha = 1;
    }
    function foto(nome) { g.flash = 1; AUDIO.sfx('ok'); g.fotos.push({ q: g.q, nome, t: 0 }); PART.coracoes(N.W / 2, N.H * .45, 4); }
    function proxima(f) { g.fase = f; g.ft = 0; }
    g.update = dt => {
      g.t += dt; g.ft += dt; g.tb -= dt; g.dtd = dt; g.flash = Math.max(0, g.flash - dt * 2.5);
      for (const f of g.fotos) f.t += dt;
      if (g.fase === 'entra') {
        if (g.panico > 0) {
          g.panico -= dt;
          g.q = g.panico > 1.3 ? 13 : 15; g.p = Math.max(0, g.p - dt * .2);
          if (g.panico <= 0) { g.medo = .35; diz('J: Calma, amor. Olha pra mim, não pra baixo.', 2); }
          return;
        }
        const anda = segurando();
        if (anda) {
          g.p = Math.min(1, g.p + dt * .14); g.medo += dt * (.16 + g.p * .38); g.passo += dt;
          if (g.passo > .6) { g.passo = 0; diz(TABOM[Math.min(TABOM.length - 1, g.nPasso++ % TABOM.length)], .9); AUDIO.sfx('tic'); }
          g.q = Math.floor(g.t * 3) % 2 ? 14 : 4;
          if (g.medo > .72 && !g.olhou) { g.olhou = true; diz('L: ...', .7); }
        } else {
          g.medo = Math.max(0, g.medo - dt * .5); g.passo = .45;
          g.q = g.medo > .45 ? 3 : g.medo > .15 ? 2 : 1;
        }
        if (g.medo >= 1) { g.panico = 2.4; g.panicos++; g.olhou = false; AUDIO.sfx('erro'); N.shake = .15; diz('L: ...não tá bom não. NÃO TÁ BOM. Não, não, NÃO TÁ BOM, NÃO!', 2.4); }
        if (g.p >= 1) { g.q = 3; diz('L: ...tá bom. Agora tá bom.', 2.2); AUDIO.sfx('fanfarra'); proxima('chegou'); }
      } else if (g.fase === 'chegou') {
        if (g.ft > 2.4) { proxima('costas'); g.q = 5; diz('J: Vem, põe a mão no vidro comigo.', 2); }
      } else if (g.fase === 'costas') {
        g.coracao = (g.coracao + dt * .9) % 1;
        if (g.ft > .5 && toque()) {
          const k = g.coracao, ok = k > .62 && k < .9;
          if (ok) { g.acertos++; g.q = 6; AUDIO.sfx('pega'); PART.coracoes(N.W / 2, N.H * .4, 2); diz(['L: Que lindo daqui...', 'J: Nem parece de verdade.', 'L: Pode tirar a foto!'][Math.min(2, g.acertos - 1)], 1.6); }
          else { AUDIO.sfx('erro'); g.q = 5; diz('J: Quase! Espera o coração encher.', 1.2); }
          g.coracao = 0;
          if (g.acertos >= 3) { foto('De costas pra cidade'); proxima('pre_voo'); }
        }
      } else if (g.fase === 'pre_voo') {
        if (g.ft > 1.6 && !g.vooIni) { g.vooIni = true; diz('L: Agora a pose do voo! Me segura!', 2); }
        if (g.ft > 3.2) { proxima('voo'); g.a = 0; g.va = 0; g.timer = 5; }
      } else if (g.fase === 'voo') {
        g.timer -= dt;
        const empurra = ENT.toque.justo ? (ENT.toque.x < N.W / 2 ? -1 : 1) : ENT.ap.ArrowLeft ? -1 : ENT.ap.ArrowRight ? 1 : 0;
        if (empurra) { g.va += empurra * 1.35; AUDIO.sfx('tic'); }
        g.va += (g.a * 1.7 + Math.sin(g.t * 1.7) * .8 + (Math.random() - .5) * 1.2) * dt;
        g.va *= Math.pow(.6, dt); g.a += g.va * dt;
        g.q = g.a < -.33 ? 7 : g.a > .33 ? 9 : 8;
        if (Math.abs(g.a) > 1) { g.quedas++; proxima('caiu'); g.q = 10; AUDIO.sfx('cai'); N.shake = .25; diz(g.quedas === 1 ? 'L: AAAAH! ...hahaha, de novo!' : 'J: Foi culpa do vidro. De novo!', 2); }
        else if (g.timer <= 0) { g.q = 8; foto('O voo'); diz('L: SAIU! Ficou perfeita!', 2); proxima('pos_voo'); }
      } else if (g.fase === 'caiu') {
        if (g.ft > 2.2) { proxima('voo'); g.a = 0; g.va = 0; g.timer = 5; }
      } else if (g.fase === 'pos_voo') {
        g.q = 12;
        if (g.ft > 2.2) { proxima('beijo'); g.q = 12; diz('J: Falta a última foto...', 2); }
      } else if (g.fase === 'beijo') {
        if (g.ft > .8 && toque()) { g.q = 11; foto('Lá no alto'); proxima('fim'); diz('L: Essa vai pro álbum.', 2.4); }
      } else if (g.fase === 'fim') {
        if (Math.random() < .2) PART.coracoes(N.W / 2, N.H * .5, 1);
        if (g.ft > 3.2) {
          g.acabou = true; g.ok = true;
          g.estrelas = Math.max(1, 3 - (g.panicos > 1 ? 1 : 0) - (g.quedas > 1 ? 1 : 0));
          g.tituloFim = 'Lá no alto!';
          g.msgFim = 'Tá bom, tá bom, tá bom... até olhar pra baixo. Mas você foi até a beirada segurando a minha mão.';
        }
      }
    };
    g.draw = ctx => {
      const P = palco();
      const frente = g.fase !== 'entra' && g.fase !== 'chegou';
      fundoP(ctx, P, frente ? 'sk_fundo2' : 'sk_fundo');
      let ax = FX, by = FY, k = K1;
      if (g.fase === 'entra') { const e = g.p; ax = 210 + (FX - 210) * e; by = 1190 + (FY - 1190) * e; k = K0 + (K1 - K0) * e; }
      if (frente) {
        const alvo = g.fase === 'costas' || g.fase === 'pre_voo' ? [378, 968, 1.5] : g.fase === 'caiu' ? [378, 1110, 1.75] : [378, 1070, 1.72];
        if (!g.pos) g.pos = alvo.slice();
        const e = Math.min(1, (g.dtd || .016) * 3); for (let i = 0; i < 3; i++) g.pos[i] += (alvo[i] - g.pos[i]) * e;
        [ax, by, k] = g.pos;
      }
      const tr = (g.fase === 'entra' && (g.q === 2 || g.q === 13)) ? Math.sin(g.t * 30) * 2 : 0;
      ctx.globalAlpha = .28; ctx.fillStyle = '#05060c'; ctx.beginPath(); ctx.ellipse(P.x(ax), P.y(by - 6), 150 * k / K1 * P.s, 18 * P.s, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      const bal = g.fase === 'voo' ? g.a * 8 : 0;
      par(ctx, P, g.q, ax + tr + bal, by, k);
      // polaroids das fotos já tiradas
      g.fotos.forEach((f, i) => {
        const e = Math.min(1, f.t / .6), x0 = N.W / 2, y0 = N.H * .42, x1 = N.W - 30 - i * 6, y1 = 34 + i * 10;
        const x = x0 + (x1 - x0) * easeOut(e), y = y0 + (y1 - y0) * easeOut(e), w = Math.round(64 - 30 * easeOut(e)), h = Math.round(w * 1.15);
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate((i % 2 ? .08 : -.07) * e);
        ctx.fillStyle = '#fffdf6'; ctx.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);
        const im = MIM('sk_fundo2'); if (im) suave(ctx, () => ctx.drawImage(im, 110, 420, 550, 560, -w / 2, -h / 2, w, w * .95));
        const m = MJ('sk_' + (f.q - 1)), s = MIM('sk_' + (f.q - 1));
        if (s) { const fh = w * .95, e = Math.min(w * .82 / m[0], fh * .9 / m[1]), sw = m[0] * e, sh = m[1] * e;
          ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, fh); ctx.clip();
          suave(ctx, () => ctx.drawImage(s, -sw / 2, -h / 2 + fh - sh, sw, sh)); ctx.restore(); }
        ctx.restore();
      });
      const esc = g.fase === 'chegou' ? Math.max(0, (g.ft - 1.9) / .5) : g.fase === 'costas' ? Math.max(0, 1 - g.ft / .5) : 0;
      if (esc > 0) { ctx.globalAlpha = Math.min(1, esc); ctx.fillStyle = '#05060c'; ctx.fillRect(0, 0, N.W, N.H); ctx.globalAlpha = 1; }
      if (g.flash > 0) { ctx.globalAlpha = g.flash; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, N.W, N.H); ctx.globalAlpha = 1; }
    };
    g.hud = ctx => {
      const P = palco(), toq = ENT.usouToque;
      if (g.fase === 'entra' || g.fase === 'chegou') {
        const x0 = 150, x1 = 606, y = P.y(150);
        rotulo(ctx, 'MEDO DA LARISSA', N.W / 2, Math.round(y - 12), '#ffb4cf', { centro: true });
        ctx.r(Math.round(P.x(x0)) - 1, Math.round(y) - 1, Math.round((x1 - x0) * P.s) + 2, 8, C.ink);
        ctx.r(Math.round(P.x(x0)), Math.round(y), Math.round((x1 - x0) * P.s * Math.min(1, g.medo)), 6, g.medo > .72 ? '#ff4a5a' : g.medo > .45 ? '#ffb04a' : '#7ad86a');
        rotulo(ctx, 'ATÉ A BEIRADA ' + Math.round(g.p * 100) + '%', N.W / 2, Math.round(y + 12), '#bfe6ff', { centro: true });
        if (g.fase === 'entra' && g.panico <= 0) rotulo(ctx, toq ? 'SEGURE pra andar · SOLTE pra acalmar' : 'SEGURE ESPAÇO pra andar · SOLTE pra acalmar', N.W / 2, Math.round(P.y(1300)), '#fff7ec', { centro: true });
      }
      if (g.fase === 'costas') {
        const cx = N.W / 2, cy = Math.round(P.y(1250)), r = 9;
        ctx.r(cx - 40, cy - 2, 80, 6, C.ink); ctx.r(cx - 39, cy - 1, Math.round(78 * g.coracao), 4, '#ff7aa0');
        ctx.r(cx - 40 + Math.round(80 * .62), cy - 4, Math.round(80 * .28), 10, '#5dff7a55');
        rotulo(ctx, (toq ? 'TOQUE' : 'ESPAÇO') + ' na faixa verde ' + g.acertos + '/3', cx, cy - 16, '#fff7ec', { centro: true });
      }
      if (g.fase === 'voo') {
        rotulo(ctx, 'FOTO EM ' + Math.max(1, Math.ceil(g.timer)), N.W / 2, Math.round(P.y(150)), '#ffd25e', { centro: true });
        const cx = N.W / 2, y = Math.round(P.y(1250));
        ctx.r(cx - 50, y, 100, 5, C.ink); ctx.r(cx - 1, y - 2, 2, 9, '#5dff7a'); ctx.r(Math.round(cx + Math.max(-1, Math.min(1, g.a)) * 48) - 2, y - 3, 5, 11, '#fff7ec');
        rotulo(ctx, toq ? 'Toque nos lados pra equilibrar' : 'Setas pra equilibrar', cx, y - 14, '#fff7ec', { centro: true });
      }
      if (g.fase === 'beijo' && g.ft > .8) rotulo(ctx, toq ? 'TOQUE pra tirar a última foto' : 'ESPAÇO pra tirar a última foto', N.W / 2, Math.round(P.y(1300)), '#ffd25e', { centro: true });
      if (g.balao && g.tb > 0) falaHud(ctx, g.balao, Math.round(P.y(470)));
    };
    return g;
  };

  // =====================================================================
  // LATAS
  // =====================================================================
  J.latas = () => {
    const g = { titulo: 'A primeira pelúcia', dica: 'Toque uma vez pra travar a mira na horizontal e de novo pra travar a altura. Derrube as 6 latas com 3 bolas!', bolas: 3, fase: 'x', mx: 0, my: 0, t: 0, latas: [], bola: null, musica: 'agito' };
    g.iniciar = () => { g.latas = [[337, 652], [378, 652], [419, 652], [358, 602], [399, 602], [378, 553]].map(([x, y]) => ({ x, y, vx: 0, vy: 0, cai: false, r: 0, vr: 0 })); };
    g.update = dt => {
      g.t += dt;
      if (g.fase === 'x') { g.mx = Math.sin(g.t * 2.2) * 120; if (toque()) { g.fase = 'y'; g.t = 0; AUDIO.sfx('tic'); } }
      else if (g.fase === 'y') { g.my = Math.sin(g.t * 2.6) * 90; if (toque()) { g.fase = 'voa'; g.bola = { k: 0, tx: 378 + g.mx, ty: 600 + g.my }; g.bolas--; AUDIO.sfx('lanca'); } }
      else if (g.fase === 'voa') {
        g.bola.k += dt * 2.2;
        if (g.bola.k >= 1) {
          const b = g.bola; let bateu = false;
          for (const l of g.latas) if (!l.cai && Math.abs(l.x - b.tx) < 30 && Math.abs(l.y - 30 - b.ty) < 36) { l.cai = true; l.vx = (l.x - b.tx) * 8 + (Math.random() - .5) * 150; l.vy = -220; l.vr = (Math.random() - .5) * 12; bateu = true; }
          if (bateu) { AUDIO.sfx('latas'); N.shake = .12; let mudou = true; while (mudou) { mudou = false; for (const l of g.latas) if (!l.cai && g.latas.some(o => o.cai && Math.abs(o.x - l.x) < 42 && o.y > l.y && Math.abs(o.y - l.y) < 60)) { l.cai = true; l.vx = (Math.random() - .5) * 180; l.vy = -120; l.vr = (Math.random() - .5) * 10; mudou = true; } } } else AUDIO.sfx('erro');
          g.fase = 'espera'; g.t = 0;
        }
      } else if (g.fase === 'espera') {
        if (g.t > 1) { if (g.latas.every(l => l.cai)) { g.fase = 'premio'; g.t = 0; AUDIO.sfx('fanfarra'); } else if (g.bolas <= 0) { g.acabou = true; g.ok = false; g.tituloFim = 'Faltou pouco!'; g.msgFim = 'O moço da barraca ficou com pena e deu mais 3 bolas.'; } else { g.fase = 'x'; g.t = 0; } }
      } else if (g.fase === 'premio') { if (Math.random() < .25) PART.coracoes(N.W / 2, N.H * .45, 1); if (g.t > 3) { g.acabou = true; g.estrelas = g.bolas + 1; g.tituloFim = 'A Kuromi é sua!'; g.msgFim = 'Foi o primeiro bichinho de pelúcia que eu te dei. O começo da coleção. E de muita coisa.'; } }
      for (const l of g.latas) if (l.cai) { l.x += l.vx * dt; l.y += l.vy * dt; l.vy += 1100 * dt; l.r += l.vr * dt; }
    };
    g.draw = ctx => {
      const P = palco();
      fundoP(ctx, P, 'latas');
      const lm = MJ('lata'), li = MIM('lata');
      for (const l of g.latas) { if (l.y > 1400) continue; ctx.save(); ctx.translate(P.x(l.x), P.y(l.y - lm[1] / 2)); ctx.rotate(l.r); suave(ctx, () => ctx.drawImage(li, -lm[0] / 2 * P.s, -lm[1] / 2 * P.s, lm[0] * P.s, lm[1] * P.s)); ctx.restore(); }
      for (let i = 0; i < g.bolas; i++) { const r = 15 * P.s, x = Math.max(r + 4, P.x(36)) + i * 38 * P.s, y = P.y(1025); ctx.fillStyle = '#fff7ec'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e0443e'; ctx.fillRect(x - r, y - .5, r * 2, 1); }
      if (g.fase === 'x' || g.fase === 'y') {
        const mx = P.x(378 + g.mx), my = P.y(600 + (g.fase === 'y' ? g.my : 0));
        if (g.fase === 'x') { for (let y = P.y(80); y < P.y(880); y += 3) ctx.r(mx, y, 1, 2, '#ffd25e'); }
        else { for (let x = 4; x < N.W - 4; x += 3) ctx.r(x, my, 2, 1, '#ffd25e'); ctx.r(mx - 3, my - 3, 7, 7, '#ffd25e'); ctx.r(mx - 2, my - 2, 5, 5, '#4a2e5a'); ctx.p(mx, my, '#ffd25e'); }
      }
      if (g.fase === 'voa') { const b = g.bola, k = b.k; const x = P.x(lerp(378, b.tx, k)), y = P.y(lerp(1200, b.ty, k) - Math.sin(k * Math.PI) * 160), r = (18 - k * 8) * P.s; ctx.fillStyle = '#fff7ec'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e0443e'; ctx.fillRect(x - r, y, r * 2, 1); }
      if (g.fase === 'premio') { ctx.globalAlpha = .6; ctx.r(0, 0, N.W, N.H, '#1a1030'); ctx.globalAlpha = 1; const k = easeOut(g.t / .7), im = MIM('kuromi'), m = MJ('kuromi'), h = N.H * .35, w = h * m[0] / m[1]; suave(ctx, () => ctx.drawImage(im, N.W / 2 - w / 2, N.H * .42 - h / 2 + (1 - k) * 16, w, h)); }
    };
    g.hud = ctx => {
      const P = palco();
      if (g.fase === 'x') rotulo(ctx, 'Toque pra travar a direção', N.W / 2, Math.round(P.y(905)), '#fff7ec', { centro: true });
      if (g.fase === 'y') rotulo(ctx, 'Toque pra travar a altura', N.W / 2, Math.round(P.y(905)), '#fff7ec', { centro: true });
      if (g.fase === 'premio') rotulo(ctx, 'KUROMI!', N.W / 2, Math.round(N.H * .42 + N.H * .2), '#ffd25e', { centro: true });
      rotulo(ctx, 'Bolas: ' + g.bolas, N.W - 8, N.H - 14, '#fff7ec', { dir: true });
    };
    return g;
  };

  // =====================================================================
  // DANÇA
  // =====================================================================
  J.danca = () => {
    const g = { titulo: 'Arrasta-pé no rodeio', dica: 'O João jura que não sabe dançar. E sempre dança. Siga as botas no ritmo do forró e não deixe ele pisar no seu pé!', musica: 'nada', tut: true, t: 0, tl: 0, ini: false, notas: [], fase: 'jogo', pts: 0, perf: 0, pisoes: 0, combo: 0, maxCombo: 0, clima: 0, cambres: 0, acao: null, at: 0, feed: [], flash: [0, 0], ft: 0, poeira: [] };
    const B = 60 / 116, E8 = B / 2, APR = 1.7, HY = 1200, SY = 300, LX = [128, 628], CX = 378, CY = 1150;
    const ajustaLX = () => { const P = palco(); LX[0] = Math.max(128, P.ix(N.W * .28)); LX[1] = Math.min(628, P.ix(N.W * .72)); };
    const MAPA = ['........', '........',
      'e...d...', 'e...d...', 'e.e.d...', 'd...c...', 'd...e...', 'e.d.c...',
      'e.d.e.d.', 'E...d.d.', 'd.e.d.e.', 'D...e.c.', 'e.d.e.d.', 'E...D...',
      'eedde.d.', 'c.e.d.c.', 'ddee..d.', 'E...c...', 'e.d.e.d.', 'c.....c.'];
    MAPA.forEach((bar, b) => [...bar].forEach((ch, i) => {
      if (ch === '.') return; const l = ch.toLowerCase();
      g.notas.push({ t: (b * 8 + i) * E8, l, hold: ch !== l ? 4 * E8 : 0, res: null, seg: false, fimH: false });
    }));
    const FIM = MAPA.length * 8 * E8 + 2 * B;
    const relogio = () => { const r = g.ini ? AUDIO.relogio() : null; return r === null ? g.tl : r; };
    function acao(nome, d) { g.acao = nome; g.at = d; }
    function feed(txt, cor, lado) { g.feed.push({ txt, cor, x: lado === 'c' ? CX : LX[lado === 'e' ? 0 : 1], t: 0 }); }
    function acerto(n, perf) {
      g.combo++; g.maxCombo = Math.max(g.maxCombo, g.combo);
      g.pts += perf ? 1 : .7; if (perf) g.perf++;
      g.clima = Math.min(1, g.clima + (perf ? .085 : .055));
      feed(perf ? 'PERFEITO!' : 'BOA!', perf ? '#ffd25e' : '#7ae07a', n.l);
      AUDIO.sfx(perf ? 'ok' : 'tic');
      const P = palco(); PART.burst(P.x(n.l === 'c' ? CX : LX[n.l === 'e' ? 0 : 1]), P.y(HY), perf ? 9 : 5, n.l === 'e' ? ['#ff8ad8', '#fff7ec'] : n.l === 'd' ? ['#7ab8ff', '#fff7ec'] : ['#ffd25e', '#fff7ec'], 30);
      if (n.l === 'c') acao('giro', 2 * E8 * 2); else if (n.hold) acao('arrasta', n.hold + .1); else acao(n.l, .32);
      if (g.clima >= 1) { g.clima = 0; g.cambres++; acao('cambre', 1.3); PART.coracoes(P.x(CX), P.y(CY - 300), 8); feed('CAMBRÉ!', '#ff8ad8', 'c'); }
    }
    function erro(n, txt) {
      g.combo = 0; g.pisoes++; g.clima = Math.max(0, g.clima - .15);
      feed(txt || 'PISOU NO PÉ!', '#ff7a7a', n.l); acao('pisao', .7); AUDIO.sfx('ai'); N.shake = .15;
    }
    const lado = x => x < N.W / 2 ? 'e' : 'd';
    function apertos() {
      const a = [];
      if (ENT.toque.justo) a.push(lado(ENT.toque.x));
      if (ENT.ap.ArrowLeft || ENT.ap.KeyA) a.push('e');
      if (ENT.ap.ArrowRight || ENT.ap.KeyD) a.push('d');
      if (ENT.ap.Space || ENT.ap.ArrowUp || ENT.ap.Enter) a.push('c');
      return a;
    }
    const segura = l => (ENT.toque.down && lado(ENT.toque.x) === l) || (l === 'e' && (ENT.teclas.ArrowLeft || ENT.teclas.KeyA)) || (l === 'd' && (ENT.teclas.ArrowRight || ENT.teclas.KeyD));
    function acabar() {
      g.acabou = true; const k = g.pts / g.notas.length;
      g.estrelas = k >= .85 ? 3 : k >= .6 ? 2 : 1;
      g.tituloFim = k >= .85 ? 'A pista é de vocês!' : k >= .6 ? 'Dançaram bonito!' : 'Dois pra lá, dois pra cá';
      g.msgFim = (g.pisoes === 0 ? 'Nenhum pisão no pé! ' : g.pisoes === 1 ? 'Só um pisão no pé. ' : g.pisoes + ' pisões no pé, mas quem tá contando? ') + (g.cambres ? 'E ainda rolou cambré. ' : '') + 'O João jura que não sabe dançar. E sempre dança.';
    }
    g.update = dt => {
      ajustaLX();
      if (g.tut) { if (toque() || ENT.acao() || apertos().length) { g.tut = false; g.ini = true; g.tl = -.1; AUDIO.musica('forro'); acao('puxa', 2 * B * 2); } return; }
      g.t += dt; g.tl += dt; if (g.at > 0) g.at -= dt;
      g.flash = g.flash.map(f => Math.max(0, f - dt * 5));
      for (const f of g.feed) f.t += dt; g.feed = g.feed.filter(f => f.t < .7);
      for (const p of g.poeira) p.t += dt; g.poeira = g.poeira.filter(p => p.t < .5);
      const c = relogio();
      if (g.fase === 'fim') { g.ft += dt; if (g.ft > 2.8) acabar(); return; }
      for (const a of apertos()) {
        if (a === 'e') g.flash[0] = 1; else if (a === 'd') g.flash[1] = 1; else g.flash = [1, 1];
        let best = null, bd = .19;
        for (const n of g.notas) if (!n.res && (n.l === a || n.l === 'c' || (a === 'c' && false)) && Math.abs(n.t - c) < bd) { bd = Math.abs(n.t - c); best = n; }
        if (!best) continue;
        best.res = bd < .075 ? 'perf' : 'boa'; if (best.hold) { best.seg = true; best.lado = a === 'c' ? best.l : a; }
        acerto(best, best.res === 'perf');
      }
      for (const n of g.notas) {
        if (!n.res && c - n.t > .19) { n.res = 'erro'; erro(n); }
        if (n.seg && !n.fimH) {
          if (c >= n.t + n.hold) { n.fimH = true; n.seg = false; g.pts += .3; feed('ARRASTOU!', '#ffd25e', n.l); AUDIO.sfx('ok'); }
          else if (!segura(n.lado)) { n.fimH = true; n.seg = false; feed('SOLTOU!', '#ffb07a', n.l); g.combo = 0; acao(null, 0); }
          else if (Math.random() < dt * 10) g.poeira.push({ x: CX + (Math.random() - .5) * 200, t: 0 });
        }
      }
      if (c > FIM) { g.fase = 'fim'; g.ft = 0; acao('fim', 9); AUDIO.sfx('fanfarra'); const P = palco(); PART.coracoes(P.x(CX), P.y(CY - 300), 14); }
    };
    function quadroCasal(c) {
      if (g.at > 0) switch (g.acao) {
        case 'e': return 1; case 'd': return 2; case 'arrasta': return 5; case 'cambre': return 8; case 'fim': return g.ft < 1.2 ? 10 : 9;
        case 'giro': return g.at > E8 * 2 ? 3 : 4; case 'pisao': return g.at > .35 ? 6 : 7; case 'puxa': return 11;
      }
      if (g.fase === 'fim') return 9;
      return c > 0 && Math.floor(c / B) % 2 ? 0 : 0;
    }
    const sp = (ctx, P, nome, cx, by, w, o) => {
      const im = MIM(nome); if (!im) return; o = o || {}; const m = MJ(nome), h = w * m[1] / m[0];
      ctx.save(); if (o.a !== undefined) ctx.globalAlpha = o.a; ctx.translate(P.x(cx), P.y(by)); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1);
      suave(ctx, () => ctx.drawImage(im, -w / 2 * P.s, -h * (o.ay === undefined ? 1 : o.ay) * P.s, w * P.s, h * P.s)); ctx.restore();
    };
    g.draw = ctx => {
      ajustaLX();
      const P = palco(), c = relogio(), bt = c > 0 && !g.tut ? c / B : 0, bi = Math.floor(bt), fb = bt - bi, toca = g.ini && g.fase === 'jogo';
      ctx.r(0, 0, N.W, N.H, '#140c20');
      fundoP(ctx, P, 'dc_fundo');
      // trio de forró no palco
      sp(ctx, P, 'dcB_' + (toca && bi % 2 ? 1 : 0), 280, 790, 150);
      sp(ctx, P, 'dcB_' + (toca && fb < .35 ? 3 : 2), 378, 788, 150);
      sp(ctx, P, 'dcB_' + (toca && Math.floor(bt * 2) % 2 ? 5 : 4), 476, 790, 150);
      if (toca) for (let i = 0; i < 2; i++) { const k = (bt * .5 + i * .5) % 1; sp(ctx, P, 'dc_notas', 300 + i * 160 + Math.sin((bt + i) * 2) * 20, 660 - k * 160, 90, { a: 1 - k }); }
      // casal
      const q = quadroCasal(c), pul = toca && !(g.at > 0) ? Math.round(Math.abs(Math.sin(bt * Math.PI)) * 8) : 0;
      for (const p of g.poeira) sp(ctx, P, 'dc_poeira', p.x, CY + 8, 90 + p.t * 80, { a: 1 - p.t / .5 });
      sp(ctx, P, 'dcC_' + q, CX, CY - pul, 410);
      // faixas
      for (let i = 0; i < 2; i++) {
        const x = LX[i], cor = i ? '122,184,255' : '255,138,216';
        ctx.fillStyle = 'rgba(' + cor + ',' + (.1 + g.flash[i] * .18) + ')'; ctx.fillRect(P.x(x - 62), P.y(SY - 40), 124 * P.s, (HY - SY + 120) * P.s);
        ctx.save(); ctx.lineWidth = Math.max(2, 8 * P.s); ctx.strokeStyle = g.flash[i] > 0 ? '#fff6b0' : 'rgba(' + cor + ',.95)';
        ctx.beginPath(); ctx.arc(P.x(x), P.y(HY), 62 * P.s, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        sp(ctx, P, i ? 'dc_botaA' : 'dc_botaR', x, HY, 70, { ay: .5, a: .35 });
      }
      // notas
      const vel = (HY - SY) / APR;
      for (const n of g.notas) {
        if (n.res && !n.seg) continue;
        const y = HY - (n.t - c) * vel; if (y < SY - 60 || y > HY + 140) continue;
        const ls = n.l === 'c' ? [0, 1] : [n.l === 'e' ? 0 : 1];
        if (n.l === 'c') { ctx.fillStyle = 'rgba(255,210,94,.55)'; ctx.fillRect(P.x(LX[0]), P.y(y) - 1, (LX[1] - LX[0]) * P.s, Math.max(2, 6 * P.s)); }
        for (const li of ls) {
          const x = LX[li];
          if (n.hold) { const y2 = HY - (n.t + n.hold - c) * vel; ctx.fillStyle = li ? 'rgba(122,184,255,.8)' : 'rgba(255,138,216,.8)'; ctx.fillRect(P.x(x - 18), P.y(Math.max(SY - 60, y2)), 36 * P.s, (Math.min(n.seg ? HY : y, HY) - Math.max(SY - 60, y2)) * P.s); }
          if (!n.seg) sp(ctx, P, n.l === 'c' ? 'dc_cor' : li ? 'dc_botaA' : 'dc_botaR', x, y, n.l === 'c' ? 104 : 96, { ay: .5 });
        }
      }
    };
    g.hud = ctx => {
      const P = palco(), top = Math.round(Math.max(P.y(30), 10)), bx = Math.round(Math.max(P.x(40), 8)), bw = Math.round(Math.min(P.x(716), N.W - 8) - bx);
      ctx.r(bx, top, bw, 9, C.ink); ctx.r(bx + 1, top + 1, bw - 2, 7, '#3a2840'); ctx.r(bx + 1, top + 1, Math.round((bw - 2) * g.clima), 7, '#ff6a9a');
      rotulo(ctx, 'CLIMA ' + Math.round(g.clima * 100) + '%', bx, top + 11, '#ffd2e2');
      rotulo(ctx, 'PISÕES ' + g.pisoes, bx + bw, top + 11, g.pisoes ? '#ff8a8a' : '#fff7ec', { dir: true });
      if (g.combo >= 4) rotulo(ctx, 'COMBO ' + g.combo, N.W / 2, top + 24, '#ffd25e', { centro: true });
      for (const f of g.feed) rotulo(ctx, f.txt, Math.round(clamp(P.x(f.x), 30, N.W - 30)), Math.round(P.y(HY - 110) - f.t * 14), f.cor, { centro: true });
      const c = relogio();
      if (!g.tut && g.ini && c < 3.6) rotulo(ctx, c < 2 ? 'Prepara...' : 'Lá vem as botas!', N.W / 2, Math.round(P.y(560)), '#fff7ec', { centro: true });
      if (!g.tut && g.fase === 'jogo') {
        const pc = !ENT.usouToque, y = Math.round(Math.min(P.y(HY + 95), N.H - 12));
        rotulo(ctx, pc ? '←' : 'ELA', Math.round(clamp(P.x(LX[0]), 14, N.W / 2 - 10)), y, '#ffb4cf', { centro: true });
        rotulo(ctx, pc ? '→' : 'ELE', Math.round(clamp(P.x(LX[1]), N.W / 2 + 10, N.W - 14)), y, '#a9d0ff', { centro: true });
      }
      if (g.tut) tutorial(ctx, P);
    };
    function tutorial(ctx, P) {
      ctx.globalAlpha = .86; ctx.r(0, 0, N.W, N.H, '#0c0820'); ctx.globalAlpha = 1;
      const pc = !ENT.usouToque, cx = Math.round(N.W / 2), lw = Math.min(N.W - 12, 200), s = 22;
      const ic = (n, x, y) => { const im = MIM(n); if (im) suave(ctx, () => ctx.drawImage(im, x - s / 2, y, s, s * im.height / im.width)); };
      let y = Math.max(8, Math.round(P.y(672) - 128));
      FONTE.txt(ctx, 'COMO JOGAR', cx, y, '#ffd25e', { centro: true, borda: C.ink }); y += 16;
      FONTE.txt(ctx, 'Quando a bota chegar no círculo:', cx, y, '#fff7ec', { centro: true }); y += 14;
      const linha = (n, t, cor) => { ic(n, cx - 70, y); for (const [i, l] of FONTE.quebrar(t, lw - 50).entries()) FONTE.txt(ctx, l, cx - 52, y + 2 + i * 11, cor); y += 30; };
      linha('dc_botaR', pc ? 'Rosa: seta ← (ela)' : 'Rosa: toque na ESQUERDA', '#ffb4cf');
      linha('dc_botaA', pc ? 'Azul: seta → (ele)' : 'Azul: toque na DIREITA', '#a9d0ff');
      linha('dc_cor', pc ? 'Coração: ESPAÇO, ela gira' : 'Coração: toque em qualquer lado, ela gira', '#ffd25e');
      for (const l of FONTE.quebrar('Bota com rastro comprido: SEGURE até o rastro acabar. Errou: o João pisa no seu pé!', lw)) { FONTE.txt(ctx, l, cx, y, '#ffd2e2', { centro: true }); y += 12; }
      y += 10;
      if (Math.floor(performance.now() / 450) % 2 === 0) FONTE.txt(ctx, pc ? 'ESPAÇO PRA COMEÇAR' : 'TOQUE PRA COMEÇAR', cx, y, '#ffd25e', { centro: true, borda: C.ink });
    }
    return g;
  };

  // =====================================================================
  // TOURO
  // =====================================================================
  J.touro = () => {
    const g = { titulo: 'O touro mecânico', dica: 'A noite do rodeio! A Larissa encarou o touro mecânico e o João virou a maior torcida da arena. Aguente as 3 rodadas até o sol nascer!', musica: 'agito', tut: true, t: 0, fase: 'jogo', vidas: 3, erros: 0, torcida: .2, serie: 0, golpe: null, prox: 1.6, rod: 0, banner: 0, txt: null, txtT: 0, pop: [], chapeus: [], poeira: [], estilo: 0, apert: null, apT: 0, jPose: 2, jT: 0, ft: 0 };
    const DUR = 36, RODS = [{ n: 'RODADA 1: DEVAGAR', av: 1.35, jan: .3, gap: .55 }, { n: 'RODADA 2: MÉDIO', av: 1.05, jan: .25, gap: .4 }, { n: 'RODADA 3: TURBO!', av: .8, jan: .21, gap: .22 }];
    const BOT = [{ k: 'E', x: 172, img: 'tr_bE' }, { k: 'S', x: 378, img: 'tr_bS' }, { k: 'D', x: 584, img: 'tr_bD' }], BY = 1240, BR = 74;
    const QUADRO = { E: [2, 5], D: [4, 3], S: [6, 7] }, BX = 378, BB = 1196, BW = 560;
    const R = () => RODS[g.rod];
    function aperto() {
      if (ENT.ap.ArrowLeft || ENT.ap.KeyA) return 'E';
      if (ENT.ap.ArrowRight || ENT.ap.KeyD) return 'D';
      if (ENT.ap.Space || ENT.ap.ArrowUp || ENT.ap.KeyW || ENT.ap.Enter) return 'S';
      if (ENT.toque.justo) { const P = palco(), q = toqueP(P); const b = BOT.find(b => Math.hypot(q.x - b.x, q.y - BY) < BR * 1.3); if (b) return b.k; }
      return null;
    }
    const mostrar = (t, cor) => { g.txt = [t, cor]; g.txtT = .9; };
    function novoGolpe() {
      const r = R(), k = 'EDS'[(Math.random() * 3) | 0];
      g.golpe = { k, t: 0, av: r.av * (.9 + Math.random() * .2), res: null, rt: 0 };
      AUDIO.sfx('tic');
    }
    function resolver(acertou, dif) {
      const gp = g.golpe; gp.res = acertou ? (dif < R().jan * .4 ? 'perf' : 'ok') : 'erro'; gp.rt = 0;
      const P = palco();
      if (acertou) {
        g.serie++; const perf = gp.res === 'perf';
        g.torcida = Math.min(1, g.torcida + (perf ? .075 : .045));
        mostrar(perf ? 'PERFEITO!' : 'BOA!', perf ? '#ffd25e' : '#7ae07a'); AUDIO.sfx(perf ? 'ok' : 'balanco');
        g.poeira.push({ x: BX + (gp.k === 'E' ? -150 : gp.k === 'D' ? 150 : 0), t: 0 });
        if (perf) { g.pop.push({ t: 0 }); PART.burst(P.x(BX), P.y(640), 10, ['#ffd25e', '#fff7ec', '#ff8ad8'], 36); }
        if (g.serie > 0 && g.serie % 4 === 0) g.estilo = 1.1;
        pose(perf ? 6 : 0, .9);
      } else {
        g.serie = 0; g.erros++; g.vidas--; g.torcida = Math.max(0, g.torcida - .1); N.shake = .25; AUDIO.sfx('ai');
        mostrar(g.vidas > 0 ? 'ERROU! SEGURA!' : 'CAIU!', '#ff7a7a');
        g.chapeus.push({ x: BX - 20, y: 700, vx: (Math.random() < .5 ? -1 : 1) * (160 + Math.random() * 80), vy: -520, r: 0, t: 0 });
        pose(g.vidas > 1 ? 4 : 5, 1.4);
        if (g.vidas <= 0) { g.fase = 'caiu'; g.ft = 0; AUDIO.sfx('cai'); }
      }
    }
    function pose(p, d) { g.jPose = p; g.jT = d; }
    function acabar(chegou) {
      g.acabou = true;
      if (chegou) {
        g.estrelas = 1 + (g.erros === 0 ? 1 : 0) + (g.torcida >= .8 ? 1 : 0);
        g.tituloFim = 'Peoa de rodeio!'; g.msgFim = g.erros === 0 ? 'Nenhum escorregão até o sol nascer. O João gritou mais que o locutor (e filmou tudo).' : 'Segurou firme até o sol nascer! O João gritou mais que o locutor.';
      } else {
        g.estrelas = g.rod >= 2 ? 2 : 1; g.tituloFim = 'Caiu! Mas com estilo';
        g.msgFim = 'Caiu na rodada ' + (g.rod + 1) + ', mas levantou rindo. O João aplaudiu de pé. Dá pra montar de novo depois!';
      }
    }
    g.update = dt => {
      if (g.tut) { if (toque() || aperto()) { g.tut = false; g.banner = 1.6; AUDIO.sfx('tic'); } return; }
      g.t += dt; if (g.txtT > 0) g.txtT -= dt; if (g.banner > 0) g.banner -= dt; if (g.estilo > 0) g.estilo -= dt; if (g.apT > 0) g.apT -= dt;
      if (g.jT > 0) { g.jT -= dt; if (g.jT <= 0) g.jPose = g.rod === 2 ? 3 : g.torcida > .6 ? 0 : 2; }
      for (const c of g.chapeus) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 1300 * dt; c.r += dt * 9 * Math.sign(c.vx); }
      g.chapeus = g.chapeus.filter(c => c.t < 1.6);
      for (const p of g.poeira) p.t += dt; g.poeira = g.poeira.filter(p => p.t < .6);
      for (const p of g.pop) p.t += dt; g.pop = g.pop.filter(p => p.t < .7);
      if (g.fase === 'caiu') { g.ft += dt; if (g.ft > 2.4) acabar(false); return; }
      if (g.fase === 'fim') { g.ft += dt; if (Math.random() < dt * 6) PART.burst(P0().x(120 + Math.random() * 516), P0().y(300 + Math.random() * 300), 8, ['#ffd25e', '#ff8ad8', '#a9d0ff'], 40); if (g.ft > 3.2) acabar(true); return; }
      const nr = Math.min(2, Math.floor(g.t / (DUR / 3)));
      if (nr !== g.rod && !g.golpe) { g.rod = nr; g.banner = 1.6; g.prox = 1.7; pose(1, 1.6); }
      const ap = aperto(); if (ap) { g.apert = ap; g.apT = .18; }
      const gp = g.golpe;
      if (gp) {
        gp.t += dt;
        if (!gp.res) {
          const d = gp.t - gp.av;
          if (ap) { if (ap === gp.k && Math.abs(d) <= R().jan) resolver(true, Math.abs(d)); else if (ap !== gp.k || d > -R().jan * 2.2) resolver(false); }
          else if (d > R().jan) resolver(false);
        } else { gp.rt += dt; if (gp.rt > .5) { g.golpe = null; g.prox = R().gap * (.8 + Math.random() * .5); } }
      } else if (g.fase === 'jogo') {
        if (g.t >= DUR) { g.fase = 'fim'; g.ft = 0; AUDIO.sfx('fanfarra'); pose(7, 9); return; }
        if (g.banner <= 0) { g.prox -= dt; if (g.prox <= 0) novoGolpe(); }
      }
    };
    const P0 = () => palco();
    const sp = (ctx, P, nome, cx, by, w, o) => {
      const im = MIM(nome); if (!im) return; o = o || {}; const m = MJ(nome), h = w * m[1] / m[0];
      ctx.save(); if (o.a !== undefined) ctx.globalAlpha = o.a; ctx.translate(P.x(cx), P.y(by)); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1);
      suave(ctx, () => ctx.drawImage(im, -w / 2 * P.s, -h * (o.ay === undefined ? 1 : o.ay) * P.s, w * P.s, h * P.s)); ctx.restore();
    };
    function quadroL() {
      if (g.fase === 'caiu') return g.ft < .45 ? 8 : 9;
      if (g.fase === 'fim') return 10;
      const gp = g.golpe;
      if (gp) { if (!gp.res) return QUADRO[gp.k][0]; if (gp.res === 'erro') return 8; return QUADRO[gp.k][1]; }
      if (g.estilo > 0) return 11;
      return Math.floor(g.t * 2.5) % 2;
    }
    g.draw = ctx => {
      const P = palco(), k = clamp((g.t - 4) / (DUR - 4), 0, 1);
      ctx.r(0, 0, N.W, N.H, '#100a24');
      fundoP(ctx, P, 'tr_noite');
      if (k > 0) { ctx.globalAlpha = k; fundoP(ctx, P, 'tr_dia'); ctx.globalAlpha = 1; }
      // João na cerca
      sp(ctx, P, 'trJ_' + g.jPose, 140, 1112, 210);
      // touro
      const gp = g.golpe, q = quadroL();
      let rot = 0, dy = 0;
      if (gp && gp.res && gp.res !== 'erro') { const e = Math.sin(clamp(gp.rt / .5, 0, 1) * Math.PI); rot = (gp.k === 'E' ? -.1 : gp.k === 'D' ? .1 : -.14) * e; dy = gp.k === 'S' ? -30 * e : 0; }
      else if (gp && !gp.res) { const sh = clamp(gp.t / gp.av, 0, 1); rot = Math.sin(g.t * 40) * .012 * sh; }
      else if (g.fase === 'jogo') rot = Math.sin(g.t * 5) * .02;
      if (gp && gp.res === 'erro') rot = Math.sin(gp.rt * 30) * .06;
      for (const p of g.poeira) sp(ctx, P, 'tr_poeira' + (p.t < .25 ? 0 : 1), p.x, BB + 6, 150 + p.t * 120, { a: 1 - p.t / .6 });
      sp(ctx, P, 'trL_' + q, BX, BB + dy, BW, { rot });
      for (const c of g.chapeus) sp(ctx, P, 'tr_chapeu1', c.x, c.y, 110, { rot: c.r, ay: .5 });
      // aviso do golpe: botão em cima com anel fechando
      if (gp && !gp.res) {
        const b = BOT.find(b => b.k === gp.k), f = clamp(1 - gp.t / gp.av, 0, 1), cx = P.x(BX), cy = P.y(560), r0 = 64 * P.s, r = r0 + f * 150 * P.s;
        ctx.save(); ctx.lineWidth = Math.max(2, 9 * P.s); ctx.strokeStyle = f < .12 ? '#7ae07a' : '#ffd25e';
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = .35; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, r0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        sp(ctx, P, b.img, BX, 560, 128, { ay: .5 });
      }
      for (const p of g.pop) { const e = easeOut(p.t / .7); sp(ctx, P, 'tr_estrela', BX, 560, 110 + e * 120, { ay: .5, a: 1 - e }); }
      // botões
      if (g.fase === 'jogo' || g.fase === 'caiu') for (const b of BOT) {
        const alvo = gp && !gp.res && gp.k === b.k, ap = g.apT > 0 && g.apert === b.k;
        if (alvo) { ctx.fillStyle = 'rgba(255,210,94,' + (.35 + .25 * Math.sin(g.t * 16)) + ')'; ctx.beginPath(); ctx.arc(P.x(b.x), P.y(BY), (BR + 14) * P.s, 0, Math.PI * 2); ctx.fill(); }
        sp(ctx, P, b.img, b.x, BY, ap ? BR * 1.8 : BR * 2, { ay: .5, a: alvo || !gp ? 1 : .7 });
      }
    };
    g.hud = ctx => {
      const P = palco(), top = Math.round(Math.max(P.y(30), 10)), bx = Math.round(Math.max(P.x(40), 8)), bw = Math.round(Math.min(P.x(716), N.W - 8) - bx);
      // torcida + tempo
      ctx.r(bx, top, bw, 9, C.ink); ctx.r(bx + 1, top + 1, bw - 2, 7, '#3a2840'); ctx.r(bx + 1, top + 1, Math.round((bw - 2) * g.torcida), 7, g.torcida >= .8 ? '#ffd25e' : '#ff8a5e');
      rotulo(ctx, 'TORCIDA ' + Math.round(g.torcida * 100) + '%', bx, top + 11, g.torcida >= .8 ? '#ffd25e' : '#fff7ec');
      const ch = MIM('tr_chapeu0');
      if (ch) for (let i = 0; i < 3; i++) { ctx.globalAlpha = i < g.vidas ? 1 : .25; suave(ctx, () => ctx.drawImage(ch, bx + bw - (3 - i) * 15, top + 11, 14, 10)); } ctx.globalAlpha = 1;
      const fr = clamp(g.t / DUR, 0, 1);
      rotulo(ctx, fr < 1 ? 'Sol nasce em ' + Math.ceil(DUR - g.t) + 's' : 'Amanheceu!', N.W / 2, top + 24, '#ffd2a0', { centro: true });
      if (g.banner > 0 && !g.tut) rotulo(ctx, RODS[g.rod].n, N.W / 2, Math.round(P.y(430)), g.rod === 2 ? '#ff8a8a' : '#ffd25e', { centro: true });
      if (g.txtT > 0 && g.txt) rotulo(ctx, g.txt[0], N.W / 2, Math.round(P.y(700) - (1 - g.txtT / .9) * 10), g.txt[1], { centro: true });
      if (g.fase === 'jogo' && !g.tut && !g.golpe && g.banner <= 0 && g.t < 9) rotulo(ctx, 'Espere o botão aparecer...', N.W / 2, Math.round(P.y(560)), '#fff7ec', { centro: true });
      if (!g.tut && !ENT.usouToque && g.fase === 'jogo') rotulo(ctx, '←   ESPAÇO   →', N.W / 2, Math.round(P.y(1318)), '#fff7ec', { centro: true });
      if (g.tut) tutorial(ctx, P);
    };
    function tutorial(ctx, P) {
      ctx.globalAlpha = .86; ctx.r(0, 0, N.W, N.H, '#0c0820'); ctx.globalAlpha = 1;
      const pc = !ENT.usouToque, cx = Math.round(N.W / 2), lw = Math.min(N.W - 12, 200);
      let y = Math.max(8, Math.round(P.y(672) - 120));
      FONTE.txt(ctx, 'COMO JOGAR', cx, y, '#ffd25e', { centro: true, borda: C.ink }); y += 18;
      for (const l of FONTE.quebrar('O touro avisa o golpe: um botão aparece em cima dele com um anel fechando.', lw)) { FONTE.txt(ctx, l, cx, y, '#fff7ec', { centro: true }); y += 12; }
      y += 6; const s = 26, gap = 34;
      ['tr_bE', 'tr_bS', 'tr_bD'].forEach((n, i) => { const im = MIM(n); if (im) suave(ctx, () => ctx.drawImage(im, cx - s / 2 + (i - 1) * gap, y, s, s)); });
      y += s + 4;
      if (pc) { FONTE.txt(ctx, '←       ESPAÇO       →', cx, y, '#ffd25e', { centro: true }); y += 14; }
      y += 4;
      for (const l of FONTE.quebrar((pc ? 'Aperte a tecla' : 'Toque no botão') + ' igual quando o anel fechar. Acertou em cheio: PERFEITO! Errou 3 vezes: ela cai.', lw)) { FONTE.txt(ctx, l, cx, y, '#ffd2e2', { centro: true }); y += 12; }
      y += 10;
      if (Math.floor(performance.now() / 450) % 2 === 0) FONTE.txt(ctx, pc ? 'ESPAÇO PRA COMEÇAR' : 'TOQUE PRA COMEÇAR', cx, y, '#ffd25e', { centro: true, borda: C.ink });
    }
    return g;
  };

  // =====================================================================
  // CARTA FINAL e CRÉDITOS
  // =====================================================================
  function carta(cb) {
    const cena = { t: 0, scroll: 0, usaStick: false };
    const w = Math.min(N.W - 24, 200);
    const linhas = []; CONTEUDO.cartaFinal.forEach((p, i) => { FONTE.quebrar(p, w - 24).forEach(l => linhas.push(l)); linhas.push(''); });
    const foto = CONTEUDO.fotoCarta ? new Image() : null, pw = w - 44, ph = Math.round(pw * .82) + 22;
    if (foto) { foto.onerror = () => { cena.semFoto = true; }; foto.src = CONTEUDO.fotoCarta + '?v=' + Date.now(); }
    const topo = () => foto && !cena.semFoto ? ph + 14 : 0;
    cena.update = dt => { cena.t += dt; const maxS = Math.max(0, topo() + linhas.length * 11 + 60 - (N.H - 80)); if (ENT.toque.down) cena.scroll = clamp(cena.scroll + (cena.ly != null ? cena.ly - ENT.toque.y : 0), 0, maxS); cena.ly = ENT.toque.down ? ENT.toque.y : null; cena.scroll = clamp(cena.scroll + ENT.dy * 60 * dt, 0, maxS); if (cena.t > 2 && (ENT.acao() || (ENT.toque.solto && Math.abs(ENT.toque.y - ENT.toque.oy) < 4 && ENT.toque.y > N.H - 40))) { trocarCena(CENA_MUNDO); setTimeout(cb, 400); } };
    cena.draw = ctx => {
      ceu(ctx, '#f28c38', '#ffd8a0');
      for (let i = 0; i < 20; i++) { const k = (N.t * .1 + i * .05) % 1; ctx.drawImage(ICONE.coracao, (i * 47) % N.W, Math.round(N.H - k * (N.H + 20))); }
      const x = (N.W - w) >> 1, y = 30;
      const k = easeOut(cena.t / .8);
      ctx.save(); ctx.globalAlpha = k;
      ctx.r(x - 1, y - 1, w + 2, N.H - 70, C.ink); ctx.r(x, y, w, N.H - 72, '#fff7ec');
      for (let yy = y + 20; yy < y + N.H - 72; yy += 11) ctx.r(x + 6, yy + 8, w - 12, 1, '#f0d8d0');
      ctx.r(x + 14, y, 1, N.H - 72, '#f0b0b8');
      ctx.save(); ctx.beginPath(); ctx.rect(x, y + 4, w, N.H - 80); ctx.clip();
      if (topo()) {
        const fx = x + 22, fy = y + 14 - cena.scroll, iw = pw - 10, ih = ph - 22;
        ctx.r(fx + 2, fy + 2, pw, ph, 'rgba(58,31,42,.18)'); ctx.r(fx - 1, fy - 1, pw + 2, ph + 2, '#d8c0b0'); ctx.r(fx, fy, pw, ph, '#ffffff');
        ctx.r(fx + 5, fy + 5, iw, ih, '#e8dcd0');
        if (foto.complete && foto.naturalWidth) { const r = Math.max(iw / foto.naturalWidth, ih / foto.naturalHeight), dw = foto.naturalWidth * r, dh = foto.naturalHeight * r; ctx.save(); ctx.beginPath(); ctx.rect(fx + 5, fy + 5, iw, ih); ctx.clip(); ctx.drawImage(foto, fx + 5 + (iw - dw) / 2, fy + 5 + (ih - dh) / 2, dw, dh); ctx.restore(); }
        ctx.drawImage(ICONE.coracao, fx + (pw >> 1) - 4, fy + ph - 13);
        ctx.r(fx + (pw >> 1) - 10, fy - 4, 20, 7, 'rgba(255,214,150,.85)');
      }
      linhas.forEach((l, i) => FONTE.txt(ctx, l, x + 18, y + 12 + topo() + i * 11 - cena.scroll, i === 0 ? '#c4304a' : '#3a1f2a'));
      ctx.restore();
      ctx.drawImage(ICONE.coracaoG, x + w - 22, y + 6);
      ctx.restore();
      if (cena.t > 2) UI.botao(ctx, N.W / 2 - 40, N.H - 32, 80, '♥', '#ec3d5c');
    };
    trocarCena(cena, '#f28c38');
  }
  function creditos(cb) {
    const fotos = [...new Set(CONTEUDO.memorias.map(m => m.foto))];
    const imgs = fotos.map(f => { const i = new Image(); i.src = f; return i; });
    const cena = { t: 0, usaStick: false };
    cena.update = dt => { cena.t += dt; if (cena.t > 3 && (ENT.acao() || ENT.toque.justo)) { trocarCena(CENA_MUNDO); setTimeout(cb, 400); } };
    cena.draw = ctx => {
      ctx.r(0, 0, N.W, N.H, '#1a1838');
      for (let i = 0; i < 50; i++) ctx.p((i * 53) % N.W, (i * 37 + Math.floor(N.t * 5)) % N.H, i % 4 ? '#5a5098' : '#ffd25e');
      const k = (cena.t * .4) % imgs.length, i = Math.floor(k), im = imgs[i];
      const fw = Math.min(N.W - 40, 160), fh = Math.round(fw * 1.1), fx = (N.W - fw) >> 1, fy = 40;
      ctx.r(fx - 6, fy - 6, fw + 12, fh + 30, '#fff7ec'); ctx.r(fx - 6, fy + fh + 23, fw + 12, 1, '#c9b8a8');
      if (im.complete && im.naturalWidth) { const r = Math.max(fw / im.naturalWidth, fh / im.naturalHeight); const w = im.naturalWidth * r, h = im.naturalHeight * r; ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip(); ctx.drawImage(im, fx + (fw - w) / 2, fy + (fh - h) / 2, w, h); ctx.restore(); }
      FONTE.txt(ctx, CONTEUDO.ela + ' & ' + CONTEUDO.eu, N.W / 2, fy + fh + 8, '#8c2335', { centro: true });
      FONTE.txt(ctx, 'Feliz Natal, meu amor', N.W / 2, fy + fh + 44, '#ffd25e', { centro: true, borda: C.ink });
      FONTE.txt(ctx, 'feito à mão pelo ' + CONTEUDO.eu + ', pixel por pixel', N.W / 2, fy + fh + 58, '#b48ae0', { centro: true });
      if (cena.t > 3) FONTE.txt(ctx, 'toque pra continuar', N.W / 2, N.H - 20, '#8a84a0', { centro: true });
    };
    trocarCena(cena);
  }

  return { jogar, carta, creditos, J };
})();
