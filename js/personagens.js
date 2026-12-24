'use strict';
// Personagens: folhas desenhadas em img/pers (células 32x50, pés na linha 48).
// Linhas da folha: baixo, cima, esq, dir · 4 quadros de caminhada cada.

const PERS = (() => {
  const W = 32, H = 50;
  const ALIAS = { parque: 'toninho', joaoBag: 'joao' };
  const cache = {};
  function de(id) {
    id = ALIAS[id] || id;
    if (cache[id]) return cache[id];
    const im = ASSETS.img['p_' + id] || ASSETS.img.p_joao;
    const f = { w: W, h: H };
    ['baixo', 'cima', 'esq', 'dir'].forEach((d, lin) => {
      f[d] = [0, 1, 2, 3].map(q => tela(W, H, c => c.drawImage(im, q * W, lin * H, W, H, 0, 0, W, H), im._k));
    });
    return cache[id] = f;
  }
  return { de, W, H };
})();
