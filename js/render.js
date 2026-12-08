// ===== Desenho da partida =====
const Render = (() => {
  let L = { ts: 40, ox: 0, oy: 0 };

  // celular deitado: placar em caixinhas nas laterais (acima dos botões) e a arena vai até o topo
  const sideHud = (W, H) => typeof Toque !== 'undefined' && Toque.active && W > H;
  // celular em pé: cartões em 2 colunas acima da arena (sobra altura, falta largura)
  const stackHud = (W, H) => typeof Toque !== 'undefined' && Toque.active && W <= H;
  const stackDims = (W, nSlots) => { const gap = 5, clockH = 30, ch = Math.min(56, W * 0.15), rows = Math.ceil(nSlots / 2); return { gap, clockH, ch, rows, cardW: (W - gap * 3) / 2, h: gap * 2 + clockH + rows * (ch + gap) }; };
  function layout(W, H, g) {
    const nSlots = g ? Math.max(...g.players.map(p => p.slot)) + 1 : 4;
    const hud = sideHud(W, H) ? 0 : stackHud(W, H) ? stackDims(W, nSlots).h : Math.max(78, H * 0.13);
    // espaço extra em cima para as naves da Vingança não ficarem atrás do placar
    // jogando no próprio celular: a arena fica entre os botões da tela (deitado) ou acima deles (em pé)
    const M = typeof Toque !== 'undefined' ? Toque.margins(W, H) : { x: 0, bottom: 0 };
    const AW = W - M.x * 2, AH = H - M.bottom;
    const ts = Math.max(6, Math.floor(Math.min(AW * 0.96 / COLS, (AH - hud - 16) / (ROWS + 0.85))));
    L = { ts, ox: Math.floor((W - ts * COLS) / 2), oy: Math.floor(hud + ts * 0.7 + (AH - hud - ts * (ROWS + 0.85)) / 2), hud };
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
    for (const f of g.falling) { ctx.fillStyle = `rgba(0,0,0,${0.5 - Math.min(f.h, 6) / 14})`; ctx.beginPath(); ctx.ellipse(sx(f.x), sy(f.y) + ts * 0.2, ts * 0.45, ts * 0.25, 0, 0, Math.PI * 2); ctx.fill(); }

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
      for (const p of g.players) if (Math.round(p.y) === y) drawPlayer(ctx, p, g, ts);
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
    for (const q of g.particles) {
      const a = Math.max(0, q.life / q.max);
      ctx.globalAlpha = q.kind === 'smoke' ? a * 0.5 : a;
      ctx.fillStyle = q.color;
      const r = q.size * ts * (q.kind === 'smoke' ? (2 - a) : 1);
      ctx.beginPath(); ctx.arc(sx(q.x), sy(q.y), r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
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
    drawLabels(ctx, ts);
    hudLayer(ctx, g, W, H);
    drawOverlay(ctx, g, W, H);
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

  function drawBomb(ctx, b, g, ts) {
    const x = sx(b.fx), gy = sy(b.fy), y = gy - (b.h || 0) * ts;
    const remote = b.type === 'remote', pierce = b.type === 'pierce';
    const urgency = remote ? 0.2 : 1 - Math.max(0, b.timer) / BOMB_TIME;
    const pulse = 1 + Math.sin(g.t * (8 + urgency * 20)) * (0.05 + urgency * 0.06);
    const r = ts * 0.34 * pulse;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, gy + ts * 0.3, r * 0.9, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    const by = y - ts * 0.02;
    if (pierce) { // espinhos
      ctx.fillStyle = '#ff9a3a';
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + g.t; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - 0.25) * r * 0.9, by + Math.sin(a - 0.25) * r * 0.9); ctx.lineTo(x + Math.cos(a) * r * 1.35, by + Math.sin(a) * r * 1.35); ctx.lineTo(x + Math.cos(a + 0.25) * r * 0.9, by + Math.sin(a + 0.25) * r * 0.9); ctx.fill(); }
    }
    const gr = ctx.createRadialGradient(x - r * 0.4, by - r * 0.4, r * 0.1, x, by, r);
    const hot = urgency > 0.7 && Math.sin(g.t * 30) > 0;
    const base = remote ? ['#7aa8ff', '#10204a'] : pierce ? ['#ff8a4a', '#5a1200'] : b.revenge ? ['#c08bff', '#2a0b4a'] : ['#6a6a8a', '#16162a'];
    gr.addColorStop(0, hot ? '#ff8080' : base[0]); gr.addColorStop(1, hot ? '#8a1010' : base[1]);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, by, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.owner.color; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(x, by + r * 0.45, r * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#444'; ctx.fillRect(x - r * 0.25, by - r * 1.15, r * 0.5, r * 0.3);
    if (remote) { // antena com luz piscando
      ctx.strokeStyle = '#ccd'; ctx.lineWidth = ts * 0.03;
      ctx.beginPath(); ctx.moveTo(x, by - r * 1.1); ctx.lineTo(x, by - r * 1.6); ctx.stroke();
      ctx.fillStyle = Math.sin(g.t * 12) > 0 ? '#ff3b3b' : '#550000';
      ctx.beginPath(); ctx.arc(x, by - r * 1.65, r * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, by - r * 0.4, r * 0.25, r * 0.15, -0.7, 0, Math.PI * 2); ctx.fill();
      return;
    }
    ctx.strokeStyle = '#c9a36b'; ctx.lineWidth = ts * 0.04;
    ctx.beginPath(); ctx.moveTo(x, by - r * 1.1); ctx.quadraticCurveTo(x + r * 0.4, by - r * 1.5, x + r * 0.6, by - r * 1.35); ctx.stroke();
    const sp = ts * (0.08 + Math.random() * 0.06);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(x + r * 0.6, by - r * 1.35, 0, x + r * 0.6, by - r * 1.35, sp * 2);
    sg.addColorStop(0, '#fff'); sg.addColorStop(0.4, '#ffd23a'); sg.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x + r * 0.6, by - r * 1.35, sp * 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, by - r * 0.4, r * 0.25, r * 0.15, -0.7, 0, Math.PI * 2); ctx.fill();
  }

  // Fogo em camadas: borda vermelha ondulando, laranja, amarelo e miolo quase branco.
  // Cada camada é desenhada em todos os blocos antes da próxima (sem emendas entre blocos);
  // as pontas do raio afinam em forma de labareda.
  const FLAME_LAYERS = [
    [1.0, 'rgba(225,35,10,0.8)'], [0.8, 'rgba(255,115,20,0.92)'], [0.58, 'rgba(255,195,45,0.95)'], [0.32, 'rgba(255,250,220,0.97)'],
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
    for (const [k, col] of FLAME_LAYERS) {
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
    // brilho e faíscas por cima (luz somada)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const q of list) {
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
    drawCharacter(ctx, p.ch, x, ry - (p.alive ? 0 : p.deathT * ts * 0.6), ts * (mt ? 0.95 : 1.05), { dir: p.dir, t: g.t + p.idx, moving: p.moving && !mt && !seat, alpha, dead: !p.alive, squash: p.squash });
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
    if (p.alive) labels.push([p, x, y - (p.hopH || 0) * ts * 0.75 - (p.curse ? ts * 0.3 : 0) - (p.stunT > 0 ? ts * 0.1 : 0) - (p.mount ? ts * 0.34 : 0)]);
  }

  // etiquetas de nome: desenhadas por último, por cima de blocos e de outros personagens
  const labels = [];
  function drawLabels(ctx, ts) {
    // Jogador de verdade: etiqueta grande, toda na cor dele, com o número J1..J5 em destaque.
    // NPC: etiqueta menor, cinza-escura, com carinha de robô e o nome apagado — dá para separar de longe.
    for (const [p, x, y0] of labels) {
      const npc = !!p.cpu, name = p.ch.name, tag = npc ? 'NPC' : 'J' + (p.slot + 1);
      const fs = Math.max(npc ? 8 : 9, Math.round(ts * (npc ? 0.19 : 0.23))), bs = Math.max(8, Math.round(fs * (npc ? 0.82 : 0.88)));
      ctx.font = `900 ${fs}px Segoe UI`; const nw = ctx.measureText(name).width;
      ctx.font = `900 ${bs}px Segoe UI`; const icon = npc ? bs * 1.05 : 0, bw = ctx.measureText(tag).width + bs * 0.8 + icon;
      const padX = fs * 0.45, gap = fs * 0.35, hgt = fs * 1.5, w = padX + nw + gap + bw + padX * 0.4;
      const ly = Math.max(L.hud + hgt / 2 + 3, y0 - ts * (npc ? 0.9 : 0.95)), lx = x - w / 2, bh = hgt * 0.76;
      ctx.save();
      ctx.globalAlpha = 0.72; // discreta: dá para ver um pouco do jogo por trás
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = ts * 0.06; ctx.shadowOffsetY = ts * 0.02;
      if (npc) { ctx.fillStyle = 'rgba(40,42,58,0.88)'; }
      else { const lg = ctx.createLinearGradient(0, ly - hgt / 2, 0, ly + hgt / 2); lg.addColorStop(0, shade(p.color, 40)); lg.addColorStop(1, shade(p.color, -40)); ctx.fillStyle = lg; }
      roundRect(ctx, lx, ly - hgt / 2, w, hgt, hgt / 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      if (npc) { ctx.setLineDash([fs * 0.35, fs * 0.25]); ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1, ts * 0.025); }
      else { ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1.2, ts * 0.03); }
      roundRect(ctx, lx, ly - hgt / 2, w, hgt, hgt / 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = npc ? 'rgba(40,42,58,0.88)' : '#ffffff'; ctx.beginPath(); ctx.moveTo(x - fs * 0.3, ly + hgt / 2); ctx.lineTo(x + fs * 0.3, ly + hgt / 2); ctx.lineTo(x, ly + hgt / 2 + fs * 0.38); ctx.closePath(); ctx.fill();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = `900 ${fs}px Segoe UI`;
      ctx.strokeStyle = npc ? '#15161f' : '#000'; ctx.lineWidth = fs * 0.16; ctx.strokeText(name, lx + padX, ly + fs * 0.05);
      ctx.fillStyle = npc ? '#b9bdd4' : '#ffffff'; ctx.fillText(name, lx + padX, ly + fs * 0.05);
      const bx = lx + padX + nw + gap;
      ctx.fillStyle = npc ? '#5b5f78' : '#ffffff'; roundRect(ctx, bx, ly - bh / 2, bw, bh, bh * 0.32); ctx.fill();
      if (npc) drawRobot(ctx, bx + bs * 0.4 + icon * 0.45, ly, icon * 0.85, '#e3e6ff');
      ctx.font = `900 ${bs}px Segoe UI`; ctx.fillStyle = npc ? '#e3e6ff' : shade(p.color, -70); ctx.textAlign = 'center'; ctx.fillText(tag, bx + icon + (bw - icon) / 2, ly + bs * 0.07);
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
    egg: ["#e8cf9a", "#fff3d6"], remote: ['#1d3fa8', '#7aa8ff'], pierce: ['#b33a00', '#ffb070'], line: ['#6b2fa8', '#e0a0ff'], glove: ['#a8761d', '#ffe08a'],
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
    if (['speed', 'kick', 'remote', 'line', 'glove'].includes(type)) ctx.shadowColor = 'transparent';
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
      // relógio no centro
      const clockW = Math.min(170, W * 0.14);
      // cartões: 2 de cada lado do relógio; com o J5 a fileira fica J1 J2 [relógio] J3 J4 J5, mais estreita e centralizada
      const five = g.players.some(p => p.slot === 4), pad = 10;
      cardW = five ? Math.min(300, (W - clockW - pad * 4 - 6 * 3) / 5) : Math.min(330, ((W - clockW) / 2 - pad * 2) / 2 - 6);
      const row0 = five ? (W - (cardW * 5 + 6 * 3 + pad * 2 + clockW)) / 2 : 0;
      const cx = five ? row0 + cardW * 2 + 6 + pad + clockW / 2 : W / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(ctx, cx - clockW / 2, h * 0.12, clockW, h * 0.76, 14); ctx.fill();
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
      drawCharacter(ctx, p.ch, x + portrait * 0.55, y + ch * 0.74, portrait * 0.85, { t: g.t, dead: !p.alive && !p.ghost });
      const tx = x + portrait * 1.05, tw = cardW - portrait * 1.05 - 8;
      // selo no canto: J1..J5 na cor do jogador, ou robozinho + NPC em cinza
      const tagS = Math.round(ch * 0.2), tag = p.cpu ? 'NPC' : 'J' + (p.slot + 1);
      ctx.font = `900 ${tagS}px Segoe UI`;
      const tagW = ctx.measureText(tag).width + tagS * (p.cpu ? 1.7 : 0.8), tagX = x + cardW - tagW - 6, tagY = y + ch * 0.07, tagH = tagS * 1.35;
      ctx.fillStyle = p.cpu ? '#4a4d63' : p.color; roundRect(ctx, tagX, tagY, tagW, tagH, tagH * 0.35); ctx.fill();
      if (p.cpu) drawRobot(ctx, tagX + tagS * 0.62, tagY + tagH / 2, tagS * 0.9, '#d8dbf0');
      ctx.textAlign = 'center'; ctx.fillStyle = p.cpu ? '#d8dbf0' : '#10122a'; ctx.fillText(tag, tagX + tagW - (tagW - (p.cpu ? tagS * 0.95 : 0)) / 2, tagY + tagH * 0.75);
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
      for (const k of ['kick', 'line', 'glove', 'shield']) if (p[k]) icons.push([k, '']);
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
      ctx.globalAlpha = 0.92; ctx.fillStyle = '#1a0a0a'; ctx.fillRect(0, by, W, bh);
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
      ctx.save(); ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; ctx.translate(W / 2, H * 0.5); ctx.scale(sc, sc); ctx.rotate(Math.sin(g.t * 20) * 0.03);
      bigText(ctx, 'PRESSA!', 0, 0, s * 0.14, Math.sin(g.t * 16) > 0 ? '#ff4a4a' : '#ffd23a');
      ctx.restore();
    }
    if (g.phase === 'intro') {
      const k = g.phaseT;
      const txt = k > 1.4 ? 'PREPARAR...' : k > 0.3 ? 'JÁ!' : '';
      if (txt) bigText(ctx, txt, W / 2, H / 2, Math.min(W, H) * 0.12, k > 1.4 ? '#ffd23a' : '#5fe07a');
    } else if (g.phase === 'end' && g.result) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, H * 0.38, W, H * 0.22);
      if (g.result.draw) bigText(ctx, 'EMPATE!', W / 2, H * 0.52, Math.min(W, H) * 0.1, '#ffd23a');
      else bigText(ctx, `${g.result.winner.ch.name}${g.result.winner.cpu ? " NPC" : ""} venceu a rodada!`, W / 2, H * 0.52, Math.min(W, H) * 0.075, g.result.winner.color);
    }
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
