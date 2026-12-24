'use strict';
// Interface em pixel: caixa de diálogo com retrato, escolhas, cartão de lembrança, álbum, HUD e botões de toque.

const UI = (() => {
  const st = { fila: [], atual: null, chars: 0, cb: null, esc: null, cartao: null, album: null, banner: null, obj: '', tBlip: 0 };
  const NOMES = { J: ['João', '#3a5098'], L: ['Larissa', '#8c2335'] };
  const RET = {};
  function retrato(id) {
    if (RET[id]) return RET[id];
    const f = PERS.de(id); const src = f.baixo[0];
    return RET[id] = tela(32, 30, x => { x.drawImage(src, 1, 3, 30, 28, 1, 1, 30, 28); }, src._k);
  }

  // ---------- caixa / moldura em pixel ----------
  function caixa(ctx, x, y, w, h, fundo, borda) {
    fundo = fundo || '#fff7ec'; borda = borda || '#4c2235';
    ctx.r(x + 1, y, w - 2, h, C.ink); ctx.r(x, y + 1, w, h - 2, C.ink);
    ctx.r(x + 1, y + 1, w - 2, h - 2, borda);
    ctx.r(x + 2, y + 2, w - 4, h - 4, fundo);
    ctx.r(x + 2, y + h - 3, w - 4, 1, COR.esc(fundo, .12));
    ctx.p(x + 2, y + 2, borda); ctx.p(x + w - 3, y + 2, borda); ctx.p(x + 2, y + h - 3, borda); ctx.p(x + w - 3, y + h - 3, borda);
  }
  function botao(ctx, x, y, w, txt, cor, ap) {
    cor = cor || '#ec3d5c';
    ctx.r(x, y + 1, w, 13, C.ink); ctx.r(x + 1, y, w - 2, 15, C.ink);
    ctx.r(x + 1, y + 1 + (ap ? 1 : 0), w - 2, 12, cor); ctx.r(x + 1, y + 1 + (ap ? 1 : 0), w - 2, 2, COR.clara(cor, .35)); ctx.r(x + 1, y + 12, w - 2, 1, COR.esc(cor, .35));
    FONTE.txt(ctx, txt, x + w / 2, y + 4 + (ap ? 1 : 0), '#fff7ec', { centro: true, sombra: COR.esc(cor, .5) });
  }

  // ---------- diálogo ----------
  function parse(l, npc) {
    if (typeof l === 'object') return l;
    const m = /^([JL]):\s*(.*)$/.exec(l);
    if (m) return { nome: NOMES[m[1]][0], cor: NOMES[m[1]][1], ret: m[1] === 'J' ? 'joao' : 'larissa', t: m[2] };
    if (npc) return { nome: npc.nome, cor: '#5e2f1f', ret: npc.id, t: l };
    return { t: l };
  }
  function falas(lista, npc, cb) {
    if (!lista) { cb && cb(); return; }
    if (typeof lista === 'string') lista = [lista];
    st.fila = lista.map(l => parse(l, npc)); st.cb = cb || null; prox();
  }
  // flashback (como na v1): escurece, tudo fica sépia com vinheta, e aparece "Lembrança"
  function lembranca(on, cb) {
    if (TRANS.ocupado) { if (on) document.body.classList.add('flashback'); else document.body.classList.remove('flashback'); cb && cb(); return; }
    TRANS.ocupado = true; TRANS.cor = '#2a1a10'; TRANS.alvo = 1;
    TRANS.cb = () => { document.body.classList.toggle('flashback', on); if (on) banner('~ Lembrança ~', '', 2.2); TRANS.alvo = 0; TRANS.ocupado = false; setTimeout(() => cb && cb(), on ? 500 : 0); };
  }
  function prox() {
    st.atual = st.fila.shift() || null; st.chars = 0;
    if (st.atual && /^~ lembran/i.test(st.atual.t || '')) { st.atual = null; lembranca(true, prox); return; }
    if (!st.atual) { const cb = st.cb; st.cb = null; if (cb) cb(); }
  }
  function escolha(pergunta, opcoes, cb, npc) {
    const p = parse(pergunta, npc);
    st.esc = { p, opcoes, cb, sel: 0, t: 0 };
  }

  function update(dt) {
    if (st.cartao) { st.cartao.t += dt; if (ENT.acao() && st.cartao.t > .6) fecharCartao(); return; }
    if (st.album) { atualizarAlbum(dt); return; }
    if (st.esc) {
      const e = st.esc; e.t += dt;
      if (ENT.tecla('ArrowUp') || ENT.tecla('KeyW')) e.sel = (e.sel + e.opcoes.length - 1) % e.opcoes.length;
      if (ENT.tecla('ArrowDown') || ENT.tecla('KeyS')) e.sel = (e.sel + 1) % e.opcoes.length;
      if (ENT.toque.justo && e.t > .2) { for (let i = 0; i < e.opcoes.length; i++) { const r = e.rects && e.rects[i]; if (r && ENT.toque.x > r[0] && ENT.toque.x < r[0] + r[2] && ENT.toque.y > r[1] && ENT.toque.y < r[1] + r[3]) { escolher(i); return; } } }
      if (ENT.acao() && e.t > .2) escolher(e.sel);
      return;
    }
    if (st.atual) {
      const tot = st.atual.t.length;
      if (st.chars < tot) { const a = Math.floor(st.chars); st.chars = Math.min(tot, st.chars + dt * 42); if (Math.floor(st.chars) !== a) { st.tBlip -= 1; if (st.tBlip <= 0 && st.atual.t[a] !== ' ') { AUDIO.sfx('blip', st.atual.ret === 'joao' ? 0 : st.atual.ret === 'larissa' ? 1 : 2); st.tBlip = 2; } } }
      if (ENT.acao() || ENT.toque.justo) { if (st.chars < tot) st.chars = tot; else { AUDIO.sfx('ok'); prox(); } }
    }
    if (st.banner) { st.banner.t += dt; if (st.banner.t > st.banner.dur) st.banner = null; }
  }
  function escolher(i) { const e = st.esc; st.esc = null; AUDIO.sfx('ok'); e.cb(i); }

  // ---------- popups em HTML (como na v1: texto nítido, nome colorido, polaroid) ----------
  const $ = id => document.getElementById(id);
  const D = { ult: null, txt: -1, ret: null, esc: null };
  const COR_NOME = { 'João': '#3a7ae0', Larissa: '#e94b8a' };
  function retratoURL(id) {
    if (D['r_' + id] !== undefined) return D['r_' + id];
    const f = PERS.de(id), src = f.baixo[0], k = src._k || 1, c = document.createElement('canvas');
    c.width = 30 * k; c.height = 28 * k; const x = c.getContext('2d'); x.imageSmoothingEnabled = true;
    x.drawImage(src, 1, 3, 30, 28, 0, 0, 30 * k, 28 * k);
    return D['r_' + id] = c.toDataURL();
  }
  function drawDialogo() {
    if (st.esc) return;
    const el = $('dlg'), a = st.atual;
    if (!a) { if (D.ult) { el.classList.remove('on', 'pronto'); D.ult = null; } return; }
    if (D.ult !== a) {
      D.ult = a; D.txt = -1;
      const nome = $('dlgNome'); nome.textContent = a.nome || ''; nome.style.display = a.nome ? '' : 'none';
      nome.style.background = a.cor && !COR_NOME[a.nome] ? a.cor : (COR_NOME[a.nome] || '#8a5a34');
      let r = el.querySelector('.rosto');
      if (a.ret) { if (!r) { r = document.createElement('img'); r.className = 'rosto'; r.alt = ''; el.insertBefore(r, $('dlgTxt')); } r.src = retratoURL(a.ret); el.classList.add('ret'); }
      else { if (r) r.remove(); el.classList.remove('ret'); }
      el.querySelector('.seta').textContent = ENT.usouToque ? '▼' : 'Z ▼';
      el.classList.add('on');
    }
    const n = Math.floor(st.chars);
    if (n !== D.txt) { D.txt = n; $('dlgTxt').textContent = a.t.slice(0, n); el.classList.toggle('pronto', n >= a.t.length); }
  }
  function drawEscolha() {
    const e = st.esc, box = $('esc');
    if (!e) { if (D.esc) { box.classList.remove('on'); box.innerHTML = ''; D.esc = null; $('dlg').classList.remove('on'); D.ult = null; } return; }
    st.atual = null; e.rects = [];
    if (D.esc === e) return;
    D.esc = e;
    const el = $('dlg'); D.ult = e.p;
    const nome = $('dlgNome'); nome.textContent = e.p.nome || ''; nome.style.display = e.p.nome ? '' : 'none'; nome.style.background = COR_NOME[e.p.nome] || e.p.cor || '#8a5a34';
    const r = el.querySelector('.rosto'); if (r) r.remove(); el.classList.remove('ret');
    $('dlgTxt').textContent = e.p.t; el.classList.add('on', 'pronto');
    box.innerHTML = '';
    e.opcoes.forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; b.onclick = ev => { ev.stopPropagation(); if (st.esc === e && e.t > .2) { box.classList.remove('on'); box.innerHTML = ''; D.esc = null; el.classList.remove('on'); D.ult = null; escolher(i); } }; box.appendChild(b); });
    box.classList.add('on');
  }

  // ---------- cartão de lembrança ----------
  function abrirCartao(mem, idx, cb, rever) {
    st.cartao = { mem, idx, cb, t: 0 };
    AUDIO.sfx('memoria');
    const c = $('cartao');
    c.querySelector('.num').textContent = 'Lembrança ' + (idx + 1) + ' de ' + CONTEUDO.memorias.length;
    c.querySelector('img').src = mem.foto;
    c.querySelector('h3').textContent = mem.titulo;
    const d = c.querySelector('.data'); d.textContent = mem.data || ''; d.style.display = mem.data ? '' : 'none';
    c.querySelector('.recado').textContent = mem.recado;
    const b = c.querySelector('button'); b.textContent = rever ? 'Fechar' : 'Guardar no álbum ♥';
    c.onclick = ev => { ev.stopPropagation(); if (st.cartao && st.cartao.t > .6) fecharCartao(); };
    c.classList.add('on');
  }
  function fecharCartao() { const c = st.cartao; if (!c) return; st.cartao = null; $('cartao').classList.remove('on'); AUDIO.sfx('ok'); if (c.cb) setTimeout(c.cb, 250); }
  function drawCartao() { }

  // ---------- álbum ----------
  const thumbs = {};
  function thumb(src) {
    if (thumbs[src]) return thumbs[src];
    const im = new Image(); im.src = src; const o = { c: null };
    im.onload = () => { o.c = tela(40, 30, x => { const r = Math.max(40 / im.width, 30 / im.height); const w = im.width * r, h = im.height * r; x.drawImage(im, (40 - w) / 2, (30 - h) / 2, w, h); }, 4); };
    return thumbs[src] = o;
  }
  function abrirAlbum() { st.album = { t: 0, sel: -1 }; AUDIO.sfx('ok'); }
  function atualizarAlbum(dt) {
    const a = st.album; a.t += dt;
    if (a.t < .25) return;
    if (ENT.voltar() || ENT.btnJusto('M')) { st.album = null; AUDIO.sfx('ok'); return; }
    if (ENT.toque.justo) {
      const tx = ENT.toque.x, ty = ENT.toque.y;
      if (a.fechar && tx > a.fechar[0] && tx < a.fechar[0] + a.fechar[2] && ty > a.fechar[1] && ty < a.fechar[1] + a.fechar[3]) { st.album = null; AUDIO.sfx('ok'); return; }
      if (a.caixa && (tx < a.caixa[0] || tx > a.caixa[0] + a.caixa[2] || ty < a.caixa[1] || ty > a.caixa[1] + a.caixa[3])) { st.album = null; AUDIO.sfx('ok'); return; }
      (a.slots || []).forEach((r, i) => { if (tx > r[0] && tx < r[0] + r[2] && ty > r[1] && ty < r[1] + r[3] && HIST.tem(CONTEUDO.memorias[i].id)) { const al = st.album; st.album = null; abrirCartao(CONTEUDO.memorias[i], i, () => { st.album = al; al.t = .3; }, true); } });
    }
    if (ENT.acao()) { st.album = null; }
  }
  function drawAlbum(ctx) {
    const a = st.album; if (!a) return;
    const k = easeOut(a.t / .35);
    ctx.globalAlpha = .75 * k; ctx.r(0, 0, N.W, N.H, '#1a1030'); ctx.globalAlpha = 1;
    const w = Math.min(N.W - 12, 196), h = 80 + Math.ceil(CONTEUDO.memorias.length / 3) * 58, x = (N.W - w) >> 1, y = Math.round((N.H - h) / 2 + (1 - k) * 16);
    // capa de couro vermelho com página creme
    ctx.r(x - 2, y - 2, w + 4, h + 4, C.ink); ctx.r(x - 1, y - 1, w + 2, h + 2, '#8a2e34'); ctx.r(x + 3, y + 3, w - 6, h - 6, '#fff3e0');
    for (let i = x + 6; i < x + w - 6; i += 4) ctx.p(i, y + 5, '#e8c8b0');
    FONTE.txt(ctx, 'Nosso álbum', x + w / 2, y + 10, '#8a2e34', { centro: true, sombra: '#f0d0c0' });
    const n = CONTEUDO.memorias.length; const tem = CONTEUDO.memorias.filter(m => HIST.tem(m.id)).length;
    FONTE.txt(ctx, tem + ' de ' + n + ' lembranças', x + w / 2, y + 22, '#9c6a5a', { centro: true });
    a.slots = [];
    const nM = CONTEUDO.memorias.length, cw = Math.min(54, Math.floor((w - 22) / 3)), ch = 52, gx = x + (w - cw * 3 - 8) / 2;
    CONTEUDO.memorias.forEach((m, i) => {
      const resto = nM % 3, ult = resto && i >= nM - resto, cx = Math.round(gx + (i % 3) * (cw + 4) + (ult ? (3 - resto) * (cw + 4) / 2 : 0)), cy = y + 36 + Math.floor(i / 3) * (ch + 6);
      a.slots.push([cx, cy, cw, ch]);
      const ok = HIST.tem(m.id);
      const rot = ((i * 7) % 3) - 1;
      ctx.r(cx + 1, cy + 2, cw, ch, '#d8b8a0');
      ctx.r(cx, cy + rot, cw, ch, ok ? '#ffffff' : '#efe2d0'); ctx.r(cx, cy + rot + ch - 1, cw, 1, '#c9b0a0');
      const px = cx + ((cw - 40) >> 1);
      if (ok) { const th = thumb(m.foto); ctx.r(px, cy + 4 + rot, 40, 30, '#2a2030'); if (th.c) ctx.drawImage(th.c, px, cy + 4 + rot); let tt = m.titulo; if (FONTE.larg(tt) > cw - 4) { while (tt.length > 1 && FONTE.larg(tt + '…') > cw - 4) tt = tt.slice(0, -1); tt = tt.trimEnd() + '…'; } FONTE.txt(ctx, tt, cx + cw / 2, cy + 38 + rot, '#5e2f3a', { centro: true }); }
      else { ctx.r(px, cy + 4 + rot, 40, 30, '#e0d0c0'); FONTE.txt(ctx, '?', cx + cw / 2, cy + 15 + rot, '#b8a090', { centro: true }); FONTE.txt(ctx, '???', cx + cw / 2, cy + 38 + rot, '#c0a898', { centro: true }); }
      ctx.r(cx + cw / 2 - 5, cy - 2 + rot, 10, 4, '#f0d890');
    });
    const by = y + h - 24;
    FONTE.txt(ctx, 'Toque numa foto pra rever', x + w / 2, by - 12, '#b8907a', { centro: true });
    botao(ctx, x + 30, by, w - 60, 'Fechar', '#8a2e34');
    a.fechar = [x + 20, by - 6, w - 40, 27]; a.caixa = [x, y, w, h];
  }

  // ---------- banner ----------
  function banner(txt, sub, dur) { st.banner = { txt, sub, t: 0, dur: dur || 2.6 }; }
  function drawBanner(ctx) {
    const b = st.banner; if (!b) return;
    const k = b.t < .4 ? easeOut(b.t / .4) : b.t > b.dur - .4 ? easeOut((b.dur - b.t) / .4) : 1;
    const subs = b.sub ? FONTE.quebrar(b.sub, N.W - 34) : [];
    const w = Math.min(N.W - 8, Math.max(FONTE.larg(b.txt), ...subs.map(l => FONTE.larg(l))) + 24), h = 19 + subs.length * 11, x = (N.W - w) >> 1, y = Math.round(40 - (1 - k) * 12);
    ctx.globalAlpha = k; caixa(ctx, x, y, w, h, '#4c2235', '#ffd25e');
    FONTE.txt(ctx, b.txt, N.W / 2, y + 6, '#ffd25e', { centro: true });
    subs.forEach((l, i) => FONTE.txt(ctx, l, N.W / 2, y + 17 + i * 11, '#fff7ec', { centro: true }));
    ctx.globalAlpha = 1;
  }

  // ---------- HUD e botões ----------
  function botoesMundo() {
    const r = 15;
    const def = [
      { id: 'A', x: N.W - 34, y: N.H - 40, r },
      { id: 'C', x: N.W - 72, y: N.H - 26, r: 11 },
      { id: 'M', x: 26, y: 20, r: 12 },
      { id: 'S', x: N.W - 24, y: 20, r: 10 }
    ];
    for (const d of def) { let b = ENT.botoes.find(b => b.id === d.id); if (!b) { b = { id: d.id, apertado: false, justo: false }; ENT.botoes.push(b); } Object.assign(b, { x: d.x, y: d.y, r: d.r }); }
  }
  function btnRedondo(ctx, b, cor, desenho, vis) {
    if (!vis) { b.vis = false; return; } b.vis = true;
    const ap = b.apertado ? 1 : 0;
    ctx.globalAlpha = .9;
    ctx.el(b.x, b.y + 1, b.r, b.r, C.ink); ctx.el(b.x, b.y + ap, b.r - 1, b.r - 1, COR.esc(cor, .35)); ctx.el(b.x, b.y - 1 + ap, b.r - 2, b.r - 2, cor); ctx.el(b.x - 2, b.y - 3 + ap, b.r - 6, b.r - 7, COR.clara(cor, .25));
    ctx.globalAlpha = 1; desenho(b.x, b.y + ap);
  }
  function drawHUD(ctx) {
    botoesMundo();
    const ocupado = st.atual || st.esc || st.cartao || st.album || MUNDO.cutscene;
    const B = id => ENT.botoes.find(b => b.id === id);
    // álbum
    const bm = B('M');
    btnRedondo(ctx, bm, '#c4504a', (x, y) => ctx.drawImage(ICONE.album, x - 5, y - 5), !ocupado);
    if (!ocupado) { const n = CONTEUDO.memorias.filter(m => HIST.tem(m.id)).length; const s = n + '/' + CONTEUDO.memorias.length; ctx.r(40, 14, FONTE.larg(s) + 8, 12, C.ink); ctx.r(41, 15, FONTE.larg(s) + 6, 10, '#4c2235'); FONTE.txt(ctx, s, 44, 17, '#ffd25e'); }
    // som
    btnRedondo(ctx, B('S'), '#5a4a7a', (x, y) => ctx.drawImage(AUDIO.mudo ? ICONE.mudo : ICONE.som, x - 4, y - 4), !ocupado);
    if (B('S').justo) AUDIO.alternar();
    // objetivo
    if (!ocupado && st.obj) {
      const ls = FONTE.quebrar(st.obj, N.W - 24), w = Math.max(...ls.map(l => FONTE.larg(l))) + 10, x = (N.W - w) >> 1, h = 3 + ls.length * 10, y0 = 38;
      ctx.globalAlpha = .85; ctx.r(x, y0, w, h, '#1e1220'); ctx.globalAlpha = 1; ctx.r(x, y0 + h - 1, w, 1, '#ffd25e');
      ls.forEach((l, i) => FONTE.txt(ctx, l, N.W / 2, y0 + 3 + i * 10, '#fff7ec', { centro: true }));
    }
    // A e cafuné
    const ba = B('A');
    btnRedondo(ctx, ba, MUNDO.alvo ? '#ec3d5c' : '#8a6a7a', (x, y) => FONTE.txt(ctx, 'A', x, y - 4, '#fff7ec', { centro: true, sombra: '#5a1a2a' }), !ocupado);
    const bc = B('C');
    btnRedondo(ctx, bc, '#e8a33a', (x, y) => ctx.drawImage(ICONE.mao, x - 5, y - 5), !ocupado && MUNDO.pertoJoao && MUNDO.pertoJoao() && !MUNDO.M.semJoao);
    // stick
    if (ENT.stick && !ocupado) { const s = ENT.stick; ctx.globalAlpha = .35; ctx.el(s.ox, s.oy, 20, 20, '#fff7ec'); ctx.globalAlpha = .6; ctx.el(s.ox, s.oy, 18, 18, '#4c2235'); ctx.globalAlpha = .9; const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy), m = Math.min(d, 14); ctx.el(s.ox + (d ? dx / d * m : 0), s.oy + (d ? dy / d * m : 0), 8, 8, '#fff7ec'); ctx.globalAlpha = 1; }
    else if (!ocupado && !ENT.usouToque && N.t < 12) FONTE.txt(ctx, 'Setas: andar · Espaço: interagir', N.W / 2, N.H - 12, '#fff7ec', { centro: true, borda: C.ink });
    else if (!ocupado && ENT.usouToque === false && N.t < 6) { }
  }
  function draw(ctx) {
    drawBanner(ctx);
    drawEscolha(); drawDialogo();
    drawAlbum(ctx);
  }
  function ocupado() { return !!(st.atual || st.esc || st.cartao || st.album); }
  function objetivo(t) { st.obj = t || ''; }
  return { lembranca, falas, escolha, update, draw, drawHUD, ocupado, abrirCartao, abrirAlbum, banner, objetivo, caixa, botao, retrato, st };
})();
