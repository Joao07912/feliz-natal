'use strict';
// Chiptune: sequenciador simples (melodia + baixo + bateria de ruído) e efeitos.

const AUDIO = (() => {
  let ctx = null, master = null, musG = null, sfxG = null, ruido = null;
  const A = { mudo: false, atual: null };
  try { A.mudo = localStorage.getItem('natal-mudo') === '1'; } catch (e) { }
  const NOTAS = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const freq = n => { const m = /^([A-G]#?)(\d)$/.exec(n); if (!m) return 0; return 440 * Math.pow(2, (NOTAS[m[1]] + (+m[2] + 1) * 12 - 69) / 12); };

  A.init = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = A.mudo ? 0 : .5; master.connect(ctx.destination);
    musG = ctx.createGain(); musG.gain.value = .32; musG.connect(master);
    sfxG = ctx.createGain(); sfxG.gain.value = .55; sfxG.connect(master);
    const len = ctx.sampleRate; const b = ctx.createBuffer(1, len, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; ruido = b;
    if (A.pendente) { const p = A.pendente; A.pendente = null; A.atual = null; A.musica(p); }
  };
  A.alternar = () => { A.mudo = !A.mudo; try { localStorage.setItem('natal-mudo', A.mudo ? '1' : '0'); } catch (e) { } if (master) master.gain.setValueAtTime(A.mudo ? 0 : .5, ctx.currentTime); };

  function tom(f, t0, dur, tipo, vol, dest, slide) {
    if (!ctx || !f) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo || 'square'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .008); g.gain.setValueAtTime(vol, t0 + dur * .6); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    o.connect(g); g.connect(dest || sfxG); o.start(t0); o.stop(t0 + dur + .02);
  }
  function chiado(t0, dur, vol, corte, dest) {
    if (!ctx) return;
    const s = ctx.createBufferSource(); s.buffer = ruido; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = corte || 3000; const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxG); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02);
  }

  // ---------- efeitos ----------
  const SFX = {
    blip: (t, v) => tom([520, 680, 420][v || 0], t, .035, 'square', .05),
    ok: t => { tom(880, t, .05, 'square', .07); tom(1320, t + .05, .07, 'square', .06); },
    pega: t => { [660, 880, 1100, 1320].forEach((f, i) => tom(f, t + i * .05, .08, 'square', .08)); },
    erro: t => { tom(220, t, .12, 'square', .08); tom(160, t + .1, .16, 'square', .08); },
    porta: t => { chiado(t, .12, .12, 800); tom(330, t + .05, .1, 'triangle', .1); },
    memoria: t => { ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => tom(freq(n), t + i * .08, .3, 'triangle', .12)); },
    fanfarra: t => { [['C5', 0], ['E5', .1], ['G5', .2], ['C6', .3], ['G5', .45], ['C6', .55]].forEach(([n, d]) => { tom(freq(n), t + d, .18, 'square', .08); tom(freq(n) / 2, t + d, .18, 'triangle', .1); }); },
    corte: t => { chiado(t, .06, .25, 5000); tom(180, t, .05, 'square', .05, null, .5); },
    molho: t => { if (Math.random() < .5) chiado(t, .08, .06, 600); },
    pulo: t => tom(300, t, .15, 'square', .07, null, 2.2),
    apito: t => { tom(2200, t, .12, 'square', .05); tom(2200, t + .16, .25, 'square', .05); },
    asa: t => { chiado(t, .15, .15, 1800); chiado(t + .08, .1, .1, 2400); },
    bate: t => { chiado(t, .08, .2, 1200); tom(140, t, .08, 'square', .1, null, .5); },
    ai: t => tom(700, t, .2, 'square', .08, null, .5),
    telefone: t => { for (let i = 0; i < 2; i++) { tom(440, t + i * .5, .35, 'sine', .08); tom(480, t + i * .5, .35, 'sine', .08); } },
    tic: t => tom(1400, t, .02, 'square', .05),
    balanco: t => { tom(440, t, .12, 'triangle', .1, null, 1.5); chiado(t, .1, .05, 900); },
    lanca: t => { chiado(t, .2, .1, 2000); tom(500, t, .2, 'triangle', .05, null, .5); },
    latas: t => { for (let i = 0; i < 5; i++) { chiado(t + i * .04, .1, .2, 3000 + i * 500); tom(900 + i * 130, t + i * .04, .06, 'square', .04); } },
    cai: t => { tom(400, t, .4, 'square', .08, null, .2); chiado(t + .3, .2, .2, 500); },
    miau: t => { tom(700, t, .12, 'triangle', .1, null, 1.3); tom(900, t + .12, .2, 'triangle', .1, null, .6); },
    cafune: t => { ['E6', 'G6', 'B6'].forEach((n, i) => tom(freq(n), t + i * .06, .2, 'triangle', .07)); }
  };
  let ultimo = {};
  A.sfx = (nome, v) => { if (!ctx || A.mudo) return; const t = ctx.currentTime; if (ultimo[nome] && t - ultimo[nome] < .03) return; ultimo[nome] = t; const f = SFX[nome]; if (f) f(t + .005, v); };

  // ---------- músicas ----------
  // cada faixa: bpm, melodia e baixo em [nota, colcheias]; '-' = pausa
  const p = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return [n, +(d || 1)]; });
  const FAIXAS = {
    jingle: { bpm: 150, onda: 'square', mel: p('E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5:1 E5:8 F5:2 F5:2 F5:3 F5:1 F5:2 E5:2 E5:2 E5:1 E5:1 E5:2 D5:2 D5:2 E5:2 D5:4 G5:4 E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5:1 E5:8 F5:2 F5:2 F5:3 F5:1 F5:2 E5:2 E5:2 E5:1 E5:1 G5:2 G5:2 F5:2 D5:2 C5:8'),
      bai: p('C3:4 G2:4 C3:4 G2:4 C3:4 G2:4 C3:4 G2:4 F2:4 C3:4 F2:4 C3:4 G2:4 D3:4 G2:4 B2:4 C3:4 G2:4 C3:4 G2:4 C3:4 G2:4 C3:4 G2:4 F2:4 C3:4 F2:4 C3:4 G2:4 G2:4 C3:8'), bat: true },
    noite: { bpm: 84, onda: 'triangle', mel: p('G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:3 G4:1 E4:2 G4:3 F4:1 D4:2 C4:12'),
      bai: p('C3:6 C3:6 C3:6 C3:6 G2:6 G2:6 C3:6 C3:6 F2:6 F2:6 C3:6 C3:6 F2:6 F2:6 C3:6 C3:6 G2:6 G2:6 C3:6 C3:6 C3:6 G2:6 C3:12') },
    casa: { bpm: 104, onda: 'triangle', mel: p('C5:2 E5:2 G5:2 E5:2 F5:2 A5:2 G5:4 E5:2 G5:2 C6:2 B5:2 A5:2 G5:2 E5:4 F5:2 E5:2 D5:2 C5:2 D5:2 E5:2 G5:4 C5:2 D5:2 E5:2 D5:2 C5:8'),
      bai: p('C3:4 A2:4 F2:4 G2:4 C3:4 A2:4 F2:4 C3:4 F2:4 G2:4 E2:4 A2:4 F2:4 G2:4 C3:8') },
    vila: { bpm: 118, onda: 'square', mel: p('G4:2 C5:2 E5:2 G5:2 E5:2 C5:2 D5:4 F4:2 A4:2 D5:2 F5:2 E5:2 D5:2 C5:4 G4:2 C5:2 E5:2 G5:2 A5:2 G5:2 E5:2 C5:2 D5:2 E5:2 D5:2 B4:2 C5:8'),
      bai: p('C3:4 C3:4 G2:4 G2:4 F2:4 F2:4 C3:4 C3:4 C3:4 C3:4 A2:4 A2:4 G2:4 G2:4 C3:8'), bat: true },
    tarde: { bpm: 100, onda: 'triangle', mel: p('E5:2 D5:2 C5:2 G4:2 A4:4 C5:4 D5:2 E5:2 G5:2 E5:2 D5:8 E5:2 D5:2 C5:2 G4:2 A4:4 C5:2 A4:2 G4:2 A4:2 C5:2 D5:2 C5:8'),
      bai: p('A2:4 A2:4 F2:4 F2:4 C3:4 C3:4 G2:4 G2:4 A2:4 A2:4 F2:4 F2:4 G2:4 G2:4 C3:8') },
    mini: { bpm: 140, onda: 'square', mel: p('C5:1 E5:1 G5:1 E5:1 C5:1 E5:1 G5:1 C6:1 B4:1 D5:1 G5:1 D5:1 B4:1 D5:1 G5:1 B5:1 A4:1 C5:1 F5:1 C5:1 A4:1 C5:1 F5:1 A5:1 G4:1 B4:1 D5:1 G5:1 F5:1 D5:1 B4:1 G4:1'),
      bai: p('C3:4 C3:4 G2:4 G2:4 F2:4 F2:4 G2:4 G2:4'), bat: true },
    forro: { bpm: 116, onda: 'square', mel: p('D5:1 E5:1 F5:1 G5:2 F5:1 E5:1 D5:1 C5:2 D5:2 E5:3 - D5:1 E5:1 F5:1 G5:2 A5:1 G5:1 F5:1 E5:4 C5:3 - G5:1 G5:1 A5:1 C6:2 A5:1 G5:1 F5:1 E5:2 F5:2 G5:3 - F5:1 E5:1 D5:1 C5:2 D5:1 E5:1 D5:1 C5:6 - -'),
      bai: p('C3:3 C3:1 G2:2 G2:2 C3:3 C3:1 G2:2 G2:2 F2:3 F2:1 C3:2 C3:2 C3:3 C3:1 G2:2 G2:2 C3:3 C3:1 G2:2 G2:2 C3:3 C3:1 G2:2 G2:2 G2:3 G2:1 D3:2 D3:2 C3:3 C3:1 G2:2 G2:2'), bat: true },
    agito: { bpm: 160, onda: 'square', mel: p('E5:1 - E5:1 G5:1 - E5:1 D5:1 C5:1 D5:2 - G4:1 A4:1 B4:2 C5:2 E5:1 - E5:1 G5:1 - A5:1 G5:1 E5:1 D5:2 C5:1 D5:1 C5:4'),
      bai: p('C3:2 C3:2 C3:2 C3:2 G2:2 G2:2 G2:2 G2:2 A2:2 A2:2 A2:2 A2:2 G2:2 G2:2 C3:4'), bat: true },
    tensa: { bpm: 120, onda: 'square', mel: p('E4:1 - G4:1 - E4:1 - A4:1 G4:1 E4:1 - D4:1 - E4:4 E4:1 - G4:1 - B4:1 - A4:1 G4:1 E4:1 - G4:1 - A4:4'),
      bai: p('E2:2 E2:2 E2:2 E2:2 C2:2 C2:2 D2:2 D2:2 E2:2 E2:2 E2:2 E2:2 C2:2 C2:2 B1:2 B1:2'), bat: true },
    cozinha: { bpm: 128, onda: 'square', mel: p('G5:1 E5:1 C5:1 E5:1 G5:2 G5:2 A5:1 G5:1 F5:1 E5:1 D5:4 F5:1 D5:1 B4:1 D5:1 F5:2 F5:2 G5:1 F5:1 E5:1 D5:1 C5:4'),
      bai: p('C3:2 G2:2 C3:2 G2:2 F2:2 C3:2 G2:4 G2:2 D3:2 G2:2 D3:2 C3:2 G2:2 C3:4'), bat: true },
    caminhada: { bpm: 132, onda: 'square', mel: p('C5:2 D5:2 E5:2 G5:2 E5:2 D5:2 C5:4 D5:2 E5:2 F5:2 A5:2 G5:4 E5:4 C5:2 D5:2 E5:2 G5:2 A5:2 G5:2 E5:2 D5:2 C5:2 E5:2 D5:2 B4:2 C5:8'),
      bai: p('C3:4 G2:4 C3:4 G2:4 F2:4 C3:4 G2:4 C3:4 C3:4 G2:4 F2:4 C3:4 G2:4 G2:4 C3:8'), bat: true },
    loja: { bpm: 124, onda: 'square', mel: p('A4:1 C5:1 D5:1 E5:1 G5:2 E5:2 D5:1 E5:1 D5:1 C5:1 A4:4 C5:1 D5:1 E5:1 G5:1 A5:2 G5:2 E5:1 G5:1 E5:1 D5:1 C5:4'),
      bai: p('A2:4 E3:4 D3:4 A2:4 A2:4 E3:4 G2:4 A2:4'), bat: true },
    roda: { bpm: 96, onda: 'triangle', mel: p('C5:3 E5:1 G5:2 C6:6 B5:3 A5:1 G5:2 E5:6 F5:3 A5:1 C6:2 B5:3 G5:1 A5:6 G5:3 E5:1 D5:2 C5:6'),
      bai: p('C3:6 C3:6 G2:6 C3:6 F2:6 G2:6 F2:6 C3:6') },
    final: { bpm: 76, onda: 'triangle', mel: null, ref: 'noite' },
    titulo: { bpm: 150, ref: 'jingle' }
  };

  let seq = null;
  A.musica = nome => {
    if (A.atual === nome) return;
    A.atual = nome;
    if (!ctx) { A.pendente = nome; return; }
    if (seq) { seq.parar = true; seq = null; }
    let f = FAIXAS[nome]; if (!f) return;
    if (f.ref) f = Object.assign({}, FAIXAS[f.ref], { bpm: f.bpm || FAIXAS[f.ref].bpm });
    const s = seq = { parar: false, t: ctx.currentTime + .1, iM: 0, iB: 0, tM: ctx.currentTime + .1, tB: ctx.currentTime + .1, beat: 0, tBat: ctx.currentTime + .1 };
    const col = 60 / f.bpm / 2;
    const passo = () => {
      if (s.parar) return;
      const lim = ctx.currentTime + .35;
      while (s.tM < lim) { const [n, d] = f.mel[s.iM % f.mel.length]; if (n !== '-') tom(freq(n), s.tM, d * col * .92, f.onda, .07, musG); s.tM += d * col; s.iM++; }
      while (s.tB < lim) { const [n, d] = f.bai[s.iB % f.bai.length]; if (n !== '-') tom(freq(n), s.tB, d * col * .8, 'triangle', .12, musG); s.tB += d * col; s.iB++; }
      if (f.bat) while (s.tBat < lim) { const b = s.beat % 4; if (b === 0) tom(120, s.tBat, .08, 'square', .06, musG, .4); else if (b === 2) chiado(s.tBat, .06, .05, 4000, musG); else chiado(s.tBat, .02, .025, 7000, musG); s.tBat += col * 2 / 2; s.beat++; }
      setTimeout(passo, 120);
    };
    passo();
  };
  // segundos desde o começo da faixa atual (pra sincronizar minigame de ritmo)
  A.relogio = () => seq && ctx ? ctx.currentTime - seq.t : null;
  A.musicaPorHora = h => { if (MUNDO.M) A.musicaMapa(MUNDO.M.id, h); };
  A.musicaMapa = (id, h) => {
    if (id === 'casa') return A.musica(h === 'noite' ? 'noite' : 'casa');
    if (id === 'loja') return A.musica('loja');
    if (id === 'parque') return A.musica('mini');
    if (id === 'rodeio') return A.musica('agito');
    if (h === 'noite') return A.musica('noite');
    if (h === 'amanhecer') return A.musica('jingle');
    if (h === 'tarde' || h === 'pordosol') return A.musica('tarde');
    A.musica('vila');
  };
  return A;
})();
