// ===== Sons sintetizados (sem arquivos externos) =====
// Tudo é criado na hora com Web Audio. Caminho do som:
// canais (vozes / efeitos / bombas / música) → master → polimento (tira o grave inútil e o agudo ardido)
// → compressor (cola a mixagem) → limitador (nada estoura, nem com 10 bombas juntas).
const Audio2 = (() => {
  let ctx = null, master = null, musicGain = null, duck = null, noiseBuf = null, brownBuf = null, verb = null;
  let echoIn = null, echoDelay = null;
  // volumes separados (0 a 10): música de fundo, vozes dos personagens, efeitos e explosões das bombas
  const VOL = { music: 10, voice: 10, fx: 10, boom: 10 };
  let muted = false; // "Todos os sons" desligado: silencia tudo de uma vez, sem mexer nos volumes
  try { const s = JSON.parse(localStorage.getItem('kabum-som') || 'null'); if (s) { for (const k in VOL) if (s[k] >= 0 && s[k] <= 10) VOL[k] = s[k] | 0; muted = !!s.mute; } } catch (e) {}
  let musicOn = VOL.music > 0;
  const lvl = v => Math.pow(v / 10, 1.6);
  const MASTER = 0.53, MUSIC = 0.2;
  // cada tipo de som tem o seu canal (com o seu pedaço do eco); "bus" é o canal do som que está sendo criado agora
  const buses = {}, sends = {};
  let bus = null, cat = 'fx';
  const send = () => sends[cat];
  function onBus(c, fn) { const pc = cat, pb = bus; cat = c; bus = buses[c] || master; try { if (ctx) fn(); } catch (e) {} finally { cat = pc; bus = pb; } }
  function applyVol() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(muted ? 0 : MASTER, t, 0.03);
    musicGain.gain.setTargetAtTime(MUSIC * lvl(VOL.music), t, 0.03);
    for (const k of ['voice', 'fx', 'boom']) { buses[k].gain.setTargetAtTime(lvl(VOL[k]), t, 0.03); sends[k].gain.setTargetAtTime(lvl(VOL[k]), t, 0.03); }
  }

  // ruído pronto (feito uma vez só e reaproveitado por todos os sons). "brown" = ruído grave e macio (estrondo).
  function makeNoise(sec, brown) {
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0, peak = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last; } else d[i] = w; }
    const m = 512; // emenda o fim no começo: dá para tocar em loop sem estalo
    for (let i = 0; i < m; i++) { const k = i / m, j = n - m + i; d[j] = d[j] * (1 - k) + d[i] * k; }
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (brown && peak) for (let i = 0; i < n; i++) d[i] /= peak;
    return b;
  }
  // eco de sala: cauda estéreo que vai ficando mais escura (som caro, sem chiado metálico)
  function makeRoom(sec) {
    const sr = ctx.sampleRate, len = Math.floor(sr * sec), pre = Math.floor(sr * 0.012), ir = ctx.createBuffer(2, len, sr);
    const target = sr * 0.9 / 21; // mesma energia do eco antigo (o volume do "molhado" continua igual)
    for (let c = 0; c < 2; c++) {
      const b = ir.getChannelData(c); let lp = 0, e = 0;
      for (let i = pre; i < len; i++) {
        const x = (i - pre) / (len - pre), k = 0.75 - 0.6 * x;
        lp += k * ((Math.random() * 2 - 1) - lp);
        b[i] = lp * Math.exp(-5 * x) * (1 - x); e += b[i] * b[i];
      }
      const g = Math.sqrt(target / (e || 1)); for (let i = 0; i < len; i++) b[i] *= g;
    }
    return ir;
  }

  function unlock() {
    if (ctx) { if (ctx.state === 'suspended' && ctx.resume) { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const filt = (type, f, q, gain) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (gain != null) b.gain.value = gain; return b; };
      // polimento final: corta o grave que só embola (< 30 Hz) e abaixa um pouco o agudo ardido (> 7 kHz)
      const hp = filt('highpass', 30, 0.7), shelf = filt('highshelf', 7000, null, -4);
      // compressor: vários sons juntos não estouram
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
      // limitador: o último guarda, segura picos (explosões em cadeia) antes da caixa de som
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12;
      hp.connect(shelf); shelf.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = muted ? 0 : MASTER; master.connect(hp);
      // música: passa por um "duck" (abaixa um tiquinho quando explode uma bomba, como nos jogos grandes)
      duck = ctx.createGain(); duck.gain.value = 1; duck.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = MUSIC * lvl(VOL.music); musicGain.connect(duck);
      // eco rítmico da música (repete a melodia baixinho, no tempo da música)
      echoIn = ctx.createGain(); echoDelay = ctx.createDelay(1.0); echoDelay.delayTime.value = 0.3;
      const eLp = filt('lowpass', 2400, 0.5), eFb = ctx.createGain(), eOut = ctx.createGain(); eFb.gain.value = 0.3; eOut.gain.value = 0.5;
      echoIn.connect(echoDelay); echoDelay.connect(eLp); eLp.connect(eFb); eFb.connect(echoDelay); eLp.connect(eOut); eOut.connect(musicGain);
      noiseBuf = makeNoise(2, false); brownBuf = makeNoise(2, true);
      verb = ctx.createConvolver(); verb.buffer = makeRoom(1.3);
      const wet = ctx.createGain(); wet.gain.value = 0.16; verb.connect(wet); wet.connect(master);
      for (const k of ['voice', 'fx', 'boom']) {
        buses[k] = ctx.createGain(); buses[k].connect(master);
        sends[k] = ctx.createGain(); sends[k].connect(verb);
        buses[k].gain.value = sends[k].gain.value = lvl(VOL[k]);
      }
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
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || bus);
    s.start(t, Math.random() * 1.5); s.stop(t + dur);
  }

  // ruído com ataque macio e filtro que varre (f0 → fm → f1). Usa os buffers prontos.
  function nz(o) {
    const t = ctx.currentTime + (o.delay || 0), dur = o.dur, v = o.vol, att = o.att || 0.002;
    const s = ctx.createBufferSource(); s.buffer = o.brown ? brownBuf : noiseBuf; s.loop = true;
    if (o.rate) s.playbackRate.value = o.rate;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass'; f.Q.value = o.q || 0.7;
    f.frequency.setValueAtTime(o.f0, t);
    if (o.fm) f.frequency.exponentialRampToValueAtTime(o.fm, t + (o.fmT || dur * 0.5));
    f.frequency.exponentialRampToValueAtTime(o.f1 || o.f0, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att);
    if (o.hold) g.gain.setValueAtTime(v, t + att + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(o.dest || bus);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02);
  }

  // nota "de verdade": 1 ou mais osciladores (levemente desafinados = coro), filtro que abre/fecha e envelope
  function syn(f, dur, o = {}) {
    const t = ctx.currentTime + (o.delay || 0), end = t + dur, att = o.att || 0.004, rel = o.rel || 0;
    const types = o.types || [o.type || 'triangle'], n = types.length, v = (o.vol || 0.2) / n;
    const g = ctx.createGain(); g.connect(o.dest || bus);
    let head = g;
    if (o.lp) {
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = o.q || 0.7;
      fl.frequency.setValueAtTime(o.lp0 || o.lp, t);
      if (o.lp0) fl.frequency.exponentialRampToValueAtTime(o.lp, t + (o.lpT || 0.06));
      if (o.lp1) fl.frequency.exponentialRampToValueAtTime(o.lp1, end);
      fl.connect(g); head = fl;
    }
    types.forEach((ty, i) => {
      const x = ctx.createOscillator(); x.type = ty;
      x.frequency.setValueAtTime(f, t);
      if (n > 1 && o.det) x.detune.value = (i - (n - 1) / 2) * o.det;
      if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, t + (o.toT || dur));
      x.connect(head); x.start(t); x.stop(end + rel + 0.03);
    });
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + att);
    if (o.sus != null) {
      const s = Math.max(0.0001, v * o.sus);
      g.gain.exponentialRampToValueAtTime(s, t + Math.min(dur * 0.9, att + (o.dec || 0.1)));
      g.gain.setValueAtTime(s, end);
      g.gain.exponentialRampToValueAtTime(0.0001, end + Math.max(0.02, rel));
    } else g.gain.exponentialRampToValueAtTime(0.0001, end);
  }
  // sino / xilofone limpinho: fundamental + harmônicos que somem mais rápido (brilho sem ser ardido)
  function bell(f, dur, vol, delay = 0, dest = null, parts = 3) {
    syn(f, dur, { type: 'sine', vol, delay, dest, att: 0.002 });
    if (parts > 1) syn(f * 2, dur * 0.45, { type: 'sine', vol: vol * 0.3, delay, dest, att: 0.002 });
    if (parts > 2) syn(f * 3, dur * 0.18, { type: 'sine', vol: vol * 0.12, delay, dest, att: 0.001 });
  }
  // metais de fanfarra: 2 serras desafinadas e um filtro que "abre" no ataque (como um trompete)
  function brass(f, dur, vol, delay = 0, dest = null) {
    syn(f, dur, { types: ['sawtooth', 'sawtooth'], det: 10, vol, delay, dest, att: 0.018, lp: Math.min(f * 4.5, 4200), lp0: f * 1.1, lpT: 0.05, lp1: Math.min(f * 2, 2400), q: 1.1, sus: 0.7, dec: 0.12, rel: 0.12 });
  }
  // prato: ruído agudo com cauda longa, filtrado para não arder
  function crash(vol, delay = 0, dest = null, dur = 1.4) {
    nz({ dur, vol, f0: 9000, f1: 5000, type: 'bandpass', q: 0.5, delay, dest, att: 0.003 });
    nz({ dur: dur * 0.5, vol: vol * 0.7, f0: 4500, f1: 3000, type: 'bandpass', q: 0.8, delay, dest, att: 0.002 });
  }

  // limite de polifonia: no máximo "max" cópias de um som tocando ao mesmo tempo
  const live = {};
  function slot(name, max, dur) {
    const now = ctx.currentTime, a = (live[name] = (live[name] || []).filter(e => e > now));
    if (a.length >= max) return false;
    a.push(now + dur); return true;
  }
  // intervalo mínimo entre repetições (ex.: rolar o menu bem rápido não vira metralhadora)
  const lastT = {};
  function gap(name, s) { const now = ctx.currentTime; if (lastT[name] != null && now >= lastT[name] && now - lastT[name] < s) return false; lastT[name] = now; return true; }
  // abaixa a música um pouquinho (e devolve devagar) quando algo grande acontece
  function duckMusic(depth, rec) {
    if (!duck) return;
    const t = ctx.currentTime, g = duck.gain, cur = g.value;
    g.cancelScheduledValues(t); g.setValueAtTime(cur, t);
    g.linearRampToValueAtTime(Math.min(cur, depth), t + 0.02); g.setTargetAtTime(1, t + 0.12, rec);
  }

  // variação: cada som sai um pouquinho diferente (mais vivo, menos "robô")
  const rp = (a = 0.06) => 1 + (Math.random() * 2 - 1) * a;
  const pick = a => a[(Math.random() * a.length) | 0];
  const PENTA = [0, 2, 4, 7, 9, 12];
  let lastBoom = -1, combo = 0;
  const sfx = {
    // menus: "toc" de marimba que muda de nota a cada movimento
    move()     {
      if (!gap('move', 0.03)) return; const o = out(0), f = 587 * Math.pow(2, pick(PENTA) / 12);
      syn(f, 0.14, { type: 'sine', vol: 0.11, dest: o, att: 0.002 });
      syn(f * 4, 0.025, { type: 'sine', vol: 0.03, dest: o, att: 0.001 });   // batidinha da baqueta
      syn(f / 2, 0.08, { type: 'triangle', vol: 0.05, dest: o, att: 0.002 }); // corpo
    },
    // escolher: dois sininhos subindo, com corpo e brilho
    select()   {
      if (!gap('select', 0.04)) return; const o = out(0);
      syn(392, 0.16, { type: 'triangle', vol: 0.12, dest: o, att: 0.002 });
      bell(784, 0.3, 0.15, 0, o); bell(1175, 0.45, 0.15, 0.065, o);
      nz({ dur: 0.18, vol: 0.025, f0: 8000, f1: 9000, type: 'highpass', delay: 0.06, att: 0.01, dest: o });
    },
    // voltar: duas notas macias descendo
    back()     {
      if (!gap('back', 0.04)) return; const o = out(0);
      syn(659, 0.1, { type: 'triangle', vol: 0.17, to: 600, dest: o, att: 0.003 });
      syn(440, 0.2, { type: 'triangle', vol: 0.16, to: 400, delay: 0.07, dest: o, att: 0.003 });
      syn(220, 0.14, { type: 'sine', vol: 0.08, delay: 0.07, dest: o });
    },
    // bomba no chão: "plóc!" de desenho + chiadinho do pavio acendendo
    place()    {
      if (!gap('place', 0.03)) return; const o = out(0, false), k = rp(0.08);
      tone(300 * k, 0.05, 'sine', 0.5, 520 * k, 0, o, 0.002); tone(520 * k, 0.12, 'sine', 0.45, 160 * k, 0.04, o);
      tone(150 * k, 0.1, 'sine', 0.25, 90, 0.04, o); // peso no chão
      noise(0.05, 0.16, 4500, 1800, 0, 'bandpass', o, 1.5); noise(0.18, 0.04, 7000, 9000, 0.06, 'highpass', o);
    },
    // chute: "fiuu-bóin"
    kick()     { if (!gap('kick', 0.04)) return; const o = out(0), k = rp(); nz({ dur: 0.18, vol: 0.22, f0: 600, fm: 3500, f1: 2000, type: 'bandpass', q: 1.2, att: 0.03, dest: o }); tone(200 * k, 0.16, 'triangle', 0.36, 640 * k, 0.02, o); tone(400 * k, 0.12, 'sine', 0.1, 1300 * k, 0.04, o); },
    // explosão em camadas: estalo, soco grave, corpo, cauda rolando, brasas e o "ar" do fogo.
    // Explosões em cadeia sobem de tom ("combo") e dividem o volume. No máximo 3 explosões completas
    // ao mesmo tempo; as outras saem numa versão leve (não pesa a TV e não vira uma parede de ruído).
    boom(pan = 0) {
      const now = ctx.currentTime;
      combo = now - lastBoom < 0.35 ? Math.min(combo + 1, 6) : 0; lastBoom = now;
      const full = slot('boom', 3, 0.7);
      if (!full && !slot('boomL', 4, 0.3)) return;
      const o = out(pan * 0.7), k = rp(0.07) * (1 + combo * 0.05), v = 1 / (1 + combo * 0.3);
      nz({ dur: 0.07, vol: 0.75 * v, f0: 6500, f1: 2500, att: 0.001, dest: o });                        // estalo
      syn(130 * k, 0.4, { type: 'sine', vol: 0.85 * v, to: 36, toT: 0.3, att: 0.002, dest: o });         // soco grave
      if (!full) { nz({ dur: 0.45, vol: 0.8 * v, f0: 2200 * k, f1: 120, brown: true, att: 0.004, dest: o }); return; }
      syn(65 * k, 0.75, { type: 'triangle', vol: 0.4 * v, to: 30, att: 0.01, delay: 0.02, dest: o });   // tremor
      nz({ dur: 0.95, vol: 0.95 * v, f0: 3200 * k, f1: 90, brown: true, att: 0.003, dest: o });           // corpo
      nz({ dur: 1.7, vol: 0.55 * v, f0: 420, f1: 60, brown: true, att: 0.06, delay: 0.04, rate: 0.7, dest: o }); // cauda rolando
      nz({ dur: 0.4, vol: 0.1 * v, f0: 7000, f1: 2500, type: 'highpass', att: 0.02, delay: 0.04, dest: o });     // ar do fogo
      for (let i = 0; i < 3; i++) noise(0.04, 0.12 * v, 2000 + Math.random() * 3000, 800, 0.15 + Math.random() * 0.45, 'bandpass', o, 3); // brasas
      if (combo >= 2) { const f = 659 * Math.pow(2, Math.min(combo, 6) * 2 / 12); bell(f, 0.22, 0.08, 0.05, o, 2); bell(f * 1.5, 0.3, 0.08, 0.1, o, 2); } // "plim" do combo
      duckMusic(0.6, 0.3);
    },
    // power-up: arpejo de sininhos sorteado + brilho subindo
    powerup()  {
      if (!slot('pow', 2, 0.6)) return; const o = out(0);
      const runs = [[0, 4, 7, 12, 16], [0, 7, 12, 16, 19], [0, 4, 7, 11, 14, 19], [0, 5, 9, 12, 17]], r = pick(runs), b = pick([523, 587, 659]);
      r.forEach((n, i) => { const f = b * Math.pow(2, n / 12); bell(f, 0.24, 0.13, i * 0.045, o, 2); syn(f, 0.1, { type: 'triangle', vol: 0.08, delay: i * 0.045, dest: o }); });
      const e = r.length * 0.045;
      nz({ dur: 0.45, vol: 0.05, f0: 2500, fm: 8000, fmT: 0.25, f1: 6000, type: 'bandpass', q: 2, att: 0.12, delay: 0.05, dest: o });
      bell(b * 4, 0.4, 0.05, e, o, 1);
      for (let i = 0; i < 3; i++) bell(2600 + Math.random() * 1600, 0.1, 0.035, e + 0.03 + i * 0.05, o, 1);
    },
    // caveira: acorde assombrado descendo (serras abafadas, nada de chiado)
    curse()    {
      const o = out(0);
      syn(330, 0.75, { types: ['sawtooth', 'sawtooth'], det: 35, vol: 0.2, to: 70, lp: 1500, lp1: 300, q: 2.5, att: 0.02, dest: o });
      syn(90, 0.6, { type: 'sine', vol: 0.3, to: 50, delay: 0.05, dest: o });
      [0, 0.18, 0.36].forEach((d, i) => tone(600 - i * 90, 0.15, 'triangle', 0.08, 500 - i * 90, d, o));
    },
    // derrota: apito descendo (escorregador) + "uón uón uóóón" de trombone com surdina
    die()      {
      const o = out(0);
      syn(1500, 0.45, { type: 'sine', vol: 0.12, to: 280, att: 0.01, dest: o });
      [[392, 370], [370, 349], [330, 262]].forEach(([a, b], i) => {
        const d = i === 2 ? 0.65 : 0.2, t0 = 0.4 + i * 0.22;
        syn(a, d, { types: ['sawtooth', 'sawtooth'], det: 8, vol: 0.15, to: b, lp: 1500, lp0: 350, lpT: 0.07, lp1: 450, q: 2, att: 0.02, delay: t0, dest: o });
        syn(a / 2, d, { type: 'triangle', vol: 0.14, to: b / 2, att: 0.02, delay: t0, dest: o });
      });
    },
    // escudo: cristal brilhando
    shield()   {
      const o = out(0);
      [1320, 1980, 2640].forEach((f, i) => syn(f, 0.6 - i * 0.12, { type: 'sine', vol: 0.15 - i * 0.035, delay: i * 0.03, att: 0.003, dest: o }));
      syn(660, 0.25, { type: 'triangle', vol: 0.14, to: 1320, dest: o });
      nz({ dur: 0.35, vol: 0.06, f0: 4000, fm: 9000, f1: 7000, type: 'bandpass', q: 1.5, att: 0.05, dest: o });
    },
    // começo da rodada: "PREPARAR... (tic tic) JÁ!" com acorde de metais, subida e prato
    start()    {
      const o = out(0);
      [0, 0.27, 0.54].forEach((d, i) => { bell(660 + i * 110, 0.16, 0.16, d, o, 2); syn(330 + i * 55, 0.08, { type: 'triangle', vol: 0.1, delay: d, dest: o }); });
      nz({ dur: 0.42, vol: 0.12, f0: 700, f1: 5000, type: 'bandpass', q: 0.8, att: 0.35, delay: 0.4, dest: o }); // subida
      [523, 659, 784].forEach(f => brass(f, 0.45, 0.13, 0.8, o));
      bell(1046, 0.6, 0.1, 0.8, o);
      syn(130, 0.4, { type: 'sine', vol: 0.6, to: 45, att: 0.002, delay: 0.8, dest: o });
      crash(0.1, 0.8, o, 1.1);
    },
    // vitória (e campeão): fanfarra de metais "tã-tã-tã-TÃÃ", tímpanos, prato e brilhos no final
    win()      {
      const o = out(0);
      const mel = [[392, 0, 0.1], [523, 0.11, 0.1], [659, 0.22, 0.1], [784, 0.33, 0.24], [659, 0.6, 0.11], [784, 0.73, 0.95]];
      mel.forEach(([f, t0, d]) => { brass(f, d, 0.2, t0, o); syn(f * 2, d * 0.8, { type: 'triangle', vol: 0.04, delay: t0, att: 0.01, dest: o }); });
      [262, 330, 392].forEach(f => brass(f, 0.24, 0.1, 0.33, o));           // acorde no "TÃ"
      [262, 330, 392, 523].forEach(f => brass(f, 0.95, 0.09, 0.73, o));     // acorde final
      [[98, 0], [98, 0.33], [131, 0.73]].forEach(([f, t0]) => syn(f, 0.5, { type: 'sine', vol: 0.5, to: f * 0.8, att: 0.003, delay: t0, dest: o })); // tímpanos
      for (let i = 0; i < 5; i++) syn(98, 0.09, { type: 'sine', vol: 0.12 + i * 0.04, att: 0.003, delay: 0.5 + i * 0.045, dest: o }); // rufar
      crash(0.09, 0.33, o, 0.7); crash(0.12, 0.73, o, 1.6);
      [1568, 2093, 2637, 3136].forEach((f, i) => bell(f, 0.35, 0.05, 0.9 + i * 0.07, o, 2)); // brilhos
    },
    boing()    { if (!gap('boing', 0.05)) return; const o = out(0), k = rp(); tone(180 * k, 0.45, 'triangle', 0.35, 760 * k, 0, o, 0.01); tone(360 * k, 0.4, 'sine', 0.12, 1500 * k, 0.02, o); syn(240, 0.3, { type: 'sawtooth', vol: 0.05, to: 90, lp: 900, delay: 0.35, dest: o }); },
    // bipe de aviso antes da Pressa (o último é mais agudo e longo)
    warn(sec)  {
      const o = out(0, false), last = sec <= 1, f = last ? 1320 : 990, d = last ? 0.35 : 0.14;
      syn(f, d, { types: ['square', 'triangle'], vol: 0.24, lp: 3500, att: 0.003, dest: o });
      syn(f / 2, 0.12, { type: 'sine', vol: 0.2, dest: o });
    },
    // Pressa: sirene "uí-ú uí-ú" + rufar de tambor
    hurry()    {
      const o = out(0);
      for (let i = 0; i < 4; i++) { const a = i % 2 ? 700 : 950, b = i % 2 ? 950 : 700; syn(a, 0.2, { types: ['sawtooth', 'triangle'], vol: 0.1, to: b, lp: 2500, delay: i * 0.2, att: 0.01, dest: o }); }
      for (let i = 0; i < 12; i++) noise(0.06, 0.08 + i * 0.012, 2200, 1200, i * 0.065, 'bandpass', o, 1);
      syn(110, 0.5, { type: 'sine', vol: 0.22, to: 40, delay: 0.78, att: 0.003, dest: o }); crash(0.05, 0.78, o, 0.9);
    },
    bonk()     { if (!gap('bonk', 0.05)) return; const o = out(0), k = rp(); noise(0.03, 0.35, 5000, 2000, 0, 'bandpass', o, 2); syn(1400 * k, 0.06, { type: 'square', vol: 0.12, to: 700, lp: 3500, dest: o }); tone(520 * k, 0.4, 'sine', 0.35, 1300 * k, 0.04, o); tone(780 * k, 0.35, 'triangle', 0.14, 1900 * k, 0.1, o); [0.3, 0.42, 0.54].forEach((d, i) => bell(1500 + i * 300, 0.08, 0.06, d, o, 1)); },
    thud()     { if (!gap('thud', 0.04)) return; const o = out(0), k = rp(0.1); tone(130 * k, 0.18, 'sine', 0.55, 45, 0, o); noise(0.15, 0.35, 900, 100, 0, 'lowpass', o); },
    // ovo chocando: "crec, crec, POC!" e um "piu-piu" limpinho do bichinho que nasceu
    // (antes era uma "voz" com filtros de vogal, que em alguns bichos saía como um grasnado esquisito)
    hatch(kind) {
      const o = out(0);
      noise(0.04, 0.4, 4200, 2500, 0, "bandpass", o, 3); noise(0.04, 0.4, 3800, 2200, 0.12, "bandpass", o, 3);
      tone(500, 0.12, "sine", 0.4, 1200, 0.24, o); noise(0.08, 0.3, 6000, 2000, 0.24, "highpass", o);
      [1046, 1318, 1568].forEach((f, i) => tone(f, 0.12, "triangle", 0.12, null, 0.3 + i * 0.05, o));
      const pf = { pulo: 1250, turbo: 1000, chute: 1150, empurra: 880, fileira: 1400 }[kind] || 1100;
      [[0.44, 1, 1.3], [0.56, 1.15, 1.6]].forEach(([d, a, b]) => { tone(pf * a, 0.09, "sine", 0.16, pf * b, d, o, 0.01); tone(pf * a * 2, 0.06, "sine", 0.03, pf * b * 2, d, o, 0.01); });
    },
    // transição entre telas: "fuuush" curto e macio, passando da esquerda para a direita
    whoosh()   {
      if (!gap('whoosh', 0.08)) return;
      const t = ctx.currentTime; let dest = out(0);
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.setValueAtTime(-0.5, t); p.pan.linearRampToValueAtTime(0.5, t + 0.3); p.connect(bus); p.connect(send()); dest = p; }
      nz({ dur: 0.32, vol: 0.34, f0: 300, fm: 1700, fmT: 0.17, f1: 500, type: 'bandpass', q: 0.9, att: 0.15, dest });
      nz({ dur: 0.28, vol: 0.05, f0: 2500, fm: 6000, fmT: 0.16, f1: 3000, type: 'bandpass', q: 1.5, att: 0.14, delay: 0.02, dest }); // ar
      syn(150, 0.3, { type: 'sine', vol: 0.07, to: 85, att: 0.12, dest });                                                         // corpo
    },
    // cartão de prêmio aparecendo: "plim!" brilhante e curto
    award()    {
      if (!gap('award', 0.05)) return; const o = out(0);
      syn(523, 0.22, { type: 'triangle', vol: 0.08, att: 0.002, dest: o });
      bell(1568, 0.4, 0.11, 0, o); bell(2093, 0.65, 0.14, 0.055, o);
      nz({ dur: 0.25, vol: 0.022, f0: 8000, f1: 10000, type: 'highpass', att: 0.01, delay: 0.05, dest: o });
    },
    // portal mágico: "vuuíp!" subindo, com coro brilhante e cintilado no final
    warp()     {
      if (!gap('warp', 0.08)) return; const o = out(0), k = rp(0.04);
      syn(330 * k, 0.34, { types: ['triangle', 'triangle'], det: 14, vol: 0.2, to: 1760 * k, toT: 0.3, att: 0.03, dest: o });
      syn(660 * k, 0.3, { type: 'sine', vol: 0.06, to: 3520 * k, toT: 0.28, att: 0.04, dest: o });
      nz({ dur: 0.34, vol: 0.05, f0: 1500, fm: 7000, fmT: 0.28, f1: 6000, type: 'bandpass', q: 2.5, att: 0.12, dest: o });
      [2093, 2637, 3136].forEach((f, i) => bell(f * k, 0.12, 0.035, 0.2 + i * 0.045, o, 1));
    },
  };
  // bomba no chão e explosões vão para o volume "Bombas"; o resto, para "Efeitos".
  // Tudo passa por onBus, que não faz nada (e nunca dá erro) enquanto o áudio não foi liberado.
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
    joao: { f: 235, sex: 'm' }, bruno: { f: 180, sex: 'm' }, glauber: { f: 200, sex: 'm' }, rhavi: { f: 220, sex: 'm' }, gustavo: { f: 165, sex: 'm' }, gustavinho: { f: 390, sex: 'm', vib: 0.03, vr: 11 },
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
    // gato raivoso: rosnado grave e chiado "fffsss"
    angry(f) {
      const L = ANIMALS.cat(f, true);
      const gr = (t, p, d = 0.4) => mew(t, d, [[0, p * 0.5, 0.15, 0.6], [0.4, p * 0.62, 0.45, 1], [1, p * 0.45, 0.1, 0]], { vol: 0.32, q: 4, fs: 0.85, growl: 1, gr: 26 });
      const mad = (t, p, d = 0.45) => mew(t, d, [[0, p * 0.9, 0.2, 0.5], [0.3, p * 1.35, 1, 1], [0.7, p * 1.25, 0.9, 1], [1, p * 0.8, 0.2, 0]], { vol: 0.3, q: 6, fs: 0.9, growl: 0.7, gr: 34 });
      return Object.assign({}, L, {
        bonk: () => { hiss(0, 0.18, 0.12); mad(0.1, f * 0.9, 0.6); },
        yay: () => { gr(0, f, 0.22); mad(0.2, f * 1.1, 0.35); },
        giggle: () => gr(0, f * 0.9, 0.4),
        hup: () => { hiss(0, 0.16, 0.1); gr(0.02, f * 1.2, 0.2); },
        win: () => { gr(0, f, 0.35); mad(0.35, f * 1.2, 0.6); hiss(0.95, 0.25, 0.1); },
      });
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
  const ANIMAL_F = { dog: 430, cat: 850, siamese: 720, pinguca: 640, raivoso: 520, fox: 600, penguin: 320, dragon: 190, frog: 170, sheep: 360, turtle: 150, bird: 2400 };
  const lastVoice = {};
  function voice(ch, line, force) {
    if (!ctx || !ch) return;
    const now = ctx.currentTime, key = ch.id;
    if (!force && lastVoice[key] && now - lastVoice[key] < 0.25) return;
    lastVoice[key] = now;
    const jit = 0.95 + Math.random() * 0.1;
    if (HUMANS[ch.id]) { human(HUMANS[ch.id], line, jit); return; }
    const kind = ch.id === 'natasha' ? 'siamese' : ch.tipsy ? 'pinguca' : ch.angry ? 'raivoso' : ch.kind;
    const make = ANIMALS[kind === 'siamese' || kind === 'pinguca' ? 'cat' : kind === 'raivoso' ? 'angry' : kind];
    if (!make) { human({ f: 220, sex: 'f' }, line, jit); return; }
    const rep = make(ANIMAL_F[kind] * jit, kind === 'siamese' || kind === 'pinguca');
    (rep[line] || rep.hup)();
  }

  // ===== Música: 3 músicas (menu, partida e Pressa) tocadas num sequenciador preso ao relógio do áudio =====
  // Cada música tem bateria, baixo, "cama" de acordes (pad), arpejo e melodia com eco no tempo.
  // Para não cansar, a música tem partes: "full" (tudo), "groove" (sem melodia, arpejo em destaque)
  // e "break" (respiro: só acordes, arpejo e bumbo leve). Virada de bateria e prato nas trocas de parte.
  // A da partida muda de tom a cada rodada.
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
      lead: 'square', leadVol: 0.2, leadCut: 2600, echo: 0.28, pad: 0.05,
      form: ['full', 'full', 'groove', 'break'],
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
      lead: 'square', leadVol: 0.19, leadCut: 2800, echo: 0.2, pad: 0.04, intro: 1,
      form: ['full', 'full', 'full', 'full', 'groove', 'break'],
    },
    // Pressa: a mesma da partida, bem mais rápida, com bumbo reto e sirene
    hurry: {
      bpm: 162, swing: 0, key: 57, prog: [[0, 'm'], [8, ''], [3, ''], [10, '']],
      kick: 'x...x...x...x...', snare: '....x.......x.xx', hat: 'xoxoxoxoxoxoxoxo', bass: 'rorororororororo', arp: 'x.xxx.xxx.xxx.xx',
      mel: null, lead: 'sawtooth', leadVol: 0.14, leadCut: 2400, echo: 0.12, pad: 0.035, siren: true,
      form: ['full'],
    },
  };
  SONGS.hurry.mel = SONGS.game.mel;
  let song = null, songName = null, songBus = null, chn = null, nextT = 0, sStep = 0, keyShift = 0, schedTimer = null;
  function stopSong() {
    clearInterval(schedTimer); schedTimer = null;
    if (songBus && ctx) {
      const b = songBus, s = chn && chn.send, t = ctx.currentTime;
      for (const x of [b, s]) if (x) { x.gain.cancelScheduledValues(t); x.gain.setValueAtTime(x.gain.value, t); x.gain.linearRampToValueAtTime(0.0001, t + 0.08); }
      setTimeout(() => { try { b.disconnect(); if (s) s.disconnect(); } catch (e) {} }, 400);
    }
    songBus = null; chn = null;
  }
  function startSong(name, delay = 0) {
    stopSong(); songName = name;
    if (!ctx || !musicOn || !name) return;
    try {
      song = SONGS[name]; sStep = 0; nextT = ctx.currentTime + 0.06 + delay;
      if (name === 'game') keyShift = [0, 2, -2, 3, -3][(Math.random() * 5) | 0]; // cada rodada num tom
      if (name === 'menu') keyShift = 0;
      songBus = ctx.createGain(); songBus.gain.value = 1; songBus.connect(musicGain);
      // canais fixos da música (criados uma vez por música, não por nota): cada instrumento tem o seu filtro
      const f = (type, fr, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; b.connect(songBus); return b; };
      chn = { lead: f('lowpass', song.leadCut, 0.7), arp: f('lowpass', 2200, 0.6), pad: f('lowpass', 950, 0.6), hat: f('highpass', 7000, 0.7), send: ctx.createGain() };
      chn.send.gain.value = song.echo; chn.lead.connect(chn.send); chn.arp.connect(chn.send); chn.send.connect(echoIn);
      echoDelay.delayTime.setValueAtTime(60 / song.bpm * 0.75, ctx.currentTime); // eco de 3/16 (pontuado)
      schedTimer = setInterval(schedule, 25);
    } catch (e) { stopSong(); }
  }
  function schedule() {
    if (!ctx || !song || !songBus) return;
    if (nextT < ctx.currentTime - 0.2) nextT = ctx.currentTime + 0.05; // aba ficou em segundo plano: pula em vez de embolar
    const spb = 60 / song.bpm / 4;
    try {
      while (nextT < ctx.currentTime + 0.12) {
        playStep(sStep, nextT, spb);
        nextT += spb * (sStep % 2 ? 1 - song.swing : 1 + song.swing);
        sStep++;
      }
    } catch (e) { nextT = ctx.currentTime + 0.1; }
  }
  // instrumentos (todos vão para songBus, que some suave quando a música troca)
  const at = t => Math.max(0, t - ctx.currentTime);
  function mKick(t, v = 1) { tone(150, 0.17, 'sine', 0.9 * v, 42, at(t), songBus, 0.002); }
  function mSnare(t, v = 1) { noise(0.13, 0.36 * v, 3200, 1100, at(t), 'bandpass', songBus, 0.7); tone(200, 0.08, 'triangle', 0.3 * v, 150, at(t), songBus); }
  function mHat(t, open, v = 1) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), d = open ? 0.16 : 0.04;
    s.buffer = noiseBuf; s.loop = true;
    g.gain.setValueAtTime((open ? 0.13 : 0.11) * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(g); g.connect(chn.hat); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.01);
  }
  function mCrash(t) { crash(0.07, at(t), songBus, 1.3); }
  function mBass(t, m, d) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = mtof(m);
    f.type = 'lowpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(200, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(f); f.connect(g); g.connect(songBus); o.start(t); o.stop(t + d + 0.02);
  }
  // melodia: 2 osciladores levemente desafinados (coro) num canal com filtro e eco
  function mLead(t, m, d, v = 1, type = song.lead) {
    const fr = mtof(m), g = ctx.createGain(), V = song.leadVol * v * 0.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(V, t + 0.01);
    g.gain.exponentialRampToValueAtTime(V * 0.55, t + d * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.connect(chn.lead);
    for (const det of [-6, 6]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = fr; o.detune.value = det; o.connect(g); o.start(t); o.stop(t + d + 0.02); }
  }
  // "cama" de acordes: 3 serras macias (filtradas) que entram e saem devagar, uma vez por compasso
  function mPad(t, notes, len, v) {
    const g = ctx.createGain(), end = t + len;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.25, len * 0.3));
    g.gain.setValueAtTime(v, end - 0.05); g.gain.linearRampToValueAtTime(0.0001, end + 0.2);
    g.connect(chn.pad);
    notes.forEach((m, i) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = i % 2 ? 7 : -7; o.connect(g); o.start(t); o.stop(end + 0.25); });
  }
  function playStep(i, t, spb) {
    const S = song, st = i % 16, bar = Math.floor(i / 16), nb = S.prog.length;
    const ch = S.prog[bar % nb], phrase = Math.floor(bar / nb), key = S.key + keyShift;
    const root = key + ch[0], tones = [0, ch[1] === 'm' ? 3 : 4, 7];
    const intro = !!S.intro && phrase < S.intro, p = phrase - (S.intro || 0), F = S.form;
    const sec = intro ? 'intro' : F[p % F.length], next = F[(p + 1) % F.length], prev = p <= 0 ? 'intro' : F[(p - 1) % F.length];
    const brk = sec === 'break';
    // virada de bateria: no fim de cada 2 partes e antes de toda troca de parte
    const fill = bar % nb === nb - 1 && st >= 12 && (p % 2 === 1 || next !== sec || intro);
    // bateria
    if (brk) { if (st === 0 || st === 8) mKick(t, 0.6); }
    else if (S.kick[st] === 'x' && !(fill && st > 12)) mKick(t);
    if (fill) mSnare(t, 0.45 + (st - 12) * 0.15);
    else if (!brk && S.snare[st] === 'x') mSnare(t);
    if (intro) { if (st % 4 === 0 && S.hat[st] !== '.') mHat(t, false); }
    else if (brk) { if (st % 4 === 2) mHat(t, false, 0.7); }
    else if (S.hat[st] === 'x') mHat(t, false); else if (S.hat[st] === 'o') mHat(t, true);
    if (st === 0 && bar % nb === 0 && !intro && !brk && (p % 2 === 0 || prev !== sec)) mCrash(t);
    // baixo (no respiro, notas longas só no tempo forte)
    const b = S.bass[st];
    if (brk) { if (st === 0 || st === 8) mBass(t, root - 24, spb * 6); }
    else if (b !== '.') mBass(t, root - 24 + (b === 'f' ? 7 : b === 'o' ? 12 : 0), spb * 1.6);
    // cama de acordes: um acorde por compasso, mais presente quando a melodia descansa
    if (st === 0) mPad(t, [root - 12 + tones[0], root - 12 + tones[1], root - 12 + tones[2]], spb * 16, S.pad * (sec === 'full' ? 0.7 : 1.15));
    // arpejo do acorde (entra depois da introdução); no "groove" sobe uma oitava e fica em destaque
    if ((phrase >= 1 || !S.intro) && !intro && S.arp[st] === 'x' && (!brk || st % 2 === 0)) {
      const up = sec === 'groove' ? 12 : 0, n = root + 12 + up + tones[st % 3] + (st % 6 >= 3 ? 12 : 0);
      tone(mtof(n), spb * 0.9, 'triangle', sec === 'groove' ? 0.1 : brk ? 0.06 : 0.07, null, at(t), chn.arp);
    }
    // melodia (só nas partes "full"); alterna parte A e B. Na segunda volta ganha uma voz uma oitava abaixo.
    if (S.mel && sec === 'full') {
      const m = S.mel[((bar - (S.intro || 0) * nb) % (nb * 2) + nb * 2) % (nb * 2)][st];
      if (m != null) { mLead(t, key + m, spb * 1.7); if (p % 4 >= 2) mLead(t, key + m - 12, spb * 1.7, 0.45, 'triangle'); }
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
    try {
      if (on && ctx.state === 'running') { slept = true; const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); }
      else if (!on && slept) { slept = false; const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }
  const voiceOut = (...a) => onBus('voice', () => voice(...a));
  return { unlock, sleep, sfx, voice: voiceOut, music, want, toggleMusic, setVol, vol: k => VOL[k], setMute, get muted() { return muted; }, get musicOn() { return musicOn; }, get ready() { return !!ctx && ctx.state === 'running'; } };
})();
