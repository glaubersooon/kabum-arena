// ===== Sons sintetizados (sem arquivos externos) =====
const Audio2 = (() => {
  let ctx = null, master = null, musicGain = null, noiseBuf = null, verb = null;
  // volumes separados (0 a 10): música de fundo, vozes dos personagens, efeitos e explosões das bombas
  const VOL = { music: 10, voice: 10, fx: 10, boom: 10 };
  let muted = false; // "Todos os sons" desligado: silencia tudo de uma vez, sem mexer nos volumes
  try { const s = JSON.parse(localStorage.getItem('kabum-som') || 'null'); if (s) { for (const k in VOL) if (s[k] >= 0 && s[k] <= 10) VOL[k] = s[k] | 0; muted = !!s.mute; } } catch (e) {}
  let musicOn = VOL.music > 0;
  const lvl = v => Math.pow(v / 10, 1.6);
  // cada tipo de som tem o seu canal (com o seu pedaço do eco); "bus" é o canal do som que está sendo criado agora
  const buses = {}, sends = {};
  let bus = null, cat = 'fx';
  const send = () => sends[cat];
  function onBus(c, fn) { const pc = cat, pb = bus; cat = c; bus = buses[c] || master; try { fn(); } finally { cat = pc; bus = pb; } }
  function applyVol() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(muted ? 0 : 0.62, t, 0.03);
    musicGain.gain.setTargetAtTime(0.22 * lvl(VOL.music), t, 0.03);
    for (const k of ['voice', 'fx', 'boom']) { buses[k].gain.setTargetAtTime(lvl(VOL[k]), t, 0.03); sends[k].gain.setTargetAtTime(lvl(VOL[k]), t, 0.03); }
  }

  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      // compressor no fim: vários sons juntos não estouram
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
      comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.62; master.connect(comp);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // eco curtinho (sala) para os efeitos ficarem mais cheios
      verb = ctx.createConvolver();
      const len = Math.floor(ctx.sampleRate * 0.9), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const b = ir.getChannelData(ch); for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      verb.buffer = ir;
      const wet = ctx.createGain(); wet.gain.value = 0.16; verb.connect(wet); wet.connect(master);
      for (const k of ['voice', 'fx', 'boom']) {
        buses[k] = ctx.createGain(); buses[k].connect(master);
        sends[k] = ctx.createGain(); sends[k].connect(verb);
        buses[k].gain.value = sends[k].gain.value = lvl(VOL[k]);
      }
      musicGain.gain.value = 0.22 * lvl(VOL.music);
      bus = buses.fx;
    } catch (e) { ctx = null; }
  }
  // saída com posição esquerda/direita e um pouco de eco
  function out(pan, wet = true) {
    let node = bus;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(bus); if (wet && verb) p.connect(send()); return p; }
    if (wet && verb) { const s = ctx.createGain(); s.connect(bus); s.connect(send()); return s; }
    return node;
  }

  function tone(freq, dur, type = 'square', vol = 0.3, slideTo = null, delay = 0, dest = null, attack = 0.005) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || bus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, f0, f1, delay = 0, type = 'lowpass', dest = null, q = 0.7) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || bus);
    s.start(t, Math.random() * 0.3); s.stop(t + dur);
  }

  // variação: cada som sai um pouquinho diferente (mais vivo, menos "robô")
  const rp = (a = 0.06) => 1 + (Math.random() * 2 - 1) * a;
  const pick = a => a[(Math.random() * a.length) | 0];
  const PENTA = [0, 2, 4, 7, 9, 12];
  let lastBoom = -1, combo = 0;
  const sfx = {
    // menus: "blip" que muda de nota a cada movimento (parece um xilofone)
    move()     { if (!ctx) return; const f = 660 * Math.pow(2, pick(PENTA) / 12); tone(f, 0.07, 'triangle', 0.18, f * 1.25); tone(f * 2, 0.04, 'sine', 0.05); },
    select()   { if (!ctx) return; const o = out(0); tone(784, 0.09, 'square', 0.09, null, 0, o); tone(784, 0.1, 'triangle', 0.22, null, 0, o); tone(1175, 0.16, 'triangle', 0.22, null, 0.07, o); tone(2350, 0.14, 'sine', 0.07, null, 0.08, o); tone(3136, 0.1, 'sine', 0.04, null, 0.12, o); },
    back()     { if (!ctx) return; tone(520, 0.08, 'triangle', 0.2, 420); tone(390, 0.14, 'triangle', 0.18, 240, 0.06); },
    // bomba no chão: "plóc!" de desenho + chiadinho do pavio acendendo
    place()    { if (!ctx) return; const o = out(0, false), k = rp(0.08); tone(300 * k, 0.05, 'sine', 0.5, 520 * k, 0, o, 0.002); tone(520 * k, 0.12, 'sine', 0.45, 160 * k, 0.04, o); noise(0.05, 0.2, 4500, 1800, 0, 'bandpass', o, 1.5); noise(0.18, 0.05, 7000, 9000, 0.06, 'highpass', o); },
    // chute: "fiuu-bóin"
    kick()     { if (!ctx) return; const o = out(0), k = rp(); noise(0.16, 0.25, 600, 4000, 0, 'bandpass', o, 1.2); tone(200 * k, 0.16, 'triangle', 0.38, 640 * k, 0.02, o); tone(400 * k, 0.12, 'sine', 0.12, 1300 * k, 0.04, o); },
    // explosão em camadas: estalo, estrondo, soco grave, chiado e pedrinhas.
    // Explosões em cadeia sobem de tom ("combo") e cada uma divide o volume para não estourar.
    boom(pan = 0) {
      if (!ctx) return;
      const now = ctx.currentTime;
      combo = now - lastBoom < 0.35 ? Math.min(combo + 1, 6) : 0; lastBoom = now;
      const o = out(pan * 0.7), k = rp(0.07) * (1 + combo * 0.06), v = 1 / (1 + combo * 0.3);
      noise(0.06, 0.9 * v, 7000, 3000, 0, 'lowpass', o);                       // estalo
      noise(0.9, 0.85 * v, 3000 * k, 60, 0.01, 'lowpass', o);                   // estrondo
      tone(150 * k, 0.35, 'sine', 0.95 * v, 38, 0, o, 0.002);                   // soco grave
      tone(75 * k, 0.8, 'triangle', 0.45 * v, 28, 0.03, o, 0.01);
      noise(0.35, 0.18 * v, 9000, 2500, 0.05, 'highpass', o);                   // chiado do fogo
      for (let i = 0; i < 5; i++) noise(0.04, 0.16 * v, 2500 + Math.random() * 3500, 900, 0.14 + Math.random() * 0.5, 'bandpass', o, 3); // pedrinhas
      if (combo >= 2) { const f = 520 * Math.pow(2, Math.min(combo, 6) * 2 / 12); tone(f, 0.12, 'square', 0.06, null, 0.05, o); tone(f * 1.5, 0.14, 'triangle', 0.1, null, 0.09, o); } // "plim" do combo
    },
    // power-up: arpejo alegre sorteado + brilhinhos
    powerup()  {
      if (!ctx) return; const o = out(0);
      const runs = [[0, 4, 7, 12, 16], [0, 7, 12, 16, 19], [0, 4, 7, 11, 14, 19], [0, 5, 9, 12, 17]], r = pick(runs), b = pick([523, 587, 659]);
      r.forEach((n, i) => { const f = b * Math.pow(2, n / 12); tone(f, 0.12, 'square', 0.07, null, i * 0.045, o); tone(f, 0.16, 'triangle', 0.18, null, i * 0.045, o); });
      tone(b * 4, 0.3, 'sine', 0.06, b * 6, r.length * 0.045, o);
      for (let i = 0; i < 5; i++) tone(2600 + Math.random() * 2600, 0.06, 'sine', 0.05, null, 0.22 + i * 0.045, o);
    },
    curse()    { if (!ctx) return; const o = out(0); tone(330, 0.7, 'sawtooth', 0.12, 70, 0, o, 0.02); tone(338, 0.7, 'sawtooth', 0.12, 66, 0, o, 0.02); tone(90, 0.6, 'sine', 0.3, 50, 0.05, o); [0, 0.18, 0.36].forEach((d, i) => tone(600 - i * 90, 0.15, 'triangle', 0.08, 500 - i * 90, d, o)); },
    // derrota: apito descendo (escorregador) + "uón uón uóóón" de trombone
    die()      {
      if (!ctx) return; const o = out(0);
      tone(1800, 0.45, 'sine', 0.14, 300, 0, o, 0.01);
      [[392, 370], [370, 349], [330, 262]].forEach(([a, b], i) => {
        const d = i === 2 ? 0.6 : 0.2, t0 = 0.4 + i * 0.22; tone(a, d, 'sawtooth', 0.12, b, t0, o, 0.02); tone(a / 2, d, 'triangle', 0.15, b / 2, t0, o, 0.02);
      });
    },
    shield()   { if (!ctx) return; const o = out(0); [1320, 1980, 2640].forEach((f, i) => tone(f, 0.6 - i * 0.12, 'sine', 0.18 - i * 0.04, null, i * 0.03, o)); tone(660, 0.25, 'triangle', 0.15, 1320, 0, o); noise(0.2, 0.12, 9000, 3000, 0, 'highpass', o); },
    // começo da rodada: "PREPARAR... (tic tic) JÁ!" com acorde e virada de bateria
    start()    {
      if (!ctx) return; const o = out(0);
      [0, 0.27, 0.54].forEach((d, i) => { tone(660 + i * 110, 0.08, 'square', 0.1, null, d, o); tone(660 + i * 110, 0.1, 'triangle', 0.2, null, d, o); });
      [523, 659, 784, 1046].forEach(f => { tone(f, 0.5, 'square', 0.07, null, 0.8, o); tone(f, 0.55, 'triangle', 0.14, null, 0.8, o); });
      tone(130, 0.35, 'sine', 0.6, 50, 0.8, o); noise(0.3, 0.3, 1500, 6000, 0.5, 'bandpass', o, 0.8); noise(0.4, 0.2, 8000, 3000, 0.8, 'highpass', o);
    },
    // vitória: fanfarra com bumbo e pratos
    win()      {
      if (!ctx) return; const o = out(0);
      const notes = [[523, 659], [659, 784], [784, 988], [1046, 1318], [880, 1109], [1046, 1318], [1175, 1568]];
      notes.forEach(([a, b], i) => {
        const d = i === notes.length - 1 ? 0.7 : 0.13, t0 = i < 4 ? i * 0.11 : 0.44 + (i - 4) * 0.16;
        tone(a, d, 'square', 0.09, null, t0, o); tone(b, d, 'triangle', 0.15, null, t0, o);
      });
      [0, 0.44, 0.92].forEach(t0 => { tone(120, 0.25, 'sine', 0.55, 45, t0, o); noise(0.5, 0.18, 9000, 4000, t0, 'highpass', o); });
      tone(130, 0.9, 'triangle', 0.3, null, 0.92, o);
    },
    boing()    { if (!ctx) return; const o = out(0), k = rp(); tone(180 * k, 0.45, 'triangle', 0.35, 760 * k, 0, o, 0.01); tone(360 * k, 0.4, 'sine', 0.12, 1500 * k, 0.02, o); tone(240, 0.3, 'sawtooth', 0.05, 90, 0.35, o); },
    // bipe de aviso antes da Pressa (o último é mais agudo e longo)
    warn(sec)  {
      if (!ctx) return; const o = out(0, false), last = sec <= 1;
      tone(last ? 1320 : 990, last ? 0.35 : 0.14, 'square', 0.12, null, 0, o); tone(last ? 1320 : 990, last ? 0.35 : 0.14, 'triangle', 0.22, null, 0, o);
      tone(last ? 660 : 495, 0.12, 'sine', 0.2, null, 0, o);
    },
    // Pressa: sirene "uí-ú uí-ú" + rufar de tambor
    hurry()    {
      if (!ctx) return; const o = out(0);
      for (let i = 0; i < 4; i++) { tone(i % 2 ? 700 : 950, 0.2, 'sawtooth', 0.08, i % 2 ? 950 : 700, i * 0.2, o); tone(i % 2 ? 700 : 950, 0.2, 'triangle', 0.14, i % 2 ? 950 : 700, i * 0.2, o); }
      for (let i = 0; i < 12; i++) noise(0.06, 0.08 + i * 0.012, 2200, 1200, i * 0.065, 'bandpass', o, 1);
    },
    bonk()     { if (!ctx) return; const o = out(0), k = rp(); noise(0.03, 0.4, 5000, 2000, 0, 'bandpass', o, 2); tone(1400 * k, 0.06, 'square', 0.14, 700, 0, o); tone(520 * k, 0.4, 'sine', 0.35, 1300 * k, 0.04, o); tone(780 * k, 0.35, 'triangle', 0.14, 1900 * k, 0.1, o); [0.3, 0.42, 0.54].forEach((d, i) => tone(1500 + i * 300, 0.05, 'sine', 0.06, null, d, o)); },
    thud()     { if (!ctx) return; const o = out(0), k = rp(0.1); tone(130 * k, 0.18, 'sine', 0.55, 45, 0, o); noise(0.15, 0.35, 900, 100, 0, 'lowpass', o); },
    // ovo chocando: "crec, crec, POC!" e um "piu-piu" limpinho do bichinho que nasceu
    // (antes era uma "voz" com filtros de vogal, que em alguns bichos saía como um grasnado esquisito)
    hatch(kind) {
      if (!ctx) return; const o = out(0);
      noise(0.04, 0.4, 4200, 2500, 0, "bandpass", o, 3); noise(0.04, 0.4, 3800, 2200, 0.12, "bandpass", o, 3);
      tone(500, 0.12, "sine", 0.4, 1200, 0.24, o); noise(0.08, 0.3, 6000, 2000, 0.24, "highpass", o);
      [1046, 1318, 1568].forEach((f, i) => tone(f, 0.12, "triangle", 0.12, null, 0.3 + i * 0.05, o));
      const pf = { pulo: 1250, turbo: 1000, chute: 1150, empurra: 880, fileira: 1400 }[kind] || 1100;
      [[0.44, 1, 1.3], [0.56, 1.15, 1.6]].forEach(([d, a, b]) => { tone(pf * a, 0.09, "sine", 0.16, pf * b, d, o, 0.01); tone(pf * a * 2, 0.06, "sine", 0.03, pf * b * 2, d, o, 0.01); });
    },
  };
  // bomba no chão e explosões vão para o volume "Bombas"; o resto, para "Efeitos"
  for (const k of Object.keys(sfx)) { const f = sfx[k], c = k === 'boom' || k === 'place' ? 'boom' : 'fx'; sfx[k] = (...a) => onBus(c, () => f(...a)); }

  // ---- Vozes dos personagens ----
  // Humanos: um "fio de voz" passa por filtros de vogal (formantes). Homens têm voz mais grave
  // e formantes mais baixos; mulheres, voz mais aguda e formantes mais altos.
  // Bichos: cada espécie tem o seu chamado próprio (miau, latidinho, grasnado, rugido, coaxar...).
  const VOWEL = { a: [800, 1250, 2600], e: [480, 1900, 2600], i: [300, 2300, 3000], o: [520, 900, 2500], u: [330, 780, 2400] };
  function syl(t0, dur, f0, f1, v0, v1, o) {
    if (!ctx) return;
    const t = ctx.currentTime + t0, fs = o.fs || 1;
    const osc = ctx.createOscillator(); osc.type = o.wave || 'sawtooth';
    osc.frequency.setValueAtTime(f0, t);
    if (o.peak) { osc.frequency.linearRampToValueAtTime(o.peak, t + dur * 0.35); osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); }
    else osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    if (o.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = o.vr || 8; lg.gain.value = o.vib * f0; l.connect(lg); lg.connect(osc.frequency);
      l.start(t); l.stop(t + dur + 0.05);
    }
    const g = ctx.createGain(), v = o.vol || 0.3, att = o.att || Math.min(0.025, dur * 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + att);
    g.gain.setValueAtTime(v, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let dest = bus;
    if (o.trem) { // tremor de volume (coaxar do sapo, "ééé" da ovelha)
      const tg = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      tg.gain.value = 1 - o.trem * 0.5; l.frequency.value = o.tr || 30; lg.gain.value = o.trem * 0.5;
      l.connect(lg); lg.connect(tg.gain); l.start(t); l.stop(t + dur + 0.05); tg.connect(bus); dest = tg;
    }
    g.connect(dest);
    if (o.raw) osc.connect(g);
    else for (let k = 0; k < 3; k++) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = [4, 7, 9][k];
      bp.frequency.setValueAtTime(VOWEL[v0][k] * fs, t); bp.frequency.linearRampToValueAtTime(VOWEL[v1][k] * fs, t + dur);
      const bg = ctx.createGain(); bg.gain.value = [2.6, 1.6, 0.7][k];
      osc.connect(bp); bp.connect(bg); bg.connect(g);
    }
    osc.start(t); osc.stop(t + dur + 0.05);
    if (o.noise) noise(dur, o.noise, o.nf0 || 1400, o.nf1 || 300, t0, o.nt || 'lowpass');
  }
  // Altura de cada pessoa (Hz). É voz de desenho animado: mais aguda e fofa que a voz real,
  // mas cada um com a sua (os homens mais graves, as mulheres mais agudas).
  const HUMANS = {
    joao: { f: 235, sex: 'm' }, bruno: { f: 180, sex: 'm' }, glauber: { f: 200, sex: 'm' }, rhavi: { f: 220, sex: 'm' }, gustavo: { f: 165, sex: 'm' },
    bianca: { f: 400, sex: 'f' }, giovanna: { f: 330, sex: 'f', vib: 0.05, vr: 7 }, regina: { f: 345, sex: 'f', vib: 0.03, vr: 6 },
    hingrid: { f: 410, sex: 'f' }, camila: { f: 370, sex: 'f' }, hemelly: { f: 420, sex: 'f' },
  };
  // Falas: sílabas inventadas, no estilo "blá-blá" de desenho.
  // [início, duração, altura início, altura fim (× f), vogal início, vogal fim, consoante, vibrato, pico (× f)]
  // Consoantes: b (boca fechada que abre de estalo), m/n (zumbidinho antes), w (sai do "u"), y (sai do "i"), '' (só a vogal).
  const LINES = {
    ouch:   [[0, 0.17, 1.55, 1.15, 'a', 'i', '', 0, 1.95]],                                        // "ai!"
    bonk:   [[0, 0.1, 1.35, 1.6, 'o', 'o', 'w'], [0.14, 0.45, 1.55, 0.85, 'o', 'u', 'w', 0.12]],  // "uó-óóu", tonto
    die:    [[0, 0.13, 1.5, 1.7, 'a', 'a', 'n'], [0.15, 0.6, 1.65, 0.7, 'o', 'u', 'n', 0.07]],    // "nã-nããooo"
    yay:    [[0, 0.09, 1.2, 1.4, 'e', 'e', 'y'], [0.11, 0.24, 1.55, 2.0, 'e', 'i', 'y']],          // "ie-iêê!"
    giggle: [[0, 0.065, 1.85, 1.7, 'i', 'i', 'y'], [0.09, 0.065, 1.75, 1.6, 'i', 'i', 'y'], [0.18, 0.065, 1.65, 1.5, 'i', 'i', 'y'], [0.27, 0.1, 1.6, 1.3, 'i', 'e', 'y']], // "hi-hi-hi-hi"
    ugh:    [[0, 0.28, 1.0, 0.8, 'm', 'u', 'm']],                                                  // "hmmm", emburrado
    hup:    [[0, 0.1, 1.3, 1.65, 'u', 'a', 'b']],                                                  // "bá!"
    win:    [[0, 0.11, 1.2, 1.45, 'u', 'u', 'w'], [0.14, 0.11, 1.4, 1.75, 'u', 'u', ''], [0.29, 0.42, 1.9, 2.3, 'u', 'i', 'w', 0.05]], // "u-hu-uuíí!"
  };
  // Uma sílaba de desenho: voz macia (triângulo) com um pouco de "serra" passando por 2 formantes suaves.
  // Não tem ruído nenhum (nada de chiado) e um filtro final tira a aspereza.
  function toon(t0, dur, p0, p1, v0, v1, c, o) {
    const t = ctx.currentTime + t0, end = t + dur, fs = o.fs, vol = o.vol;
    const cv = { b: 'm', m: 'm', n: 'm', w: 'u', y: 'i' }[c], cd = cv ? Math.min(0.035, dur * 0.3) : 0;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3400 * fs; lp.Q.value = 0.5;
    g.connect(lp); lp.connect(out(o.pan || 0));
    // volume: "m/n" começam com um zumbidinho baixo, "b" abre de estalo, as outras entram macias
    const att = c === 'b' ? 0.006 : 0.014 + cd * 0.6, hold = Math.max(t + cd + 0.03, t + dur * 0.65);
    g.gain.setValueAtTime(0.0001, t);
    if (c === 'm' || c === 'n') { g.gain.linearRampToValueAtTime(vol * 0.35, t + 0.012); g.gain.linearRampToValueAtTime(vol, t + cd + 0.015); }
    else g.gain.linearRampToValueAtTime(vol, t + att);
    g.gain.setValueAtTime(vol, Math.min(hold, end - 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    // altura: uma "escorregadinha" no começo (jeito de desenho), pico opcional e o final da frase
    const osc = ctx.createOscillator(), saw = ctx.createOscillator();
    osc.type = 'triangle'; saw.type = 'sawtooth';
    for (const x of [osc, saw]) {
      x.frequency.setValueAtTime(p0 * 0.9, t);
      x.frequency.exponentialRampToValueAtTime(p0, t + 0.03);
      if (o.peak) x.frequency.exponentialRampToValueAtTime(o.peak, t + Math.max(0.04, dur * 0.35));
      x.frequency.exponentialRampToValueAtTime(Math.max(40, p1), end);
    }
    if (o.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = o.vr || 6; lg.gain.value = o.vib * p0;
      l.connect(lg); lg.connect(osc.frequency); lg.connect(saw.frequency); l.start(t); l.stop(end + 0.05);
    }
    const body = ctx.createGain(); body.gain.value = 0.5; osc.connect(body); body.connect(g);
    for (let k = 0; k < 2; k++) { // a "boca": sai da consoante e vai da vogal inicial para a final
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = [3.5, 6][k];
      const F = v => VOWEL[v][k] * fs;
      bp.frequency.setValueAtTime(F(cv || v0), t);
      if (cv) bp.frequency.linearRampToValueAtTime(F(v0), t + cd);
      bp.frequency.linearRampToValueAtTime(F(v1), end);
      const bg = ctx.createGain(); bg.gain.value = [1.3, 0.8][k];
      saw.connect(bp); bp.connect(bg); bg.connect(g);
    }
    for (const x of [osc, saw]) { x.start(t); x.stop(end + 0.05); }
  }
  function human(H, line, jit) {
    const fs = H.sex === 'f' ? 1.25 : 1.05;
    for (const [t0, d, a, b, v0, v1, c, vib, pk] of LINES[line] || [])
      toon(t0, d, H.f * a * jit, H.f * b * jit, v0, v1, c, { fs, vol: 0.32, vib: vib || H.vib, vr: H.vr, peak: pk ? H.f * pk * jit : 0 });
  }
  // ---- Bichos: sons de verdade (latido, miado, rugido, coaxar...), em versão filhote ----
  // call(): um "chamado" em que a altura, a forma da boca (vogal) e o volume mudam ao longo do som,
  // com sopro de ar (deixa natural), rosnado (tremor rápido) e aspereza opcionais.
  // pts: [[fração do tempo, altura Hz, vogal, volume 0..1], ...]
  VOWEL.m = [260, 1000, 2300]; // boca fechada: "mmm" (começo do miau, do méé)
  const curves = {};
  function roughCurve(k) {
    if (curves[k]) return curves[k];
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return (curves[k] = c);
  }
  function call(t0, dur, pts, o = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + t0, end = t + dur, fs = o.fs || 1, vol = o.vol || 0.3;
    const dest = out(o.pan || 0);
    const g = ctx.createGain();
    // volume ao longo do som
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * (pts[0][3] == null ? 1 : pts[0][3]), t + (o.att || 0.012));
    for (let i = 1; i < pts.length; i++) g.gain.linearRampToValueAtTime(vol * Math.max(0.0001, pts[i][3] == null ? 1 : pts[i][3]), t + pts[i][0] * dur);
    g.gain.linearRampToValueAtTime(0.0001, end + 0.03);
    const stops = [];
    if (o.growl) { // tremor de volume: ronrom, rosnado, coaxar, "ééé" da ovelha
      const am = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      am.gain.value = 1 - o.growl * 0.5; l.frequency.value = o.gr || 30; lg.gain.value = o.growl * 0.5;
      l.connect(lg); lg.connect(am.gain); g.connect(am); am.connect(dest); stops.push(l);
    } else g.connect(dest);
    const src = ctx.createOscillator(); src.type = o.wave || 'sawtooth';
    src.frequency.setValueAtTime(pts[0][1], t);
    for (let i = 1; i < pts.length; i++) src.frequency.exponentialRampToValueAtTime(Math.max(30, pts[i][1]), t + Math.max(0.001, pts[i][0]) * dur);
    if (o.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = o.vr || 7; lg.gain.value = o.vib * pts[0][1]; l.connect(lg); lg.connect(src.frequency); stops.push(l);
    }
    stops.push(src);
    let s = src;
    if (o.drive) { const ws = ctx.createWaveShaper(); ws.curve = roughCurve(o.drive); src.connect(ws); s = ws; }
    let air = null;
    if (o.breath) {
      const nz = ctx.createBufferSource(); nz.buffer = noiseBuf; air = ctx.createGain(); air.gain.value = o.breath;
      nz.connect(air); nz.start(t, Math.random() * 0.4); nz.stop(end + 0.06);
    }
    if (o.raw) { s.connect(g); if (air) air.connect(g); }
    else for (let k = 0; k < 3; k++) { // filtros de vogal que seguem a "boca" de cada ponto
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = [5, 8, 10][k];
      bp.frequency.setValueAtTime(VOWEL[pts[0][2]][k] * fs, t);
      for (let i = 1; i < pts.length; i++) bp.frequency.linearRampToValueAtTime(VOWEL[pts[i][2]][k] * fs, t + pts[i][0] * dur);
      const bg = ctx.createGain(); bg.gain.value = [2.4, 1.5, 0.6][k];
      s.connect(bp); if (air) air.connect(bp); bp.connect(bg); bg.connect(g);
    }
    for (const n of stops) { n.start(t); n.stop(end + 0.06); }
  }
  // mew(): som de gato. pts: [[fração do tempo, altura Hz, abertura da boca 0..1, volume 0..1], ...]
  function mew(t0, d, pts, o = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + t0, end = t + d, vol = o.vol || 0.3, fs = o.fs || 1, at = f => t + f * d;
    const src = ctx.createOscillator(); src.type = 'sawtooth';
    src.frequency.setValueAtTime(pts[0][1], t);
    for (const p of pts.slice(1)) src.frequency.exponentialRampToValueAtTime(Math.max(40, p[1]), at(p[0]));
    const stops = [src];
    if (o.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = o.vr || 6; lg.gain.value = o.vib * pts[0][1]; l.connect(lg); lg.connect(src.frequency); stops.push(l);
    }
    // a boca: filtro passa-baixa ressonante. Fechado (600 Hz) ≈ "m"/"u"; aberto (3400 Hz) ≈ "a"
    const mouth = ctx.createBiquadFilter(); mouth.type = 'lowpass'; mouth.Q.value = o.q || 7;
    const op = m => (600 + m * 2800) * fs;
    mouth.frequency.setValueAtTime(op(pts[0][2]), t);
    for (const p of pts.slice(1)) mouth.frequency.linearRampToValueAtTime(op(p[2]), at(p[0]));
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5500; soft.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    pts.forEach((p, i) => g.gain.linearRampToValueAtTime(Math.max(0.0001, vol * p[3]), i ? at(p[0]) : t + 0.02));
    g.gain.linearRampToValueAtTime(0.0001, end + 0.02);
    src.connect(mouth); mouth.connect(soft); soft.connect(g);
    const dest = out(o.pan || 0);
    if (o.growl) { // ronrom/"mrrp": tremor rápido de volume
      const am = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      am.gain.value = 1 - o.growl * 0.5; l.frequency.value = o.gr || 28; lg.gain.value = o.growl * 0.5;
      l.connect(lg); lg.connect(am.gain); g.connect(am); am.connect(dest); stops.push(l);
    } else g.connect(dest);
    for (const n of stops) { n.start(t); n.stop(end + 0.06); }
  }
  const hiss = (t, d, v) => noise(d, v, 5000, 2500, t, 'highpass');
  const sniff = (t, v) => { noise(0.05, v, 2500, 1200, t, 'bandpass', null, 1.5); noise(0.05, v, 2500, 1200, t + 0.09, 'bandpass', null, 1.5); };

  // repertório de cada bicho: uma função por fala (ouch, bonk, die, yay, giggle, ugh, hup, win)
  const ANIMALS = {
    // cachorrinho: "au!" curto e fofo, ganido "cai!", chorinho, rosnadinho e uivo
    dog(f) {
      const bark = (t, p, d = 0.13, v = 0.34) => call(t, d, [[0, p * 0.8, 'u', 0.5], [0.22, p * 1.3, 'a', 1], [0.55, p * 1.12, 'a', 0.85], [1, p * 0.7, 'o', 0]], { fs: 1.25, vol: v, breath: 0.55, drive: 2.2, att: 0.006 });
      const yelp = (t, p, d = 0.2) => call(t, d, [[0, p * 1.7, 'i', 1], [0.3, p * 2.2, 'a', 1], [1, p * 1.25, 'u', 0]], { fs: 1.35, vol: 0.28, breath: 0.3, att: 0.005 });
      const whine = (t, p, d = 0.55, wob = 0.03) => call(t, d, [[0, p * 1.7, 'm', 0.4], [0.25, p * 2.2, 'i', 1], [0.8, p * 1.95, 'i', 0.8], [1, p * 1.4, 'u', 0]], { fs: 1.3, vol: 0.22, breath: 0.12, vib: wob, vr: 6, att: 0.04 });
      const growl = (t, p, d = 0.4) => call(t, d, [[0, p * 0.42, 'o', 0.8], [0.5, p * 0.46, 'o', 1], [1, p * 0.38, 'u', 0]], { fs: 0.95, vol: 0.3, growl: 0.9, gr: 27, drive: 3, breath: 0.4, att: 0.05 });
      return {
        ouch: () => yelp(0, f),
        bonk: () => whine(0, f, 0.75, 0.12),
        die: () => { yelp(0, f, 0.16); call(0.22, 1.2, [[0, f * 1.1, 'u', 0.4], [0.25, f * 1.85, 'o', 1], [0.75, f * 1.7, 'u', 0.9], [1, f * 1.0, 'u', 0]], { fs: 1.15, vol: 0.26, vib: 0.03, vr: 5, breath: 0.12, att: 0.1 }); },
        yay: () => { bark(0, f * 1.1); bark(0.19, f * 1.2); },
        giggle: () => { for (let i = 0; i < 3; i++) bark(i * 0.12, f * (1.25 + i * 0.05), 0.08, 0.26); },
        ugh: () => { growl(0, f); noise(0.4, 0.06, 1500, 400, 0.42, 'lowpass'); }, // e suspira, cansado
        hup: () => bark(0, f * 1.15, 0.11),
        win: () => { bark(0, f * 1.1); bark(0.18, f * 1.2); bark(0.36, f * 1.32); call(0.58, 0.6, [[0, f * 1.4, 'u', 0.5], [0.3, f * 2.0, 'o', 1], [1, f * 1.5, 'u', 0]], { fs: 1.15, vol: 0.24, vib: 0.03, vr: 6, breath: 0.1, att: 0.05 }); },
      };
    },
    // gatinho: "mi-a-u" com a boca abrindo e fechando, "mrrp" de ronrom, chiado quando se assusta
    // Miado: a "boca" é um filtro com ressonância que começa fechado (m), abre (i → a) e fecha (u),
    // enquanto a altura sobe e desce (cerca de 700 → 1000 → 600 Hz): "m-i-a-u".
    cat(f, siam) {
      const L = siam ? 1.3 : 1, q = siam ? 9 : 7, fs = siam ? 0.9 : 1; // siamesa: miado mais comprido e "nasal"
      const meow = (t, p, d = 0.5, endUp = 0, wob = 0.015, v = 0.3) => mew(t, d * L, [[0, p * 0.82, 0, 0.35], [0.15, p, 0.5, 1], [0.42, p * 1.2, 1, 1], [0.72, p * (1.05 + endUp * 0.25), 0.6, 0.85], [1, p * Math.max(0.4, 0.72 + endUp * 0.35), 0.05, 0]], { vol: v, q, fs, vib: wob, vr: 6 });
      const mrrp = (t, p, d = 0.2) => mew(t, d, [[0, p * 0.6, 0.1, 0.5], [0.5, p * 0.75, 0.35, 1], [1, p * 0.95, 0.5, 0]], { vol: 0.28, q: 4, fs, growl: 0.9, gr: 28 });
      return {
        ouch: () => { hiss(0, 0.08, 0.08); mew(0.03, 0.22, [[0, f * 1.1, 0.2, 0.6], [0.2, f * 1.45, 0.9, 1], [0.55, f * 1.3, 1, 0.9], [1, f * 0.9, 0.1, 0]], { vol: 0.3, q, fs }); }, // "MIAU!" assustado
        bonk: () => meow(0, f * 0.95, 0.8, -0.6, 0.08),
        die: () => meow(0, f, 1.0, -0.8, 0.03),
        yay: () => { mrrp(0, f); meow(0.22, f * 1.05, 0.42, 0.8); },
        giggle: () => { mrrp(0, f * 1.05, 0.16); mrrp(0.2, f * 1.15, 0.16); },
        ugh: () => mew(0, 0.45, [[0, f * 0.45, 0.15, 0.8], [0.6, f * 0.5, 0.25, 1], [1, f * 0.4, 0.05, 0]], { vol: 0.3, q: 4, fs, growl: 1, gr: 22 }),
        hup: () => meow(0, f * 1.15, 0.2, 0.3),
        win: () => { meow(0, f, 0.45, 0.2); meow(0.5, f * 1.15, 0.45, 0.5); mrrp(1.0, f * 1.2, 0.25); },
      };
    },
    // dragãozinho: "ráurr!" rouco com tremor, fumacinha e baforada de fogo nos momentos grandes
    dragon(f) {
      const roar = (t, p, d, v = 0.34, endK = 0.7) => {
        call(t, d, [[0, p * 0.8, 'o', 0.6], [0.25, p * 1.3, 'a', 1], [0.7, p * 1.12, 'a', 0.9], [1, p * endK, 'o', 0]], { fs: 0.85, vol: v, growl: 0.8, gr: 38, drive: 4, breath: 0.35, att: 0.02 });
        call(t, d, [[0, p * 0.4, 'o', 0.6], [0.3, p * 0.62, 'a', 1], [1, p * 0.36, 'u', 0]], { fs: 0.7, vol: v * 0.5, growl: 0.6, gr: 19, drive: 2, att: 0.03 }); // corpo grave
      };
      const puff = (t, d = 0.35) => { noise(d, 0.16, 1800, 5200, t, 'bandpass', null, 0.8); noise(d * 0.7, 0.08, 6000, 3000, t + 0.05, 'highpass'); };
      return {
        ouch: () => roar(0, f * 1.35, 0.22, 0.3, 0.9),
        bonk: () => call(0, 0.8, [[0, f * 1.4, 'a', 1], [0.5, f * 1.0, 'o', 0.9], [1, f * 0.7, 'u', 0]], { fs: 0.9, vol: 0.3, growl: 0.7, gr: 34, drive: 3, vib: 0.12, vr: 5, breath: 0.3 }),
        die: () => { roar(0, f * 1.05, 1.0, 0.34, 0.45); puff(0.9, 0.6); },
        yay: () => { roar(0, f * 1.2, 0.35); puff(0.3); },
        giggle: () => { for (let i = 0; i < 3; i++) call(i * 0.13, 0.1, [[0, f * 1.5, 'a', 1], [1, f * 1.2, 'o', 0]], { fs: 0.95, vol: 0.24, growl: 0.7, gr: 40, drive: 2.5, breath: 0.4, att: 0.005 }); },
        ugh: () => call(0, 0.5, [[0, f * 0.7, 'o', 0.8], [0.5, f * 0.75, 'o', 1], [1, f * 0.55, 'u', 0]], { fs: 0.8, vol: 0.32, growl: 1, gr: 24, drive: 4, breath: 0.4, att: 0.05 }),
        hup: () => roar(0, f * 1.3, 0.2, 0.28, 0.9),
        win: () => { roar(0, f * 1.15, 0.85, 0.36); puff(0.6, 0.6); },
      };
    },
    // raposinha: "iéc!" agudo, risadinha "ec-ec-ec" e uivo
    fox(f) {
      const yip = (t, p, d = 0.09, v = 0.3) => call(t, d, [[0, p * 1.1, 'e', 1], [0.3, p * 1.5, 'a', 1], [1, p * 0.9, 'a', 0]], { fs: 1.35, vol: v, breath: 0.4, drive: 1.6, att: 0.004 });
      const howl = (t, p, d, endK) => call(t, d, [[0, p * 0.9, 'u', 0.4], [0.3, p * 1.45, 'o', 1], [0.8, p * 1.3, 'u', 0.8], [1, p * endK, 'u', 0]], { fs: 1.2, vol: 0.26, vib: 0.04, vr: 5, breath: 0.15, att: 0.08 });
      return {
        ouch: () => yip(0, f * 1.25, 0.14),
        bonk: () => call(0, 0.7, [[0, f * 1.4, 'a', 1], [0.6, f * 1.0, 'o', 0.8], [1, f * 0.75, 'u', 0]], { fs: 1.25, vol: 0.26, vib: 0.12, vr: 5, breath: 0.2 }),
        die: () => howl(0, f, 1.1, 0.6),
        yay: () => { yip(0, f); yip(0.14, f * 1.15); },
        giggle: () => { for (let i = 0; i < 4; i++) yip(i * 0.085, f * (1.2 - i * 0.04), 0.06, 0.22); },
        ugh: () => call(0, 0.4, [[0, f * 0.45, 'o', 1], [1, f * 0.4, 'u', 0]], { fs: 1.0, vol: 0.26, growl: 0.9, gr: 30, drive: 2.5, breath: 0.35 }),
        hup: () => yip(0, f * 1.1),
        win: () => { yip(0, f); yip(0.13, f * 1.15); howl(0.3, f * 1.1, 0.7, 1.0); },
      };
    },
    // pinguim: grasnado "ãnk-ãnk-ããnk" (puxa e solta o ar)
    penguin(f) {
      const honk = (t, p, d, v = 0.26, endK = 0.9) => call(t, d, [[0, p, 'a', 1], [0.6, p * 1.05, 'e', 1], [1, p * endK, 'e', 0]], { fs: 0.95, vol: v, breath: 0.25, growl: 0.4, gr: 60, drive: 2, att: 0.008 });
      const bray = (t, p, n, lastD, endK) => { for (let i = 0; i < n; i++) honk(t + i * 0.12, p * (1 + i * 0.05) * (i % 2 ? 0.85 : 1), i === n - 1 ? lastD : 0.08, 0.24, i === n - 1 ? endK : 0.9); };
      return {
        ouch: () => honk(0, f * 1.4, 0.16, 0.28, 1.1),
        bonk: () => call(0, 0.7, [[0, f * 1.3, 'a', 1], [1, f * 0.8, 'e', 0]], { fs: 0.95, vol: 0.24, breath: 0.25, growl: 0.4, gr: 60, vib: 0.1, vr: 5 }),
        die: () => bray(0, f, 3, 0.7, 0.6),
        yay: () => bray(0, f * 1.15, 3, 0.25, 1.15),
        giggle: () => bray(0, f * 1.25, 4, 0.08, 0.9),
        ugh: () => honk(0, f * 0.85, 0.4, 0.26, 0.7),
        hup: () => honk(0, f * 1.2, 0.1),
        win: () => bray(0, f * 1.15, 5, 0.45, 1.2),
      };
    },
    // sapinho: "ríbit!" em pulsinhos (o tremor rápido faz o coaxar)
    frog(f) {
      const rib = (t, p, d, a, b, endK = 0.92) => call(t, d, [[0, p, a, 1], [1, p * endK, b, 0.2]], { wave: 'square', fs: 0.8, vol: 0.26, growl: 1, gr: 55, breath: 0.1, att: 0.006 });
      const ribbit = (t, p, k = 1) => { rib(t, p, 0.09 * k, 'i', 'u'); rib(t + 0.13 * k, p * 1.12, 0.12 * k, 'i', 'u', 0.9); };
      return {
        ouch: () => rib(0, f * 1.4, 0.16, 'a', 'i', 1.2),
        bonk: () => call(0, 0.7, [[0, f * 1.2, 'o', 1], [1, f * 0.8, 'u', 0]], { wave: 'square', fs: 0.8, vol: 0.24, growl: 1, gr: 40, vib: 0.1, vr: 4 }),
        die: () => call(0, 0.9, [[0, f * 1.1, 'o', 1], [0.6, f * 0.9, 'o', 0.8], [1, f * 0.6, 'u', 0]], { wave: 'square', fs: 0.75, vol: 0.28, growl: 1, gr: 32 }),
        yay: () => ribbit(0, f * 1.15),
        giggle: () => { for (let i = 0; i < 3; i++) rib(i * 0.11, f * (1.3 + i * 0.06), 0.07, 'i', 'i'); },
        ugh: () => rib(0, f * 0.8, 0.35, 'o', 'u', 0.85),
        hup: () => rib(0, f * 1.2, 0.09, 'i', 'u'),
        win: () => { ribbit(0, f * 1.1); ribbit(0.34, f * 1.25); },
      };
    },
    // ovelhinha: "mééé" tremido
    sheep(f) {
      const baa = (t, p, d, endK = 0.85, v = 0.28) => call(t, d, [[0, p * 0.9, 'm', 0.4], [0.12, p, 'e', 1], [0.8, p * 0.98, 'e', 0.9], [1, p * endK, 'e', 0]], { fs: 1.1, vol: v, growl: 0.9, gr: 10, vib: 0.04, vr: 10, breath: 0.12, att: 0.03 });
      return {
        ouch: () => baa(0, f * 1.35, 0.25, 1.05),
        bonk: () => call(0, 0.8, [[0, f * 1.2, 'e', 1], [1, f * 0.75, 'a', 0]], { fs: 1.1, vol: 0.26, growl: 0.9, gr: 8, vib: 0.12, vr: 4, breath: 0.12 }),
        die: () => baa(0, f, 1.0, 0.55),
        yay: () => { baa(0, f * 1.1, 0.25, 1.05); baa(0.3, f * 1.25, 0.35, 1.1); },
        giggle: () => { for (let i = 0; i < 3; i++) baa(i * 0.13, f * (1.25 + i * 0.05), 0.1, 1, 0.22); },
        ugh: () => baa(0, f * 0.85, 0.45, 0.7),
        hup: () => baa(0, f * 1.15, 0.16, 1.05),
        win: () => { baa(0, f * 1.1, 0.3, 1.05); baa(0.35, f * 1.3, 0.55, 1.15); },
      };
    },
    // tartaruguinha: resmungo calminho "hmm-hum" e um chiadinho quando leva susto
    turtle(f) {
      const hum = (t, p, d, endK = 0.9, v = 0.3) => call(t, d, [[0, p, 'm', 0.7], [0.5, p * 1.15, 'u', 1], [1, p * endK, 'm', 0]], { wave: 'triangle', fs: 0.85, vol: v, breath: 0.08, att: 0.05 });
      return {
        ouch: () => { hiss(0, 0.2, 0.14); hum(0.05, f * 1.4, 0.15, 1.1); },
        bonk: () => call(0, 0.8, [[0, f * 1.3, 'o', 1], [1, f * 0.8, 'u', 0]], { wave: 'triangle', fs: 0.85, vol: 0.3, vib: 0.12, vr: 4 }),
        die: () => { hum(0, f * 1.1, 0.4, 0.95); hum(0.45, f, 0.7, 0.6); },
        yay: () => { hum(0, f * 1.1, 0.18, 1.2); hum(0.22, f * 1.25, 0.25, 1.3); },
        giggle: () => { for (let i = 0; i < 3; i++) hum(i * 0.12, f * (1.3 + i * 0.05), 0.09, 1.05, 0.24); },
        ugh: () => { hum(0, f * 0.9, 0.5, 0.75); sniff(0.5, 0.05); },
        hup: () => hum(0, f * 1.2, 0.14, 1.15),
        win: () => { hum(0, f * 1.1, 0.2, 1.2); hum(0.24, f * 1.25, 0.2, 1.2); hum(0.48, f * 1.4, 0.4, 1.3); },
      };
    },
    // passarinho: "piu-piu" e trinados de verdade (assobios rápidos)
    bird(f) {
      const chirp = (t, p, up, d = 0.06, v = 0.14) => call(t, d, up ? [[0, p * 0.8, 'i', 1], [1, p * 1.45, 'i', 0.3]] : [[0, p * 1.45, 'i', 1], [1, p * 0.85, 'i', 0.3]], { wave: 'sine', raw: true, vol: v, att: 0.004 });
      const trill = (t, p, n, down) => { for (let i = 0; i < n; i++) chirp(t + i * 0.055, p * (1 + (down ? -1 : 1) * i * 0.03), i % 2 === 0, 0.045, 0.12); };
      return {
        ouch: () => chirp(0, f * 1.2, true, 0.12, 0.16),
        bonk: () => trill(0, f, 8, true),
        die: () => { chirp(0, f, false, 0.25); chirp(0.3, f * 0.8, false, 0.45); },
        yay: () => { chirp(0, f, true); chirp(0.09, f * 1.1, true); chirp(0.2, f * 1.15, false, 0.1); },
        giggle: () => trill(0, f * 1.05, 7, false),
        ugh: () => chirp(0, f * 0.8, false, 0.25),
        hup: () => chirp(0, f, true, 0.07),
        win: () => { trill(0, f, 6, false); chirp(0.4, f * 1.1, true, 0.1); chirp(0.52, f * 1.2, false, 0.25); },
      };
    },
  };
  // altura de cada espécie (filhotes: tudo um pouco mais agudo e fofo)
  const ANIMAL_F = { dog: 430, cat: 850, siamese: 720, fox: 600, penguin: 320, dragon: 190, frog: 170, sheep: 360, turtle: 150, bird: 2400 };
  const lastVoice = {};
  function voice(ch, line, force) {
    if (!ctx || !ch) return;
    const now = ctx.currentTime, key = ch.id;
    if (!force && lastVoice[key] && now - lastVoice[key] < 0.25) return;
    lastVoice[key] = now;
    const jit = 0.95 + Math.random() * 0.1;
    if (HUMANS[ch.id]) { human(HUMANS[ch.id], line, jit); return; }
    const kind = ch.id === 'natasha' ? 'siamese' : ch.kind;
    const make = ANIMALS[kind === 'siamese' ? 'cat' : kind];
    if (!make) { human({ f: 220, sex: 'f' }, line, jit); return; }
    const rep = make(ANIMAL_F[kind] * jit, kind === 'siamese');
    (rep[line] || rep.hup)();
  }

  // ===== Música: 3 músicas (menu, partida e Pressa) tocadas num sequenciador preso ao relógio do áudio =====
  // Cada música tem bateria, baixo, melodia e arpejo; as partes entram aos poucos e mudam a cada 4 compassos,
  // com virada de bateria no fim de cada parte. A da partida muda de tom a cada rodada.
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const bars = s => s.map(b => b.trim().split(/\s+/).map(x => x === '.' ? null : +x));
  const SONGS = {
    // menu: alegre e saltitante (Dó maior: Dó, Lá menor, Fá, Sol)
    menu: {
      bpm: 112, swing: 0.14, key: 60, prog: [[0, ''], [9, 'm'], [5, ''], [7, '']],
      kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.o.', bass: 'r..r..f.o..r.f..', arp: 'x.x.x.x.x.x.x.x.',
      mel: bars([
        '12 . 16 . 19 . 16 . 17 . 16 . 14 . 12 .', '12 . 16 . 21 . 19 . 16 . . . 12 14 16 .',
        '17 . 21 . 24 . 21 . 19 . 17 . 16 . 14 .', '14 . 19 . 23 . 21 . 19 . . . 14 . 11 .',
        '24 . 23 24 . 19 . 16 19 . 16 . 12 . . .', '21 . 19 21 . 16 . 12 16 . 19 . 21 . . .',
        '17 19 21 . 24 . 21 . 17 19 21 . 26 . 24 .', '23 . . 21 19 . . 17 14 . 16 . 19 . . .']),
      lead: 'square', leadVol: 0.16,
    },
    // partida: animada e com pegada (Lá menor: Lá m, Fá, Dó, Sol)
    game: {
      bpm: 134, swing: 0.06, key: 57, prog: [[0, 'm'], [8, ''], [3, ''], [10, '']],
      kick: 'x.....x.x...x...', snare: '....x.......x...', hat: 'xxx.xxx.xxx.xxxo', bass: 'r.ro.r.or.ro.rfo', arp: 'x.xxx.xxx.xxx.xx',
      mel: bars([
        '12 . 12 15 . 12 . 19 . 17 15 . 12 . 10 .', '12 . 12 15 . 17 . 20 . 19 17 . 15 . 12 .',
        '15 . 15 19 . 22 . 19 . 17 15 . 14 . 15 .', '14 . 17 . 22 . 17 . 14 . 10 . 14 15 17 .',
        '24 . 22 24 . 19 . 15 . 17 19 . 15 . 12 .', '20 . 19 20 . 15 . 12 . 15 17 . 19 . 20 .',
        '22 . 19 22 . 27 . 22 19 . 22 . 24 . 22 .', '26 . . 24 22 . . 19 17 . 14 . 17 19 22 .']),
      lead: 'square', leadVol: 0.15, intro: 1,
    },
    // Pressa: a mesma da partida, bem mais rápida, com bumbo reto e sirene
    hurry: {
      bpm: 162, swing: 0, key: 57, prog: [[0, 'm'], [8, ''], [3, ''], [10, '']],
      kick: 'x...x...x...x...', snare: '....x.......x.xx', hat: 'xoxoxoxoxoxoxoxo', bass: 'rorororororororo', arp: 'xxxxxxxxxxxxxxxx',
      mel: null, lead: 'sawtooth', leadVol: 0.1, siren: true,
    },
  };
  SONGS.hurry.mel = SONGS.game.mel;
  let song = null, songName = null, songBus = null, nextT = 0, sStep = 0, keyShift = 0, schedTimer = null;
  function stopSong() {
    clearInterval(schedTimer); schedTimer = null;
    if (songBus && ctx) { const b = songBus, t = ctx.currentTime; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0.0001, t + 0.08); setTimeout(() => b.disconnect(), 400); }
    songBus = null;
  }
  function startSong(name, delay = 0) {
    stopSong(); songName = name;
    if (!ctx || !musicOn || !name) return;
    song = SONGS[name]; sStep = 0; nextT = ctx.currentTime + 0.06 + delay;
    if (name === 'game') keyShift = [0, 2, -2, 3, -3][(Math.random() * 5) | 0]; // cada rodada num tom
    if (name === 'menu') keyShift = 0;
    songBus = ctx.createGain(); songBus.gain.value = 1; songBus.connect(musicGain);
    schedTimer = setInterval(schedule, 25);
  }
  function schedule() {
    if (!ctx || !song || !songBus) return;
    if (nextT < ctx.currentTime - 0.2) nextT = ctx.currentTime + 0.05; // aba ficou em segundo plano: pula em vez de embolar
    const spb = 60 / song.bpm / 4;
    while (nextT < ctx.currentTime + 0.12) {
      playStep(sStep, nextT, spb);
      nextT += spb * (sStep % 2 ? 1 - song.swing : 1 + song.swing);
      sStep++;
    }
  }
  // instrumentos (todos vão para songBus, que some suave quando a música troca)
  const at = t => Math.max(0, t - ctx.currentTime);
  function mKick(t, v = 1) { tone(150, 0.16, 'sine', 0.9 * v, 42, at(t), songBus, 0.002); }
  function mSnare(t, v = 1) { noise(0.12, 0.42 * v, 2400, 900, at(t), 'bandpass', songBus, 0.8); tone(210, 0.07, 'triangle', 0.3 * v, 150, at(t), songBus); }
  function mHat(t, open) { noise(open ? 0.14 : 0.035, open ? 0.16 : 0.13, 9000, 7000, at(t), 'highpass', songBus); }
  function mBass(t, m, d) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = mtof(m);
    f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(220, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(f); f.connect(g); g.connect(songBus); o.start(t); o.stop(t + d + 0.02);
  }
  function mLead(t, m, d) {
    const f = mtof(m);
    tone(f, d, song.lead, song.leadVol, null, at(t), songBus, 0.008);
    tone(f * 2, d * 0.7, 'triangle', song.leadVol * 0.35, null, at(t), songBus, 0.008);
  }
  function playStep(i, t, spb) {
    const S = song, st = i % 16, bar = Math.floor(i / 16), nb = S.prog.length;
    const ch = S.prog[bar % nb], phrase = Math.floor(bar / nb), key = S.key + keyShift;
    const root = key + ch[0], tones = [0, ch[1] === 'm' ? 3 : 4, 7];
    const fill = bar % (nb * 2) === nb * 2 - 1 && st >= 12; // virada no fim de cada parte
    const intro = S.intro && phrase < S.intro;
    // bateria
    if (S.kick[st] === 'x' && !(fill && st > 12)) mKick(t);
    if (fill) mSnare(t, 0.6 + (st - 12) * 0.15);
    else if (S.snare[st] === 'x') mSnare(t);
    if (!intro || st % 4 === 0) { if (S.hat[st] === 'x') mHat(t, false); else if (S.hat[st] === 'o') mHat(t, true); }
    // baixo
    const b = S.bass[st];
    if (b !== '.') mBass(t, root - 24 + (b === 'f' ? 7 : b === 'o' ? 12 : 0), spb * 1.6);
    // arpejo do acorde (entra na segunda volta)
    if (phrase >= 1 && S.arp[st] === 'x') {
      const n = root + 12 + tones[st % 3] + (st % 6 >= 3 ? 12 : 0);
      tone(mtof(n), spb * 0.9, 'triangle', 0.07, null, at(t), songBus);
    }
    // melodia (na partida, depois da introdução); alterna parte A e B
    if (S.mel && !intro) {
      const m = S.mel[(bar % (nb * 2))][st];
      if (m != null) mLead(t, key + m, spb * 1.7);
    }
    // sirene da Pressa a cada 2 compassos
    if (S.siren && st === 0 && bar % 2 === 0) { tone(mtof(key + 24), spb * 7, 'triangle', 0.08, mtof(key + 29), at(t), songBus, 0.05); tone(mtof(key + 29), spb * 7, 'triangle', 0.08, mtof(key + 24), at(t + spb * 8), songBus, 0.05); }
  }
  // compatível com o jogo: music(true) = música da partida, music(true, true) = Pressa, music(false) = para
  function music(play, fast = false) { if (play) startSong(fast ? 'hurry' : 'game', fast ? 0 : 0.85); else { stopSong(); songName = null; } }
  // telas de menu pedem a música do menu a cada quadro (só começa se já não estiver tocando)
  function want(name) { if (songName !== name || (!schedTimer && musicOn && ctx)) startSong(name); }
  function toggleMusic() { setVol('music', VOL.music > 0 ? 0 : 10); return musicOn; }
  // muda um volume (0 a 10), guarda no aparelho e aplica na hora
  function setVol(k, v) {
    if (!(k in VOL)) return;
    VOL[k] = Math.max(0, Math.min(10, v | 0));
    save();
    applyVol();
    const on = VOL.music > 0;
    if (on !== musicOn) { musicOn = on; if (!musicOn) { const n = songName; stopSong(); songName = n; } else if (songName) startSong(songName); }
  }
  function save() { try { localStorage.setItem('kabum-som', JSON.stringify(Object.assign({ mute: muted }, VOL))); } catch (e) {} }
  // liga/desliga todos os sons de uma vez (os volumes de cada tipo ficam guardados)
  function setMute(on) { muted = !!on; save(); applyVol(); }

  // jogo fora da tela (tela bloqueada, outro app ou aba): silencia tudo; ao voltar, o som volta
  let slept = false;
  function sleep(on) {
    if (!ctx) return;
    if (on && ctx.state === 'running') { slept = true; ctx.suspend().catch(() => {}); }
    else if (!on && slept) { slept = false; ctx.resume().catch(() => {}); }
  }
  const voiceOut = (...a) => onBus('voice', () => voice(...a));
  return { unlock, sleep, sfx, voice: voiceOut, music, want, toggleMusic, setVol, vol: k => VOL[k], setMute, get muted() { return muted; }, get musicOn() { return musicOn; }, get ready() { return !!ctx && ctx.state === 'running'; } };
})();
