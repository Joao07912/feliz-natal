'use strict';
// Mapas: chão montado por retângulos + objetos, NPCs, itens, saídas e gatilhos.

const MAPAS = (() => {
  function base(W, H, ch) { return Array.from({ length: H }, () => Array(W).fill(ch)); }
  function ret(g, ch, x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = ch; }
  const fim = g => g.map(r => r.join(''));
  const P = (tx, ty) => [tx * T + T / 2, ty * T + T / 2];

  // ================= TRÂNSITO (carros do minigame da rua andando nas ruas da vila) =================
  function transito(faixas) {
    const LARG = { vt: 56, car_verm: 50, car_azul: 51, car_amar: 48, kombi: 58, moto: 34 }, TIPOS = ['vt', 'car_verm', 'car_azul', 'car_amar', 'kombi', 'moto', 'vt'];
    const lista = [], prox = faixas.map(() => Math.random() * 3);
    function novo(f, x) {
      const tipo = TIPOS[Math.floor(Math.random() * TIPOS.length)], w = LARG[tipo], F = faixas[f];
      const c = { f, tipo, w, d: F.d, v: F.v, vel: F.v, x: x != null ? x : (F.d > 0 ? -w : F.x1 + w), y: F.y, ph: Math.random() * 4,
        draw(ctx, cx, cy, t) {
          const n = c.tipo === 'vt' ? 'vt' + (Math.floor(t * 8 + c.ph) % 4) : c.tipo === 'moto' ? 'moto' + (Math.floor(t * 6 + c.ph) % 2) : c.tipo;
          const im = ASSETS.mini[n], m = ASSETS.json.mini[n]; if (!im) return;
          const h = c.w * m[1] / m[0], X = c.x - c.w / 2 - cx, Y = c.y - h - cy;
          if (X > N.W + 10 || X + c.w < -10 || Y > N.H + 10 || Y + h < -10) return;
          OBJ.sombra(ctx, Math.round(c.x - cx), Math.round(c.y - cy - 1), Math.round(c.w * .45), 3);
          const a = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
          ctx.save(); ctx.translate(Math.round(X + c.w / 2), Math.round(Y)); if (c.d < 0) ctx.scale(-1, 1); ctx.drawImage(im, -c.w / 2, 0, c.w, h); ctx.restore();
          ctx.imageSmoothingEnabled = a;
        } };
      lista.push(c); return c;
    }
    faixas.forEach((F, f) => { let x = Math.random() * 120; while (x < F.x1) { novo(f, x); x += 150 + Math.random() * 220; } });
    function update(dt) {
      const P = MUNDO.P;
      faixas.forEach((F, f) => { prox[f] -= dt; if (prox[f] <= 0) { novo(f); prox[f] = 2.6 + Math.random() * 3.5; } });
      for (const c of lista) {
        let alvo = c.v;
        // freia pra Larissa (e buzina uma vez)
        const frente = (P.x - c.x) * c.d;
        if (P && Math.abs(P.y - c.y) < 15 && frente > 0 && frente < c.w / 2 + 26) { alvo = 0; if (!c.buzinou) { c.buzinou = true; AUDIO.sfx('tic'); emote(P, 'exclama', .8); } } else if (frente < 0) c.buzinou = false;
        c.vel += (alvo - c.vel) * Math.min(1, dt * (alvo ? 1.5 : 8)); c.x += c.d * c.vel * dt;
      }
      // ninguém atravessa o carro da frente
      faixas.forEach((F, f) => {
        const fila = lista.filter(c => c.f === f).sort((a, b) => (b.x - a.x) * F.d);
        for (let i = 1; i < fila.length; i++) { const a = fila[i - 1], c = fila[i], min = (a.w + c.w) / 2 + 8; if ((a.x - c.x) * c.d < min) { c.x = a.x - c.d * min; c.vel = Math.min(c.vel, a.vel); } }
      });
      for (let i = lista.length - 1; i >= 0; i--) { const c = lista[i], F = faixas[c.f]; if (c.x < -90 || c.x > F.x1 + 90) lista.splice(i, 1); }
    }
    return { lista, update };
  }

  // ================= VILA =================
  const vila = (() => {
    const g = base(32, 55, 'g');
    ret(g, 'j', 2, 0, 3, 10);
    ret(g, 'c', 0, 10, 32, 1); ret(g, 'r', 0, 11, 32, 2); ret(g, 'c', 0, 13, 32, 1);
    ret(g, 'c', 21, 13, 1, 37); ret(g, 'r', 22, 11, 2, 41); ret(g, 'c', 24, 13, 1, 37);
    ret(g, 'c', 1, 14, 20, 23);
    ret(g, 'g', 2, 15, 5, 4); ret(g, 'g', 15, 15, 5, 4); ret(g, 'g', 2, 31, 5, 4); ret(g, 'g', 15, 31, 5, 4);
    ret(g, 'f', 3, 16, 3, 2); ret(g, 'f', 16, 16, 3, 2); ret(g, 'f', 3, 32, 3, 2); ret(g, 'f', 16, 32, 3, 2);
    ret(g, 'c', 0, 37, 32, 1); ret(g, 'r', 0, 38, 32, 2); ret(g, 'c', 0, 40, 32, 1);
    ret(g, 'c', 25, 20, 7, 1); ret(g, 'c', 25, 33, 7, 1);
    ret(g, 'c', 0, 49, 32, 1); ret(g, 'r', 0, 50, 32, 2); ret(g, 'c', 0, 52, 32, 1);
    ret(g, 'r', 22, 37, 2, 4); ret(g, 'r', 22, 49, 2, 1);
    ret(g, 'z', 9, 11, 2, 2); ret(g, 'z', 9, 38, 2, 2); ret(g, 'z', 22, 27, 2, 2); ret(g, 'z', 5, 50, 2, 2);
    ret(g, 'f', 0, 45, 3, 3); ret(g, 'f', 10, 45, 2, 3);
    ret(g, 'j', 6, 48, 1, 1);
    const objs = [
      ['portal', 1, 6, { txt: 'PARQUE', fw: 5, cor: '#7b4ab8' }],
      ['loja', 7, 7, { para: 'loja', x: 7, y: 10 }],
      ['padaria', 15, 7, { fala: () => HIST.falaPadaria() }],
      ['servico', 25, 7, { fala: ['A porta tá trancada.', 'Hoje é véspera de Natal, ninguém trabalha... só o porteiro dormindo lá dentro.'] }],
      ['arvore', 0, 3, { seed: 1 }], ['arvore', 13, 2, { seed: 2 }], ['flamboyant', 18, 3, { seed: 3 }], ['palmeira', 21, 5, { seed: 4 }], ['palmeira', 24, 3, { seed: 5 }], ['arvore', 29, 2, { seed: 6 }], ['arbusto', 5, 8, { seed: 1 }], ['arbusto', 14, 9, { seed: 2, flor: '#f07aa0' }], ['arbusto', 21, 9, { seed: 3 }],
      ['posteLaco', 6, 10], ['posteLaco', 21, 10], ['posteLaco', 31, 10],
      ['banca', 12, 13],
      // praça
      ['fonte', 10, 16, { ox: -8 }], ['coreto', 8, 23], ['arvoreNatal', 10, 32, { ox: -8, id: 'arvoreGrande', acao: () => HIST.arvoreGrande() }],
      ['palmeira', 2, 15, { seed: 7 }], ['palmeira', 6, 17, { seed: 8 }], ['palmeira', 15, 15, { seed: 9 }], ['palmeira', 19, 17, { seed: 10 }],
      ['palmeira', 2, 33, { seed: 11 }], ['palmeira', 19, 33, { seed: 12 }],
      ['flamboyant', 1, 21, { seed: 13 }], ['flamboyant', 18, 21, { seed: 14 }],
      ['banco', 4, 22], ['banco', 15, 22],
      ['banco', 4, 28, { id: 'bancoEncontro', acao: () => HIST.bancoEncontro(), brilho: true, brilhoSe: () => !HIST.tem('praca') }],
      ['banco', 15, 28],
      ['posteNatal', 1, 14], ['posteNatal', 20, 14], ['posteNatal', 1, 36], ['posteNatal', 20, 36], ['posteNatal', 7, 26], ['posteNatal', 14, 26],
      ['orelhao', 20, 19, { fala: ['Um orelhão!', 'Ainda funciona? ...Deu sinal. Melhor não ligar pra ninguém, vai que atende.'] }],
      ['pipoca', 7, 31, { fala: () => HIST.falaPipoca() }],
      ['lixeira', 7, 19], ['lixeira', 14, 19], ['hidrante', 20, 30],
      ['vaso', 8, 14, { flor: '#e0443e' }], ['vaso', 13, 14, { flor: '#ffd25e' }],
      // lado direito
      ['casaAzul', 25, 17, { fala: ['Casa da Dona Cida.', 'Tem um cheirinho de rabanada saindo pela janela.'] }],
      ['casaRosa', 26, 30, { fala: ['Ninguém em casa.', 'Tem um bilhete na porta: "Fui pra ceia na casa da sogra".'] }],
      ['arvore', 27, 23, { seed: 15 }], ['arbusto', 30, 24, { seed: 4, flor: '#ffd25e' }], ['palmeira', 25, 26, { seed: 16 }], ['arbusto', 30, 28, { seed: 5 }],
      ['placa', 30, 36, { txt: 'RODEIO >', fala: () => HIST.falaPlacaRodeio() }],
      // embaixo
      ['casaLarissa', 3, 46, { para: 'casa', x: 11.5, y: 10, dir: 'cima' }],
      ['casaVerde', 12, 46, { fala: ['Casa do vizinho.', 'O pisca-pisca dele é mais forte que o sol. Todo ano.'] }],
      ['predioSky', 26, 46, { seed: 3, id: 'mirante', acao: () => HIST.mirante(), brilho: true, brilhoSe: () => HIST.parqueAberto() && !HIST.tem('mirante') }], ['placa', 22, 48, { txt: 'MIRANTE', fala: () => HIST.falaPlacaMirante() }],
      ['pontoOnibus', 17, 49, { fala: ['Ponto de ônibus.', 'Mas a gente gosta mesmo é de ir a pé.'] }],
      ['arvore', 13, 42, { seed: 17 }], ['flamboyant', 18, 42, { seed: 18 }], ['arvore', 1, 41, { seed: 19 }], ['palmeira', 9, 42, { seed: 20 }], ['arvore', 28, 42, { seed: 21 }],
      ['posteLaco', 2, 49], ['posteLaco', 11, 49], ['posteLaco', 25, 49], ['posteLaco', 21, 40], ['posteLaco', 4, 40],
      ['cerca', 0, 48, { n: 3 }], ['cerca', 10, 48, { n: 2 }],
      ['vaso', 2, 47, { flor: '#f07aa0' }],
      ['arbusto', 1, 53, { seed: 6 }], ['arbusto', 4, 53, { seed: 7, flor: '#e0443e' }], ['arvore', 8, 53, { seed: 22 }], ['arbusto', 12, 53, { seed: 8 }], ['palmeira', 15, 53, { seed: 23 }], ['arbusto', 19, 53, { seed: 9 }], ['arvore', 26, 53, { seed: 24 }], ['arbusto', 30, 53, { seed: 10, flor: '#ffd25e' }],
    ];
    return {
      chao: fim(g), objs, nome: 'Vila',
      ...(() => { const tr = transito([{ y: 11 * T + 19, d: -1, v: 46, x1: 32 * T }, { y: 12 * T + 19, d: 1, v: 54, x1: 32 * T }, { y: 38 * T + 19, d: -1, v: 50, x1: 32 * T }, { y: 39 * T + 19, d: 1, v: 42, x1: 32 * T }, { y: 50 * T + 19, d: -1, v: 44, x1: 32 * T }, { y: 51 * T + 19, d: 1, v: 52, x1: 32 * T }]); return { extras: tr.lista, update: tr.update }; })(),
      texturas: { praca: [1, 14, 20, 36], linhasH: [[0, 12 * T, 32 * T], [0, 39 * T, 32 * T], [0, 51 * T, 32 * T]], linhasV: [[23 * T, 13 * T, 50 * T]] },
      varais: [[...P(7, 23).map((v, i) => v + (i ? -46 : 0)), ...P(1, 14).map((v, i) => v + (i ? -40 : 0))], [P(14, 23)[0] - 0, P(14, 23)[1] - 46, P(20, 14)[0], P(20, 14)[1] - 52], [P(7, 26)[0], P(7, 26)[1] - 52, P(1, 36)[0], P(1, 36)[1] - 52], [P(14, 26)[0], P(14, 26)[1] - 52, P(20, 36)[0], P(20, 36)[1] - 52],
        [P(6, 10)[0], P(6, 10)[1] - 52, P(21, 10)[0], P(21, 10)[1] - 52], [P(2, 49)[0], P(2, 49)[1] - 52, P(11, 49)[0], P(11, 49)[1] - 52]],
      npcs: [
        { id: 'cida', nome: 'Dona Cida', x: 6, y: 29, dir: 'baixo', acao: () => HIST.cida() },
        { id: 'policial', nome: 'Seu Jorge', x: 18, y: 13, dir: 'baixo', acao: () => HIST.policial() },
        { id: 'noel', nome: 'Papai Noel', x: 13, y: 33, dir: 'baixo', acao: () => HIST.noel() },
        { id: 'menino', nome: 'Davi', x: 9, y: 20, dir: 'dir', passeia: 2, acao: () => HIST.criancas('menino') },
        { id: 'menina', nome: 'Bia', x: 12, y: 20, dir: 'esq', passeia: 2, acao: () => HIST.criancas('menina') },
        { id: 'chefe', nome: 'Renata', x: 28, y: 10, dir: 'baixo', acao: () => HIST.chefe() },
        { id: 'tio', nome: 'Seu Zé', x: 6, y: 31, dir: 'dir', falar: () => HIST.falaTio() },
        { id: 'moca', nome: 'Carol', x: 17, y: 41, dir: 'baixo', passeia: 3, falar: () => HIST.falaMoca() }
      ],
      bichos: [
        { tipo: 'gato', id: 'gato1', nome: 'Laranjinha', x: 28, y: 21, cor: '#f28c38', cor2: '#c25e24' },
        { tipo: 'gato', id: 'gato2', nome: 'Pretinha', x: 11, y: 44, cor: '#3a3040', cor2: '#241c28', dorme: true },
        { tipo: 'gato', id: 'gato3', nome: 'Mingau', x: 17, y: 25, cor: '#f4efe8', cor2: '#c9bec4' },
        { tipo: 'pomba', x: 8, y: 29 }, { tipo: 'pomba', x: 9, y: 28 }, { tipo: 'pomba', x: 7, y: 30 }, { tipo: 'pomba', x: 12, y: 18 }, { tipo: 'pomba', x: 13, y: 19 }
      ],
      saidas: [
        { x: 2, y: 0, w: 3, h: 1.5, para: 'parque', px: 11, py: 28, dir: 'cima', se: () => HIST.parqueAberto(), nao: () => HIST.parqueFechado(), empurra: -1 },
        { x: 31, y: 37, w: 1, h: 4, para: 'rodeio', px: 1, py: 23, dir: 'dir', se: () => HIST.rodeioAberto() && HIST.f.kuromi !== 'carregando', nao: () => HIST.rodeioFechado(), empurraX: 1 }
      ],
      temAgua: false
    };
  })();

  // ================= CASA (interior) =================
  // quarto à esquerda · corredor reto · banheiro pequeno em cima do corredor · cozinha à direita · porta embaixo do corredor
  const casa = (() => {
    const rows = [
      '########################',
      '#PPPPPPP##PPPPP##PPPPPP#',
      '#PPPPPPP##PPPPP##PPPPPP#',
      '#KKKKKKK##BBBBB##XXXXXX#',
      '#KKKKKKK##BBBBB##XXXXXX#',
      '#KKKKKKK##BBBBB##XXXXXX#',
      '#KKKKKKK####B####XXXXXX#',
      '#KKKKKKK#PPPBPPP#XXXXXX#',
      '#KKKKKKK#HHHHHHH#XXXXXX#',
      '#KKKKKKKHHHHHHHHHXXXXXX#',
      '#KKKKKKKHHHHHHHHHXXXXXX#',
      '###########DD###########'
    ];
    const objs = [
      // quarto: cama, mesinha, espelho, guarda-roupa
      ['cama', 1, 3, { id: 'cama', fala: () => HIST.falaCama(), quadro: () => HIST.quadroCama() }], ['mesinha', 3, 3], ['espelho', 4, 3, { fala: () => HIST.falaEspelho() }],
      ['guardaRoupa', 5, 3, { id: 'guarda', acao: () => HIST.guarda(), brilho: true, brilhoSe: () => HIST.f.bilhete && !HIST.temItem('moletom') }],
      ['janelaInt', 2, 1, { dy: -6 }], ['quadroFoto', 7, 1, { dy: -14 }],
      ['tapete', 2, 6, { tipo: 'tapeteQuarto' }], ['planta', 7, 10],
      ['kittyNova', 5, 6, { id: 'kittyCasa', fala: () => HIST.falaKitty(), se: () => HIST.f.kitty === 'casa' }],
      // banheiro
      ['chuveiro', 10, 3], ['piaBanheiro', 12, 3, { fala: ['A pia do banheiro.', 'Dois copinhos. Um é dela. O outro é "visita".'] }], ['vasoSanitario', 14, 3], ['tapete', 11, 5, { tipo: 'tapeteBanho' }],
      // corredor
      ['quadro', 10, 7, { dy: -4 }], ['quadroAzul', 14, 7, { dy: -4 }], ['planta', 9, 8], ['arvoreNatal', 15, 8, { grande: false, fala: ['A nossa arvorezinha.', 'Tem um enfeite com a foto de vocês dois. Quem pendurou foi o João, bem na frente.'] }],
      // cozinha: geladeira, pia, fogão, mesa
      ['geladeira', 17, 3, { fala: () => HIST.falaGeladeira() }], ['pia', 18, 3], ['balcao', 19, 3],
      ['fogao', 20, 3, { id: 'fogao', acao: () => HIST.fogao(), brilho: true, brilhoSe: () => HIST.tem('casa') && !HIST.tem('hamburguer') }],
      ['fruteira', 21, 3], ['balcao', 22, 3], ['janelaCoz', 19, 1, { dy: -6 }],
      ['mesa', 19, 7, { fala: ['A mesa da cozinha.', 'Palco do famoso hambúrguer com um litro de molho.'] }], ['tapete', 18, 9, { tipo: 'tapeteCozinha' }]
    ];
    const itens = [
      { id: 'bilhete', x: 4, y: 8, acao: () => HIST.lerBilhete(), se: () => !HIST.f.bilhete },
      { id: 'escova', x: 12, y: 3, alto: 16, acao: () => HIST.achar('escova'), se: () => HIST.f.bilhete && !HIST.temItem('escova') },
      { id: 'chinelo', x: 3, y: 5, acao: () => HIST.achar('chinelo'), se: () => HIST.f.bilhete && !HIST.temItem('chinelo') },
      { id: 'carregador', x: 3, y: 3, alto: 20, acao: () => HIST.achar('carregador'), se: () => HIST.f.bilhete && !HIST.temItem('carregador') },
      { id: 'caneca', x: 19.5, y: 7, alto: 20, acao: () => HIST.achar('caneca'), se: () => HIST.f.bilhete && !HIST.temItem('caneca') }
    ];
    return {
      chao: rows, objs, itens, interior: true, nome: 'Casa da Larissa', fundo: '#24161e',
      paredeTipo: (i, j) => i <= 7 ? 'q' : (i >= 10 && i <= 14 && j <= 2) ? 'b' : i >= 17 ? 'k' : 'h',
      gatilhos: [{ x: 3, y: 5, w: 5, h: 5, se: () => HIST.f.kitty === 'carregando', fn: () => HIST.soltarKitty() }, { x: 1, y: 4, w: 7, h: 6, se: () => HIST.f.kuromi === 'carregando', fn: () => HIST.colocarKuromi() }],
      npcs: [{ id: 'joao', nome: 'João', x: 12, y: 9, dir: 'baixo', se: () => HIST.finalPronto(), acao: () => HIST.finalCasa() }],
      saidas: [{ x: 11, y: 11, w: 2, h: 1, para: 'vila', px: 6, py: 50, dir: 'baixo', se: () => HIST.podeSairCasa(), nao: () => HIST.naoSaiCasa(), empurra: 1 }]
    };
  })();

  // ================= LOJA DO JAPONÊS =================
  const loja = (() => {
    const rows = [
      '##############',
      '#PPPPPPPPPPPP#',
      '#PPPPPPPPPPPP#',
      '#LLLLLLLLLLLL#',
      '#LLLLLLLLLLLL#',
      '#LLLLLLLLLLLL#',
      '#LLLLLLLLLLLL#',
      '#LLLLLLLLLLLL#',
      '#LLLLLLLLLLLL#',
      '#LLLLLLLLLLLL#',
      '#LLLLLLLLLLLL#',
      '######LL######'
    ];
    const objs = [
      ['prateleira', 1, 3, { seed: 1, id: 'p1' }], ['prateleira', 1, 6, { seed: 2, id: 'p2' }],
      ['prateleira', 6, 5, { seed: 3, id: 'p3' }], ['prateleira', 6, 8, { seed: 4, id: 'p4' }],
      ['caixaLoja', 10, 3], ['kittyNova', 11, 7, { id: 'kitty', fala: () => HIST.falaKitty(), se: () => !HIST.f.kitty }],
      ['roleta', 9, 9, { acao: () => HIST.roleta(), brilho: true, brilhoSe: () => !HIST.tem('cores') }],
      ['quadro', 4, 1, {}], ['quadro', 8, 1, {}]
    ];
    return {
      chao: rows, objs, interior: true, nome: 'Loja do Japonês', fundo: '#24161e',
      paredeCor: () => '#e8d0a8',
      npcs: [{ id: 'tanaka', nome: 'Seu Tanaka', x: 11, y: 4, dir: 'baixo', acao: () => HIST.tanaka() }],
      bichos: [{ tipo: 'gato', id: 'gato4', nome: 'Sushi', x: 3, y: 10, cor: '#f4efe8', cor2: '#f28c38', dorme: true }],
      saidas: [{ x: 6, y: 11, w: 2, h: 1, para: 'vila', px: 10, py: 10, dir: 'baixo' }]
    };
  })();

  // ================= PARQUE =================
  const parque = (() => {
    const g = base(24, 32, 'g');
    ret(g, 'c', 11, 9, 2, 23); ret(g, 'c', 1, 15, 22, 2);
    ret(g, 'j', 5, 8, 14, 4);
    ret(g, 'w', 1, 20, 7, 6);
    ret(g, 'd', 8, 22, 2, 2);
    ret(g, 'f', 14, 27, 3, 1); ret(g, 'f', 7, 27, 3, 1);
    const objs = [
      ['rodaGigante', 8, 7, { id: 'roda', acao: () => HIST.roda(), r: 30, brilho: true, brilhoSe: () => !HIST.tem('roda') }],
      ['carrossel', 1, 11, { fala: ['O carrossel.', 'O João diz que é o único brinquedo que ele aguenta. E mesmo assim fica tonto.'] }],
      ['barracaLatas', 17, 12, { id: 'latas', acao: () => HIST.latas(), brilho: true, brilhoSe: () => !HIST.tem('kuromi') }],
      ['barracaAlgodao', 17, 21, { fala: () => HIST.falaAlgodao() }],
      ['bilheteria', 14, 27],
      ['portal', 9, 29, { txt: 'PARQUE', fw: 6, cor: '#7b4ab8' }],
      ['baloes', 15, 18],
      ['banco', 13, 13], ['banco', 7, 13], ['banco', 13, 19, {}],
      ['poste', 4, 15], ['poste', 19, 15], ['poste', 10, 19], ['poste', 13, 25], ['poste', 10, 25], ['poste', 4, 8], ['poste', 19, 8],
      ['pedalinho', 3, 22, { semSombra: true, semColisao: true }], ['pedalinho', 5, 24, { semSombra: true, semColisao: true }],
      ['palmeira', 0, 28, { seed: 30 }], ['palmeira', 22, 28, { seed: 31 }], ['arvore', 20, 1, { seed: 32 }], ['arvore', 1, 2, { seed: 33 }], ['palmeira', 22, 20, { seed: 34 }], ['arbusto', 19, 26, { seed: 11 }], ['arbusto', 2, 28, { seed: 12, flor: '#f07aa0' }],
      ['pipoca', 7, 17]
    ];
    return {
      chao: fim(g), objs, nome: 'Parque', temAgua: true,
      varais: [[P(4, 8)[0], P(4, 8)[1] - 52, P(4, 15)[0], P(4, 15)[1] - 52], [P(19, 8)[0], P(19, 8)[1] - 52, P(19, 15)[0], P(19, 15)[1] - 52], [P(4, 15)[0], P(4, 15)[1] - 52, P(10, 19)[0], P(10, 19)[1] - 52], [P(10, 25)[0], P(10, 25)[1] - 52, P(13, 25)[0], P(13, 25)[1] - 52], [P(19, 15)[0], P(19, 15)[1] - 52, P(10, 19)[0] + 40, P(10, 19)[1] - 50]],
      npcs: [
        { id: 'parque', nome: 'Toninho', x: 15, y: 9, dir: 'baixo', acao: () => HIST.toninho() },
        { id: 'algodao', nome: 'Júlia', x: 18, y: 23, dir: 'baixo', falar: () => HIST.falaAlgodao() },
        { id: 'menino', nome: 'Davi', x: 9, y: 16, dir: 'dir', passeia: 3, falar: ['Eu fui no carrossel 8 vezes!', 'Na nona eu vomito, aí paro.'] }
      ],
      saidas: [{ x: 10, y: 31, w: 4, h: 1, para: 'vila', px: 3, py: 2, dir: 'baixo' }]
    };
  })();

  // ================= RODEIO =================
  const rodeio = (() => {
    const g = base(26, 28, 't');
    ret(g, 'a', 4, 4, 14, 10);
    ret(g, 'g', 0, 0, 26, 2); ret(g, 'g', 22, 14, 4, 6);
    const objs = [
      ['cercaArena', 4, 3, { n: 14 }], ['cercaArena', 4, 14, { n: 6 }], ['cercaArena', 12, 14, { n: 6 }],
      ['cercaArena', 3, 3, { n: 11, vert: true }], ['cercaArena', 18, 3, { n: 11, vert: true }],
      ['touro', 10, 8, { id: 'touro', fala: () => HIST.falaTouro() }],
      ['arquibancada', 19, 4, { n: 6 }], ['arquibancada', 19, 9, { n: 6 }],
      ['palco', 3, 19, { acao: () => HIST.danca(), brilho: true, brilhoSe: () => !HIST.f.dancaFeito, r: 14 }], ['fogueira', 13, 21, { acao: () => HIST.fogueira(), brilho: true, brilhoSe: () => HIST.f.touroFeito && HIST.f.dancaFeito && !HIST.tem('rodeio'), r: 14 }],
      ['barracaPastel', 17, 19, { fala: () => HIST.falaPastel() }], ['barracaQuentao', 21, 19, { fala: ['Quentão!', 'Quentinho, docinho e com gengibre. O João tomou três e ficou cantando sertanejo.'] }],
      ['caminhonete', 0, 25, { cor: '#4a6fd9' }], ['caminhonete', 20, 25, { cor: '#e0443e' }],
      ['feno', 9, 22], ['feno', 10, 23], ['feno', 16, 23], ['feno', 2, 15], ['feno', 20, 15],
      ['holofote', 1, 2], ['holofote', 24, 2], ['holofote', 1, 16], ['holofote', 24, 16],
      ['palmeira', 23, 22, { seed: 40 }], ['arvore', 0, 0, { seed: 41 }], ['arvore', 12, 0, { seed: 42 }]
    ];
    return {
      chao: fim(g), objs, nome: 'Rodeio',
      bandeiras: [[P(1, 2)[0], P(1, 2)[1] - 34, P(24, 2)[0], P(24, 2)[1] - 34], [P(1, 16)[0], P(1, 16)[1] - 34, P(24, 16)[0], P(24, 16)[1] - 34], [P(1, 2)[0], P(1, 2)[1] - 34, P(1, 16)[0], P(1, 16)[1] - 34]],
      npcs: [
        { id: 'cowboy', nome: 'Tião', x: 11, y: 15, dir: 'baixo', acao: () => HIST.cowboy() },
        { id: 'tio', nome: 'Seu Zé', x: 15, y: 22, dir: 'esq', falar: ['Fogueira boa é fogueira que dura até o sol nascer.', 'Vocês dois têm cara de quem vai ficar até o fim.'] },
        { id: 'moca', nome: 'Carol', x: 8, y: 17, dir: 'baixo', passeia: 2, falar: ['O show começa já já!', 'Ou começou? Tá tão alto que eu não sei.'] }
      ],
      saidas: [{ x: 0, y: 21, w: 1, h: 4, para: 'vila', px: 30, py: 38, dir: 'esq', seta: true, rotulo: 'SAÍDA · VILA' }]
    };
  })();

  return { vila, casa, loja, parque, rodeio };
})();
