'use strict';
// Mundo: mapa, colisão, câmera, Larissa + João seguindo, NPCs, bichos, luz e hora do dia.

const HORAS = {
  manha: { amb: null, luz: 0, nome: 'Manhã' },
  tarde: { amb: '#fff0dc', luz: 0, nome: 'Tarde' },
  pordosol: { amb: '#f0a8a0', luz: .5, nome: 'Pôr do sol', ceu: true },
  noite: { amb: '#4c4690', luz: 1, nome: 'Noite' },
  amanhecer: { amb: '#e8b8c8', luz: .3, nome: 'Amanhecer' }
};

const MUNDO = {
  M: null, cam: { x: 0, y: 0 }, ents: [], objs: [], solido: null, bichos: [], bloqueado: 0,
  hora: 'manha', alvo: null, overlay: null, usaStick: true,

  carregar(id, px, py, dir) {
    const def = MAPAS[id];
    const M = this.M = Object.assign({ id }, def);
    if (!def._chao) def._chao = CHAO.renderizar(def);
    M.chaoImg = def._chao;
    const H = M.chao.length, W = M.chao[0].length; M.W = W; M.H = H;
    this.solido = Array.from({ length: H }, (_, j) => Array.from({ length: W }, (_, i) => '#Pw~'.includes(M.chao[j][i]) ? 1 : 0));
    this.rects = []; this.portas = []; this.objs = []; this.furo = []; this._avisou = false;
    for (const o of (M.objs || [])) {
      const [nome, tx, ty, op] = o; const d = OBJ.fazer(nome, op);
      const inst = { nome, tx, ty, d, op: op || {}, fw: d.fw, fh: d.fh, cx: (tx + d.fw / 2) * T + ((op && op.ox) || 0), by: (ty + d.fh) * T };
      inst.id = inst.op.id || null;
      this.objs.push(inst);
      if (d.chao || inst.op.semColisao) continue;
      if (d.passagem) { this.rects.push([tx * T, ty * T, T, d.fh * T]); this.rects.push([(tx + d.fw - 1) * T, ty * T, T, d.fh * T]); continue; }
      if (d.parede) continue;
      const r = d.col ? [tx * T + d.col[0], ty * T + d.col[1], d.col[2], d.col[3]] : [tx * T + 1, ty * T + 4, d.fw * T - 2, d.fh * T - 4];
      r.obj = inst; this.rects.push(r);
      if (d.porta && inst.op.para) {
        const dx = inst.cx + d.porta.dx; const r = [dx - 10, (ty + d.fh) * T - 8, 20, 11];
        this.portas.push({ r, para: inst.op.para, x: inst.op.x, y: inst.op.y, dir: inst.op.dir || 'cima', obj: inst });
        // abre passagem na porta
        this.furo.push([dx - 9, (ty + d.fh) * T - 11, 18, 12]);
      }
    }
    // NPCs
    this.ents = [];
    for (const n of (M.npcs || [])) { if (n.se && !n.se()) continue; this.ents.push(novoNPC(n)); }
    // bichos
    this.bichos = [];
    for (const b of (M.bichos || [])) this.bichos.push(novoBicho(b));
    // jogadores
    const P = this.P = novoAtor(HIST.f.kitty === 'carregando' ? 'larissaKitty' : HIST.f.kuromi === 'carregando' ? 'larissaKuromi' : 'larissa', px * T + T / 2, py * T + T * .75, dir || 'baixo');
    P.jogador = true;
    const J = this.J = novoAtor('joao', P.x, P.y + 1, dir || 'baixo');
    J.trilha = [];
    for (let i = 0; i < 30; i++) J.trilha.push([P.x, P.y, P.dir]);
    J.oculto = true; J.livre = true;
    this.camSnap();
    if (M.aoEntrar) M.aoEntrar();
    HIST.aoEntrarMapa(id);
  },

  // ---------- colisão ----------
  bate(x, y, ator) {
    const bx = x - 6, by = y - 4, bw = 12, bh = 5;
    const M = this.M;
    if (bx < 0 || by < 0 || bx + bw > M.W * T || by + bh > M.H * T) return true;
    for (let j = Math.floor(by / T); j <= Math.floor((by + bh - 1) / T); j++) for (let i = Math.floor(bx / T); i <= Math.floor((bx + bw - 1) / T); i++) if (this.solido[j] && this.solido[j][i]) return true;
    for (const r of this.rects) if (!(r.obj && r.obj.op.se && !r.obj.op.se()) && bx < r[0] + r[2] && bx + bw > r[0] && by < r[1] + r[3] && by + bh > r[1]) {
      if (this.furo && this.furo.some(f => bx >= f[0] - 1 && bx + bw <= f[0] + f[2] + 1 && by < f[1] + f[3] && by + bh > f[1])) continue;
      return true;
    }
    for (const e of this.ents) if (e !== ator && !e.fantasma && Math.abs(e.x - x) < 13 && Math.abs(e.y - y) < 7) return true;
    return false;
  },

  // ---------- update ----------
  update(dt) {
    const P = this.P, J = this.J;
    const estavaOcupado = UI.ocupado();
    UI.update(dt);
    const livre = !UI.ocupado() && !this.bloqueado && !this.cutscene;
    // a tecla que fecha a última fala não pode reabrir a conversa (e quem aperta Z várias vezes ganha uma folguinha)
    if (estavaOcupado || !livre) this.folga = .35; else if (this.folga > 0) this.folga -= dt;
    if (livre) {
      let dx = ENT.dx, dy = ENT.dy;
      const vel = P.id === 'larissaKitty' ? 66 : 92;
      if (dx || dy) {
        P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'dir' : 'esq') : (dy > 0 ? 'baixo' : 'cima');
        const nx = P.x + dx * vel * dt, ny = P.y + dy * vel * dt;
        if (!this.bate(nx, P.y, P)) P.x = nx; else if (!dy) { // desliza nas quinas
          if (!this.bate(nx, P.y - 4, P)) P.y -= 45 * dt; else if (!this.bate(nx, P.y + 4, P)) P.y += 45 * dt;
        }
        if (!this.bate(P.x, ny, P)) P.y = ny; else if (!dx) {
          if (!this.bate(P.x - 4, ny, P)) P.x -= 45 * dt; else if (!this.bate(P.x + 4, ny, P)) P.x += 45 * dt;
        }
        P.andando = true;
      } else P.andando = false;
      // portas e saídas
      for (const p of this.portas) { const r = p.r; if (P.x > r[0] && P.x < r[0] + r[2] && P.y > r[1] && P.y < r[1] + r[3] + 2 && P.dir === 'cima') { this.irPara(p.para, p.x, p.y, p.dir === 'cima' ? 'cima' : p.dir); return; } }
      for (const s of (this.M.saidas || [])) {
        if (P.x > s.x * T && P.x < (s.x + s.w) * T && P.y > s.y * T && P.y < (s.y + s.h) * T) {
          if (s.se && !s.se()) { if (!this._avisou) { this._avisou = true; P.y -= (s.empurra || 0) * 12; P.x -= (s.empurraX || 0) * 12; s.nao && s.nao(); } }
          else { this.irPara(s.para, s.px, s.py, s.dir); return; }
        } else if (s.se) this._avisou = false;
      }
      for (const g of (this.M.gatilhos || [])) {
        const dentro = P.x > g.x * T && P.x < (g.x + g.w) * T && P.y > g.y * T && P.y < (g.y + g.h) * T;
        if (dentro && !g._dentro && (!g.se || g.se())) { g._dentro = true; g.fn(); } else if (!dentro) g._dentro = false;
      }
      // interação
      this.alvo = this.acharAlvo();
      if (ENT.acao() && !(this.folga > 0)) {
        if (this.alvo) this.interagir(this.alvo);
      }
      if (ENT.voltar() || ENT.btnJusto('M')) UI.abrirAlbum();
    } else { P.andando = false; if (!this.cutscene) this.alvo = null; }

    // animação do ator
    for (const a of [P, J, ...this.ents]) animarAtor(a, dt);
    // João segue a trilha
    if (!J.livre) {
      if (P.andando) { J.trilha.push([P.x, P.y, P.dir]); if (J.trilha.length > 13) { const [tx, ty, td] = J.trilha.shift(); J.andando = Math.hypot(tx - J.x, ty - J.y) > .2; J.x = tx; J.y = ty; J.dir = td; } }
      else { J.andando = false; if (Math.hypot(P.x - J.x, P.y - J.y) < 18 && !this.cutscene && J.idle > 1.2) J.dir = dirPara(J, P); }
    }
    if (J.cafune > 0) J.cafune -= dt;
    for (const e of this.ents) if (e.mover) e.mover(dt, e);
    for (const b of this.bichos) b.update(dt);
    if (this.cutscene && this.cutscene.update) this.cutscene.update(dt);
    PART.update(dt);
    this.camUpdate(dt);
    if (this.M.update) this.M.update(dt);
    HIST.update(dt);
  },

  pertoJoao() { const J = this.J; return !J.oculto && Math.hypot(J.x - this.P.x, J.y - this.P.y) < 32; },

  acharAlvo() {
    const P = this.P; const d = { baixo: [0, 1], cima: [0, -1], esq: [-1, 0], dir: [1, 0] }[P.dir];
    const fx = P.x + d[0] * 15, fy = P.y - 3 + d[1] * 15;
    let melhor = null, md = 22;
    const cands = [];
    for (const e of this.ents) if (e.falar || e.acao) cands.push({ x: e.x, y: e.y - 3, alvo: e, tipo: 'npc' });
    for (const b of this.bichos) if (b.acao) cands.push({ x: b.x, y: b.y, alvo: b, tipo: 'bicho' });
    for (const it of (this.M.itens || [])) if (!it.se || it.se()) cands.push({ x: it.x * T + 12, y: it.y * T + 15, alvo: it, tipo: 'item', r: it.r || (it.alto ? 34 : 0) });
    for (const o of this.objs) if ((o.op.acao || o.op.fala) && !(o.op.se && !o.op.se())) cands.push({ x: o.cx, y: o.by - 2, alvo: o, tipo: 'obj', r: o.op.r || (o.fw * T / 2 + 8) });
    // itens, pessoas e bichos têm prioridade sobre móveis (a caneca fica em cima da mesa)
    for (const c of cands) if (c.tipo !== 'obj') { const dd = Math.hypot(c.x - fx, c.y - fy) - (c.r ? c.r - 18 : 0); if (dd < 28 && dd < md + 6) { md = dd; melhor = c; } }
    if (melhor) return melhor;
    md = 22;
    for (const c of cands) { const dd = Math.hypot(c.x - fx, c.y - fy) - (c.r ? c.r - 18 : 0); if (dd < md) { md = dd; melhor = c; } }
    return melhor;
  },

  interagir(c) {
    const a = c.alvo;
    if (c.tipo === 'npc') {
      a.dir = dirPara(a, this.P); this.P.dir = dirPara(this.P, a);
      if (a.acao) a.acao(a); else UI.falas(typeof a.falar === 'function' ? a.falar(a) : a.falar, a);
    } else if (c.tipo === 'bicho') a.acao(a);
    else if (c.tipo === 'item') a.acao(a);
    if (HIST.f.kitty === 'carregando' && (c.tipo === 'item' || c.tipo === 'bicho' || (c.tipo === 'npc' && a.acao) || (c.tipo === 'obj' && a.op.acao))) { UI.falas(['L: Com a Kitty no colo não dá...', 'L: Primeiro deixar ela no meu quarto.']); return; }
    else if (c.tipo === 'obj') { if (a.op.acao) a.op.acao(a); else UI.falas(typeof a.op.fala === 'function' ? a.op.fala() : a.op.fala); }
  },

  irPara(mapa, x, y, dir) {
    if (this._indo) return; this._indo = true;
    AUDIO.sfx('porta');
    trocarCena({
      entrar: () => { this.carregar(mapa, x, y, dir); this._indo = false; HIST.salvar(); },
      update: dt => this.update(dt), draw: c => this.draw(c), usaStick: true
    });
  },

  // ---------- câmera ----------
  camAlvo() { const f = this.camFoco || this.P; return [f.x - N.W / 2, f.y - 20 - N.H / 2 + (this.camOff || 0)]; },
  camLim(x, y) {
    const M = this.M, mw = M.W * T, mh = M.H * T;
    x = mw <= N.W ? (mw - N.W) / 2 : clamp(x, 0, mw - N.W);
    y = mh <= N.H ? (mh - N.H) / 2 : clamp(y, 0, mh - N.H);
    return [x, y];
  },
  camSnap() { const [x, y] = this.camLim(...this.camAlvo()); this.cam.x = x; this.cam.y = y; },
  camUpdate(dt) { const [tx, ty] = this.camLim(...this.camAlvo()); const k = 1 - Math.pow(0.0015, dt); this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k; },

  // ---------- desenho ----------
  draw(ctx) {
    const M = this.M, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y), t = N.t;
    ctx.fillStyle = M.fundo || '#1a1838'; ctx.fillRect(0, 0, N.W, N.H);
    if (M.ceu) M.ceu(ctx, cx, cy, t);
    ctx.drawImage(M.chaoImg, -cx, -cy);
    // água animada
    if (M.temAgua) CHAO.agua(ctx, M, cx, cy, t);
    // objetos de chão / parede
    for (const o of this.objs) if (o.d.chao || o.d.parede) this.desenharObj(ctx, o, cx, cy, t);
    // sombras dos atores
    const lista = [];
    for (const o of this.objs) if (!o.d.chao && !o.d.parede) lista.push({ y: o.by - (o.op.zoff || 0), f: () => this.desenharObj(ctx, o, cx, cy, t) });
    const atores = [this.P, ...this.ents]; if (!this.J.oculto) atores.push(this.J);
    for (const a of atores) { if (a.oculto) continue; OBJ.sombra(ctx, Math.round(a.x - cx), Math.round(a.y - cy), 8, 3); lista.push({ y: a.y, f: () => desenharAtor(ctx, a, cx, cy) }); }
    for (const b of this.bichos) lista.push({ y: b.y, f: () => b.draw(ctx, cx, cy, t) });
    for (const it of (M.itens || [])) if (!it.se || it.se()) lista.push({ y: it.y * T + 18 + (it.alto ? 30 : 0), f: () => { const im = it._img || (it._img = OBJ.fazer('item', { id: it.icone || it.id }).img); const b = Math.round(Math.sin(t * 3 + it.x) * 1.5); const X = Math.round(it.x * T + 12 - im.width / 2 - cx), Y = Math.round(it.y * T + 18 - im.height - (it.alto || 0) - cy + b); if (!it.alto) OBJ.sombra(ctx, X + im.width / 2, it.y * T + 18 - cy, 6, 2); ctx.drawImage(im, X, Y); if ((t * 1.3 + it.x) % 1.6 < .5) ctx.drawImage(ICONE.brilho, X + im.width - 3, Y - 2); } });
    if (M.extras) for (const e of M.extras) lista.push({ y: e.y, f: () => e.draw(ctx, cx, cy, t) });
    lista.sort((a, b) => a.y - b.y);
    for (const l of lista) l.f();
    // varais de luz e bandeirinhas
    (M.varais || []).forEach((v, i) => OBJ.varal(ctx, v[0] - cx, v[1] - cy, v[2] - cx, v[3] - cy, t, i));
    (M.bandeiras || []).forEach((v, i) => OBJ.bandeirinhas(ctx, v[0] - cx, v[1] - cy, v[2] - cx, v[3] - cy, i));
    PART.draw(ctx, cx, cy);
    this.luz(ctx, cx, cy, t);
    if (M.depois) M.depois(ctx, cx, cy, t);
    this.ambiente(ctx, t);
    if (!this.cutscene && !UI.ocupado()) for (const s of (M.saidas || [])) if (s.seta) this.setaSaida(ctx, s, cx, cy, t);
    // indicador de interação
    if (this.alvo && !UI.ocupado() && !this.cutscene) {
      const a = this.alvo, bob = Math.round(Math.sin(t * 5));
      const ix = Math.round(a.x - cx), iy = Math.round(a.y - cy - (a.tipo === 'npc' ? 52 : a.tipo === 'obj' ? Math.min(60, (a.alvo.d.img.height || 20) - 4) : 26) + bob);
      ctx.drawImage(ICONE.setaB, ix - 3, iy);
    }
    if (this.cutscene && this.cutscene.draw) this.cutscene.draw(ctx, cx, cy, t);
    UI.drawHUD(ctx);
    UI.draw(ctx);
  },

  desenharObj(ctx, o, cx, cy, t) {
    if (o.op.se && !o.op.se()) return;
    if (o.op.quadro) { const r = o.op.quadro(), q = r && r[1], im = r && ASSETS.img[r[0]]; if (r && im) { ctx.drawImage(im, (q % 4) * 75, ((q / 4) | 0) * 75, 75, 75, Math.round(o.cx - 26 - cx), Math.round(o.by - 66 - cy), 75, 75); return; } }
    const img = OBJ.quadro(o.d, t + o.tx * .37); const x = Math.round(o.cx - img.width / 2 - cx), y = Math.round(o.by - img.height - cy + (o.op.dy || 0));
    if (x > N.W + 10 || x + img.width < -10 || y > N.H + 10 || y + img.height < -10) return;
    if (!o.d.chao && !o.d.parede && !o.op.semSombra) OBJ.sombra(ctx, Math.round(o.cx - cx), Math.round(o.by - cy - 3), Math.round(Math.min(img.width, o.fw * T) * .45), 4);
    ctx.drawImage(img, x, y);
    if (o.op.brilho && (!o.op.brilhoSe || o.op.brilhoSe())) { const k = (t * 1.5 + o.tx) % 2; if (k < .6) { const bx = x + img.width / 2 + Math.round(Math.sin(t * 2 + o.tx) * img.width / 3), by = y + 4 + ((o.tx * 7) % Math.max(1, img.height - 8)); ctx.drawImage(ICONE.brilho, bx - 2, by - 2); } }
  },

  aguaAnim(ctx, cx, cy, t) {
    const M = this.M; const x0 = Math.max(0, Math.floor(cx / T)), y0 = Math.max(0, Math.floor(cy / T)), x1 = Math.min(M.W, x0 + Math.ceil(N.W / T) + 2), y1 = Math.min(M.H, y0 + Math.ceil(N.H / T) + 2);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) if (M.chao[j][i] === 'w') {
      const X = i * T - cx, Y = j * T - cy;
      for (let k = 0; k < 3; k++) { const ph = (t * .6 + CHAO.h(i, j, k)) % 1; const px = X + 2 + ((CHAO.h(i, j, k + 5) * 11) | 0), py = Y + 3 + ((CHAO.h(i, j, k + 9) * 10) | 0); if (ph < .5) { ctx.r(px, py, 3, 1, '#8fe3ef'); if (ph < .25) ctx.p(px + 1, py - 1, '#c8f4ff'); } }
    }
  },

  setaSaida(ctx, s, cx, cy, t) {
    const D = { esq: [-1, 0], dir: [1, 0], cima: [0, -1], baixo: [0, 1] }[s.dir] || [0, 1];
    const ex = (s.x + s.w / 2) * T - cx, ey = (s.y + s.h / 2) * T - cy, m = 14;
    const dentro = ex > m && ex < N.W - m && ey > 40 && ey < N.H - 50;
    const pulso = Math.round((Math.sin(t * 5) + 1) * 2);
    const chevron = (x, y, d, cor) => {
      for (let k = 0; k < 5; k++) {
        const a = 4 - k;
        if (d[0]) { const xx = x + d[0] * (k - 2); ctx.r(xx - 1, y - a - 1, 3, 3, cor); ctx.r(xx - 1, y + a - 1, 3, 3, cor); }
        else { const yy = y + d[1] * (k - 2); ctx.r(x - a - 1, yy - 1, 3, 3, cor); ctx.r(x + a - 1, yy - 1, 3, 3, cor); }
      }
    };
    const desenha = (x, y, rot) => {
      x = Math.round(x); y = Math.round(y);
      const lw = FONTE.larg(rot) + 6, lx = clamp(Math.round(x - lw / 2), 3, N.W - lw - 3), ly = y - 22;
      ctx.r(lx - 1, ly - 1, lw + 2, 11, C.ink); ctx.r(lx, ly, lw, 9, '#ffd84a'); FONTE.txt(ctx, rot, lx + 3, ly + 1, C.ink);
      for (let i = 0; i < 2; i++) { const o = (i * 7 + pulso) * 1; const px = x + D[0] * o, py = y + D[1] * o; chevron(px + 1, py + 1, D, C.ink); chevron(px, py, D, i ? '#ffd84a' : '#fff4c0'); }
    };
    if (dentro) desenha(ex - D[0] * 18, ey - D[1] * 18, s.rotulo || 'SAÍDA');
    else desenha(clamp(ex, m + 16, N.W - m - 16), clamp(ey, 66, N.H - 70), s.rotulo || 'SAÍDA');
  },
  // luz: escurece com a cor da hora e abre buracos em faixas ao redor das luzes
  luz(ctx, cx, cy, t) {
    const H = HORAS[this.M.horaFixa || this.hora]; if (!H.amb) return;
    if (!this.overlay || this.overlay.width !== N.W || this.overlay.height !== N.H) this.overlay = tela(N.W, N.H);
    const o = this.overlay, x = o.getContext('2d');
    x.globalCompositeOperation = 'source-over'; x.fillStyle = H.amb; x.fillRect(0, 0, N.W, N.H);
    const forca = this.M.interior ? H.luz * .6 : H.luz;
    if (forca > 0) {
      x.globalCompositeOperation = 'source-over';
      const luzes = [];
      for (const ob of this.objs) for (const l of (ob.d.luzes || [])) luzes.push([ob.cx + l.x, ob.by + l.y, l.r * (l.pulsa ? 1 + Math.sin(t * 9) * .06 : 1), l.cor]);
      for (const l of (this.M.luzes || [])) luzes.push(l);
      if (this.M.interior || this.hora === 'noite') luzes.push([this.P.x, this.P.y - 18, 34, '#fff0dc']);
      for (const [lx, ly, r, cor] of luzes) {
        const X = lx - cx, Y = ly - cy; if (X < -r || X > N.W + r || Y < -r || Y > N.H + r) continue;
        const quente = COR.mix(cor || '#ffe6c0', '#ffb070', .35);
        for (const [k, a] of [[1, .22], [.72, .3], [.45, .4]]) { x.globalAlpha = a * forca; x.el(Math.round(X), Math.round(Y), Math.round(r * k), Math.round(r * k * .8), quente); }
      }
      x.globalAlpha = 1;
    }
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(o, 0, 0); ctx.restore();
    // brilho quente aditivo nas luzes à noite
    if (forca > .4) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const ob of this.objs) for (const l of (ob.d.luzes || [])) { const X = ob.cx + l.x - cx, Y = ob.by + l.y - cy; if (X < -40 || X > N.W + 40 || Y < -40 || Y > N.H + 40) continue; ctx.globalAlpha = .08 * forca; ctx.el(Math.round(X), Math.round(Y), Math.round(l.r * .5), Math.round(l.r * .4), l.cor); }
      ctx.restore();
    }
  },

  // partículas de ambiente: vagalumes à noite, folhas de dia
  ambiente(ctx, t) {
    const H = this.M.horaFixa || this.hora;
    if (this.M.interior) return;
    if (H === 'noite' || H === 'pordosol') {
      for (let i = 0; i < 14; i++) { const px = ((i * 53.7 + Math.sin(t * .3 + i) * 30) % N.W + N.W) % N.W, py = ((i * 97.3 + Math.cos(t * .25 + i * 2) * 25) % N.H + N.H) % N.H; if (Math.sin(t * 2 + i * 1.7) > .2) { ctx.p(px, py, '#fff2a0'); if (Math.sin(t * 2 + i * 1.7) > .8) { ctx.p(px + 1, py, '#c8e060'); } } }
    } else {
      for (let i = 0; i < 5; i++) { const k = (t * .08 + i * .21) % 1; const px = (i * 61 + k * 90 + Math.sin(t + i) * 8) % N.W, py = k * N.H; ctx.p(px, py, i % 2 ? '#e0443e' : '#f28c38'); ctx.p(px + 1, py + 1, i % 2 ? '#a82d36' : '#c25e24'); }
    }
  }
};

