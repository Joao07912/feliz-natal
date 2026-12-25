'use strict';
// Roteiro: progresso, falas, gatilhos das lembranças, hora do dia, final.

const HIST = (() => {
  const H = {
    mem: [], itens: [], gatos: [], f: {},
    tem(id) { return H.mem.includes(id); },
    temItem(id) { return H.itens.includes(id); }
  };
  const ITENS_CASA = ['escova', 'chinelo', 'carregador', 'moletom', 'caneca'];
  const mem = id => CONTEUDO.memorias.find(m => m.id === id);
  const idx = id => CONTEUDO.memorias.findIndex(m => m.id === id);
  const n = () => H.mem.length;
  const P = () => MUNDO.P, J = () => MUNDO.J;

  H.carregar = s => { if (!s) return; H.mem = s.mem || []; H.itens = s.itens || []; H.gatos = s.gatos || []; H.f = s.f || {}; if (H.f.kitty === 'pegando') H.f.kitty = 'carregando'; if (H.f.kuromi === 'pegando') H.f.kuromi = 'carregando'; };
  H.salvar = () => { if (!MUNDO.M) return; SAVE.gravar({ mem: H.mem, itens: H.itens, gatos: H.gatos, f: H.f, mapa: MUNDO.M.id, x: Math.floor(P().x / T), y: Math.floor((P().y - 4) / T), dir: P().dir }); };

  // ---------- hora do dia ----------
  H.horaCalc = () => {
    if (H.tem('rodeio')) return 'amanhecer';
    const k = n(); return k >= 6 ? 'noite' : k >= 4 ? 'pordosol' : k >= 2 ? 'tarde' : 'manha';
  };
  H.atualizarHora = (anunciar) => {
    const nova = H.horaCalc();
    if (nova !== MUNDO.hora) { MUNDO.hora = nova; if (anunciar) { UI.banner(HORAS[nova].nome, { tarde: 'O dia tá passando...', pordosol: 'O céu ficou laranja', noite: 'As luzes acenderam!', amanhecer: 'Feliz Natal!' }[nova]); AUDIO.musicaPorHora(nova); } }
  };

  // ---------- objetivo ----------
  H.objetivo = () => {
    if (!H.f.bilhete) return 'Ler o bilhete no chão do quarto';
    if (!H.tem('casa')) return 'Ache as coisas do João pela casa' + H.itens.length + '/5)';
    if (H.f.kitty === 'carregando') return 'Leve a Hello Kitty pro seu quarto';
    if (H.f.kuromi === 'carregando' && H.tem('roda')) return 'Leve a Jade pra sua cama antes do rodeio';
    if (H.f.final) return 'Feliz Natal ♥';
    if (H.tem('rodeio')) return 'Volte pra casa. Alguém tá te esperando';
    const falta = CONTEUDO.memorias.filter(m => !H.tem(m.id)).map(m => m.id);
    if (falta.length === 1 && falta[0] === 'rodeio') {
      if (MUNDO.M && MUNDO.M.id === 'rodeio') return !H.f.touroFeito || !H.f.dancaFeito ? 'Encare o touro e dance no palco' : 'Sente na fogueira';
      return 'Siga a placa do rodeio, à direita da vila';
    }
    if (n() >= 4 && (!H.tem('roda') || !H.tem('kuromi'))) return 'O parque abriu! Fica no norte da vila';
    if (n() >= 4 && !H.tem('mirante')) return 'O mirante abriu! O prédio alto perto de casa';
    return 'Lembranças: ' + n() + ' de ' + CONTEUDO.memorias.length + ' · fale com o Noel pra dicas';
  };

  H.aoEntrarMapa = id => {
    H.atualizarHora(false);
    UI.objetivo(H.objetivo());
    AUDIO.musicaMapa(id, MUNDO.hora);
    if (id === 'casa' && !H.f.intro) introducao();
    if (id === 'casa' && H.f.kitty === 'carregando') setTimeout(() => UI.falas(['L: Cheguei! Agora é só levar ela pro quarto.']), 500);
    if (id === 'casa' && H.finalPronto()) setTimeout(() => H.finalCasa(), 700);
    if (id === 'vila' && !H.f.vilaVista) { H.f.vilaVista = true; setTimeout(() => UI.falas(['L: A cidade tá toda enfeitada...', 'L: Lembranças nossas escondidas por aí. Por onde eu começo?', 'L: O Papai Noel da praça sempre sabe de tudo. Vou perguntar pra ele.']), 400); }
    if (id === 'parque' && !H.f.parqueVisto) { H.f.parqueVisto = true; setTimeout(() => UI.falas(['L: O parque!', 'L: Lembro de quando quase infartei o João nos brinquedos aqui ']), 400); }
    if (id === 'rodeio' && !H.f.rodeioVisto) { H.f.rodeioVisto = true; setTimeout(() => UI.falas(['L: A gente virou a noite aqui no rodeio na última vez', 'L: Ele pareceu um zumbi de tanto sono dps kkkk']), 400); }
  };
  H.update = dt => { if (MUNDO.M) UI.objetivo(H.objetivo()); };

  // ---------- intro: ela acorda sozinha ----------
  // a cama mostra a Larissa acordando; depois fica desarrumada
  let camaQ = null, zz = false;
  const kuromiEmCasa = () => H.f.kuromi === 'casa' || (H.tem('kuromi') && !H.f.kuromi);
  let kuromiQ = null;
  H.quadroCama = () => camaQ != null ? ['larissaAcorda', camaQ] : kuromiQ != null ? ['kuromiCama', kuromiQ] : kuromiEmCasa() ? ['kuromiCama', 7] : H.f.intro ? ['larissaAcorda', 11] : null;
  function introducao() {
    H.f.intro = true;
    const p = P(), cama = MUNDO.objs.find(o => o.op.id === 'cama');
    p.oculto = true; camaQ = 0; zz = true; if (cama) { p.x = cama.cx + 20; p.y = cama.by + 6; }
    MUNDO.cutscene = {
      draw(ctx, cx, cy, t) {
        if (!zz || !cama) return;
        for (let i = 0; i < 3; i++) { const k = (t * .5 + i / 3) % 1; ctx.globalAlpha = Math.min(1, (1 - k) * 2); FONTE.txt(ctx, 'z', Math.round(cama.cx + 12 + k * 10 + Math.sin(t * 2 + i) * 2 - cx), Math.round(cama.by - 56 - k * 22 - cy), '#cfe0ff'); }
        ctx.globalAlpha = 1;
      }
    };
    const seq = (passos, fim) => { let i = 0; const vai = () => { if (i >= passos.length) return fim && fim(); const [q, ms, fx] = passos[i++]; if (q != null) camaQ = q; if (fx) fx(); setTimeout(vai, ms); }; vai(); };
    const respira = []; for (let i = 0; i < 4; i++) respira.push([i % 2, 700]);
    seq([...respira, [2, 300, () => { zz = false; AUDIO.sfx('tic'); }], [null, 250, () => AUDIO.sfx('tic')], [null, 250, () => AUDIO.sfx('tic')], [null, 500, () => AUDIO.sfx('tic')]], () => {
      UI.falas(['L: Hmm... só mais cinco minutinhos...', 'L: ...tá bom, tá bom. Bom dia.'], null, () => {
        seq([[3, 650], [4, 900, () => AUDIO.sfx('pega')], [5, 1100], [6, 700], [7, 500, () => AUDIO.sfx('pulo')], [8, 650], [9, 650], [8, 500], [7, 400]], () => {
          UI.falas(['L: Aaaah... que sono.'], null, () => {
            camaQ = 10;
            UI.falas(['L: Dormi de roupa de novo...', 'L: Mas é estratégia: já acordo pronta pra sair e ganho mais uns minutinhos deitada.'], null, () => {
              camaQ = null; p.oculto = false; p.x = cama.cx + 20; p.y = cama.by + 6; p.dir = 'baixo';
              setTimeout(() => UI.falas(['L: Cadê o João? Ontem ele tava aqui... como sempre.', 'L: ...que papel é aquele no chão?'], null, () => {
                MUNDO.cutscene = null;
                UI.banner('Leia o bilhete', ENT.usouToque ? 'Arraste pra andar · A pra interagir' : 'Setas pra andar · Espaço pra interagir', 4);
                H.salvar();
              }), 400);
            });
          });
        });
      });
    });
  }
  H.lerBilhete = () => {
    H.f.bilhete = true; AUDIO.sfx('pega');
    UI.falas([
      { nome: 'Bilhete', cor: '#c4504a', t: 'Bom dia, amor! Saí rapidinho pra resolver umas coisas.' },
      { nome: 'Bilhete', cor: '#c4504a', t: 'Escondi ' + CONTEUDO.memorias.length + ' umas lembranças nossas pela cidade. Acha todas e volta pra casa, que eu tenho uma surpresa.' },
      { nome: 'Bilhete', cor: '#c4504a', t: 'Antes de começar, pode me ajudar a pegar umas coisas q deixei jogadas na nossa casa? Perdão kkk — João ♥' },
      'L: Pela MINHA casa, né, João... se bem q vc vem 67 vezes na semana ent ja nem sei mais kkkk'
    ], null, () => { UI.objetivo(H.objetivo()); UI.banner('Ache as 5 coisas do João', 'pela casa toda', 3); H.salvar(); });
  };
  H.falaCama = () => kuromiEmCasa() ? ['A Jade sentadinha no travesseiro.', 'L: Guardando o meu lado da cama até eu voltar.'] : H.f.bilhete ? ['A cama.', 'O lado esquerdo tem o formato exato do João. Já tomou posse da cama já.'] : ['A cama ainda tá quentinha.'];
  H.falaEspelho = () => ['L: Cabelo de quem acabou de acordar.', 'L: ...e ele ainda ia dizer que eu tô linda mesmo assim. Bobo.'];

  // ---------- casa: coisas do João ----------
  const FALA_ITEM = {
    escova: ['L: Uma escova dele. Na MINHA pia.', 'L: Tem até lugar separado pra ele já.'],
    chinelo: ['L: O tênis dele... deixou jogado de novo...', 'L: Toda vez isso kkkk'],
    carregador: ['L: O carregador dele. Na mesinha do MEU lado da cama.'],
    moletom: ['L: O moletom dele pendurado no meu guarda-roupa. Esse fui eu que roubei mesmo kkkk', 'L: ...vou devolver n kkkk'],
    caneca: ['L: O copo q ele ganhou no INATEL, roubei pra mim kkkkk']
  };
  H.achar = id => {
    if (!H.f.bilhete) { UI.falas(['L: Isso é do João... Melhor ler aquele bilhete primeiro.']); return; }
    if (id === 'moletom' && H.temItem('moletom')) { UI.falas(['O guarda-roupa. Metade das roupas são dela. E um pijama dele, claro kkkk']); return; }
    if (H.temItem(id)) return;
    H.itens.push(id); AUDIO.sfx('pega');
    const it = (MAPAS.casa.itens || []).find(i => i.id === id);
    PART.burst(it ? it.x * T + 8 : P().x, it ? it.y * T + 6 : P().y - 10, 10, ['#ffd25e', '#fff7ec', '#ec3d5c']);
    UI.falas(FALA_ITEM[id], null, () => {
      UI.objetivo(H.objetivo());
      if (ITENS_CASA.every(i => H.temItem(i))) {
        UI.falas(['L: Escova, tênis, carregador, moletom, copo...', 'L: Ele ta morando mais aqui do q lá no apartamento dele.', 'L: ...não que eu esteja reclamando.'], null, () => H.ganhar('casa'));
      } else UI.banner(H.itens.length + ' de 5', 'coisas do João achadas', 1.6);
    });
  };
  H.podeSairCasa = () => H.tem('casa');
  H.naoSaiCasa = () => UI.falas([H.f.bilhete ? 'L: Ainda tem coisa do João escondida aqui em casa. Conhecendo ele, tem MUITA. (' + H.itens.length + '/5)' : 'L: Antes de sair... que bilhete é aquele no chão do quarto?']);
  H.falaSofa = () => H.temItem('carregador') ? ['O sofá.', 'Tem uma marca no canto esquerdo com o formato exato do João.'] : ['O sofá.', 'Tem algum fio saindo de trás dele...'];
  H.falaGeladeira = () => ['A geladeira.', 'Um ímã com a foto dos dois, uma lista de compras com a letra do João e um pote de molho escrito "NÃO MEXER".'];

  // ---------- hambúrguer ----------
  H.fogao = () => {
    if (!H.tem('casa')) { UI.falas(['O fogão.']); return; }
    if (H.tem('hamburguer')) { denovo(['O fogão.', 'Ainda tem molho grudado no teto desde aquele dia. Não pergunta.'], null, 'hamburguer'); return; }
    UI.falas(['L: Esse fogão já viu de tudo. Principalmente aquele dia do hambúrguer...', '~ lembrança ~', 'J: E se a gente fizesse hambúrguer em casa?', 'L: Com um litro de molho?', 'J: Com dois. E eu corto a cebola.', 'L: Você vai chorar.', 'J: Não vou negar...'], null, () => MINI.jogar('hamburguer', ok => { if (ok) H.ganhar('hamburguer'); }));
  };

  // ---------- caminhada ----------
  H.chefe = () => {
    if (H.tem('caminhada')) { denovo(['Bom Natal, Larissa! Manda um beijo pro moço de óculos.'], npcAtual(), 'caminhada'); return; }
    UI.falas(['Larissa! Hoje é folga, pode ir aproveitar.', 'Cadê o rapaz que te traz a pé todo dia? Vocês dois de mãos dadas... coisa mais linda.', 'L: Ele sumiu hoje cedo. Mas eu lembro bem desse caminho...', '~ lembrança ~', 'J: É o melhor caminho do meu dia.'], npcAtual(), () => MINI.jogar('caminhada', ok => { if (ok) H.ganhar('caminhada'); }));
  };

  // ---------- praça ----------
  H.bancoEncontro = () => {
    if (H.tem('praca')) { denovo(['O nosso banco.', 'L: Hoje sem viatura nenhuma. Que tédio.'], null, 'praca'); return; }
    UI.falas(['L: Foi aqui. O nosso primeiro encontro.', 'L: Ele tava sentado bem aqui, tentando parecer tranquilo...', 'L: ...aí do nada começou uma ronda de viatura. Uma, duas, cinco!', '~ lembrança ~', 'J: Vem, pode chegar! Só... cuidado com as lanternas!'], null, () => MINI.jogar('praca', ok => { if (ok) H.ganhar('praca'); }));
  };
  H.policial = () => {
    if (H.tem('praca')) UI.falas(['Aquele dia da ronda? Lembro sim!', 'Era treinamento. O rapaz de óculos ficou mais branco que a camiseta dele.'], npcAtual());
    else UI.falas(['Boa tarde, moça. Tudo tranquilo por aqui.', 'Engraçado... tenho a impressão de que já assustei você e um rapaz de óculos nessa praça uma vez.'], npcAtual());
  };

  // minigame já feito: depois da fala, oferece jogar de novo (sem ganhar a lembrança outra vez)
  function denovo(falas, npc, mini, semLembranca) {
    UI.falas(falas, npc, () => UI.escolha('Jogar de novo?', ['Sim!', 'Agora não'], i => {
      if (i !== 0) return;
      const vai = () => MINI.jogar(mini, () => {});
      if (semLembranca) vai(); else UI.lembranca(true, vai);
    }));
  }

  H.guarda = () => H.f.parede ? denovo(['O notebook ainda tá aqui no guarda-roupa.', 'L: A parede de novo? ...só se você aguentar a flexão.'], null, 'parede', true) : H.achar('moletom');

  // ---------- pomba ----------
  H.cida = () => {
    if (H.tem('pomba')) { denovo(['As pombinhas tão tão calminhas agora...', 'Acho que elas aprenderam a respeitar você, minha filha.'], npcAtual(), 'pombas'); return; }
    const cida = npcAtual();
    UI.falas(['Ô, menina! Quer me ajudar a dar milho pras pombinhas?', 'L: Pombas? Não, obrigada. Eu tenho história com pomba.', 'Ué! Que história, minha filha?', 'L: Foi assim...', '~ lembrança ~'], cida, () => {
      POMBA_RES.manter = true;
      MINI.jogar('pombas', () => {
        const e = POMBA_RES.espantadas;
        AUDIO.sfx('telefone'); UI.banner('Ligando pro João...', '', 1.6);
        setTimeout(() => UI.falas(['J: Alô? Oi, amor, tô no meio do trabalho aqui...', 'L: UMA POMBA ME ATACOU, AMOR!', 'J: Uma... pomba?', e > 5 ? 'L: Eu espantei ' + e + ' pombas sozinha! E aí veio a CHEFE delas!' : 'L: Ela veio DIRETO em mim! Do nada!', 'L: E VOCÊ NÃO TAVA AQUI PRA ME SALVAR!', 'J: Mas amor, eu tô trabalhando...', 'L: NÃO INTERESSA!', 'J: ...desculpa, amor. Da próxima vez eu enfrento a pomba por você. Prometo.', 'L: Acho bom.'], null, () => {
          POMBA_RES.manter = false;
          UI.lembranca(false, () => UI.falas(['Hahahaha! Pobre rapaz! Brigou com ele por causa de uma pomba!', 'L: Ele tinha que estar lá. Simples assim.'], cida, () => H.ganhar('pomba')));
        }), 1700);
      });
    });
  };

  // ---------- cores (loja) ----------
  H.tanaka = () => {
    if (H.tem('cores')) { UI.falas(['Arigatou! Manda um abraço pro rapaz de óculos.', 'Ele vem aqui toda semana comprar coisa da cor que você escolhe.'], npcAtual()); return; }
    UI.falas(['Irasshaimase! Bem-vinda!', 'Você é a moça q tava aqui aquele dia com o rapaz, né? Lembro de vocês dois!', 'Vcs tinham q escolher um presente com base em cor né? Gira a roleta ali do lado pra lembrar!'], npcAtual());
  };
  H.roleta = () => {
    if (H.tem('cores') || H.f.kitty) { denovo(['A roleta dos presentes.', 'Preto, vermelho, verde, azul e branco. Mais uma rodada?'], null, 'cores'); return; }
    UI.falas(['L: A roleta dos presentes...', '~ lembrança ~', 'J: A roleta escolhe uma cor e a gente dá um presente daquela cor pro outro.', 'L: Combinado. Mas nada de exagero, hein?', 'J: Claro. Imagina.'], null, () => MINI.jogar('cores', () => UI.lembranca(false, () => UI.falas(['L: "Nada de exagero".', 'L: Ela é do meu tamanho, João. E agora eu levo ela pra casa como?'], null, () => H.pegarKitty()))));
  };
  // a Kitty gigante: pegar na loja, carregar e soltar no quarto
  const KP = { w: 58, h: 60, kdx: 9.4, ldx: -19.4 };
  function animaKitty(o, quadros, fim) {
    const p = P(); p.oculto = true; p.andando = false;
    const ax = o.cx - KP.kdx, by = o.by, dur = .42; let t = 0;
    MUNDO.cutscene = {
      update(dt) { t += dt; if (t >= quadros.length * dur) { MUNDO.cutscene = null; p.oculto = false; fim(ax, by); } },
      draw(ctx, cx, cy) { const q = quadros[Math.min(quadros.length - 1, Math.floor(t / dur))]; OBJ.sombra(ctx, Math.round(ax - cx), Math.round(by - cy - 2), 18, 4); ctx.drawImage(ASSETS.img.kittyPega, q * KP.w, 0, KP.w, KP.h, Math.round(ax - KP.w / 2 - cx), Math.round(by - KP.h - cy), KP.w, KP.h); }
    };
  }
  function andarAte(x, y, cb) {
    const p = P();
    MUNDO.cutscene = { update(dt) { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 1.5) { p.x = x; p.y = y; p.andando = false; MUNDO.cutscene = null; cb(); return; } const v = Math.min(d, (p.id === 'larissaKitty' ? 60 : 85) * dt); p.x += dx / d * v; p.y += dy / d * v; p.andando = true; p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'dir' : 'esq') : (dy > 0 ? 'baixo' : 'cima'); } };
  }
  H.pegarKitty = () => {
    const o = MUNDO.objs.find(x => x.id === 'kitty'); if (!o) return;
    andarAte(o.cx - KP.kdx + KP.ldx, o.by, () => { H.f.kitty = 'pegando'; animaKitty(o, [0, 1, 2, 3], (ax, by) => {
      const p = P(); p.x = ax; p.y = by; p.dir = 'baixo'; p.id = 'larissaKitty'; p.folha = PERS.de('larissaKitty');
      H.f.kitty = 'carregando'; H.salvar();
      UI.falas(['L: Ufff... pesada!', 'L: Bora, Kitty. Lá pra casa.'], null, () => UI.objetivo(H.objetivo()));
    }); });
  };
  H.soltarKitty = () => {
    const o = MUNDO.objs.find(x => x.id === 'kittyCasa'); if (!o || MUNDO.cutscene) return;
    const p = P();
    andarAte(o.cx - KP.kdx, o.by, () => animaKitty(o, [4, 5, 6, 7], fim));
    function fim(ax, by) {
      p.id = 'larissa'; p.folha = PERS.de('larissa'); p.x = ax + KP.ldx; p.y = by; p.dir = 'dir';
      H.f.kitty = 'casa'; H.salvar(); PART.coracoes(o.cx, o.by - 30, 6); AUDIO.sfx('ok');
      UI.falas(['L: Pronto. Esse é o seu cantinho agora.', 'L: Do lado da minha cama, pra eu te ver todo dia.'], null, () => H.ganhar('cores'));
    }
  };
  H.falaKitty = () => H.f.kitty === 'casa' ? ['A Hello Kitty gigante, no cantinho dela.', 'L: Do meu tamanho. O João jura que foi a roleta.'] : H.tem('cores') ? ['A pelúcia gigante.', 'L: Ele não resistiu. Do tamanho de uma criança.'] : ['Uma Hello Kitty de pelúcia ENORME.', 'Tem uma etiqueta: "Reservada pra quem ganhar na roleta".'];

  // ---------- parque ----------
  H.parqueAberto = () => n() >= 4;
  H.parqueFechado = () => UI.falas(['L: O parque só abre mais tarde, quando escurecer.', 'L: Melhor achar mais lembranças por aqui primeiro. (' + n() + '/4)']);
  H.toninho = () => H.roda();
  H.roda = () => {
    if (H.tem('roda')) { denovo(['L: Uma vez por ano tá ótimo.', 'L: ...ou duas.'], null, 'roda'); return; }
    UI.falas(['Roda-gigante! A cabine rosa tá reservada pra você. O rapaz de óculos pagou adiantado.', 'L: Ele morre de medo de altura... e mesmo assim balançou a cabine inteira.', '~ lembrança ~', 'J: Eu balanço com cuidado. Prometo.', 'L: Não promete o que você não vai cumprir.'], { nome: 'Toninho', id: 'parque' }, () => MINI.jogar('roda', ok => { if (ok) H.ganhar('roda'); }));
  };
  H.latas = () => {
    if (H.tem('kuromi')) { denovo(['Barraca das latas.', H.f.kuromi === 'carregando' ? 'L: Essa aqui já tá no meu colo.' : 'L: A Kuromi já foi. Tá lá na minha cama.'], null, 'latas'); return; }
    UI.falas(['Derruba as latas e leva uma pelúcia!', 'L: Olha... uma Kuromi.', 'L: Foi o primeiro bichinho que ele me deu.', '~ lembrança ~', 'J: Deixa comigo. Essa é sua.'], { nome: 'Barraqueira', id: 'moca' }, () => MINI.jogar('latas', ok => { if (ok) pegarKuromi(); }));
  };
  // a Kuromi: pega na barraca, anda com ela no colo e deixa na cama antes do rodeio
  const KQ = { w: 55, h: 50, cx: 17.5 };
  function pegarKuromi() {
    const p = P(); p.oculto = true; p.andando = false; H.f.kuromi = 'pegando';
    const ax = p.x, by = p.y, dur = .5; let t = 0;
    setTimeout(() => AUDIO.sfx('pega'), 500);
    MUNDO.cutscene = {
      update(dt) { t += dt; if (t >= 4 * dur + .5) fim(); },
      draw(ctx, cx, cy) { const q = Math.min(3, Math.floor(t / dur)); OBJ.sombra(ctx, Math.round(ax - cx), Math.round(by - cy - 2), 9, 3); ctx.drawImage(ASSETS.img.kuromiPega, q * KQ.w, 0, KQ.w, KQ.h, Math.round(ax - KQ.cx - cx), Math.round(by - KQ.h + 1 - cy), KQ.w, KQ.h); if (q === 3 && Math.random() < .2) PART.coracoes(ax + 6, by - 30, 1); }
    };
    function fim() {
      MUNDO.cutscene = null; p.oculto = false; p.id = 'larissaKuromi'; p.folha = PERS.de('larissaKuromi'); p.dir = 'baixo';
      H.f.kuromi = 'carregando'; H.salvar();
      UI.falas(['L: Oi, Kuromi. Você vem comigo.'], null, () => { H.ganhar('kuromi'); });
    }
  }
  H.avisoKuromi = () => { if (H.f.kuromi === 'carregando' && H.tem('roda') && H.tem('kuromi') && !H.f.avisoKuromi) { H.f.avisoKuromi = true; UI.falas(['L: Pronto, o parque tá feito.', 'L: Vou deixar a Kuromi em casa. Na minha cama, que é o lugar dela.']); } };
  H.colocarKuromi = () => {
    const cama = MUNDO.objs.find(o => o.op.id === 'cama'); if (!cama || MUNDO.cutscene) return;
    const p = P();
    andarAte(cama.cx + 20, cama.by + 6, () => {
      p.oculto = true; p.andando = false;
      const passos = [[0, 600], [1, 550], [2, 650], [3, 700], [4, 700], [5, 800], [6, 900]]; let i = 0;
      MUNDO.cutscene = {};
      const vai = () => {
        if (i >= passos.length) {
          kuromiQ = null; MUNDO.cutscene = null; p.oculto = false; p.id = 'larissa'; p.folha = PERS.de('larissa'); p.dir = 'baixo';
          H.f.kuromi = 'casa'; H.salvar(); UI.objetivo(H.objetivo());
          UI.falas(['L: Pronto, Kuromi. Cuida da cama pra mim.', H.rodeioAberto() ? 'L: Agora sim... bora pro rodeio.' : !H.tem('mirante') ? 'L: E já escureceu... o mirante aqui do lado deve ter aberto.' : 'L: Agora falta pouco pro rodeio.']);
          return;
        }
        const [q, ms] = passos[i++]; kuromiQ = q;
        if (q === 2) { AUDIO.sfx('pega'); PART.coracoes(cama.cx + 10, cama.by - 50, 4); }
        if (q === 5) AUDIO.sfx('ok');
        setTimeout(vai, ms);
      };
      vai();
    });
  };
  // ---------- mirante ----------
  H.falaPlacaMirante = () => H.parqueAberto() ? ['MIRANTE', 'Elevador até o último andar. Caixa de vidro com vista pra cidade.'] : ['MIRANTE', '"Abre ao anoitecer, quando a cidade acende."'];
  H.mirante = () => {
    if (!H.parqueAberto()) { UI.falas(['O prédio do mirante.', 'L: Só abre quando escurecer. Diz que a vista à noite é outra coisa.']); return; }
    if (H.tem('mirante')) { denovo(['O elevador do mirante.', 'L: Subir de novo? ...tá bom. Tá bom, tá bom.'], null, 'mirante'); return; }
    UI.falas(['Um elevador até o último andar. Lá em cima, uma caixa de vidro pendurada sobre São Paulo.', 'L: Lembro desse dia. Eu jurava que tava tranquila.', '~ lembrança ~', 'J: É só vidro, amor. Aguenta até um elefante.', 'L: Eu não sou um elefante. E isso não me acalmou.'], null, () => MINI.jogar('mirante', ok => { if (ok) H.ganhar('mirante'); }));
  };
  H.falaAlgodao = () => { if (!H.f.algodao) { H.f.algodao = true; AUDIO.sfx('pega'); return ['Algodão doce! Esse é por conta da casa. O rapaz de óculos já pagou.', 'L: Rosa!', 'L: ...ele ia pedir pra dividir. Não ia ganhar.']; } return ['Volte sempre! Quer dizer... ano que vem.']; };

  // ---------- rodeio ----------
  H.rodeioAberto = () => n() >= CONTEUDO.memorias.length - 1;
  H.rodeioFechado = () => H.rodeioAberto() && H.f.kuromi === 'carregando' ? UI.falas(['L: Calma... primeiro deixar a Kuromi em casa.', 'L: Ela merece a minha cama, não um rodeio.']) : UI.falas(['L: O rodeio é a última parada. É lá que a gente virou a noite.', 'L: Falta achar ' + (CONTEUDO.memorias.length - 1 - n()) + ' lembrança(s) antes.']);
  H.falaPlacaRodeio = () => H.rodeioAberto() ? ['RODEIO >', 'Siga a estrada pra direita.'] : ['RODEIO >', 'Uma placa escrita à mão: "abre quando a noite for longa".'];
  H.cowboy = () => {
    if (H.f.touroFeito) { denovo(['Montou bonito, hein! Quer montar de novo?'], npcAtual(), 'touro', true); return; }
    UI.falas(['Ê, boi! Encara o touro mecânico, moça?', 'L: Encaro! Da outra vez o João segurou minhas coisas e torceu feito louco.'], npcAtual(), () => MINI.jogar('touro', ok => { H.f.touroFeito = true; H.salvar(); UI.falas([H.f.dancaFeito ? 'L: Ufa! Agora... a fogueira.' : 'L: Ufa! Agora bora dançar lá no palco.']); }));
  };
  H.danca = () => {
    if (H.f.dancaFeito) { denovo(['A pista de dança.', 'L: Minhas pernas ainda tão doendo. Mais uma?'], null, 'danca', true); return; }
    UI.falas(['A pista de dança. A sanfona já tá chorando.', 'L: O João sempre jura que não sabe dançar. E sempre dança.'], null, () => MINI.jogar('danca', ok => { H.f.dancaFeito = true; H.salvar(); UI.falas([H.f.touroFeito ? 'L: Ai, meus pés... Agora sim, a fogueira.' : 'L: Que delícia! Agora o touro mecânico.']); }));
  };
  H.falaTouro = () => ['O touro mecânico.', 'Ele parece calmo. Ele não é.'];
  H.falaPastel = () => ['Pastel!', 'L: Não, obrigada.', 'L: É massa com vento dentro. O João nunca entendeu.'];
  H.fogueira = () => {
    if (H.tem('rodeio')) { UI.falas(['A fogueira ainda tá quentinha.']); return; }
    if (!H.f.touroFeito || !H.f.dancaFeito) { UI.falas(['Uma fogueira gostosa.', 'L: Primeiro ' + (!H.f.touroFeito && !H.f.dancaFeito ? 'o touro e a dança' : !H.f.touroFeito ? 'o touro' : 'a dança lá no palco') + '. Depois eu sento aqui.']); return; }
    virarNoite();
  };
  function virarNoite() {
    UI.falas(['L: Foi aqui que a gente sentou aquela noite...', 'L: Conversando até não sei que horas.', '~ lembrança ~', 'J: Amor... o céu tá clareando.'], null, () => {
      MUNDO.cutscene = cenaNoite(); AUDIO.musica('noite');
    });
  }
  function cenaNoite() {
    const c = { t: 0, fase: 0 };
    const p = P();
    c.update = dt => {
      c.t += dt;
      if (c.t > 7 && c.fase === 0) { c.fase = 1; MUNDO.cutscene = null; UI.lembranca(false, () => H.ganhar('rodeio')); }
    };
    c.draw = (ctx, cx, cy, t) => {
      const k = clamp(c.t / 6.5, 0, 1);
      // céu acelerado: escuro -> roxo -> laranja
      const cor = k < .5 ? COR.mix('#1a1838', '#7b4ab8', k * 2) : COR.mix('#7b4ab8', '#f28c38', (k - .5) * 2);
      ctx.globalAlpha = .45; ctx.r(0, 0, N.W, N.H, cor); ctx.globalAlpha = 1;
      for (let i = 0; i < 30; i++) { const sx = (i * 47 + c.t * 30 * (1 + i % 3)) % N.W, sy = (i * 31) % (N.H * .5); if (k < .7) ctx.p(sx, sy, '#fff7ec'); }
      const hrs = ['22:00', '23:30', '01:00', '02:30', '04:00', '05:30'][Math.min(5, Math.floor(k * 6))];
      UI.caixa(ctx, N.W / 2 - 26, 56, 52, 18, '#1e1220', '#ffd25e'); FONTE.txt(ctx, hrs, N.W / 2, 61, '#ffd25e', { centro: true });
      if (Math.floor(c.t * 2) % 3 === 0) PART.coracoes(p.x, p.y - 36, 1);
    };
    return c;
  }

  // ---------- final: o João esperando em casa ----------
  H.arvoreGrande = () => UI.falas(H.tem('rodeio') ? ['A árvore de Natal da praça.', 'L: Agora é pra casa. Ele tá lá, eu sei.'] : ['A árvore de Natal da praça.', 'Tem uma estrela enorme lá em cima.']);
  H.finalPronto = () => H.tem('rodeio') && !H.f.final;
  H.noel = () => {
    if (H.f.final) { UI.falas(['Ho ho ho! Feliz Natal, Larissa!', 'Esse foi o melhor pedido de presente que eu já vi: um jogo inteirinho de lembranças.'], npcAtual()); return; }
    if (H.tem('rodeio')) { UI.falas(['Ho ho ho! Achou todas! Corre pra casa.', 'Tem um rapaz de óculos andando de um lado pro outro lá.'], npcAtual()); return; }
    if (!H.f.noelOi) { H.f.noelOi = true; UI.falas(['Ho ho ho! Larissa, né? Um rapaz de óculos me pediu pra ficar de olho em você hoje.', 'Ele disse que você ia aparecer procurando umas lembranças. Se precisar de dica, é só falar comigo.'], npcAtual()); return; }
    const dicas = {
      hamburguer: 'Tem um fogão na sua casa com saudade de um hambúrguer com molho demais.',
      caminhada: 'Tem uma moça na frente de um prédio lá em cima que vê vocês passando toda manhã.',
      praca: 'Tem um banco aqui na praça onde um rapaz ficou bem nervoso uma vez.',
      pomba: 'A Dona Cida, que dá milho pras pombas, precisa de uma ajudinha.',
      cores: 'Na loja do japonês tem uma roleta colorida e uma pelúcia gigante.',
      roda: 'No parque tem uma roda-gigante. Alguém vai balançar a cabine.',
      kuromi: 'No parque tem uma barraca de latas com uma pelúcia muito especial.',
      mirante: 'Tem um prédio alto lá embaixo, perto da sua casa. Dizem que de lá de cima dá pra ver a cidade inteira.',
      rodeio: 'A última lembrança tá no rodeio. Siga a placa, à direita da vila.'
    };
    const falta = CONTEUDO.memorias.filter(m => !H.tem(m.id) && dicas[m.id]);
    const parqueFalta = falta.find(m => (m.id === 'roda' || m.id === 'kuromi' || m.id === 'mirante'));
    let d = falta.filter(m => (m.id !== 'roda' && m.id !== 'kuromi' && m.id !== 'mirante') || H.parqueAberto()).filter(m => m.id !== 'rodeio' || H.rodeioAberto());
    if (!d.length && parqueFalta) d = [parqueFalta];
    const escolha = d[(H.f.dicaN = ((H.f.dicaN || 0) + 1)) % Math.max(1, d.length)];
    UI.falas(['Ho ho ho! Olá, Larissa. Já achou ' + n() + ' de ' + CONTEUDO.memorias.length + ' lembranças!', escolha ? dicas[escolha.id] : 'Continue explorando!'], npcAtual());
  };
  H.finalCasa = () => {
    if (H.f.final || H._finalRodando) return; H._finalRodando = true;
    const p = P(), j = MUNDO.ents.find(e => e.id === 'joao'); if (!j) { H._finalRodando = false; return; }
    MUNDO.cutscene = {}; UI.objetivo('');
    emote(p, 'exclama', 1); p.dir = 'cima'; j.dir = 'baixo';
    setTimeout(() => {
      emote(j, 'coracao', 1.4);
      UI.falas([
        'J: Achou todas, amor?',
        'L: Todas as ' + CONTEUDO.memorias.length + '. Você é muito bobo, sabia?',
        'J: Sei. Mas sou o seu bobo.',
        'J: Eu queria te dar um presente que não coubesse numa caixa... aí eu fiz um jogo.',
        'L: E você ainda mora aqui, né?',
        'J: Moro não. Só passo 7 dias por semana.',
        'L: Vem cá, seu bobo.'
      ], null, () => {
        // cafuné
        let i = 0; const x0 = j.x;
        const passo = () => {
          j.x = x0 + (i % 2 ? 1 : -1); AUDIO.sfx('cafune'); if (i % 2) PART.coracoes(j.x, j.y - 46, 2);
          if (++i < 10) setTimeout(passo, 120);
          else {
            j.x = x0; emote(j, 'gota', 1.2); emote(p, 'coracao', 1.4);
            UI.falas(['J: Ei! Meu cabelo!', 'L: Seu cabelo é meu. Igual essa casa é sua também.', 'J: Antes do presente final... lembra daquele vídeo da parede?', 'L: Não. Não, não, não. Da última vez você quase morreu.', 'J: Dessa vez eu tô preparado. Deixei o notebook no seu guarda-roupa.', '~ o João pega o notebook e dá o play ~'], null, () => MINI.jogar('parede', () => {
              H.f.parede = true; H.salvar();
              UI.falas(['J: Ai... minhas costas.', 'L: Valeu a pena?', 'J: Sempre vale.'], null, () => {
              AUDIO.musica('final'); PART.coracoes((p.x + j.x) / 2, p.y - 40, 14);
              UI.banner('Feliz Natal ♥', '', 2.4);
              setTimeout(() => MINI.carta(() => { H.f.final = true; H._finalRodando = false; MUNDO.cutscene = null; H.salvar(); UI.objetivo(H.objetivo()); MINI.creditos(() => UI.banner('Feliz Natal ♥', 'Pode continuar passeando', 4)); }), 2600);
              });
            }));
          }
        };
        passo();
      });
    }, 900);
  };

  // ---------- ganhar lembrança ----------
  H.ganhar = id => {
    if (H.tem(id)) return;
    H.mem.push(id); H.salvar();
    const m = mem(id);
    AUDIO.sfx('fanfarra');
    PART.coracoes(P().x, P().y - 20, 10);
    setTimeout(() => UI.abrirCartao(m, idx(id), () => {
      const antes = MUNDO.hora; H.atualizarHora(true); UI.objetivo(H.objetivo()); H.salvar();
      if (n() === 4 && !H.f.avisoParque) { H.f.avisoParque = true; UI.falas(['L: Escureceu um pouco... o parque já deve ter aberto!', 'L: Fica lá no norte da vila, passando o portal roxo.']); }
      if (id === 'roda' || id === 'kuromi') H.avisoKuromi();
      if (id === 'casa') UI.falas(['L: Bom, agora é achar o resto pela cidade. A porta é ali embaixo do corredor.']);
      if (id === 'rodeio') UI.falas(['L: Amanheceu. É Natal!', 'L: "Acha todas e volta pra casa"... tô indo, João.']);
    }), 350);
  };

  // ---------- carinho: cafuné e gatos ----------
  H.carinhoGato = g => {
    AUDIO.sfx('miau'); PART.coracoes(g.x, g.y - 10, 3);
    if (g.estado === 'dorme') { g.estado = 'senta'; g.t = 0; }
    const novo = !H.gatos.includes(g.id); if (novo) H.gatos.push(g.id);
    const tot = 4;
    if (novo && H.gatos.length === tot) UI.falas([g.nome + ' ronrona.', 'L: Fiz carinho em todos os gatos da cidade.', 'L: O João vai ficar com ciúmes.']);
    else UI.falas([g.nome + (g.estado === 'dorme' ? ' acordou e' : '') + ' ronrona bem alto.' + (novo ? ' (' + H.gatos.length + '/' + tot + ' gatos)' : '')]);
    H.salvar();
  };

  // ---------- falas soltas ----------
  H.criancas = q => UI.falas(q === 'menino' ? ['Tia! Sabia que o Papai Noel ali é o seu Arlindo da farmácia?', 'Não conta pra Bia.'] : ['Cadê o moço de óculos que anda sempre com você?', 'L: Sumiu. Mas deixou um monte de pistas.', 'Que legal! Tipo caça ao tesouro!'], npcAtual());
  H.falaTio = () => H.tem('pomba') ? ['Vi você espantando as pombas. Respeito.'] : ['A Dona Cida dá milho pra essas pombas desde 1987.', 'Elas são... organizadas.'];
  H.falaMoca = () => ['Feliz Natal! Cadê o seu namorado?', 'Vi ele passando cedinho, todo apressado, carregando um monte de coisa.'];
  H.falaPadaria = () => ['PADARIA', 'Fechada pra ceia. Na vitrine: panetone, rabanada e um chester gigante.'];
  H.falaPipoca = () => ['Pipoca doce ou salgada?', 'L: O João ia pedir as duas misturadas.', 'L: Ele é estranho. Mas é meu.'];
  function npcAtual() { const a = MUNDO.alvo && MUNDO.alvo.alvo; return a && a.nome ? a : null; }

  return H;
})();
