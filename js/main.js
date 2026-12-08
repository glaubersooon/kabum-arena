// ===== Laço principal =====
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  // TV: processador fraco. Desenha numa tela menor (no máximo ~1280 de largura) e o navegador
  // estica para a TV inteira. Se mesmo assim ficar lento, diminui mais um pouco sozinho.
  const TV_RES = [1280, 1024, 854, 720];
  let tvLevel = 0;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (TV) dpr = Math.min(1, TV_RES[tvLevel] / Math.max(W, H * 16 / 9));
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
    if (!TV || tvLevel >= TV_RES.length - 1 || document.hidden || App.scene !== 'game') { slowT = 0; slowN = 0; return; }
    slowT += rawDt; slowN++;
    if (slowT < 5) return;
    if (slowN / slowT < 32) { tvLevel++; resize(); } // partida rodando abaixo de ~32 quadros por segundo: alivia
    slowT = 0; slowN = 0;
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
  function gameUpdate(dt) {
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
      if (g.result.winner) M.wins[g.result.winner.slot]++;
      const champ = M.players.find(p => M.wins[p.slot] >= M.needWins);
      if (champ) { App.champ = champ; App.champT = App.t; App.confetti = []; App.fw = []; Audio2.music(false); Audio2.sfx.win(); goto('champion'); }
      else nextRound();
    }
  }

  const scenes = {
    title: [titleUpdate, titleDraw],
    select: [selectUpdate, selectDraw],
    rules: [rulesUpdate, rulesDraw],
    game: [gameUpdate, (c, w, h) => Render.draw(c, App.game, w, h)],
    pause: [pauseUpdate, pauseDraw],
    champion: [championUpdate, championDraw],
    pads: [padsUpdate, padsDraw],
    help: [helpUpdate, helpDraw],
    items: [itemsUpdate, itemsDraw],
    cpupick: [cpuPickUpdate, cpuPickDraw],
    som: [somUpdate, somDraw],
  };

  // telas com botão de voltar no celular ('title' = volta direto para o título)
  const BACK_SCENES = { select: 1, rules: 1, items: 1, cpupick: 1, som: 1, help: 'title', pads: 'title' };
  const MENU_MUSIC = { title: 1, select: 1, rules: 1, items: 1, cpupick: 1, help: 1, pads: 1, som: 1 };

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
      if (App.scene !== before) App.fade = 1;
      if (tq) Toque.clearZones();
      scenes[App.scene][1](ctx, W, H);
      // botão de voltar no canto das telas de menu (toque no celular, clique no PC)
      if (tq && BACK_SCENES[App.scene] && !App.cfg) Toque.backButton(ctx, W, H, BACK_SCENES[App.scene] === 'title' ? () => { Audio2.sfx.back(); goto('title'); } : null);
      // celular: botãozinho de pôr o jogo na tela inicial (canto da tela de título)
      if (App.scene === 'title' && typeof Instalar !== 'undefined') Instalar.draw(ctx, W, H);
      // música do menu nas telas de menu (e na festa do campeão, depois da fanfarra)
      if (MENU_MUSIC[App.scene] || (App.scene === 'champion' && App.t - App.champT > 3.5)) Audio2.want('menu');
      // transição suave entre telas
      if (App.fade > 0) { ctx.fillStyle = `rgba(8,6,20,${App.fade})`; ctx.fillRect(0, 0, W, H); App.fade = Math.max(0, App.fade - dt * 4); }
    } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