// ---------- Atores ----------
function novoAtor(id, x, y, dir) { return { id, x, y, dir, q: 0, tq: 0, andando: false, idle: 0, pisca: 2 + Math.random() * 3, folha: PERS.de(id) }; }
function animarAtor(a, dt) {
  if (a.andando) { a.tq += dt; a.idle = 0; } else { a.tq = 0; a.idle += dt; }
  a.pisca -= dt; if (a.pisca < -0.13) a.pisca = 2 + Math.random() * 3;
}
function quadroAtor(a) {
  if (a.andando) return Math.floor(a.tq * 7) % 4;
  return 0;
}
function desenharAtor(ctx, a, cx, cy) {
  const f = (a.id === 'joao' && a.cafune > 0) ? PERS.de('joaoBag') : a.folha;
  const img = f[a.dir][quadroAtor(a)];
  const bob = a.andando && (Math.floor(a.tq * 7) % 2) ? -1 : 0;
  const pulo = a.pulo ? Math.round(Math.sin(Math.min(1, a.pulo) * Math.PI) * 6) : 0;
  ctx.drawImage(img, Math.round(a.x - img.width / 2 - cx), Math.round(a.y - img.height + 1 - cy + bob - pulo));
  if (a.emote) {
    a.emote.t += N.dt; const e = a.emote; const k = Math.min(1, e.t * 6);
    const ic = ICONE[e.ic]; if (ic) ctx.drawImage(ic, Math.round(a.x - ic.width / 2 - cx), Math.round(a.y - 56 - cy - k * 3));
    if (e.t > (e.dur || 1.4)) a.emote = null;
  }
}
function dirPara(a, b) { const dx = b.x - a.x, dy = b.y - a.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'dir' : 'esq') : (dy > 0 ? 'baixo' : 'cima'); }
function emote(a, ic, dur) { a.emote = { ic, t: 0, dur }; }

