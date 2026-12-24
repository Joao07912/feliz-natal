'use strict';
// Carrega a arte desenhada (atlas de tiles, objetos e folhas de personagem) antes de começar.

const ASSETS = (() => {
  const A = { img: {}, json: {}, mini: {}, ok: false };
  const PERS_IDS = ['joao', 'larissa', 'algodao', 'chefe', 'cida', 'cowboy', 'menina', 'menino', 'moca', 'noel', 'policial', 'tanaka', 'tio', 'toninho', 'larissaKitty', 'larissaKuromi'];
  const V = '?v=' + (document.currentScript && document.currentScript.src.split('v=')[1] || '1');
  const img = (k, src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => { A.img[k] = i; ok(); }; i.onerror = () => erro(new Error(src)); i.src = src + V; });
  const json = (k, src) => fetch(src + V).then(r => r.json()).then(j => { A.json[k] = j; });
  A.carregar = () => Promise.all([
    img('tiles', 'img/tiles.png'), json('tiles', 'img/tiles.json'),
    img('obj', 'img/obj.png'), json('obj', 'img/obj.json'),
    img('mapa', 'img/mapa.png'), json('mapa', 'img/mapa.json'),
    img('ui', 'img/ui.png'), json('ui', 'img/ui.json'),
    ...PERS_IDS.map(id => img('p_' + id, 'img/pers/' + id + '.png')),
    img('kittyPega', 'img/pers/kitty_pega.png'), img('larissaAcorda', 'img/pers/larissa_acorda.png'), img('kuromiPega', 'img/pers/kuromi_pega.png'), img('kuromiCama', 'img/pers/kuromi_cama.png'), img('kittyObj', 'img/pers/kitty_obj.png'),
    json('mini', 'img/mini/mini.json').then(() => {
      const FUNDOS = ['titulo', 'cam_ceu', 'cam_faixa', 'cam_rua', 'cores', 'latas', 'hamb', 'molho', 'roda', 'touro', 'ceb_fundo', 'fog_fundo', 'molho2', 'cores2', 'rua_fundo', 'rg_alto', 'rg_baixo', 'tr_noite', 'tr_dia', 'dc_fundo', 'cm_pan', 'cm_esq2', 'sk_fundo', 'sk_fundo2', 'pw_fundo', 'pw_palco'];
      const nomes = Object.keys(A.json.mini).concat(['cor_disco_src']);
      return Promise.all(nomes.map(n => new Promise(ok => { const i = new Image(); i.onload = () => { A.mini[n] = i; ok(); }; i.onerror = ok; i.src = 'img/mini/' + n + (FUNDOS.includes(n) ? '.webp' : '.png') + V; })));
    })
  ]).then(() => { for (const k in A.img) { if (k === 'mini') continue; const i = A.img[k]; marcarHD(i, 4, i.naturalWidth / 4, i.naturalHeight / 4); } A.ok = true; aplicarUI(); });
  // recorta um pedaço do atlas num canvas próprio
  A.recorte = (atlas, x, y, w, h) => tela(w, h, c => c.drawImage(A.img[atlas], x, y, w, h, 0, 0, w, h), A.img[atlas]._k);
  // troca ícones, itens e bichos desenhados em código pelos da folha nova
  function aplicarUI() {
    const U = A.json.ui, r = n => U[n] && A.recorte('ui', ...U[n]);
    for (const n of ['coracao', 'coracaoV', 'coracaoG', 'estrela', 'exclama', 'interroga', 'nota', 'zz', 'gota', 'raiva', 'brilho', 'setaB', 'mao', 'camera', 'album', 'som', 'mudo']) if (U[n]) ICONE[n] = r(n);
    for (const n of ['escova', 'chinelo', 'carregador', 'moletom', 'caneca', 'algodao', 'presente', 'panetone', 'bilhete']) if (U[n]) ITEM[n] = r(n);
    const anda = [r('gato_anda0'), r('gato_anda1')];
    const gato = { senta: r('gato_senta'), senta2: r('gato_senta2'), anda, andaE: anda.map(flipH), dorme: r('gato_dorme') };
    const tons = {};
    const tingir = (c, cor) => {
      const k = c._k || 1, w = c.width * k, h = c.height * k, x = c.getContext('2d');
      const d = x.getImageData(0, 0, w, h), p = d.data;
      const T = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2];
        if (p[i + 3] && r > g + 18 && g > b && r > 90) { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 150; p[i] = Math.min(255, T[0] * l); p[i + 1] = Math.min(255, T[1] * l); p[i + 2] = Math.min(255, T[2] * l); }
      }
      x.setTransform(1, 0, 0, 1, 0, 0); x.putImageData(d, 0, 0); return c;
    };
    const copia = c => tela(c.width, c.height, x => x.drawImage(c, 0, 0), c._k);
    BICHO_ART.gato = cor => {
      if (!cor || cor === '#f28c38') return gato;
      if (tons[cor]) return tons[cor];
      const t = o => tingir(copia(o), cor);
      const an = gato.anda.map(t);
      return tons[cor] = { senta: t(gato.senta), senta2: t(gato.senta2), anda: an, andaE: an.map(flipH), dorme: t(gato.dorme) };
    };
    const P = BICHO_ART.pomba;
    P.pe = [r('pomba_pe0'), r('pomba_pe1')]; P.peE = P.pe.map(flipH);
    P.voaE = [0, 1, 2, 3].map(i => r('pombo_voa' + i)); P.voa = P.voaE.map(flipH);
    P.chefe = [0, 1, 2, 3].map(i => r('chefe_voa' + i)); P.chefeE = P.chefe.map(flipH);
  }
  return A;
})();
