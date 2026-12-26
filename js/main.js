// ===== Laço principal =====
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  // TV: começa em Full HD (nítido). Se a partida ficar lenta, diminui a imagem um pouco por vez, sozinho,
  // e guarda o que funcionou nesta TV. Se diminuir não deixar mais rápido, volta para a imagem melhor.
  const TV_RES = [1920, 1600, 1280, 1024, 854], TV_KEY = 'kabum-tvres2';
  let tvLevel = 0, tvFps = 0, tvFixo = false;
  try { tvLevel = Math.max(0, Math.min(TV_RES.length - 1, parseInt(localStorage.getItem(TV_KEY), 10) || 0)); } catch (e) {}
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 3); // celular: resolução cheia (personagens nítidos)
    if (TV) dpr = Math.min(Math.max(1, dpr), TV_RES[tvLevel] / Math.max(W, H * 16 / 9));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // tela do tamanho exato da área visível (no navegador do celular a barra de endereço ocupa parte da altura)
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    window.RENDER_SCALE = dpr;
  }
  window.addEventListener('resize', resize); resize();
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (window.innerWidth !== W || window.innerHeight !== H) resize(); });
  canvas.addEventListener('contextrestored', resize); // celular liberou a memória da tela: volta a escala certa
  let slowT = 0, slowN = 0;
  function watchSpeed(rawDt) {
    if (!TV || tvFixo || document.hidden || App.scene !== 'game') { slowT = -1; slowN = 0; return; } // (o 1º segundo não conta: a arena ainda está sendo montada)
    slowT += rawDt; if (slowT < 0) return; slowN++;
    const fps = slowN / Math.max(0.001, slowT);
    if (slowT < (fps < 22 ? 2 : 4)) return;
    slowT = -0.5; slowN = 0;
    const guardar = () => { try { localStorage.setItem(TV_KEY, String(tvLevel)); } catch (e) {} };
    if (tvFps && fps < tvFps * 1.1) { tvLevel--; tvFixo = true; tvFps = 0; resize(); guardar(); return; } // diminuir não ajudou: volta à imagem melhor
    tvFps = 0;
    if (fps < 32 && tvLevel < TV_RES.length - 1) { tvFps = fps; tvLevel++; resize(); guardar(); } // abaixo de ~32 quadros por segundo: alivia
  }

  // Tela cheia: F11 ou F
  function toggleFull() {
    const d = document, el = d.documentElement;
    if (!(d.fullscreenElement || d.webkitFullscreenElement)) {
      const r = el.requestFullscreen ? el.requestFullscreen() : (el.webkitRequestFullscreen && el.webkitRequestFullscreen());
      if (r && r.catch) r.catch(() => {});
    } else if (d.exitFullscreen) d.exitFullscreen(); else if (d.webkitExitFullscreen) d.webkitExitFullscreen();
  }
  window.addEventListener('keydown', e => {
    if (e.code === 'F11' || (e.code === 'KeyF' && App.scene !== 'game')) { e.preventDefault(); toggleFull(); }
  });
  window.addEventListener('gamepadconnected', e => { Audio2.unlock(); });

  // aparelho lento (TV): o quadro demora mais, então a partida anda em passinhos de até 1/30 s
  // para o jogo não ficar em câmera lenta (antes o tempo de cada quadro era cortado em 1/30 s)
  // botão "acelerar" (aparece quando só sobraram NPCs)
  function drawFastBtn(ctx, W, H) {
    const s = Math.min(W, H), ff = App.ff || 1, M = typeof Toque !== 'undefined' ? Toque.margins(W, H) : { bottom: 0 };
    const bw = Math.min(W * 0.6, s * 0.42), bh = Math.max(34, s * 0.07), bx = W / 2 - bw / 2, by = H - M.bottom - bh - s * 0.02;
    const pulse = 0.85 + Math.sin(App.t * 5) * 0.15;
    ctx.save(); ctx.globalAlpha = 0.9;
    UI.button(ctx, bx, by, bw, bh, ff === 1 ? '⏩ ACELERAR' : ff === 2 ? '⏩⏩ RÁPIDO 2x' : '⏩⏩⏩ RÁPIDO 4x', ff > 1, App.t * pulse, { c1: '#7ad7ff', c2: '#2f7bdf', glow: '#7ad7ff' });
    ctx.restore();
    if (!(typeof Toque !== 'undefined' && Toque.active)) UI.fit(ctx, 'Aperte A para acelerar', W / 2, by - s * 0.012, bw * 1.2, s * 0.022, '#ffffffcc', 'bold', 'center', '#120a24');
    if (typeof Toque !== 'undefined') Toque.zone(bx - 6, by - 6, bw + 12, bh + 12, () => { App.ffTap = true; });
  }
  function gameUpdate(dt) {
    // câmera lenta no começo do fim da rodada (o golpe final fica dramático)
    const g0 = App.game; if (g0 && g0.phase === 'end' && g0.phaseT > 2.8) dt *= 0.35;
    // só NPCs jogando (todo mundo de verdade já saiu): A, ou o botão na tela, acelera 2x / 4x
    App.ffOn = !!(g0 && g0.phase === 'play' && !g0.players.some(p => !p.cpu && (p.alive || p.ghost)));
    if (!App.ffOn) App.ff = 1;
    else {
      for (const d of Input.list()) if (Input.pressed(d.id, 'bomb') || Input.pressed(d.id, 'confirm')) App.ffTap = true;
      if (App.ffTap) { App.ffTap = false; App.ff = App.ff === 1 ? 2 : App.ff === 2 ? 4 : 1; Audio2.sfx.move(); }
      dt *= App.ff || 1;
    }
    const n = Math.max(1, Math.ceil(dt / 0.034 - 0.01)), step = dt / n;
    for (let k = 0; k < n && App.scene === 'game'; k++) gameStep(step, k === 0);
  }
  function gameStep(dt, first) {
    const g = App.game;
    // pausa
    for (const p of g.players) if (!p.cpu && Input.pressed(p.device, 'start') && g.phase === 'play') { App.pauseSel = 0; Audio2.music(false); goto('pause'); return; }
    if (Input.pressed('kb', 'start') && g.phase === 'play') { App.pauseSel = 0; Audio2.music(false); goto('pause'); return; }
    const intents = g.players.map(p => {
      if (g.phase !== 'play' || (!p.alive && !p.ghost)) return {};
      if (p.cpu) return AI.think(g, p, dt);
      const d = p.device;
      let dx = 0, dy = 0;
      const u = Input.held(d, 'up'), dn = Input.held(d, 'down'), l = Input.held(d, 'left'), r = Input.held(d, 'right');
      // a última direção apertada tem prioridade (melhor para curvas)
      p.held = p.held || [];
      for (const [k, v] of [['up', u], ['down', dn], ['left', l], ['right', r]]) {
        const i = p.held.indexOf(k);
        if (v && i < 0) p.held.push(k); if (!v && i >= 0) p.held.splice(i, 1);
      }
      const last = p.held[p.held.length - 1];
      if (last === 'up') dy = -1; else if (last === 'down') dy = 1; else if (last === 'left') dx = -1; else if (last === 'right') dx = 1;
      // direcional com duas setas (ex.: rolando o dedo da direita para baixo antes da curva):
      // a seta anterior vira "segunda opção" e o personagem continua andando até poder virar
      let alt = null;
      const VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      for (let k = p.held.length - 2; k >= 0 && last; k--) {
        const v = VEC[p.held[k]];
        if ((v[0] !== 0) !== (dx !== 0)) { alt = { dx: v[0], dy: v[1] }; break; }
      }
      // analógico: direção principal + segunda opção para virar esquinas
      const dev = Input.get(d), stk = dev && dev.cur.stick;
      if (stk) { dx = stk.dx; dy = stk.dy; alt = stk.alt; }
      return { dx, dy, alt, bomb: first && Input.pressed(d, 'bomb'), special: first && Input.pressed(d, 'special') };
    });
    g.update(dt, intents);
    if (g.phase === 'end' && g.phaseT <= 0) {
      const M = App.match;
      M.stats = M.stats || {};
      for (const k in g.stats) { const A = M.stats[k] || (M.stats[k] = { k: 0, b: 0, i: 0, d: 0 }); for (const f in g.stats[k]) A[f] += g.stats[k][f]; }
      if (g.result.winner) { if (g.result.team !== undefined) { for (const p of M.players) if (p.slot % 2 === g.result.team) M.wins[p.slot]++; } else M.wins[g.result.winner.slot]++; }
      const champ = M.players.find(p => M.wins[p.slot] >= M.needWins);
      if (champ) { saveRecords(M, champ); App.champ = champ; App.champT = App.t; App.confetti = []; App.fw = []; Audio2.music(false); Audio2.sfx.win(); goto('champion'); }
      else nextRound();
    }
  }

  const scenes = {
    title: [titleUpdate, titleDraw],
    select: [selectUpdate, selectDraw],
    rules: [rulesUpdate, rulesDraw],
    game: [gameUpdate, (c, w, h) => { Render.draw(c, App.game, w, h); if (App.ffOn) drawFastBtn(c, w, h); else if (typeof Online !== 'undefined') Online.drawCaidos(c, w, h); }],
    pause: [pauseUpdate, pauseDraw],
    champion: [championUpdate, championDraw],
    pads: [padsUpdate, padsDraw],
    help: [helpUpdate, helpDraw],
    items: [itemsUpdate, itemsDraw],
    cpupick: [cpuPickUpdate, cpuPickDraw],
    som: [somUpdate, somDraw],
    premios: [awardsUpdate, awardsDraw],
    recordes: [recordsUpdate, recordsDraw],
    demo: [demoUpdate, demoDraw],
    editar: [Personalizar.editUpdate, Personalizar.editDraw],
    pedidos: [Personalizar.pedUpdate, Personalizar.pedDraw],
  };

  // telas com botão de voltar no celular ('title' = volta direto para o título)
  const BACK_SCENES = { select: 1, rules: 1, items: 1, cpupick: 1, som: 1, help: 'title', pads: 'title', editar: 'title', pedidos: 'title', recordes: 'title' };
  const MENU_MUSIC = { title: 1, select: 1, rules: 1, items: 1, cpupick: 1, help: 1, pads: 1, som: 1, editar: 1, pedidos: 1, recordes: 1, demo: 1 };

  // saiu do jogo (bloqueou a tela, foi para outro app/aba, minimizou ou clicou fora da janela):
  // a partida pausa sozinha e o som para; ao voltar, fica na tela de pausa esperando "Continuar"
  function autoPause() {
    const g = App.game;
    if (App.scene === 'game' && g && (g.phase === 'play' || g.phase === 'intro')) { App.pauseSel = 0; Audio2.music(false); goto('pause'); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); Audio2.sleep(document.hidden); });
  window.addEventListener('pagehide', () => { autoPause(); Audio2.sleep(true); });
  window.addEventListener('pageshow', () => { if (!document.hidden) Audio2.sleep(false); });
  window.addEventListener('blur', autoPause);

  if (typeof Online !== "undefined") Online.start();
  let last = performance.now();
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now;
    if (raw < 0.5) watchSpeed(raw);
    App.t += dt;
    const tq = typeof Toque !== 'undefined';
    if (tq) try { Toque.dispatch(); } catch (e) { console.error(e); } // toque (celular) ou clique (PC) vira botão do controle
    Input.poll();
    if (typeof Online !== "undefined") Online.tick();
    try {
      const before = App.scene;
      scenes[App.scene][0](dt);
      if (App.scene !== before) { App.fade = 1; App.sceneT = App.t + (before === "game" || App.scene === "pause" ? 0 : 0.22); App.fadeDark = before === 'game' || before === 'pause' || App.scene === 'pause' || App.scene === '__foto'; if (!App.fadeDark && App.scene !== 'game' && Audio2.sfx.whoosh) try { Audio2.sfx.whoosh(); } catch (e) {} }
      if (tq) Toque.clearZones();
      scenes[App.scene][1](ctx, W, H);
      // botão de voltar no canto das telas de menu (toque no celular, clique no PC)
      if (tq && BACK_SCENES[App.scene] && !App.cfg) Toque.backButton(ctx, W, H, BACK_SCENES[App.scene] === 'title' ? () => { Audio2.sfx.back(); goto('title'); } : null);
      // celular: botãozinho de pôr o jogo na tela inicial (canto da tela de título)
      if (App.scene === 'title' && typeof Instalar !== 'undefined') Instalar.draw(ctx, W, H);
      // música do menu nas telas de menu (e na festa do campeão, depois da fanfarra)
      if (MENU_MUSIC[App.scene] || App.scene === 'premios' || (App.scene === 'champion' && App.t - App.champT > 3.5)) Audio2.want('menu');
      Personalizar.overlay(ctx, W, H);
      // transição suave entre telas
      if (App.fade > 0) {
        if (App.fadeDark) { ctx.fillStyle = `rgba(8,6,20,${App.fade})`; ctx.fillRect(0, 0, W, H); App.fade = Math.max(0, App.fade - dt * 4); }
        else { UI.wipe(ctx, W, H, App.fade); App.fade = Math.max(0, App.fade - dt * 1.9); }
      }
    } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