function novoNPC(n) {
  const e = novoAtor(n.id, n.x * T + T / 2, n.y * T + T * .75, n.dir || 'baixo');
  Object.assign(e, { nome: n.nome, falar: n.falar, acao: n.acao, mover: n.mover, ref: n });
  if (n.passeia) {
    const ox = e.x, oy = e.y; let alvo = null, espera = 1 + Math.random() * 2;
    e.mover = (dt, e) => {
      if (UI.ocupado() && MUNDO.alvo && MUNDO.alvo.alvo === e) { e.andando = false; return; }
      if (!alvo) { espera -= dt; e.andando = false; if (espera < 0) { alvo = [ox + (Math.random() - .5) * n.passeia * 2 * T, oy + (Math.random() - .5) * n.passeia * T]; } return; }
      const dx = alvo[0] - e.x, dy = alvo[1] - e.y, d = Math.hypot(dx, dy);
      if (d < 1) { alvo = null; espera = 1.5 + Math.random() * 3; return; }
      const v = 32 * dt, nx = e.x + dx / d * v, ny = e.y + dy / d * v;
      if (MUNDO.bate(nx, ny, e) || Math.hypot(nx - MUNDO.P.x, ny - MUNDO.P.y) < 16) { alvo = null; espera = 1; return; }
      e.x = nx; e.y = ny; e.andando = true; e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'dir' : 'esq') : (dy > 0 ? 'baixo' : 'cima');
    };
  }
  return e;
}

