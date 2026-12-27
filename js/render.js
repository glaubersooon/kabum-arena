// ===== Desenho da partida =====
const Render = (() => {
  let L = { ts: 40, ox: 0, oy: 0 };

  // celular deitado: placar em caixinhas nas laterais (acima dos botões) e a arena vai até o topo
  const sideHud = (W, H) => typeof Toque !== 'undefined' && Toque.active && W > H;
  // celular em pé: cartões em 2 colunas acima da arena (sobra altura, falta largura)
  const stackHud = (W, H) => typeof Toque !== 'undefined' && Toque.active && W <= H;
  const stackDims = (W, nSlots) => { const gap = 4, clockH = 24, ch = Math.min(46, W * 0.125), rows = Math.ceil(nSlots / 2); return { gap, clockH, ch, rows, cardW: (W - gap * 3) / 2, h: gap * 2 + clockH + rows * (ch + gap) }; };
  function layout(W, H, g) {
    const nSlots = g ? Math.max(...g.players.map(p => p.slot)) + 1 : 4;
    const hud = sideHud(W, H) ? 0 : stackHud(W, H) ? stackDims(W, nSlots).h : Math.max(78, H * 0.13);
    // espaço extra em cima para as naves da Vingança não ficarem atrás do placar
    // jogando no próprio celular: a arena fica entre os botões da tela (deitado) ou acima deles (em pé)
    const M = typeof Toque !== 'undefined' ? Toque.margins(W, H) : { x: 0, bottom: 0 };
    const AW = W - M.x * 2, AH = H - M.bottom;
    // celular em pé: a arena vai de ponta a ponta (moldura fininha), para ver melhor personagens e itens
    const narrow = W < H && M.bottom > 0, fw = narrow ? 1 : 0.96, fh = narrow ? 0.5 : 0.85;
    const ts = Math.max(6, Math.floor(Math.min(AW * fw / COLS, (AH - hud - 16) / (ROWS + fh))));
    L = { ts, ox: Math.floor((W - ts * COLS) / 2), oy: Math.floor(hud + ts * (narrow ? 0.45 : 0.7) + (AH - hud - ts * (ROWS + fh)) / 2), hud };
    return L;
  }

  const sx = x => L.ox + (x + 0.5) * L.ts;
  const sy = y => L.oy + (y + 0.5) * L.ts;

  // ---- desempenho ----
  // TV e celular vendo a partida (LITE): efeitos parados em vez de pulsando, sem sombra borrada, placar 5x por segundo.
  // Em todo aparelho: chão + blocos viram UMA imagem pronta, refeita só quando um bloco some/aparece.
  const LITE = (typeof TV !== 'undefined' && TV) || !!window.KABUM_LITE;
  const scaleOf = ctx => (ctx.getTransform ? ctx.getTransform().a : window.RENDER_SCALE) || 1;
  let board = { key: '' }, hud = { key: '', t: -1e9 };
  const noBlur = c => { if (c.__semBlur) return; try { Object.defineProperty(c, 'shadowBlur', { get: () => 0, set: () => {}, configurable: true }); } catch (e) {} c.__semBlur = 1; };
  const pushedAt = (g, x, y) => g.pushes && g.pushes.length && g.pushes.some(q => q.x === x && q.y === y);
  // um bloco do mapa (com o brilho: animado no PC/celular, parado no LITE)
  function drawCell(ctx, g, A, x, y, t, part) {
    const c = g.map[y][x], ts = L.ts, X = L.ox + x * ts, Y = L.oy + y * ts;
    if (c === 1) Scenery.hard(ctx, A, X, Y, ts, x, y, LITE ? 0 : t, part);
    else if (c === 2) Scenery.soft(ctx, A, X, Y, ts, x, y, LITE ? 0 : t, part);
  }
  function boardLayer(ctx, g, A, t) {
    const ts = L.ts, a = scaleOf(ctx);
    const px = Math.floor(L.ox - ts * 0.3), py = Math.floor(L.oy - ts * 0.5), pw = Math.ceil(ts * COLS + ts * 0.6), ph = Math.ceil(ts * ROWS + ts * 0.9);
    let sig = ''; for (let y = 0; y < ROWS; y++) sig += g.map[y].join('');
    const pushed = g.pushes && g.pushes.length ? g.pushes.map(q => q.x + ',' + q.y).join(';') : '';
    const key = [A.id, ts, L.ox, L.oy, COLS, ROWS, a, pushed, sig].join('|');
    if (board.key !== key) {
      const cv = board.cv || document.createElement('canvas');
      const cw = Math.ceil(pw * a), chh = Math.ceil(ph * a); // mesmo tamanho: só limpa (realocar a imagem é caro)
      if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; } else { cv.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); cv.getContext('2d').clearRect(0, 0, cw, chh); }
      const c = cv.getContext('2d'); c.setTransform(a, 0, 0, a, -px * a, -py * a);
      c.fillStyle = 'rgba(0,0,0,0.35)'; // sombra do tabuleiro
      roundRect(c, L.ox - ts * 0.1, L.oy + ts * 0.1, ts * COLS + ts * 0.2, ts * ROWS + ts * 0.1, ts * 0.3); c.fill();
      Scenery.floor(c, A, L, 0, LITE ? undefined : 'base');
      if (LITE) Scenery.floor(c, A, L, 0, 'still');
      c.fillStyle = 'rgba(0,0,0,0.18)'; // sombras de contato dos blocos no chão
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.map[y][x]) c.fillRect(L.ox + x * ts + ts * 0.1, L.oy + y * ts + ts * 0.85, ts * 0.98, ts * 0.3);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.map[y][x] && !pushedAt(g, x, y)) drawCell(c, g, A, x, y, 0, LITE ? undefined : 'base');
      board = { key, cv, px, py, pw, ph };
    }
    ctx.drawImage(board.cv, board.px, board.py, board.pw, board.ph);
    // PC e celular: brilhos pulsando por cima da imagem pronta
    if (!LITE) {
      Scenery.floor(ctx, A, L, t, 'glow');
      if (Scenery.hasGlow(A, 'h') || Scenery.hasGlow(A, 's'))
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.map[y][x] && !pushedAt(g, x, y)) drawCell(ctx, g, A, x, y, t, 'glow');
    }
  }
  // blocos que ficam na frente de alguém (a parte de cima do bloco cobre os pés de quem está na fileira de cima)
  function coverCells(g) {
    const rows = [];
    const mark = (fx, r) => {
      r += 1; if (r < 0 || r >= ROWS) return;
      const c0 = Math.max(0, Math.floor(fx - 0.15)), c1 = Math.min(COLS - 1, Math.floor(fx + 1.15));
      for (let c = c0; c <= c1; c++) if (g.map[r][c] && !pushedAt(g, c, r)) (rows[r] || (rows[r] = new Set())).add(c);
    };
    for (const p of g.players) if (p.alive || p.deathT <= 1.2) mark(p.x, Math.round(p.y));
    for (const b of g.bombs) if (!b.air) mark(b.x, b.y);
    if (g.runaways) for (const r of g.runaways) mark(r.x, Math.round(r.y));
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.items[y][x]) mark(x, y);
    return rows;
  }
  // placar: desenhado numa imagem pronta e atualizado algumas vezes por segundo
  function hudLayer(ctx, g, W, H) {
    const a = scaleOf(ctx), nSlots = Math.max(...g.players.map(p => p.slot)) + 1;
    const hh = Math.ceil(sideHud(W, H) ? H : stackHud(W, H) ? stackDims(W, nSlots).h + 4 : L.hud + 4);
    const now = performance.now(), key = [W, H, a, hh].join('|');
    if (hud.key !== key || now - hud.t >= (LITE ? 200 : 100)) {
      const cv = hud.cv || document.createElement('canvas');
      const cw = Math.ceil(W * a), chh = Math.ceil(hh * a);
      if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; } else { cv.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); cv.getContext('2d').clearRect(0, 0, cw, chh); }
      const c = cv.getContext('2d'); c.setTransform(a, 0, 0, a, 0, 0); if (LITE) noBlur(c);
      drawHud(c, g, W, H);
      hud = { key, t: now, cv, hh };
    }
    ctx.drawImage(hud.cv, 0, 0, W, hud.hh);
  }

  function draw(ctx, g, W, H) {
    layout(W, H, g);
    const A = g.arena, ts = L.ts, t = g.t; curT = t;
    // aparelho fraco: sombra borrada (shadowBlur) é das coisas mais pesadas do canvas — desliga nesta tela
    if (LITE) noBlur(ctx);
    Scenery.setLite(LITE);
    // fundo (cenário em volta da arena)
    Scenery.background(ctx, A, W, H, t, L);

    ctx.save();
    if (g.shake > 0) ctx.translate((Math.random() - .5) * g.shake * ts * 0.5, (Math.random() - .5) * g.shake * ts * 0.5);

    // sombra do tabuleiro, chão e blocos (imagem pronta)
    boardLayer(ctx, g, A, t);
    // alerta de queda
    if (g.hurry) drawFallWarnings(ctx, g, ts, t);

    // portais mágicos
    if (g.portals) for (const o of g.portals) drawPortal(ctx, o, t, ts);
    // itens no chão
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.items[y][x]) drawItem(ctx, g.items[y][x], sx(x), sy(y) - Math.sin(t * 4 + x) * ts * 0.05, ts * 0.8, t, g.items[y][x] === 'egg' && g.eggKind ? g.eggKind(x, y) : null);

    // fileiras (para efeito de profundidade): os blocos já estão na imagem pronta; aqui só os que
    // cobrem alguém da fileira de cima e os que estão sendo empurrados (andando)
    const cover = coverCells(g);
    for (let y = 0; y < ROWS; y++) {
      if (cover[y]) for (const x of cover[y]) drawCell(ctx, g, A, x, y, t);
      if (g.pushes) for (const pu of g.pushes) if (pu.y === y && g.map[y][pu.x] === 2) {
        const k = 1 - pu.t / 0.16, x = pu.x;
        drawSoft(ctx, A, L.ox + (x - pu.dx * k) * ts, L.oy + (y - pu.dy * k) * ts, ts, x, y, t);
      }
      for (const b of g.bombs) if (b.y === y && !b.air) drawBomb(ctx, b, g, ts);
      for (const p of g.players) if (Math.round(p.y) === y && !((p.hopH || 0) > 1)) drawPlayer(ctx, p, g, ts);
      for (const p of g.players) if (Math.round(p.y) === y && (p.hopH || 0) > 1) drawPlayer(ctx, p, g, ts); // nos braços de alguém: por cima
      if (g.runaways) for (const r of g.runaways) if (Math.round(r.y) === y) {
        if (r.ko) { // montaria atingida: desmaia com olhos de "x", cai de lado, pisca e some numa fumacinha
          const k = Math.min(1, r.t / 0.3), fade = r.t < 0.85 ? (r.t > 0.5 && Math.floor(r.t * 14) % 2 ? 0.55 : 1) : Math.max(0, 1 - (r.t - 0.85) / 0.3);
          const hop = r.t < 0.3 ? Math.sin(k * Math.PI) * ts * 0.25 : 0;
          for (const layer of ['back', 'front']) MountArt.draw(ctx, r.kind, sx(r.x), sy(r.y) - hop, ts, r.dir || 'down', g.t, false, layer, { alpha: fade, ko: k, color: r.color });
          if (r.t > 0.8) { // fumacinha
            const q = Math.min(1, (r.t - 0.8) / 0.45);
            ctx.save(); ctx.globalAlpha = 0.85 * (1 - q); ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.beginPath(); ctx.arc(sx(r.x) + Math.cos(a) * ts * 0.35 * q, sy(r.y) + Math.sin(a) * ts * 0.22 * q - ts * 0.1, ts * (0.14 + 0.1 * q), 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
          }
          continue;
        }
        const d = r.dx > 0 ? "right" : r.dx < 0 ? "left" : r.dy < 0 ? "up" : "down", al = Math.max(0, 1 - r.t / 1.1) * (Math.floor(r.t * 14) % 2 ? 0.5 : 1);
        MountArt.draw(ctx, r.kind, sx(r.x), sy(r.y) - Math.abs(Math.sin(r.t * 18)) * ts * 0.15, ts, d, g.t * 1.8, true, "back", { alpha: al, color: "#ffffff" });
        MountArt.draw(ctx, r.kind, sx(r.x), sy(r.y) - Math.abs(Math.sin(r.t * 18)) * ts * 0.15, ts, d, g.t * 1.8, true, "front", { alpha: al });
      }
    }
    // chamas
    drawFlames(ctx, g, ts, t);
    // bombas no ar e carrinhos da Vingança
    for (const b of g.bombs) if (b.air) drawBomb(ctx, b, g, ts);
    // itens voando girando (caveira atingida pela explosão)
    for (const f of g.flying || []) {
      const k = Math.min(1, f.t / f.dur), fx = sx(f.x0 + (f.x1 - f.x0) * k), fy = sy(f.y0 + (f.y1 - f.y0) * k), hgt = Math.sin(k * Math.PI) * ts * 2.2;
      ctx.fillStyle = `rgba(0,0,0,${0.15 + k * 0.2})`; ctx.beginPath(); ctx.ellipse(fx, fy + ts * 0.25, ts * (0.4 - Math.sin(k * Math.PI) * 0.15), ts * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(fx, fy - hgt); ctx.rotate(k * Math.PI * 4);
      drawItem(ctx, f.type, 0, 0, ts * 0.8, t);
      ctx.restore();
    }
    for (const p of g.players) if (p.ghost) drawCart(ctx, p, g, ts);
    // blocos caindo (com aviso vermelho no chão)
    for (const f of g.falling) {
      ctx.strokeStyle = `rgba(255,60,60,${0.5 + Math.sin(g.t * 20) * 0.4})`; ctx.lineWidth = ts * 0.06;
      roundRect(ctx, L.ox + f.x * ts + ts * 0.08, L.oy + f.y * ts + ts * 0.08, ts * 0.84, ts * 0.84, ts * 0.12); ctx.stroke();
      drawHard(ctx, A, L.ox + f.x * ts, L.oy + f.y * ts - f.h * ts, ts, f.x, f.y);
    }
    // partículas
    drawParticles(ctx, g, ts);
    // mensagens grandes (VINGANÇA! / VOLTOU!)
    for (const q of g.popups) {
      const k = q.t / 1.8, sc = q.t < 0.2 ? q.t / 0.2 * 1.3 : 1.3 - Math.min(0.3, (q.t - 0.2) * 1.5);
      const px = Math.max(L.ox + ts * 2, Math.min(L.ox + ts * (COLS - 2), sx(q.x))), py = Math.max(L.oy + ts * 0.8, sy(q.y) - ts * 0.6 - k * ts * 0.8);
      ctx.save(); ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; ctx.translate(px, py); ctx.scale(sc, sc);
      bigText(ctx, q.text, 0, 0, ts * 0.75, q.color);
      ctx.restore();
    }
    ctx.restore();

    Scenery.ambient(ctx, A, W, H, t, L);
    if (!LITE) vignette(ctx, W, H);
    drawLabels(ctx, ts);
    hudLayer(ctx, g, W, H);
    drawOverlay(ctx, g, W, H);
  }

  // partículas: fumaça fofa, destroços girando, faíscas em risco, brasinhas, onda de choque e clarão
  function drawParticles(ctx, g, ts) {
    for (const q of g.particles) {
      const a = Math.max(0, q.life / q.max), X = sx(q.x), Y = sy(q.y), k = 1 - a;
      if (q.kind === 'ring') {
        const R = ts * (0.35 + (0.5 + q.size * 0.32) * (1 - Math.pow(a, 2.2)));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = q.color; ctx.lineWidth = ts * 0.22 * a + 1;
        ctx.beginPath(); ctx.ellipse(X, Y, R, R * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = a * 0.5; ctx.lineWidth = ts * 0.08 * a + 0.5; ctx.strokeStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(X, Y, R * 0.8, R * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore(); continue;
      }
      if (q.kind === 'flash') {
        if (LITE) continue;
        const R = ts * (1.2 + q.size * 0.6);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        const fg = ctx.createRadialGradient(X, Y, 0, X, Y, R);
        fg.addColorStop(0, 'rgba(255,255,235,0.95)'); fg.addColorStop(0.35, 'rgba(255,200,90,0.45)'); fg.addColorStop(1, 'rgba(255,120,0,0)');
        ctx.fillStyle = fg; ctx.fillRect(X - R, Y - R, R * 2, R * 2); ctx.restore(); continue;
      }
      if (q.kind === 'chunk') { // pedacinho do bloco girando, com contorno
        const r = q.size * ts * 1.1, rot = (q.vx * 1.3 + 2) * (1 - a) * 6;
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6); ctx.translate(X, Y); ctx.rotate(rot);
        ctx.fillStyle = q.color; ctx.strokeStyle = 'rgba(20,10,20,0.7)'; ctx.lineWidth = Math.max(1, ts * 0.025);
        roundRect(ctx, -r, -r * 0.8, r * 2, r * 1.6, r * 0.35); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-r * 0.7, -r * 0.6, r * 0.9, r * 0.35);
        ctx.restore(); continue;
      }
      if (q.kind === 'spark') { // risquinho de luz na direção do movimento
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        ctx.strokeStyle = q.color; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, q.size * ts * 0.9);
        ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - q.vx * ts * 0.05, Y - q.vy * ts * 0.05); ctx.stroke(); ctx.restore(); continue;
      }
      if (q.kind === 'ember') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a * 1.5) * (0.7 + 0.3 * Math.sin(q.life * 40));
        ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(X + Math.sin(q.life * 9 + q.x * 5) * ts * 0.06, Y, q.size * ts + 0.6, 0, Math.PI * 2); ctx.fill(); ctx.restore(); continue;
      }
      if (q.kind === 'smoke') { // nuvenzinha que cresce e some, com lado claro em cima
        const r = q.size * ts * (1 + k * 1.1);
        ctx.globalAlpha = a * 0.45; ctx.fillStyle = q.color;
        ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a * 0.25; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(X - r * 0.3, Y - r * 0.3, r * 0.5, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      ctx.globalAlpha = a; ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(X, Y, q.size * ts, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // vinheta: bordas da tela um pouco mais escuras (imagem pronta, refeita só quando a tela muda de tamanho)
  let vig = { key: '' };
  function vignette(ctx, W, H) {
    const key = W + 'x' + H;
    if (vig.key !== key) {
      const cv = vig.cv || document.createElement('canvas'); cv.width = Math.ceil(W / 2); cv.height = Math.ceil(H / 2);
      const c = cv.getContext('2d'), g = c.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * 0.45, cv.width / 2, cv.height / 2, Math.max(cv.width, cv.height) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,0.4)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
      vig = { key, cv };
    }
    ctx.drawImage(vig.cv, 0, 0, W, H);
  }

  function drawBgDeco(ctx, A, W, H, t) {
    ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = A.accent;
    for (let i = 0; i < 14; i++) {
      const x = (i * 197 + t * 12 * (1 + i % 3)) % (W + 200) - 100, y = (i * 131) % H;
      ctx.beginPath(); ctx.arc(x, y, 20 + (i % 5) * 14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawLava(ctx, g, t) {
    const ts = L.ts; ctx.save(); ctx.globalAlpha = 0.25 + Math.sin(t * 2) * 0.1; ctx.strokeStyle = '#ff6a1f'; ctx.lineWidth = ts * 0.04;
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if ((x * 7 + y * 13) % 5 === 0) {
      const X = L.ox + x * ts, Y = L.oy + y * ts;
      ctx.beginPath(); ctx.moveTo(X + ts * .2, Y + ts * .3); ctx.lineTo(X + ts * .5, Y + ts * .5); ctx.lineTo(X + ts * .4, Y + ts * .8); ctx.moveTo(X + ts * .5, Y + ts * .5); ctx.lineTo(X + ts * .8, Y + ts * .45); ctx.stroke();
    }
    ctx.restore();
  }

  let curT = 0;
  function drawHard(ctx, A, X, Y, ts, x, y) { Scenery.hard(ctx, A, X, Y, ts, x, y, curT); }
  function drawSoft(ctx, A, X, Y, ts, x, y, t) { Scenery.soft(ctx, A, X, Y, ts, x, y, t); }

  // Bomba: esfera brilhante com contorno, tampa na cor do dono, pavio que encurta e faísca em estrela.
  // Perto de explodir: pulsa mais rápido, fica avermelhada e acende um brilho vermelho no chão.
  // blocos caindo: o lugar fica vermelho piscando com mira amarela e sombra crescendo;
  // os próximos da fila já aparecem marcados de leve
  function drawFallWarnings(ctx, g, ts, t) {
    const blink = 0.5 + 0.5 * Math.sin(t * 18);
    if (g.hurryList) for (let i = 0; i < Math.min(4, g.hurryList.length); i++) {
      const [x, y] = g.hurryList[i]; if (g.map[y][x] === 1) continue;
      ctx.fillStyle = `rgba(255,60,40,${(0.28 - i * 0.06) * (0.6 + blink * 0.4)})`; ctx.fillRect(L.ox + x * ts + 1, L.oy + y * ts + 1, ts - 2, ts - 2);
    }
    for (const f of g.falling) {
      const k = 1 - Math.min(f.h, 9) / 9, X = L.ox + f.x * ts, Y = L.oy + f.y * ts;
      ctx.fillStyle = `rgba(255,40,30,${0.3 + k * 0.3 + blink * 0.2})`; roundRect(ctx, X + 1, Y + 1, ts - 2, ts - 2, ts * 0.14); ctx.fill();
      ctx.fillStyle = `rgba(0,0,0,${0.25 + k * 0.35})`; ctx.beginPath(); ctx.ellipse(X + ts / 2, Y + ts * 0.62, ts * (0.2 + k * 0.28), ts * (0.1 + k * 0.14), 0, 0, Math.PI * 2); ctx.fill();
      // mira: quatro cantos amarelos que se fecham conforme o bloco chega
      const m = ts * (0.18 - k * 0.12), c = ts * 0.24; ctx.strokeStyle = blink > 0.5 ? '#ffe14a' : '#ffffff'; ctx.lineWidth = Math.max(2, ts * 0.08); ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [cx, cy, dx, dy] of [[X + m, Y + m, 1, 1], [X + ts - m, Y + m, -1, 1], [X + m, Y + ts - m, 1, -1], [X + ts - m, Y + ts - m, -1, -1]]) { ctx.moveTo(cx, cy + dy * c); ctx.lineTo(cx, cy); ctx.lineTo(cx + dx * c, cy); }
      ctx.stroke();
    }
  }

  function drawPortal(ctx, o, t, ts) {
    const x = sx(o.x), y = sy(o.y) + ts * 0.04, c1 = o.k ? '#ff6ad5' : '#5ae0ff', c2 = o.k ? '#7a1670' : '#0f4a8a', c3 = o.k ? '#ffd0f4' : '#d0fbff', r = ts * 0.46, sy2 = 0.62;
    const spin = t * (o.k ? -2.4 : 2.4), pulse = 0.5 + 0.5 * Math.sin(t * 4 + o.x);
    if (!LITE) { // luz no chão em volta
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gl = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.7);
      gl.addColorStop(0, c1 + '66'); gl.addColorStop(1, c1 + '00');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 1.7 * sy2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(1, sy2);
    // aro de pedra com runas acesas girando devagar
    const rg = ctx.createLinearGradient(0, -r, 0, r); rg.addColorStop(0, '#8a90b0'); rg.addColorStop(1, '#2a2d44');
    ctx.fillStyle = '#120e22'; ctx.beginPath(); ctx.arc(0, ts * 0.06, r * 1.04, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = spin * 0.25 + i * Math.PI / 4;
      ctx.fillStyle = i % 2 ? c1 : c3; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 3 + i);
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, r * 0.065, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // poço: fundo escuro e redemoinho de braços luminosos
    const ri = r * 0.76, vg = ctx.createRadialGradient(0, 0, 0, 0, 0, ri);
    vg.addColorStop(0, '#020108'); vg.addColorStop(0.55, c2); vg.addColorStop(1, c1);
    ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(0, 0, ri, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, ri, 0, Math.PI * 2); ctx.clip(); ctx.rotate(spin);
    for (let a = 0; a < 4; a++) {
      ctx.rotate(Math.PI / 2); ctx.fillStyle = a % 2 ? c1 + 'aa' : c3 + '88';
      ctx.beginPath(); ctx.moveTo(0, 0);
      for (let i = 0; i <= 12; i++) { const k = i / 12, ang = k * 2.6, rr = k * ri * 1.05; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
      for (let i = 12; i >= 0; i--) { const k = i / 12, ang = k * 2.6 + 0.5 * k, rr = k * ri * 0.92; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // borda acesa e miolo brilhando
    ctx.strokeStyle = c3; ctx.lineWidth = ts * 0.035; ctx.globalAlpha = 0.6 + pulse * 0.4; ctx.beginPath(); ctx.arc(0, 0, ri, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, ri * 0.45);
    cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.4, c3 + 'aa'); cg.addColorStop(1, c3 + '00');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, ri * (0.35 + pulse * 0.1), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (!LITE) { // coluna de luz suave e faíscas subindo
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const bh = ts * 1.05, bg = ctx.createLinearGradient(0, y, 0, y - bh);
      bg.addColorStop(0, c1 + '55'); bg.addColorStop(1, c1 + '00');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(x, y, ri * 0.85, ri * 0.85 * sy2, 0, 0, Math.PI); ctx.lineTo(x - ri * 0.55, y - bh); ctx.lineTo(x + ri * 0.55, y - bh); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 5; i++) { const k = (t * 0.7 + i / 5) % 1; ctx.globalAlpha = (1 - k) * 0.9; ctx.fillStyle = i % 2 ? c3 : c1; ctx.beginPath(); ctx.arc(x + Math.sin(t * 2.5 + i * 2.3) * ri * 0.6, y - k * ts * 0.95, ts * (0.035 - k * 0.02), 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
  }

  function drawBomb(ctx, b, g, ts) {
    const x = sx(b.fx), gy = sy(b.fy), y = gy - (b.h || 0) * ts;
    const remote = b.type === 'remote', pierce = b.type === 'pierce';
    const urgency = remote ? 0.2 : 1 - Math.max(0, b.timer) / BOMB_TIME;
    const beat = Math.sin(g.t * (8 + urgency * 22)), sq = beat * (0.022 + urgency * 0.045);
    const r = ts * 0.34, OL = '#140c24', ow = Math.max(1.2, ts * 0.045);
    const air = (b.h || 0) > 0.05;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, gy + ts * 0.3, r * (air ? 0.7 : 0.95), r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    if (!remote && urgency > 0.55 && !air) { // brilho vermelho de perigo no chão
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (urgency - 0.55) * 1.6 * (0.65 + 0.35 * beat);
      const wg = ctx.createRadialGradient(x, gy + ts * 0.2, 0, x, gy + ts * 0.2, ts * 0.7);
      wg.addColorStop(0, 'rgba(255,60,40,0.8)'); wg.addColorStop(1, 'rgba(255,0,0,0)');
      ctx.fillStyle = wg; ctx.fillRect(x - ts * 0.7, gy - ts * 0.5, ts * 1.4, ts * 1.4); ctx.restore();
    }
    ctx.save();
    ctx.translate(x, y - ts * 0.02 + r); ctx.scale(1 + sq, 1 - sq); // amassa e estica a partir da base
    const cy = -r;
    if (pierce) { // espinhos
      ctx.fillStyle = '#ffb03a'; ctx.strokeStyle = OL; ctx.lineWidth = ow * 0.8; ctx.lineJoin = 'round';
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + g.t; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.3) * r * 0.9, cy + Math.sin(a - 0.3) * r * 0.9); ctx.lineTo(Math.cos(a) * r * 1.38, cy + Math.sin(a) * r * 1.38); ctx.lineTo(Math.cos(a + 0.3) * r * 0.9, cy + Math.sin(a + 0.3) * r * 0.9); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    // corpo
    const base = remote ? ['#9cc0ff', '#3a5ab8', '#0e1a44'] : pierce ? ['#ffb07a', '#c8461a', '#4a1000'] : b.revenge ? ['#dcb8ff', '#7a3ad0', '#24083f'] : ['#8a8cb0', '#3a3b5c', '#0f0f22'];
    const gr = ctx.createRadialGradient(-r * 0.38, cy - r * 0.42, r * 0.08, 0, cy, r * 1.05);
    gr.addColorStop(0, base[0]); gr.addColorStop(0.45, base[1]); gr.addColorStop(1, base[2]);
    ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(0, cy, r + ow, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, cy, r, 0, Math.PI * 2); ctx.fill();
    // luz de borda (embaixo à direita) e cinta na cor do dono
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = r * 0.12;
    ctx.beginPath(); ctx.arc(0, cy, r * 0.84, 0.15, 1.45); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(0, cy, r, 0, Math.PI * 2); ctx.clip();
    if (!remote && urgency > 0.6) { ctx.fillStyle = `rgba(255,40,30,${(urgency - 0.6) * 1.2 * (0.6 + 0.4 * beat)})`; ctx.fillRect(-r, cy - r, r * 2, r * 2); }
    ctx.restore();
    // inicial de quem soltou a bomba, na cor do jogador nesta rodada
    const ini = ((b.owner.ch && b.owner.ch.name) || '?').charAt(0).toUpperCase(), fsz = Math.round(r * 0.95);
    ctx.font = `900 ${fsz}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, r * 0.26); ctx.strokeStyle = OL; ctx.strokeText(ini, r * 0.04, cy + r * 0.2);
    ctx.fillStyle = b.owner.color; ctx.fillText(ini, r * 0.04, cy + r * 0.2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.save(); ctx.beginPath(); ctx.rect(-r, cy + r * 0.2 - fsz * 0.5, r * 2, fsz * 0.32); ctx.clip(); ctx.fillText(ini, r * 0.04, cy + r * 0.2); ctx.restore();
    ctx.textBaseline = 'alphabetic';
    // tampa metálica
    const cg = ctx.createLinearGradient(-r * 0.3, 0, r * 0.3, 0);
    cg.addColorStop(0, '#6a6e80'); cg.addColorStop(0.4, '#e4e8f4'); cg.addColorStop(1, '#4a4e60');
    ctx.fillStyle = cg; ctx.strokeStyle = OL; ctx.lineWidth = ow * 0.8;
    roundRect(ctx, -r * 0.3, cy - r * 1.2, r * 0.6, r * 0.34, r * 0.08); ctx.fill(); ctx.stroke();
    // reflexos
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.36, cy - r * 0.42, r * 0.27, r * 0.15, -0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(-r * 0.12, cy - r * 0.62, r * 0.07, 0, Math.PI * 2); ctx.fill();
    if (remote) { // antena com luz piscando
      ctx.strokeStyle = OL; ctx.lineWidth = ts * 0.05; ctx.beginPath(); ctx.moveTo(0, cy - r * 1.15); ctx.lineTo(0, cy - r * 1.65); ctx.stroke();
      ctx.strokeStyle = '#d8dcf0'; ctx.lineWidth = ts * 0.025; ctx.beginPath(); ctx.moveTo(0, cy - r * 1.15); ctx.lineTo(0, cy - r * 1.65); ctx.stroke();
      const on = Math.sin(g.t * 12) > 0;
      ctx.fillStyle = on ? '#ff3b3b' : '#550000'; ctx.strokeStyle = OL; ctx.lineWidth = ow * 0.7;
      ctx.beginPath(); ctx.arc(0, cy - r * 1.72, r * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (on && !LITE) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,60,60,0.35)'; ctx.beginPath(); ctx.arc(0, cy - r * 1.72, r * 0.45, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); return;
    }
    // pavio (encurta com o tempo) e faísca
    const fl = 1 - urgency * 0.55, ex = r * 0.62 * fl, ey = cy - r * (1.15 + 0.25 * fl);
    const fuse = () => { ctx.beginPath(); ctx.moveTo(0, cy - r * 1.12); ctx.quadraticCurveTo(r * 0.1, cy - r * (1.2 + 0.4 * fl), ex, ey); ctx.stroke(); };
    ctx.lineCap = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = ts * 0.075; fuse();
    ctx.strokeStyle = '#d8b07a'; ctx.lineWidth = ts * 0.04; fuse();
    ctx.globalCompositeOperation = 'lighter';
    const sp = ts * (0.1 + Math.random() * 0.05) * (1 + urgency * 0.6);
    const sg = ctx.createRadialGradient(ex, ey, 0, ex, ey, sp * 2.2);
    sg.addColorStop(0, '#fff'); sg.addColorStop(0.35, '#ffd23a'); sg.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(ex, ey, sp * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff6c0'; ctx.lineWidth = Math.max(1, ts * 0.022); const rot = g.t * 9;
    for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2, l = sp * (i % 2 ? 1.3 : 1.9); ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * sp * 0.3, ey + Math.sin(a) * sp * 0.3); ctx.lineTo(ex + Math.cos(a) * l, ey + Math.sin(a) * l); ctx.stroke(); }
    ctx.restore();
  }

  // Fogo em camadas: borda vermelha ondulando, laranja, amarelo e miolo quase branco.
  // Cada camada é desenhada em todos os blocos antes da próxima (sem emendas entre blocos);
  // as pontas do raio afinam em forma de labareda.
  const FLAME_LAYERS = [
    [1.0, 'rgba(200,20,10,0.85)'], [0.84, 'rgba(255,85,15,0.95)'], [0.64, 'rgba(255,160,30,0.97)'], [0.44, 'rgba(255,225,80,0.98)'], [0.24, 'rgba(255,255,235,1)'],
  ];
  function drawFlames(ctx, g, ts, t) {
    const list = [];
    for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
      const f = g.flames[gy][gx]; if (!f) continue;
      const life = f.t / FLAME_TIME, grow = Math.min(1, (1 - life) * 9 + 0.25), fade = Math.min(1, life * 2.2);
      list.push({ f, gx, gy, x: sx(gx), y: sy(gy), fade, hw0: ts * 0.36 * grow * (0.55 + fade * 0.45) });
    }
    if (!list.length) return;
    const fl = (a, b) => g.inside(a, b) && g.flames[b][a];
    const half = ts * 0.52, N = 10;
    // ang: 0 direita, PI esquerda, PI/2 baixo, -PI/2 cima; base/sg convertem para coordenada do mundo
    const arm = (q, ang, tip, hw, base, sg) => {
      const c = Math.cos(ang), s = Math.sin(ang);
      const P = (u, v) => ctx.lineTo(q.x + u * c - v * s, q.y + u * s + v * c);
      const prof = (u, side) => {
        const W = (base + u * sg) / ts;
        const taper = tip ? Math.pow(Math.max(0, Math.min(1, (half - u) / (ts * 0.48))), 0.55) : 1;
        const wob = side * sg < 0 ? 1 + 0.17 * Math.sin(W * 9 + t * 38) + 0.08 * Math.sin(W * 21 - t * 55)
                             : 1 + 0.17 * Math.sin(W * 8 - t * 34 + 1.3) + 0.08 * Math.sin(W * 19 + t * 47);
        return side * hw * wob * taper;
      };
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const u = -half + 2 * half * i / N; P(u, prof(u, -1)); }
      for (let i = N; i >= 0; i--) { const u = -half + 2 * half * i / N; P(u, prof(u, 1)); }
      ctx.closePath(); ctx.fill();
    };
    if (!LITE) { // fumaça escura subindo quando o fogo está apagando
      for (const q of list) if (q.fade < 0.75) {
        const seed = q.gx * 3.1 + q.gy * 5.7, a = (0.75 - q.fade) * 0.5;
        for (let i = 0; i < 2; i++) { const ph = (1 - q.fade) * 0.9 + i * 0.25; ctx.fillStyle = `rgba(40,30,40,${a * (1 - i * 0.4)})`; ctx.beginPath(); ctx.arc(q.x + Math.sin(seed + i * 2) * ts * 0.15, q.y - ph * ts * 0.45, ts * (0.2 + ph * 0.18), 0, Math.PI * 2); ctx.fill(); }
      }
    }
    const layers = LITE ? FLAME_LAYERS.filter((_, i) => i !== 2) : FLAME_LAYERS;
    for (const [k, col] of layers) {
      ctx.fillStyle = col;
      for (const q of list) {
        const { f, gx, gy } = q, hw = q.hw0 * k;
        if (f.h) {
          const L = fl(gx - 1, gy), R = fl(gx + 1, gy), bx = gx * ts;
          if (f.end && L && !R) arm(q, 0, true, hw, bx, 1);
          else if (f.end && R && !L) arm(q, Math.PI, true, hw, bx, -1);
          else arm(q, 0, false, hw, bx, 1);
        }
        if (f.v) {
          const U = fl(gx, gy - 1), D = fl(gx, gy + 1), by = gy * ts;
          if (f.end && U && !D) arm(q, Math.PI / 2, true, hw, by, 1);
          else if (f.end && D && !U) arm(q, -Math.PI / 2, true, hw, by, -1);
          else arm(q, Math.PI / 2, false, hw, by, 1);
        }
        if (f.c) { // centro: bola de fogo com labaredas em estrela
          const R = q.hw0 * 1.5 * k, seed = gx * 3.1 + gy * 5.7;
          ctx.beginPath();
          for (let i = 0; i <= 24; i++) {
            const a = i / 24 * Math.PI * 2 + t * 2, spike = i % 2 ? 0.8 : 1.12 + 0.14 * Math.sin(t * 30 + i * 2 + seed);
            ctx.lineTo(q.x + Math.cos(a) * R * spike, q.y + Math.sin(a) * R * spike);
          }
          ctx.closePath(); ctx.fill();
        }
      }
    }
    // brilho e faíscas por cima (luz somada); no primeiro instante, um clarão branco
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const q of list) {
      const flash = Math.max(0, (q.f.t / FLAME_TIME - 0.82) / 0.18);
      if (flash > 0) { const fg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, ts * 0.7); fg.addColorStop(0, `rgba(255,255,240,${0.8 * flash})`); fg.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = fg; ctx.fillRect(q.x - ts * 0.7, q.y - ts * 0.7, ts * 1.4, ts * 1.4); }
      const gl = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, ts * 0.85);
      gl.addColorStop(0, `rgba(255,160,50,${0.3 * q.fade})`); gl.addColorStop(1, 'rgba(255,80,0,0)');
      ctx.fillStyle = gl; ctx.fillRect(q.x - ts * 0.85, q.y - ts * 0.85, ts * 1.7, ts * 1.7);
      const seed = q.gx * 3.1 + q.gy * 5.7;
      for (let i = 0; i < 2; i++) {
        const ph = (t * 3 + seed * 0.37 + i * 0.5) % 1, ang = seed * 2.3 + i * 2.1, r = ts * 0.25 + ph * ts * 0.35;
        ctx.fillStyle = `rgba(255,230,150,${(1 - ph) * q.fade})`;
        ctx.beginPath(); ctx.arc(q.x + Math.cos(ang) * r, q.y + Math.sin(ang) * r - ph * ts * 0.2, ts * 0.04 * (1 - ph) + 0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPlayer(ctx, p, g, ts) {
    if (!p.alive && p.deathT > 1.2) return;
    const x = sx(p.x), y = sy(p.y);
    let alpha = 1;
    if (p.invuln > 0 && Math.floor(g.t * 16) % 2) alpha = 0.35;
    if (!p.alive) alpha = Math.max(0, 1 - p.deathT / 1.2);
    // anel colorido do jogador
    ctx.strokeStyle = p.color; ctx.lineWidth = ts * 0.05; ctx.globalAlpha = alpha * 0.9;
    ctx.beginPath(); ctx.ellipse(x, y + ts * 0.3, ts * 0.36, ts * 0.13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    const spin = !p.alive ? p.deathT * 8 : 0;
    ctx.save();
    if (spin) { ctx.translate(x, y - p.deathT * ts * 0.6); ctx.rotate(spin); ctx.translate(-x, -(y - p.deathT * ts * 0.6)); }
    const dizzy = p.alive && p.stunT > 0;
    if (dizzy) { const w = Math.sin(g.t * 18) * 0.16; ctx.translate(x, y + ts * 0.3); ctx.rotate(w); ctx.translate(-x, -(y + ts * 0.3)); }
    const lift = (p.hopH || 0) * ts * 0.75, mt = p.alive && p.mount;
    // montado: senta na sela, bem alto (o bichinho fica em pé). Ao chocar o ovo, o bichinho cresce
    // num "pop" e o personagem dá um pulinho até a sela; ao perder a montaria, pula de volta para o chão.
    const SEAT = ts * 0.36, JUMP = 0.45;
    let seat = 0, mscale = 1;
    if (mt) {
      const k = mt.born === undefined ? 1 : Math.min(1, Math.max(0, (g.t - mt.born) / JUMP));
      seat = SEAT * (1 - Math.pow(1 - k, 2)) + Math.sin(k * Math.PI) * ts * 0.5;
      const kp = Math.min(1, k * 1.7); mscale = k >= 1 ? 1 : 0.35 + 0.65 * kp + Math.sin(kp * Math.PI) * 0.15;
    } else if (p.alive && p.offT !== undefined && g.t - p.offT < JUMP) {
      const k = (g.t - p.offT) / JUMP;
      seat = SEAT * (1 - k) + Math.sin(k * Math.PI) * ts * 0.45;
    }
    const ry = y - lift - seat;
    if (mt) MountArt.draw(ctx, mt.kind, x, y - lift, ts, p.dir, g.t + p.idx, p.moving, 'back', { color: p.color, alpha, scale: mscale, rolling: !!p.dash, dx: p.dash && p.dash.dx, dy: p.dash && p.dash.dy });
    drawCharacter(ctx, p.ch, x, ry - (p.alive ? 0 : p.deathT * ts * 0.6), ts * (mt ? 0.95 : 1.05), { dir: p.dir, t: g.t + p.idx, moving: p.moving && !mt && !seat, alpha, dead: !p.alive, squash: p.squash, carry: p.alive && !!p.carry });
    if (p.alive && p.carry) { // braços para cima, segurando
      const hm = p.ch.kind === 'human', skin = hm ? (p.ch.hands || p.ch.skin) : shade(p.ch.color, p.ch.noir ? 16 : -10), slv = hm && !p.ch.shortSleeve ? p.ch.topC || skin : skin;
      const by = ry - (p.moving && !mt ? Math.abs(Math.sin((g.t + p.idx) * 14)) * ts * 0.06 : 0);
      ctx.globalAlpha = alpha; ctx.lineCap = 'round';
      for (const e of [-1, 1]) {
        const path = () => { ctx.beginPath(); ctx.moveTo(x + e * ts * 0.17, by + ts * 0.07); ctx.quadraticCurveTo(x + e * ts * 0.42, by - ts * 0.1, x + e * ts * 0.27, by - ts * 0.52); };
        ctx.strokeStyle = 'rgba(34,18,34,0.9)'; ctx.lineWidth = ts * 0.105; path(); ctx.stroke();
        ctx.strokeStyle = slv; ctx.lineWidth = ts * 0.078; path(); ctx.stroke();
        ctx.fillStyle = skin; ctx.strokeStyle = 'rgba(34,18,34,0.9)'; ctx.lineWidth = Math.max(0.7, ts * 0.0145); ctx.beginPath(); ctx.arc(x + e * ts * 0.26, by - ts * 0.55, ts * 0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (mt && !p.dash) MountArt.draw(ctx, mt.kind, x, y - lift, ts, p.dir, g.t + p.idx, p.moving, 'front', { color: p.color, alpha, scale: mscale });
    ctx.restore();
    if (dizzy) { // estrelinhas girando em volta da cabeça
      for (let i = 0; i < 4; i++) {
        const a = g.t * 7 + i * Math.PI / 2, sx2 = x + Math.cos(a) * ts * 0.4, sy2 = y - ts * 0.6 + Math.sin(a) * ts * 0.12;
        drawStar(ctx, sx2, sy2, ts * (0.13 + 0.035 * Math.sin(a)), i % 2 ? '#fff27a' : '#ffffff', a);
      }
    }
    if (p.alive && p.shield) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + Math.sin(g.t * 6) * 0.1;
      ctx.strokeStyle = '#7ef9ff'; ctx.lineWidth = ts * 0.05; ctx.beginPath(); ctx.arc(x, y - ts * 0.2, ts * 0.5, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if (p.alive && p.curse) {
      ctx.fillStyle = '#b04bff'; ctx.globalAlpha = 0.6 + Math.sin(g.t * 10) * 0.3;
      drawSkull(ctx, x, y - ts * 0.95, ts * 0.22); ctx.globalAlpha = 1;
    }
    if (p.alive) labels.push([p, x, p.carry ? y + ts * 1.32 : y - (p.hopH || 0) * ts * 0.75 - (p.curse ? ts * 0.3 : 0) - (p.stunT > 0 ? ts * 0.1 : 0) - (p.mount ? ts * 0.34 : 0)]);
  }

  // etiquetas de nome: desenhadas por último, por cima de blocos e de outros personagens
  const labels = [];
  function drawLabels(ctx, ts) {
    // etiquetas pequenas e bem transparentes, para não atrapalhar a partida.
    // Jogador de verdade: na cor dele, com J1..J5. NPC: cinza, só com a carinha de robô.
    for (const [p, x, y0] of labels) {
      const npc = !!p.cpu, name = p.ch.name, tag = npc ? '' : 'J' + (p.slot + 1);
      const fs = Math.max(7, Math.round(ts * (npc ? 0.15 : 0.17))), bs = Math.max(7, Math.round(fs * 0.85));
      ctx.font = `800 ${fs}px Segoe UI`; const nw = ctx.measureText(name).width;
      ctx.font = `900 ${bs}px Segoe UI`; const bw = npc ? bs * 1.25 : ctx.measureText(tag).width + bs * 0.7;
      const padX = fs * 0.45, gap = fs * 0.3, hgt = fs * 1.4, w = padX + nw + gap + bw + padX * 0.35;
      const ly = Math.max(L.hud + hgt / 2 + 3, y0 - ts * 0.88), lx = x - w / 2, bh = hgt * 0.74;
      ctx.save();
      ctx.globalAlpha = npc ? 0.45 : 0.58;
      if (npc) ctx.fillStyle = 'rgba(30,32,46,0.85)';
      else { const lg = ctx.createLinearGradient(0, ly - hgt / 2, 0, ly + hgt / 2); lg.addColorStop(0, shade(p.color, 30)); lg.addColorStop(1, shade(p.color, -50)); ctx.fillStyle = lg; }
      roundRect(ctx, lx, ly - hgt / 2, w, hgt, hgt / 2); ctx.fill();
      ctx.strokeStyle = npc ? p.color : 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, ts * 0.02);
      roundRect(ctx, lx, ly - hgt / 2, w, hgt, hgt / 2); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = `800 ${fs}px Segoe UI`; ctx.fillStyle = npc ? '#c9ccdf' : '#ffffff'; ctx.fillText(name, lx + padX, ly + fs * 0.05);
      const bx = lx + padX + nw + gap;
      if (npc) drawRobot(ctx, bx + bw / 2, ly, bs * 1.05, '#e3e6ff');
      else {
        ctx.fillStyle = '#ffffff'; roundRect(ctx, bx, ly - bh / 2, bw, bh, bh * 0.32); ctx.fill();
        ctx.font = `900 ${bs}px Segoe UI`; ctx.fillStyle = shade(p.color, -70); ctx.textAlign = 'center'; ctx.fillText(tag, bx + bw / 2, ly + bs * 0.07);
      }
      ctx.restore();
    }
    labels.length = 0;
  }

  // estrela do placar: dourada com brilho e reflexo, ou "encaixe" vazio
  function starPath(ctx, x, y, r, inner) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * inner : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  function drawHudStar(ctx, x, y, r, filled, t) {
    ctx.save(); ctx.lineJoin = 'round';
    if (!filled) {
      starPath(ctx, x, y, r, 0.48);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,230,150,0.45)'; ctx.lineWidth = Math.max(1, r * 0.14); ctx.stroke();
      ctx.restore(); return;
    }
    const pulse = 1 + Math.sin(t * 3) * 0.05;
    r *= pulse;
    // brilho
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
    glow.addColorStop(0, 'rgba(255,220,90,0.55)'); glow.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, Math.PI * 2); ctx.fill();
    // contorno escuro + corpo dourado
    starPath(ctx, x, y + r * 0.08, r, 0.5);
    ctx.fillStyle = '#7a3e00'; ctx.fill();
    starPath(ctx, x, y, r, 0.5);
    const gr = ctx.createLinearGradient(x, y - r, x, y + r);
    gr.addColorStop(0, '#fffbd0'); gr.addColorStop(0.35, '#ffd84a'); gr.addColorStop(0.75, '#f5a314'); gr.addColorStop(1, '#d9780a');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#6a3300'; ctx.lineWidth = Math.max(1, r * 0.13); ctx.stroke();
    // facetas (metade da direita mais escura) e reflexo
    ctx.save(); starPath(ctx, x, y, r * 0.92, 0.5); ctx.clip();
    ctx.fillStyle = 'rgba(200,100,0,0.22)'; ctx.fillRect(x, y - r, r, r * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(x - r * 0.22, y - r * 0.3, r * 0.2, r * 0.11, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // cintilar
    const tw = (Math.sin(t * 2.2) + 1) / 2;
    if (tw > 0.75) {
      const k = (tw - 0.75) * 4, cx = x + r * 0.55, cy = y - r * 0.55, L = r * 0.55 * k;
      ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = Math.max(1, r * 0.09);
      ctx.beginPath(); ctx.moveTo(cx - L, cy); ctx.lineTo(cx + L, cy); ctx.moveTo(cx, cy - L); ctx.lineTo(cx, cy + L); ctx.stroke();
    }
    ctx.restore();
  }

  function drawStar(ctx, x, y, r, color, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot * 0.5);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,0,0.8)'; ctx.lineWidth = r * 0.22; ctx.stroke();
    ctx.restore();
  }

  function drawSkull(ctx, x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.lineTo(x + r * 0.7, y + r * 0.9); ctx.lineTo(x - r * 0.7, y + r * 0.9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x - r * 0.4, y, r * 0.25, 0, Math.PI * 2); ctx.arc(x + r * 0.4, y, r * 0.25, 0, Math.PI * 2); ctx.fill();
  }

  const ITEM_STYLE = {
    bomb: ['#3a3a5a', '#7c7cff'], fire: ['#ff6a1f', '#ffd23a'], speed: ['#1fbf6a', '#9cff9c'], kick: ['#2f7bff', '#9fd0ff'],
    maxfire: ['#c4001f', '#ffb347'], shield: ['#0aa8b8', '#b5fbff'], skull: ['#5a1f8a', '#c98bff'],
    egg: ["#e8cf9a", "#fff3d6"], remote: ['#1d3fa8', '#7aa8ff'], pierce: ['#b33a00', '#ffb070'], line: ['#6b2fa8', '#e0a0ff'], glove: ['#a8761d', '#ffe08a'], grab: ['#a3195b', '#ff8fc4'], bpass: ['#1e7f86', '#a6fff4'],
  };
  // ---- Power-ups: pedra preciosa com brilho, chanfro e reflexo passando ----
  function drawItem(ctx, type, x, y, s, t, kind) {
    if (type === "egg") { MountArt.egg(ctx, x, y, s * 1.15, t, kind); return; }
    const [c1, c2] = ITEM_STYLE[type];
    const r = s * 0.44, k = r * 0.58, rr = r * 0.42;
    ctx.save();
    // aura colorida
    const aura = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.6);
    aura.addColorStop(0, c2 + '66'); aura.addColorStop(1, c2 + '00');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, Math.PI * 2); ctx.fill();
    // borda escura + chanfro
    ctx.fillStyle = shade(c1, -60); roundRect(ctx, x - r, y - r + r * 0.1, r * 2, r * 2, rr); ctx.fill();
    const base = ctx.createLinearGradient(x, y - r, x, y + r);
    base.addColorStop(0, shade(c2, 30)); base.addColorStop(0.5, c2); base.addColorStop(1, c1);
    ctx.fillStyle = base; roundRect(ctx, x - r, y - r, r * 2, r * 1.92, rr); ctx.fill();
    // miolo mais escuro para o símbolo se destacar
    const inner = ctx.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r * 0.95);
    inner.addColorStop(0, shade(c1, 10)); inner.addColorStop(1, shade(c1, -45));
    ctx.fillStyle = inner; roundRect(ctx, x - r * 0.78, y - r * 0.78, r * 1.56, r * 1.5, rr * 0.75); ctx.fill();
    // brilho do topo
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; roundRect(ctx, x - r * 0.72, y - r * 0.92, r * 1.44, r * 0.32, r * 0.16); ctx.fill();
    // reflexo diagonal passando de tempos em tempos
    const sweep = ((t * 0.6 + (x + y) * 0.003) % 2.2) - 0.6;
    if (sweep > -0.5 && sweep < 1.2) {
      ctx.save(); roundRect(ctx, x - r, y - r, r * 2, r * 1.92, rr); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      const sx0 = x - r * 1.5 + sweep * r * 2.5;
      ctx.beginPath(); ctx.moveTo(sx0, y - r); ctx.lineTo(sx0 + r * 0.35, y - r); ctx.lineTo(sx0 - r * 0.45, y + r); ctx.lineTo(sx0 - r * 0.8, y + r); ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1, s * 0.03); roundRect(ctx, x - r, y - r, r * 2, r * 1.92, rr); ctx.stroke();
    // símbolo com sombra
    ctx.save(); ctx.translate(0, r * 0.06);
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = s * 0.06; ctx.shadowOffsetY = s * 0.03;
    itemSymbol(ctx, type, x, y - r * 0.04, k, s, t);
    ctx.restore();
    ctx.restore();
  }
  function itemSymbol(ctx, type, x, y, k, s, t) {
    const ol = '#1a0f22', lw = Math.max(1, s * 0.03);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const bombIcon = (bx, by, br) => {
      const g = ctx.createRadialGradient(bx - br * 0.4, by - br * 0.4, br * 0.1, bx, by, br);
      g.addColorStop(0, '#8a8ab0'); g.addColorStop(1, '#14142a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(bx - br * 0.35, by - br * 0.35, br * 0.25, br * 0.14, -0.7, 0, Math.PI * 2); ctx.fill();
    };
    // forma preenchida com contorno escuro
    const S = (fill, path) => { ctx.fillStyle = fill; ctx.beginPath(); path(); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = lw; ctx.stroke(); };
    const vg = (a, b, y0, y1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    // bombinha com contorno, tampinha, brilho e pavio aceso
    const bombO = (bx, by, br, fuse = true) => {
      const g = ctx.createRadialGradient(bx - br * 0.4, by - br * 0.4, br * 0.1, bx, by, br);
      g.addColorStop(0, '#8a8ab0'); g.addColorStop(1, '#14142a');
      S(g, () => ctx.arc(bx, by, br, 0, Math.PI * 2));
      S('#5a5e78', () => roundRect(ctx, bx - br * 0.3, by - br * 1.2, br * 0.6, br * 0.34, br * 0.08));
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(bx - br * 0.38, by - br * 0.36, br * 0.26, br * 0.15, -0.7, 0, Math.PI * 2); ctx.fill();
      if (!fuse) return;
      ctx.strokeStyle = '#d8b070'; ctx.lineWidth = lw * 1.1; ctx.beginPath(); ctx.moveTo(bx, by - br * 1.18); ctx.quadraticCurveTo(bx + br * 0.1, by - br * 1.6, bx + br * 0.5, by - br * 1.55); ctx.stroke();
      const sp = br * (0.28 + Math.sin(t * 22 + bx) * 0.06);
      ctx.fillStyle = '#ff9a1f'; ctx.beginPath(); ctx.arc(bx + br * 0.52, by - br * 1.56, sp, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6a0'; ctx.beginPath(); ctx.arc(bx + br * 0.52, by - br * 1.56, sp * 0.55, 0, Math.PI * 2); ctx.fill();
    };
    // nos desenhos com contorno a sombra de cada pedacinho escurecia o vizinho: o contorno já dá o destaque
    if (['speed', 'kick', 'remote', 'line', 'glove', 'grab', 'bpass'].includes(type)) ctx.shadowColor = 'transparent';
    switch (type) {
      case 'bomb':
        bombIcon(x - k * 0.08, y + k * 0.15, k * 0.72);
        ctx.strokeStyle = '#d8b070'; ctx.lineWidth = lw * 1.2; ctx.beginPath(); ctx.moveTo(x + k * 0.25, y - k * 0.45); ctx.quadraticCurveTo(x + k * 0.5, y - k * 0.85, x + k * 0.75, y - k * 0.7); ctx.stroke();
        ctx.fillStyle = '#fff6a0'; ctx.beginPath(); ctx.arc(x + k * 0.78, y - k * 0.72, k * 0.18 + Math.sin(t * 20) * k * 0.04, 0, Math.PI * 2); ctx.fill();
        break;
      case 'fire': case 'maxfire': {
        const fl = (sc, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - k * sc); ctx.quadraticCurveTo(x + k * 0.95 * sc, y - k * 0.05 * sc, x + k * 0.55 * sc, y + k * 0.75 * sc); ctx.quadraticCurveTo(x, y + k * 1.0 * sc, x - k * 0.55 * sc, y + k * 0.75 * sc); ctx.quadraticCurveTo(x - k * 0.95 * sc, y - k * 0.05 * sc, x - k * 0.15 * sc, y - k * 0.35 * sc); ctx.quadraticCurveTo(x - k * 0.1 * sc, y - k * 0.7 * sc, x, y - k * sc); ctx.fill(); };
        fl(1.05, '#ff3b1f'); fl(0.78, '#ff9a1f'); fl(0.5, '#fff3a0');
        if (type === 'maxfire') { ctx.shadowBlur = 0; ctx.font = `900 ${Math.round(k * 0.62)}px Segoe UI`; ctx.textAlign = 'center'; ctx.lineWidth = k * 0.16; ctx.strokeStyle = ol; ctx.strokeText('MAX', x, y + k * 1.0); ctx.fillStyle = '#fff'; ctx.fillText('MAX', x, y + k * 1.0); }
        break;
      }
      case 'speed': { // tênis vermelho de corrida com asinha no calcanhar e risquinhos de velocidade
        const run = Math.sin(t * 10) * k * 0.04;
        ctx.save(); ctx.translate(run, 0);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = lw * 1.2;
        for (const [yy, l] of [[-0.05, 0.32], [0.2, 0.45], [0.48, 0.28]]) { ctx.beginPath(); ctx.moveTo(x - k * 1.12, y + k * yy); ctx.lineTo(x - k * (1.12 - l), y + k * yy); ctx.stroke(); }
        // asinha (penas de trás para a frente)
        for (let i = 2; i >= 0; i--) S(i ? '#dcefff' : '#ffffff', () => ctx.ellipse(x - k * (0.7 + i * 0.06), y - k * (0.3 + i * 0.2), k * (0.4 - i * 0.05), k * 0.15, -0.55 - i * 0.28, 0, Math.PI * 2));
        // cabedal
        S(vg('#ff7a86', '#d8203a', y - k * 0.4, y + k * 0.45), () => { ctx.moveTo(x - k * 0.68, y + k * 0.44); ctx.lineTo(x - k * 0.64, y - k * 0.28); ctx.quadraticCurveTo(x - k * 0.4, y - k * 0.42, x - k * 0.14, y - k * 0.3); ctx.quadraticCurveTo(x + k * 0.08, y + k * 0.05, x + k * 0.55, y + k * 0.1); ctx.quadraticCurveTo(x + k * 0.95, y + k * 0.18, x + k * 0.9, y + k * 0.44); ctx.closePath(); });
        // biqueira branca e listra
        S('#ffffff', () => { ctx.moveTo(x + k * 0.46, y + k * 0.44); ctx.quadraticCurveTo(x + k * 0.48, y + k * 0.12, x + k * 0.6, y + k * 0.11); ctx.quadraticCurveTo(x + k * 0.95, y + k * 0.18, x + k * 0.9, y + k * 0.44); ctx.closePath(); });
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = lw * 1.3; ctx.beginPath(); ctx.moveTo(x - k * 0.5, y + k * 0.3); ctx.quadraticCurveTo(x - k * 0.1, y + k * 0.05, x + k * 0.3, y + k * 0.3); ctx.stroke();
        // cadarços
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = lw; for (let i = 0; i < 3; i++) { const lx = x - k * 0.2 + i * k * 0.14, ly = y - k * 0.2 + i * k * 0.1; ctx.beginPath(); ctx.moveTo(lx - k * 0.08, ly - k * 0.05); ctx.lineTo(lx + k * 0.08, ly + k * 0.06); ctx.stroke(); }
        // sola grossa
        S('#ffffff', () => { ctx.moveTo(x - k * 0.74, y + k * 0.42); ctx.lineTo(x + k * 0.92, y + k * 0.42); ctx.quadraticCurveTo(x + k * 1.02, y + k * 0.6, x + k * 0.82, y + k * 0.68); ctx.lineTo(x - k * 0.7, y + k * 0.68); ctx.quadraticCurveTo(x - k * 0.82, y + k * 0.55, x - k * 0.74, y + k * 0.42); });
        ctx.fillStyle = '#ffd23a'; ctx.fillRect(x - k * 0.68, y + k * 0.53, k * 1.52, k * 0.06);
        ctx.restore();
        break;
      }
      case 'kick': { // bota laranja dando um chutão numa bomba, com estrelinha de impacto
        const sw = Math.sin(t * 6) * 0.08;
        bombO(x + k * 0.55, y - k * 0.5, k * 0.32);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = lw;
        for (const o of [-0.12, 0.12]) { ctx.beginPath(); ctx.moveTo(x + k * (0.18 + o), y - k * (0.12 - o)); ctx.lineTo(x + k * (0.32 + o), y - k * (0.27 - o)); ctx.stroke(); }
        // estrela de impacto
        ctx.fillStyle = '#ffd23a'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? k * 0.08 : k * 0.2; ctx.lineTo(x + k * 0.12 + Math.cos(a) * rr, y - k * 0.02 + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = lw * 0.7; ctx.stroke();
        // bota inclinada chutando para cima
        ctx.save(); ctx.translate(x - k * 0.35, y + k * 0.3); ctx.rotate(-0.38 + sw);
        S(vg('#ffb347', '#e0661a', -k * 0.9, k * 0.35), () => { ctx.moveTo(-k * 0.32, -k * 0.85); ctx.lineTo(k * 0.1, -k * 0.85); ctx.lineTo(k * 0.1, -k * 0.16); ctx.quadraticCurveTo(k * 0.72, -k * 0.22, k * 0.8, k * 0.08); ctx.quadraticCurveTo(k * 0.84, k * 0.3, k * 0.52, k * 0.3); ctx.lineTo(-k * 0.32, k * 0.3); ctx.closePath(); });
        S('#ffffff', () => roundRect(ctx, -k * 0.36, -k * 0.92, k * 0.5, k * 0.18, k * 0.06)); // barra da bota
        S('#5a3214', () => { ctx.moveTo(-k * 0.34, k * 0.22); ctx.lineTo(k * 0.62, k * 0.22); ctx.quadraticCurveTo(k * 0.8, k * 0.24, k * 0.72, k * 0.38); ctx.lineTo(-k * 0.34, k * 0.38); ctx.closePath(); }); // sola
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(k * 0.45, -k * 0.08, k * 0.16, k * 0.06, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        break;
      }
      case 'shield': {
        const g = ctx.createLinearGradient(x - k, y - k, x + k, y + k); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#9ff0ff');
        ctx.fillStyle = g; ctx.strokeStyle = ol; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(x, y - k); ctx.lineTo(x + k * 0.8, y - k * 0.65); ctx.quadraticCurveTo(x + k * 0.75, y + k * 0.5, x, y + k); ctx.quadraticCurveTo(x - k * 0.75, y + k * 0.5, x - k * 0.8, y - k * 0.65); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0aa8b8'; ctx.fillRect(x - k * 0.08, y - k * 0.6, k * 0.16, k * 1.2); ctx.fillRect(x - k * 0.45, y - k * 0.15, k * 0.9, k * 0.16);
        break;
      }
      case 'skull':
        ctx.fillStyle = '#f4f0ff'; ctx.strokeStyle = ol; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(x, y - k * 0.1, k * 0.8, Math.PI, 0); ctx.lineTo(x + k * 0.55, y + k * 0.75); ctx.lineTo(x - k * 0.55, y + k * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0; ctx.fillStyle = '#2a0a3a';
        ctx.beginPath(); ctx.arc(x - k * 0.32, y - k * 0.05, k * 0.22, 0, Math.PI * 2); ctx.arc(x + k * 0.32, y - k * 0.05, k * 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(x - k * 0.25, y + k * 0.5, k * 0.1, k * 0.25); ctx.fillRect(x + k * 0.15, y + k * 0.5, k * 0.1, k * 0.25);
        break;
      case 'remote': { // controle com botão vermelho mandando ondinhas para a bomba de antena
        const on = Math.sin(t * 8) > 0;
        // bomba com antena e luz
        bombO(x + k * 0.42, y + k * 0.35, k * 0.48, false);
        ctx.strokeStyle = ol; ctx.lineWidth = lw * 1.6; ctx.beginPath(); ctx.moveTo(x + k * 0.42, y - k * 0.18); ctx.lineTo(x + k * 0.6, y - k * 0.62); ctx.stroke();
        ctx.strokeStyle = '#dde0f0'; ctx.lineWidth = lw * 0.8; ctx.stroke();
        S(on ? '#ff3b3b' : '#7a1010', () => ctx.arc(x + k * 0.62, y - k * 0.68, k * 0.13, 0, Math.PI * 2));
        if (on) { ctx.fillStyle = 'rgba(255,80,80,0.35)'; ctx.beginPath(); ctx.arc(x + k * 0.62, y - k * 0.68, k * 0.27, 0, Math.PI * 2); ctx.fill(); }
        // ondinhas saindo do controle
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = lw * 1.1;
        for (const [rr2, al] of [[0.28, 1], [0.46, 0.7]]) { ctx.globalAlpha = on ? al : al * 0.4; ctx.beginPath(); ctx.arc(x - k * 0.55, y - k * 0.42, k * rr2, -1.1, -0.1); ctx.stroke(); }
        ctx.globalAlpha = 1;
        // controle remoto
        ctx.save(); ctx.translate(x - k * 0.62, y + k * 0.25); ctx.rotate(-0.18);
        ctx.strokeStyle = ol; ctx.lineWidth = lw * 1.4; ctx.beginPath(); ctx.moveTo(k * 0.12, -k * 0.5); ctx.lineTo(k * 0.18, -k * 0.72); ctx.stroke();
        S('#c8cce0', () => ctx.arc(k * 0.18, -k * 0.75, k * 0.06, 0, Math.PI * 2));
        S(vg('#6a6f8a', '#2a2c40', -k * 0.5, k * 0.5), () => roundRect(ctx, -k * 0.28, -k * 0.5, k * 0.56, k * 0.98, k * 0.14));
        S(on ? '#ff3b3b' : '#d01a1a', () => ctx.arc(0, -k * 0.18, k * 0.17, 0, Math.PI * 2));
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-k * 0.05, -k * 0.24, k * 0.07, k * 0.04, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9fe8ff'; for (const [bx2, by2] of [[-0.1, 0.15], [0.1, 0.15], [-0.1, 0.32], [0.1, 0.32]]) { ctx.beginPath(); ctx.arc(bx2 * k, by2 * k, k * 0.05, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        break;
      }
      case 'pierce':
        ctx.fillStyle = '#ffd0a0';
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - 0.32) * k * 0.5, y + Math.sin(a - 0.32) * k * 0.5); ctx.lineTo(x + Math.cos(a) * k * 1.05, y + Math.sin(a) * k * 1.05); ctx.lineTo(x + Math.cos(a + 0.32) * k * 0.5, y + Math.sin(a + 0.32) * k * 0.5); ctx.fill(); }
        bombIcon(x, y, k * 0.55);
        break;
      case 'line': { // três bombas saindo em fila, uma atrás da outra, com uma setona amarela
        for (let i = 2; i >= 0; i--) {
          const hop = Math.max(0, Math.sin(t * 7 - i * 0.9)) * k * 0.1;
          bombO(x - k * 0.62 + i * k * 0.62, y - k * 0.02 - hop, k * 0.3, i === 0);
        }
        S('#ffd23a', () => { ctx.moveTo(x - k * 0.95, y + k * 0.48); ctx.lineTo(x + k * 0.42, y + k * 0.48); ctx.lineTo(x + k * 0.42, y + k * 0.34); ctx.lineTo(x + k * 0.98, y + k * 0.62); ctx.lineTo(x + k * 0.42, y + k * 0.9); ctx.lineTo(x + k * 0.42, y + k * 0.76); ctx.lineTo(x - k * 0.95, y + k * 0.76); ctx.closePath(); });
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x - k * 0.88, y + k * 0.52, k * 1.25, k * 0.07);
        break;
      }
      case 'bpass': { // fantasminha atravessando uma bomba meio transparente
        ctx.save(); ctx.globalAlpha = 0.5; bombO(x + k * 0.32, y + k * 0.12, k * 0.5, true); ctx.restore();
        const gx = x - k * 0.22 + Math.sin(t * 3) * k * 0.08, gy = y - k * 0.05, gr = k * 0.5;
        S('rgba(255,255,255,0.95)', () => { ctx.arc(gx, gy - gr * 0.1, gr, Math.PI, 0); ctx.lineTo(gx + gr, gy + gr * 0.8);
          for (let i = 0; i < 3; i++) ctx.quadraticCurveTo(gx + gr - (i + 0.5) * gr * 0.667, gy + gr * (i % 2 ? 1.1 : 0.5), gx + gr - (i + 1) * gr * 0.667, gy + gr * 0.8);
          ctx.closePath(); });
        ctx.fillStyle = '#1b2a40'; ctx.beginPath(); ctx.ellipse(gx - gr * 0.32, gy - gr * 0.12, gr * 0.13, gr * 0.2, 0, 0, Math.PI * 2); ctx.ellipse(gx + gr * 0.22, gy - gr * 0.12, gr * 0.13, gr * 0.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = lw; // risquinhos de movimento
        for (const o of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(gx - gr * 1.25, gy + o * gr); ctx.lineTo(gx - gr * 1.6, gy + o * gr); ctx.stroke(); }
        break;
      }
      case 'grab': { // braço forte flexionado, com o muque saltado
        const pu = 1 + Math.sin(t * 5) * 0.06, sk = vg('#ffd9a8', '#f0a868', y - k, y + k);
        S(sk, () => { // braço: ombro embaixo à esquerda, cotovelo à direita, punho em cima
          ctx.moveTo(x - k * 0.95, y + k * 0.72); ctx.lineTo(x - k * 0.95, y + k * 0.12);
          ctx.bezierCurveTo(x - k * 0.7, y - k * 0.42 * pu, x - k * 0.05, y - k * 0.5 * pu, x + k * 0.2, y + k * 0.1);
          ctx.lineTo(x + k * 0.26, y - k * 0.36); ctx.lineTo(x + k * 0.74, y - k * 0.36);
          ctx.quadraticCurveTo(x + k * 1.02, y + k * 0.25, x + k * 0.86, y + k * 0.62);
          ctx.quadraticCurveTo(x + k * 0.72, y + k * 0.86, x + k * 0.3, y + k * 0.78); ctx.quadraticCurveTo(x - k * 0.3, y + k * 0.66, x - k * 0.95, y + k * 0.72); ctx.closePath(); });
        S(sk, () => roundRect(ctx, x + k * 0.08, y - k * 0.95, k * 0.74, k * 0.62, k * 0.2)); // punho
        ctx.strokeStyle = 'rgba(120,56,30,0.75)'; ctx.lineWidth = lw * 0.9;
        for (const o of [0.26, 0.45, 0.64]) { ctx.beginPath(); ctx.moveTo(x + k * o, y - k * 0.9); ctx.lineTo(x + k * o, y - k * 0.66); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(x + k * 0.2, y + k * 0.1); ctx.quadraticCurveTo(x + k * 0.12, y + k * 0.3, x - k * 0.08, y + k * 0.36); ctx.stroke(); // dobra do muque
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(x - k * 0.45, y - k * 0.05, k * 0.2, k * 0.09, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = lw * 1.2; // risquinhos de força
        for (const [a, b, c, d] of [[-0.95, -0.42, -1.08, -0.62], [-0.55, -0.66, -0.6, -0.9], [-0.15, -0.66, -0.08, -0.88]]) { ctx.beginPath(); ctx.moveTo(x + k * a, y + k * b); ctx.lineTo(x + k * c, y + k * d); ctx.stroke(); }
        break;
      }
      case 'glove': { // luvona branca de desenho arremessando uma bomba em arco
        const th = Math.sin(t * 4) * 0.06;
        // arco tracejado e bomba voando
        ctx.save(); ctx.setLineDash([k * 0.12, k * 0.1]); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = lw * 1.1;
        ctx.beginPath(); ctx.moveTo(x - k * 0.05, y - k * 0.35); ctx.quadraticCurveTo(x + k * 0.2, y - k * 1.05, x + k * 0.55, y - k * 0.82); ctx.stroke(); ctx.restore();
        bombO(x + k * 0.68, y - k * 0.42, k * 0.26);
        ctx.save(); ctx.translate(x - k * 0.25, y + k * 0.25); ctx.rotate(-0.25 + th);
        const W2 = '#ffffff';
        // dedos (atrás da palma)
        for (let i = 0; i < 3; i++) S(W2, () => roundRect(ctx, -k * 0.38 + i * k * 0.25, -k * 0.82 + Math.abs(i - 1) * k * 0.08, k * 0.24, k * 0.6, k * 0.12));
        S(W2, () => ctx.ellipse(0, -k * 0.08, k * 0.44, k * 0.38, 0, 0, Math.PI * 2)); // palma
        S(W2, () => ctx.ellipse(-k * 0.46, -k * 0.12, k * 0.15, k * 0.3, -0.6, 0, Math.PI * 2)); // polegar
        ctx.strokeStyle = 'rgba(42,24,48,0.55)'; ctx.lineWidth = lw * 0.8; // três risquinhos clássicos
        for (const o of [-0.14, 0, 0.14]) { ctx.beginPath(); ctx.moveTo(o * k, -k * 0.16); ctx.lineTo(o * k, k * 0.06); ctx.stroke(); }
        S(vg('#ff7a86', '#d8203a', k * 0.22, k * 0.52), () => roundRect(ctx, -k * 0.42, k * 0.22, k * 0.84, k * 0.3, k * 0.12)); // punho
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-k * 0.36, k * 0.33, k * 0.72, k * 0.05);
        ctx.restore();
        break;
      }
    }
  }

  function drawCart(ctx, p, g, ts) {
    const gh = p.ghost, n = RING.length;
    const i0 = Math.floor(gh.pos) % n, i1 = (i0 + 1) % n, f = gh.pos - Math.floor(gh.pos);
    const a = RING[i0], b = RING[i1];
    const x = sx(a[0] + (b[0] - a[0]) * f), y = sy(a[1] + (b[1] - a[1]) * f) - ts * 0.25;
    ctx.save();
    // mira: onde a bomba vai cair
    const spot = g.ghostTarget(p);
    if (spot && g.phase === 'play') {
      const tx = sx(spot[0]), ty = sy(spot[1]), ready = gh.cd <= 0;
      const pr = ts * (0.38 + (ready ? Math.sin(g.t * 8) * 0.05 : 0));
      ctx.globalAlpha = ready ? 0.95 : 0.45;
      ctx.fillStyle = p.color + (ready ? '55' : '25');
      roundRect(ctx, tx - ts * 0.48, ty - ts * 0.48, ts * 0.96, ts * 0.96, ts * 0.15); ctx.fill();
      const aim = () => {
        ctx.beginPath(); ctx.arc(tx, ty, pr, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tx - pr * 1.3, ty); ctx.lineTo(tx - pr * 0.5, ty); ctx.moveTo(tx + pr * 0.5, ty); ctx.lineTo(tx + pr * 1.3, ty);
        ctx.moveTo(tx, ty - pr * 1.3); ctx.lineTo(tx, ty - pr * 0.5); ctx.moveTo(tx, ty + pr * 0.5); ctx.lineTo(tx, ty + pr * 1.3); ctx.stroke();
      };
      ctx.strokeStyle = '#140a2c'; ctx.lineWidth = ts * 0.12; aim();
      ctx.strokeStyle = ready ? '#ffffff' : p.color; ctx.lineWidth = ts * 0.06; aim();
      // linha pontilhada do carrinho até a mira
      ctx.globalAlpha = ready ? 0.5 : 0.2; ctx.setLineDash([ts * 0.06, ts * 0.12]); ctx.lineWidth = ts * 0.03;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    // brilho em volta do carrinho
    const glow = ctx.createRadialGradient(x, y, 0, x, y, ts * 0.9);
    glow.addColorStop(0, p.color + '66'); glow.addColorStop(1, p.color + '00');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, ts * 0.9, 0, Math.PI * 2); ctx.fill();
    // ---- navezinha (disco voador) ----
    const hover = Math.sin(g.t * 4 + p.idx) * ts * 0.05;
    const tilt = Math.sin(g.t * 2.5 + p.idx) * 0.05;
    const nx = x, ny = y + ts * 0.14 + hover, cw = ts * 1.3;
    const ol = 'rgba(20,10,30,0.9)', olw = ts * 0.035;
    // sombra no chão
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(nx, y + ts * 0.62, cw * 0.32 - hover, ts * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    // feixe de luz por baixo
    const jet = ctx.createLinearGradient(0, ny + ts * 0.15, 0, ny + ts * 0.62);
    jet.addColorStop(0, p.color + '99'); jet.addColorStop(1, p.color + '00');
    ctx.fillStyle = jet; ctx.beginPath(); ctx.moveTo(nx - cw * 0.13, ny + ts * 0.15); ctx.lineTo(nx + cw * 0.13, ny + ts * 0.15); ctx.lineTo(nx + cw * 0.3, ny + ts * 0.62); ctx.lineTo(nx - cw * 0.3, ny + ts * 0.62); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(nx, ny); ctx.rotate(tilt); ctx.translate(-nx, -ny);
    // casco de baixo (metal escuro, arredondado)
    const hull = ctx.createLinearGradient(0, ny, 0, ny + ts * 0.3);
    hull.addColorStop(0, '#aab4c8'); hull.addColorStop(1, '#4a5268');
    ctx.fillStyle = hull; ctx.beginPath(); ctx.moveTo(nx - cw * 0.48, ny + ts * 0.02); ctx.bezierCurveTo(nx - cw * 0.35, ny + ts * 0.3, nx + cw * 0.35, ny + ts * 0.3, nx + cw * 0.48, ny + ts * 0.02); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ol; ctx.lineWidth = olw; ctx.stroke();
    // motor brilhando
    ctx.fillStyle = shade(p.color, 60); ctx.shadowColor = p.color; ctx.shadowBlur = ts * 0.35;
    ctx.beginPath(); ctx.ellipse(nx, ny + ts * 0.2, cw * 0.12, ts * 0.045, 0, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    // aro (disco de cima): prata com faixa na cor do jogador
    const rim = ctx.createLinearGradient(0, ny - ts * 0.15, 0, ny + ts * 0.14);
    rim.addColorStop(0, '#ffffff'); rim.addColorStop(0.45, '#d4dbe8'); rim.addColorStop(1, '#7a849a');
    ctx.fillStyle = rim; ctx.beginPath(); ctx.ellipse(nx, ny, cw * 0.5, ts * 0.15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ol; ctx.lineWidth = olw; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.ellipse(nx, ny, cw * 0.5, ts * 0.15, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(nx, ny + ts * 0.1, cw * 0.52, ts * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(p.color, -50); ctx.beginPath(); ctx.ellipse(nx, ny + ts * 0.16, cw * 0.52, ts * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // cúpula: fundo de vidro escuro, personagem, vidro claro por cima
    const dcy = ny - ts * 0.06, drx = cw * 0.3, dry = ts * 0.52;
    const domePath = () => { ctx.beginPath(); ctx.ellipse(nx, dcy, drx, dry, 0, Math.PI, 0); ctx.closePath(); };
    const back = ctx.createRadialGradient(nx, dcy - dry * 0.5, 0, nx, dcy - dry * 0.3, drx * 1.3);
    back.addColorStop(0, 'rgba(70,110,190,0.75)'); back.addColorStop(1, 'rgba(18,24,60,0.85)');
    ctx.fillStyle = back; domePath(); ctx.fill();
    ctx.save(); domePath(); ctx.clip();
    drawCharacter(ctx, p.ch, nx, dcy - ts * 0.03, ts * 0.95, { t: g.t + p.idx, dir: 'down', moving: gh.moving });
    ctx.restore();
    const glass = ctx.createLinearGradient(nx - drx, dcy - dry, nx + drx, dcy);
    glass.addColorStop(0, 'rgba(220,245,255,0.35)'); glass.addColorStop(0.5, 'rgba(160,210,255,0.08)'); glass.addColorStop(1, 'rgba(120,180,255,0.2)');
    ctx.fillStyle = glass; domePath(); ctx.fill();
    ctx.strokeStyle = ol; ctx.lineWidth = olw; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = ts * 0.04; // reflexo
    ctx.beginPath(); ctx.ellipse(nx, dcy, drx * 0.78, dry * 0.8, 0, Math.PI * 1.13, Math.PI * 1.36); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(nx + drx * 0.45, dcy - dry * 0.62, ts * 0.028, 0, Math.PI * 2); ctx.fill();
    // luzinhas que correm em volta do aro
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.12 + i * 0.127), lx = nx + Math.cos(a) * cw * 0.43, ly = ny + Math.sin(a) * ts * 0.1;
      const on = Math.floor(g.t * 8) % 7 === i;
      ctx.fillStyle = on ? '#ffffff' : (i % 2 ? '#ffd23a' : shade(p.color, 70));
      if (on) { ctx.shadowColor = '#fff6a0'; ctx.shadowBlur = ts * 0.3; }
      ctx.beginPath(); ctx.arc(lx, ly, ts * (on ? 0.05 : 0.038), 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    // antena no topo da cúpula
    ctx.strokeStyle = ol; ctx.lineWidth = ts * 0.03; ctx.beginPath(); ctx.moveTo(nx, dcy - dry); ctx.lineTo(nx, dcy - dry - ts * 0.14); ctx.stroke();
    ctx.fillStyle = Math.sin(g.t * 8) > 0 ? '#ff3b3b' : '#ffd23a';
    ctx.beginPath(); ctx.arc(nx, dcy - dry - ts * 0.17, ts * 0.055, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = ts * 0.02; ctx.stroke();
    ctx.restore();
    // recarga do arremesso
    if (gh.cd > 0) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = ts * 0.05; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.arc(x + cw * 0.55, y - ts * 0.4, ts * 0.13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - gh.cd / GHOST_CD)); ctx.stroke();
    } else { ctx.fillStyle = '#5fe07a'; ctx.beginPath(); ctx.arc(x + cw * 0.55, y - ts * 0.4, ts * 0.1, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  // escreve um texto encolhendo a fonte até caber na largura
  function fitText(ctx, s, x, y, maxW, size, color, weight = 'bold', align = 'left') {
    let fs = size;
    ctx.font = `${weight} ${fs}px Segoe UI`;
    while (fs > 8 && ctx.measureText(s).width > maxW) { fs -= 1; ctx.font = `${weight} ${fs}px Segoe UI`; }
    ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(s, x, y);
  }

  function drawHud(ctx, g, W, H) {
    const h = L.hud;
    const infinite = !(g.setup.time > 0);
    const tl = Math.max(0, Math.ceil(g.timeLeft));
    const tm = infinite ? '∞' : `${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}`;
    const clockColor = g.hurry ? (Math.sin(g.t * 10) > 0 ? '#ff4a4a' : '#ffd23a') : g.hurryWarning() ? (g.timeLeft % 1 > 0.5 ? '#ff4a4a' : '#ffffff') : '#fff';
    let cardW, ch, pos;
    if (sideHud(W, H)) {
      // laterais: relógio + J1 J2 à esquerda (acima do START), J3 J4 J5 à direita (acima do L/R)
      const vmin = Math.min(W, H) / 100, gap = 5, pw = Math.max(90, Math.min(250, L.ox - 12));
      const leftLim = H - 58 * vmin - 14, rightLim = H - 34 * vmin - 8, clockH = Math.max(24, Math.min(40, leftLim * 0.2));
      ch = Math.max(34, Math.min((leftLim - clockH - gap * 3) / 2, (rightLim - gap * 3) / 3, pw * 0.36));
      cardW = pw;
      const xl = 6, xr = W - 6 - pw, y0 = clockH + gap * 2;
      pos = [[xl, y0], [xl, y0 + ch + gap], [xr, gap], [xr, gap * 2 + ch], [xr, gap * 3 + ch * 2]];
      ctx.fillStyle = 'rgba(10,12,30,0.82)'; roundRect(ctx, xl, gap, pw, clockH, clockH * 0.4); ctx.fill();
      fitText(ctx, g.hurry ? 'PRESSA!' : '⏱ ' + tm, xl + pw / 2, gap + clockH * 0.74, pw - 16, Math.round(clockH * 0.68), clockColor, '900', 'center');
    } else if (stackHud(W, H)) {
      // em pé: relógio em cima e cartões em 2 colunas (J1 J2 / J3 J4 / J5)
      const D = stackDims(W, Math.max(...g.players.map(p => p.slot)) + 1), cw = W * 0.4;
      cardW = D.cardW; ch = D.ch;
      ctx.fillStyle = 'rgba(10,12,30,0.82)'; roundRect(ctx, (W - cw) / 2, D.gap, cw, D.clockH, D.clockH * 0.4); ctx.fill();
      fitText(ctx, g.hurry ? 'PRESSA!' : '⏱ ' + tm, W / 2, D.gap + D.clockH * 0.74, cw - 16, Math.round(D.clockH * 0.68), clockColor, '900', 'center');
      const y0 = D.gap * 2 + D.clockH;
      pos = [0, 1, 2, 3, 4].map(i => [D.gap + (i % 2) * (cardW + D.gap), y0 + Math.floor(i / 2) * (ch + D.gap)]);
    } else {
      const hg = ctx.createLinearGradient(0, 0, 0, h);
      hg.addColorStop(0, 'rgba(10,12,30,0.92)'); hg.addColorStop(1, 'rgba(10,12,30,0.6)');
      ctx.fillStyle = hg; ctx.fillRect(0, 0, W, h);
      const al = ctx.createLinearGradient(0, 0, W, 0); // fio de luz embaixo do placar
      al.addColorStop(0, 'rgba(255,210,58,0)'); al.addColorStop(0.5, 'rgba(255,210,58,0.7)'); al.addColorStop(1, 'rgba(255,210,58,0)');
      ctx.fillStyle = al; ctx.fillRect(0, h - 2, W, 2);
      // relógio no centro
      const clockW = Math.min(170, W * 0.14);
      // cartões: 2 de cada lado do relógio; com o J5 a fileira fica J1 J2 [relógio] J3 J4 J5, mais estreita e centralizada
      const five = g.players.some(p => p.slot === 4), pad = 10;
      cardW = five ? Math.min(300, (W - clockW - pad * 4 - 6 * 3) / 5) : Math.min(330, ((W - clockW) / 2 - pad * 2) / 2 - 6);
      const row0 = five ? (W - (cardW * 5 + 6 * 3 + pad * 2 + clockW)) / 2 : 0;
      const cx = five ? row0 + cardW * 2 + 6 + pad + clockW / 2 : W / 2;
      { // relógio: placa escura com borda dourada e brilho em cima
        const X = cx - clockW / 2, Y = h * 0.1, CW = clockW, CH = h * 0.8;
        const kg = ctx.createLinearGradient(0, Y, 0, Y + CH); kg.addColorStop(0, '#2a2458'); kg.addColorStop(1, '#0c0a22');
        ctx.fillStyle = kg; roundRect(ctx, X, Y, CW, CH, CH * 0.28); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.07)'; roundRect(ctx, X + 3, Y + 3, CW - 6, CH * 0.42, CH * 0.24); ctx.fill();
        ctx.strokeStyle = g.hurry ? clockColor : '#ffd23a'; ctx.lineWidth = 2.5; roundRect(ctx, X, Y, CW, CH, CH * 0.28); ctx.stroke();
      }
      fitText(ctx, g.hurry ? 'PRESSA!' : tm, cx, h * 0.64, clockW - 16, Math.round(h * 0.42), clockColor, '900', 'center');
      const R0 = cx + clockW / 2 + pad;
      pos = [cx - clockW / 2 - pad - cardW * 2 - 6, cx - clockW / 2 - pad - cardW, R0, R0 + cardW + 6, R0 + (cardW + 6) * 2].map(x => [x, h * 0.1]);
      ch = h * 0.8;
    }
    // cartões dos jogadores
    for (const p of g.players) {
      const [x, y] = pos[p.slot];
      if (sideHud(W, H) || stackHud(W, H)) { ctx.fillStyle = 'rgba(10,12,30,0.82)'; roundRect(ctx, x, y, cardW, ch, 12); ctx.fill(); }
      ctx.save();
      ctx.beginPath(); roundRect(ctx, x, y, cardW, ch, 12); ctx.clip();
      ctx.globalAlpha = p.alive ? 1 : 0.55;
      const cg = ctx.createLinearGradient(x, y, x + cardW, y);
      cg.addColorStop(0, p.color + '55'); cg.addColorStop(1, 'rgba(255,255,255,0.04)');
      ctx.fillStyle = cg; ctx.fillRect(x, y, cardW, ch);
      const portrait = Math.min(ch, cardW * 0.32);
      // retrato sobre um círculo de luz na cor do jogador + brilho de vidro no alto do cartão
      const pg = ctx.createRadialGradient(x + portrait * 0.55, y + ch * 0.55, 0, x + portrait * 0.55, y + ch * 0.55, portrait * 0.62);
      pg.addColorStop(0, p.color + 'dd'); pg.addColorStop(0.7, p.color + '55'); pg.addColorStop(1, p.color + '00');
      ctx.fillStyle = pg; ctx.fillRect(x, y, portrait * 1.2, ch);
      const gl = ctx.createLinearGradient(0, y, 0, y + ch * 0.5); gl.addColorStop(0, 'rgba(255,255,255,0.14)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.fillRect(x, y, cardW, ch * 0.5);
      drawCharacter(ctx, p.ch, x + portrait * 0.55, y + ch * 0.74, portrait * 0.85, { t: g.t, dead: !p.alive && !p.ghost });
      const tx = x + portrait * 1.05, tw = cardW - portrait * 1.05 - 8;
      // selo no canto: J1..J5 na cor do jogador, ou robozinho + NPC em cinza
      const tagS = Math.round(ch * 0.2), tag = p.cpu ? '' : 'J' + (p.slot + 1);
      ctx.font = `900 ${tagS}px Segoe UI`;
      const tagW = p.cpu ? tagS * 1.35 : ctx.measureText(tag).width + tagS * 0.8, tagX = x + cardW - tagW - 6, tagY = y + ch * 0.07, tagH = tagS * 1.35;
      ctx.fillStyle = p.cpu ? '#4a4d63' : p.color; roundRect(ctx, tagX, tagY, tagW, tagH, tagH * 0.35); ctx.fill();
      if (p.cpu) drawRobot(ctx, tagX + tagW / 2, tagY + tagH / 2, tagS * 0.9, '#d8dbf0');
      else { ctx.textAlign = 'center'; ctx.fillStyle = '#10122a'; ctx.fillText(tag, tagX + tagW / 2, tagY + tagH * 0.75); }
      fitText(ctx, p.ch.name, tx, y + ch * 0.34, tagX - tx - 4, Math.round(ch * 0.25), p.cpu ? '#b9bdd4' : '#fff');
      const wins = (g.setup.wins && g.setup.wins[p.slot]) || 0;
      // estrelas de vitória desenhadas (douradas = ganhas, vazias = faltam)
      const need = Math.max(1, g.setup.needWins || 1), sr = Math.min(ch * 0.14, tw / (need * 2.5 + 4));
      let sxp = tx + sr;
      for (let i = 0; i < need; i++) { drawHudStar(ctx, sxp, y + ch * 0.53, sr, i < wins, g.t + i * 0.7); sxp += sr * 2.35; }
      if (p.ghost || !p.alive) fitText(ctx, p.ghost ? 'Vingança!' : 'fora', sxp + sr * 0.2, y + ch * 0.53 + sr * 0.45, tx + tw - sxp, Math.round(ch * 0.18), p.ghost ? '#c9a0ff' : '#ff9a9a', 'bold');
      // ícones de status desenhados (cabem sempre)
      const icons = [['bomb', p.maxBombs], ['fire', p.fire], ['speed', p.speedLv]];
      if (p.bombType !== 'normal') icons.push([p.bombType, '']);
      for (const k of ['kick', 'line', 'glove', 'grab', 'bpass', 'shield']) if (p[k]) icons.push([k, '']);
      // mede a largura real (ícone + número) e encolhe tudo se não couber
      const widthFor = sz => { ctx.font = `bold ${Math.round(sz * 0.8)}px Segoe UI`; return icons.reduce((s, [, v]) => s + sz * 1.1 + (v !== '' ? ctx.measureText(String(v)).width + sz * 0.35 : 0), 0); };
      let isz = ch * 0.27;
      while (isz > 6 && widthFor(isz) > tw) isz -= 0.5;
      let ix = tx;
      ctx.globalAlpha = p.alive ? 1 : 0.4;
      ctx.font = `bold ${Math.round(isz * 0.8)}px Segoe UI`;
      for (const [k, v] of icons) {
        drawItem(ctx, k, ix + isz * 0.5, y + ch * 0.8, isz * 1.15, 0);
        ix += isz * 1.1;
        if (v !== '') {
          ctx.font = `bold ${Math.round(isz * 0.8)}px Segoe UI`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
          ctx.fillText(String(v), ix - isz * 0.05, y + ch * 0.8 + isz * 0.3);
          ix += ctx.measureText(String(v)).width + isz * 0.35;
        }
      }
      ctx.restore();
      ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.globalAlpha = p.alive ? 1 : 0.5;
      roundRect(ctx, x, y, cardW, ch, 12); ctx.stroke(); ctx.globalAlpha = 1;
    }
  }

  function drawOverlay(ctx, g, W, H) {
    ctx.textAlign = 'center';
    const s = Math.min(W, H);
    // AVISO: blocos vão cair (últimos segundos antes da Pressa)
    if (g.hurryWarning()) {
      const sec = Math.ceil(g.timeLeft), frac = g.timeLeft - Math.floor(g.timeLeft), pulse = Math.max(0, frac);
      // bordas da tela piscando em vermelho
      const vg = ctx.createRadialGradient(W / 2, H / 2, s * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(255,0,0,0)'); vg.addColorStop(1, `rgba(255,30,30,${0.15 + pulse * 0.35})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      // faixa de aviso com listras
      const bh = Math.max(22, L.ts * 0.6), by = L.hud + 2;
      ctx.save();
      ctx.globalAlpha = 0.6; ctx.fillStyle = '#1a0a0a'; ctx.fillRect(0, by, W, bh);
      ctx.beginPath(); ctx.rect(0, by, W, bh); ctx.clip();
      ctx.fillStyle = '#ffd23a';
      const sw = bh * 0.7, off = (g.t * 60) % (sw * 2);
      for (let x = -sw * 2 + off; x < W + sw; x += sw * 2) {
        ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + sw, by); ctx.lineTo(x + sw - bh * 0.5, by + bh * 0.18); ctx.lineTo(x - bh * 0.5, by + bh * 0.18); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - bh * 0.5, by + bh * 0.82); ctx.lineTo(x + sw - bh * 0.5, by + bh * 0.82); ctx.lineTo(x + sw - bh, by + bh); ctx.lineTo(x - bh, by + bh); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      const sc = 1 + pulse * 0.12;
      ctx.save(); ctx.translate(W / 2, by + bh * 0.68); ctx.scale(sc, sc);
      bigText(ctx, `⚠ CUIDADO! OS BLOCOS VÃO CAIR EM ${sec} ⚠`, 0, 0, bh * 0.48, pulse > 0.5 ? '#ffffff' : '#ff5a4a');
      ctx.restore();
    }
    // PRESSA! logo quando começa
    if (g.hurry && g.hurryStart !== undefined && g.t - g.hurryStart < 1.8) {
      const k = (g.t - g.hurryStart) / 1.8, sc = k < 0.15 ? k / 0.15 * 1.25 : 1.25 - Math.min(0.25, (k - 0.15));
      ctx.save(); ctx.globalAlpha = 0.42 * (k > 0.75 ? (1 - k) * 4 : 1); ctx.translate(W / 2, H * 0.5); ctx.scale(sc, sc); ctx.rotate(Math.sin(g.t * 20) * 0.03);
      bigText(ctx, 'PRESSA!', 0, 0, s * 0.11, Math.sin(g.t * 16) > 0 ? '#ff4a4a' : '#ffd23a');
      ctx.restore();
    }
    if (g.phase === 'intro') drawIntro(ctx, g, W, H);
    else if (g.phase === 'end' && g.result) drawRoundEnd(ctx, g, W, H);
  }

  const easeOut = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  const popIn = k => { k = Math.max(0, Math.min(1, k)); return k < 0.6 ? easeOut(k / 0.6) * 1.15 : 1.15 - 0.15 * easeOut((k - 0.6) / 0.4); };
  // raios girando atrás de um destaque
  function rays(ctx, x, y, R, color, t, n = 14, alpha = 0.35) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.6); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a, a + Math.PI / n); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // faixa diagonal escura que entra deslizando
  function band(ctx, W, cy, bh, k, color) {
    const off = (1 - easeOut(k)) * W * 1.2, sk = bh * 0.35;
    ctx.save(); ctx.translate(-off, 0);
    ctx.fillStyle = 'rgba(8,6,24,0.82)';
    ctx.beginPath(); ctx.moveTo(-sk, cy - bh / 2); ctx.lineTo(W + sk * 2, cy - bh / 2 - sk); ctx.lineTo(W + sk * 2, cy + bh / 2 - sk); ctx.lineTo(-sk, cy + bh / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, bh * 0.05);
    ctx.beginPath(); ctx.moveTo(-sk, cy - bh / 2); ctx.lineTo(W + sk * 2, cy - bh / 2 - sk); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-sk, cy + bh / 2); ctx.lineTo(W + sk * 2, cy + bh / 2 - sk); ctx.stroke();
    ctx.restore();
  }
  // começo da rodada: "RODADA 2 / PREPARAR..." numa faixa e depois "JÁ!" estourando
  function drawIntro(ctx, g, W, H) {
    const e = 2.2 - g.phaseT, s = Math.min(W, H), cy = H * 0.5, bh = s * 0.2;
    if (e < 0.85) {
      const out = e > 0.7 ? (e - 0.7) / 0.15 : 0;
      ctx.save(); ctx.globalAlpha = 1 - out;
      band(ctx, W, cy, bh, e / 0.25, '#ffd23a');
      const k = popIn((e - 0.1) / 0.3);
      if (k > 0) {
        ctx.save(); ctx.translate(W / 2, cy); ctx.scale(k, k);
        if (g.setup.round) bigText(ctx, 'RODADA ' + g.setup.round, 0, -bh * 0.18, bh * 0.2, '#cfd3ff');
        bigText(ctx, 'PREPARAR...', 0, bh * 0.26, bh * 0.38, '#ffd23a');
        ctx.restore();
      }
      ctx.restore();
    } else if (e < 2.0) {
      const k = (e - 0.85) / 1.15, sc = popIn(k / 0.35), fade = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      ctx.save(); ctx.globalAlpha = fade;
      if (!LITE) rays(ctx, W / 2, cy, s * 0.55 * sc, '#fff6a0', e, 16, 0.22);
      ctx.translate(W / 2, cy); ctx.scale(sc, sc); ctx.rotate(-0.06);
      bigText(ctx, 'JÁ!', 0, s * 0.06, s * 0.2, '#5fe07a');
      ctx.restore();
    }
  }
  // fim da rodada: faixa com o retrato do vencedor, raios na cor dele e o nome
  function drawRoundEnd(ctx, g, W, H) {
    const e = 3.2 - g.phaseT, s = Math.min(W, H), cy = H * 0.5, bh = s * 0.26, r = g.result;
    ctx.fillStyle = `rgba(0,0,0,${0.3 * easeOut(e / 0.4)})`; ctx.fillRect(0, 0, W, H);
    band(ctx, W, cy, bh, e / 0.3, r.draw ? '#ffd23a' : r.winner.color);
    const k = popIn((e - 0.15) / 0.4);
    if (k <= 0) return;
    if (r.draw) {
      ctx.save(); ctx.translate(W / 2, cy); ctx.scale(k, k);
      bigText(ctx, 'EMPATE!', 0, bh * 0.15, bh * 0.42, '#ffd23a'); ctx.restore(); return;
    }
    const p = r.winner, team = r.team !== undefined, name = team ? 'TIME ' + TEAM_NAMES[r.team] : p.ch.name + (p.cpu ? ' (NPC)' : ''), pr = bh * 0.62;
    ctx.save(); ctx.font = `900 ${Math.round(bh * 0.3)}px Segoe UI`;
    const tw = Math.max(ctx.measureText(name).width, bh * 2.2), total = pr * 2 + bh * 0.25 + tw, x0 = W / 2 - total / 2 + pr;
    ctx.restore();
    ctx.save(); ctx.translate(W / 2, cy); ctx.scale(k, k); ctx.translate(-W / 2, -cy);
    if (!LITE) rays(ctx, x0, cy, pr * 2.1, p.color, e, 12, 0.3);
    // retrato num medalhão
    const mg = ctx.createRadialGradient(x0 - pr * 0.3, cy - pr * 0.4, pr * 0.1, x0, cy, pr);
    mg.addColorStop(0, shade(p.color, 50)); mg.addColorStop(1, shade(p.color, -45));
    ctx.fillStyle = '#120a24'; ctx.beginPath(); ctx.arc(x0, cy, pr + Math.max(3, pr * 0.08), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(x0, cy, pr, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x0, cy, pr * 0.96, 0, Math.PI * 2); ctx.clip();
    drawCharacter(ctx, p.ch, x0, cy + pr * 0.22, pr * 1.55, { t: g.t * 1.5, moving: true, dir: 'down' });
    ctx.restore();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, pr * 0.06); ctx.beginPath(); ctx.arc(x0, cy, pr, 0, Math.PI * 2); ctx.stroke();
    const tx = x0 + pr + bh * 0.25 + tw / 2;
    bigText(ctx, name, tx, cy - bh * 0.02, bh * 0.3, team ? TEAM_COLORS[r.team][0] : '#ffffff');
    bigText(ctx, 'VENCEU A RODADA!', tx, cy + bh * 0.3, bh * 0.2, p.color);
    // estrelinhas de vitória
    const wins = ((g.setup.wins && g.setup.wins[p.slot]) || 0) + 1, need = Math.max(1, g.setup.needWins || 1), sr = bh * 0.085;
    for (let i = 0; i < need; i++) drawHudStar(ctx, tx + (i - (need - 1) / 2) * sr * 2.6, cy - bh * 0.36, sr, i < wins, g.t + i);
    ctx.restore();
  }

  return { draw, layout, drawItem, ITEM_STYLE };
})();

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function bigText(ctx, txt, x, y, size, color) {
  ctx.save(); ctx.font = `900 ${Math.round(size)}px Segoe UI`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#120a24'; ctx.strokeText(txt, x, y);
  ctx.fillStyle = color; ctx.fillText(txt, x, y);
  ctx.restore();
}
// carinha de robô (marca dos NPCs nas etiquetas e no placar)
function drawRobot(ctx, x, y, s, color) {
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, s * 0.09); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.28); ctx.lineTo(x, y - s * 0.46); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - s * 0.5, s * 0.09, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, x - s * 0.42, y - s * 0.3, s * 0.84, s * 0.66, s * 0.16); ctx.fill();
  ctx.fillRect(x - s * 0.52, y - s * 0.08, s * 0.1, s * 0.22); ctx.fillRect(x + s * 0.42, y - s * 0.08, s * 0.1, s * 0.22);
  ctx.fillStyle = '#2a2c40';
  ctx.beginPath(); ctx.arc(x - s * 0.17, y - s * 0.03, s * 0.1, 0, Math.PI * 2); ctx.arc(x + s * 0.17, y - s * 0.03, s * 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - s * 0.2, y + s * 0.17, s * 0.4, s * 0.06);
  ctx.restore();
}
