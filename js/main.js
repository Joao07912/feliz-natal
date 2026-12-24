'use strict';
// Início: título -> jogo. Parâmetros de teste: ?skip=1&mapa=vila&x=10&y=20&mem=all&mini=roda&hora=noite

function iniciarJogo(save) {
  HIST.carregar(save);
  const mapa = (save && save.mapa) || 'casa';
  const x = save ? save.x : 4, y = save ? save.y : 6;
  trocarCena({ entrar: () => { MUNDO.hora = HIST.horaCalc(); MUNDO.carregar(mapa, x, y, (save && save.dir) || 'baixo'); }, update: dt => MUNDO.update(dt), draw: c => MUNDO.draw(c), usaStick: true });
}

(() => {
  document.title = CONTEUDO.titulo;
  iniciarNucleo();
  cenaDireta({ update() {}, draw(c) { c.fillStyle = '#1a1030'; c.fillRect(0, 0, N.W, N.H); FONTE.txt(c, 'carregando...', N.W / 2, N.H / 2, '#fff7ec', { centro: true }); } });
  ASSETS.carregar().then(comecar).catch(e => { console.error(e); });
})();

function comecar() {
  const q = new URLSearchParams(location.search);
  if (q.get('skip')) {
    const mem = q.get('mem');
    const s = { mapa: q.get('mapa') || 'casa', x: +(q.get('x') || 4), y: +(q.get('y') || 6), mem: [], itens: [], f: { intro: true, bilhete: true, noelOi: true, vilaVista: true, parqueVisto: true, rodeioVisto: true } };
    if (mem === 'all') s.mem = CONTEUDO.memorias.map(m => m.id).filter(i => i !== 'rodeio');
    else if (mem) s.mem = mem.split(',');
    if (q.get('final')) s.mem.push('rodeio');
    HIST.carregar(s);
    MUNDO.hora = q.get('hora') || HIST.horaCalc();
    cenaDireta({ entrar: () => MUNDO.carregar(s.mapa, s.x, s.y, 'baixo'), update: dt => MUNDO.update(dt), draw: c => MUNDO.draw(c), usaStick: true });
    if (q.get('hora')) { const h = q.get('hora'); HIST.horaCalc = () => h; MUNDO.hora = h; }
    if (q.get('mini')) setTimeout(() => MINI.jogar(q.get('mini'), ok => console.log('mini', ok)), 300);
  } else cenaDireta(TITULO);
  document.addEventListener('visibilitychange', () => { if (document.hidden && MUNDO.M) HIST.salvar(); });
  document.addEventListener('pointerdown', () => AUDIO.init(), { once: true });
}