// ---------- Bichos: gatos e pombas ----------
const BICHO_ART = (() => {
  const gato = (cor, cor2) => {
    const pal = { c: cor, C: cor2, e: '#2a1812', r: '#f07aa0', w: '#fff7ec' };
    const senta = grade(['c...c..', 'cc.cc..', 'ccccc..', 'cecec..', 'ccrcc..', '.ccc...', '.cccc.c', '.cCcc.c', 'ccccccc', '.c.c...'], pal);
    const senta2 = grade(['c...c..', 'cc.cc..', 'ccccc..', 'cecec..', 'ccrcc..', '.ccc..c', '.cccc.c', '.cCccc.', 'ccccc..', '.c.c...'], pal);
    const anda = [grade(['.........c.c', '.........ccc', 'c........cec', 'c.ccccccccrc', '.cccCccccc..', '.cccccccc...', '.c.c..c.c...'], pal), grade(['.........c.c', '.........ccc', '.c.......cec', '.cccccccccrc', '.cccCccccc..', '.cccccccc...', 'c...cc...c..'], pal)];
    const dorme = grade(['.cccccc.', 'cccCcccc', 'ccccccec', '.cccccc.'], pal);
    return { senta, senta2, anda, andaE: anda.map(flipH), dorme };
  };
  const pomba = (() => {
    const pal = { g: '#9a96ac', G: '#76708a', v: '#7a5ab0', w: '#c8c4d4', e: '#1e1220', b: '#e8a33a', p: '#e07a6a' };
    const pe = [grade(['..gg..', '.gegb.', '.vgg..', 'gGGGg.', 'gGGGGg', '.gggg.', '..pp..'], pal), grade(['......', '..gg..', '.gegb.', 'gvGGg.', 'gGGGGg', '.gggg.', '..pp..'], pal)];
    const voa = [grade(['w.....w', 'ww.g.ww', '.wgegw.', '..GGG..', '...p...'], pal), grade(['.......', '..geg..', 'wwGGGww', 'w.....w', '...p...'], pal)];
    return { pe, peE: pe.map(flipH), voa };
  })();
  return { gato, pomba };
})();

function novoBicho(b) {
  if (b.tipo === 'gato') {
    const art = BICHO_ART.gato(b.cor || '#f28c38', b.cor2 || '#c25e24');
    const o = { tipo: 'gato', x: b.x * T + 12, y: b.y * T + 18, ox: b.x * T + 12, oy: b.y * T + 18, estado: b.dorme ? 'dorme' : 'senta', t: 0, alvo: null, dirE: false, id: b.id, nome: b.nome };
    o.update = dt => {
      o.t += dt;
      if (o.estado === 'anda') { const dx = o.alvo[0] - o.x, dy = o.alvo[1] - o.y, d = Math.hypot(dx, dy); if (d < 1) { o.estado = 'senta'; o.t = 0; } else { const nx = o.x + dx / d * 18 * dt, ny = o.y + dy / d * 18 * dt; if (MUNDO.bate(nx, ny, o)) { o.estado = 'senta'; o.t = 0; } else { o.x = nx; o.y = ny; o.dirE = dx < 0; } } }
      else if (o.estado === 'senta' && o.t > 4 + Math.random() * 30 * dt * 60) { if (Math.random() < .4) { o.estado = 'anda'; o.alvo = [o.ox + (Math.random() - .5) * 40, o.oy + (Math.random() - .5) * 20]; } o.t = 0; }
    };
    o.draw = (ctx, cx, cy, t) => {
      const X = Math.round(o.x - cx), Y = Math.round(o.y - cy);
      OBJ.sombra(ctx, X, Y, 6, 2);
      let im;
      if (o.estado === 'dorme') { im = art.dorme; ctx.drawImage(im, X - (im.width >> 1), Y - im.height + 2); if ((t % 2) < 1.6) ctx.drawImage(ICONE.zz, X + 2, Y - 14 - Math.round((t % 2) * 2)); return; }
      if (o.estado === 'anda') { im = (o.dirE ? art.andaE : art.anda)[Math.floor(t * 6) % 2]; ctx.drawImage(im, X - (im.width >> 1), Y - im.height + 2); }
      else { im = Math.floor(t * 1.2) % 3 === 0 ? art.senta2 : art.senta; ctx.drawImage(im, X - (im.width >> 1), Y - im.height + 2); }
      if (o.carinho > 0) { o.carinho -= N.dt; }
    };
    o.acao = () => { HIST.carinhoGato(o); };
    return o;
  }
  if (b.tipo === 'pomba') {
    const A = BICHO_ART.pomba;
    const o = { tipo: 'pomba', x: b.x * T + 12 + Math.random() * 10, y: b.y * T + 15 + Math.random() * 8, voando: 0, t: Math.random() * 3, dirE: Math.random() < .5, vx: 0, vy: 0, hx: 0 };
    o.ox = o.x; o.oy = o.y;
    o.update = dt => {
      o.t += dt;
      const P = MUNDO.P;
      if (!o.voando && Math.hypot(P.x - o.x, P.y - o.y) < 18 && P.andando) { o.voando = 1; o.vx = (o.x - P.x) > 0 ? 50 : -50; o.vy = -40; o.dirE = o.vx < 0; AUDIO.sfx('asa'); }
      if (o.voando) { o.x += o.vx * dt; o.y += o.vy * dt; o.hx += dt; if (o.hx > 2.5) { o.voando = 0; o.hx = 0; o.x = o.ox; o.y = o.oy; o.chega = 1; } }
      else if (o.chega > 0) o.chega -= dt * 1.5;
      else if (Math.random() < dt * .4) { o.dirE = !o.dirE; }
    };
    o.draw = (ctx, cx, cy, t) => {
      const X = Math.round(o.x - cx), Y = Math.round(o.y - cy);
      if (o.voando) { const L = o.vx < 0 && A.voaE ? A.voaE : A.voa; const im = L[Math.floor(t * 12) % L.length]; ctx.drawImage(im, X - (im.width >> 1), Y - im.height); return; }
      if (o.chega > 0) { const k = o.chega; const L = A.voaE || A.voa; const im = L[Math.floor(t * 12) % L.length]; ctx.drawImage(im, X - (im.width >> 1) + Math.round(k * 30), Y - im.height - Math.round(k * 30)); return; }
      OBJ.sombra(ctx, X, Y, 3, 1);
      const bica = Math.floor(o.t * 2.5 + o.ox) % 5 === 0 ? 1 : 0;
      { const im = (o.dirE ? A.peE : A.pe)[bica]; ctx.drawImage(im, X - (im.width >> 1), Y - im.height + 1); }
    };
    return o;
  }
}
