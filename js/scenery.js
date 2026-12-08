// ===== Cenários detalhados (fundo, chão, blocos e clima de cada arena) =====
// O que é parado fica guardado em imagens prontas (cache) para não pesar;
// só o que mexe (lava, neve, faíscas, neon) é desenhado a cada quadro.
const Scenery = (() => {
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const cache = new Map();
  let dpr = 1;
  let lite = false; // aparelho fraco (TV, celular vendo a partida): menos efeitos que mexem a cada quadro
  function setLite(v) { lite = !!v; }
  function sprite(key, w, h, fn) {
    let c = cache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(h * dpr));
      const x = c.getContext('2d'); x.scale(dpr, dpr); fn(x);
      cache.set(key, c);
      // o navegador pode jogar fora a imagem para liberar memória (comum em celular): aí redesenha
      const drop = () => { if (cache.get(key) === c) cache.delete(key); };
      c.addEventListener('contextlost', drop); c.addEventListener('contextrestored', drop);
      if (cache.size > 400) cache.delete(cache.keys().next().value);
    }
    return c;
  }
  const blob = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };

  // ---------------- FUNDO (fora do tabuleiro) ----------------
  function spots(L, W, H, n, seed, margin) {
    // posições espalhadas fora do tabuleiro
    const out = [], bx0 = L.ox - margin, bx1 = L.ox + COLS * L.ts + margin, by0 = L.oy - margin, by1 = L.oy + ROWS * L.ts + margin;
    for (let i = 0; out.length < n && i < n * 30; i++) {
      const x = rnd(seed + i * 2.1) * W, y = L.hud * 0.6 + rnd(seed + i * 3.7) * (H - L.hud * 0.6);
      if (x > bx0 && x < bx1 && y > by0 && y < by1) continue;
      out.push([x, y, rnd(seed + i * 5.3)]);
    }
    return out;
  }
  function pathRing(c, L, color, edge, w) {
    const ts = L.ts, m = ts * 0.55;
    c.strokeStyle = edge; c.lineWidth = w + ts * 0.12;
    roundRect(c, L.ox - m, L.oy - m - ts * 0.2, COLS * ts + m * 2, ROWS * ts + m * 2 + ts * 0.2, ts * 0.9); c.stroke();
    c.strokeStyle = color; c.lineWidth = w;
    roundRect(c, L.ox - m, L.oy - m - ts * 0.2, COLS * ts + m * 2, ROWS * ts + m * 2 + ts * 0.2, ts * 0.9); c.stroke();
  }

  function bgGarden(c, W, H, L) {
    const ts = L.ts;
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3c8f3e'); g.addColorStop(1, '#22602b');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // faixas de grama cortada
    c.fillStyle = 'rgba(255,255,255,0.035)';
    for (let x = 0; x < W; x += ts * 2) c.fillRect(x, 0, ts, H);
    // folhinhas de grama
    for (let i = 0; i < 1400; i++) {
      const x = rnd(i * 1.3) * W, y = rnd(i * 2.9) * H, h = ts * (0.08 + rnd(i * 4.1) * 0.12);
      c.strokeStyle = rnd(i) > 0.5 ? 'rgba(20,70,20,0.45)' : 'rgba(140,220,110,0.35)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + h * 0.3, y - h * 0.5, x + h * (rnd(i * 7) - 0.5), y - h); c.stroke();
    }
    // trilha de terra em volta da arena
    pathRing(c, L, '#c9a066', '#8a6a3c', ts * 0.55);
    for (let i = 0; i < 160; i++) { // pedrinhas da trilha
      const k = rnd(i * 9.1), side = Math.floor(rnd(i * 3.3) * 4), m = ts * 0.55;
      const x0 = L.ox - m, y0 = L.oy - m - ts * 0.2, w = COLS * ts + m * 2, h = ROWS * ts + m * 2 + ts * 0.2;
      const [x, y] = side === 0 ? [x0 + k * w, y0] : side === 1 ? [x0 + w, y0 + k * h] : side === 2 ? [x0 + k * w, y0 + h] : [x0, y0 + k * h];
      c.fillStyle = rnd(i * 5) > 0.5 ? 'rgba(120,90,50,0.6)' : 'rgba(240,220,180,0.6)';
      c.beginPath(); c.ellipse(x + (rnd(i * 6) - 0.5) * ts * 0.4, y + (rnd(i * 8) - 0.5) * ts * 0.4, ts * 0.05, ts * 0.035, 0, 0, Math.PI * 2); c.fill();
    }
    // laguinho
    const pd = spots(L, W, H, 1, 77, ts * 3.5)[0];
    if (pd) {
      const [px, py] = pd, r = ts * 1.6;
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(px + ts * 0.1, py + ts * 0.15, r * 1.08, r * 0.72, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#8a7a5a'; c.beginPath(); c.ellipse(px, py, r * 1.08, r * 0.72, 0, 0, Math.PI * 2); c.fill();
      const wg = c.createRadialGradient(px - r * 0.3, py - r * 0.2, 0, px, py, r);
      wg.addColorStop(0, '#7fd3f0'); wg.addColorStop(1, '#2a7fb0');
      c.fillStyle = wg; c.beginPath(); c.ellipse(px, py, r, r * 0.65, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 4; i++) { // vitórias-régias
        const a = rnd(i * 3) * 6.28, d = r * (0.3 + rnd(i * 5) * 0.4), lx = px + Math.cos(a) * d, ly = py + Math.sin(a) * d * 0.6;
        c.fillStyle = '#3fae4a'; c.beginPath(); c.moveTo(lx, ly); c.arc(lx, ly, ts * 0.22, 0.3, Math.PI * 2 - 0.3); c.closePath(); c.fill();
        if (i % 2 === 0) { c.fillStyle = '#ff9ad0'; blob(c, lx - ts * 0.05, ly - ts * 0.04, ts * 0.07); }
      }
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(px - r * 0.35, py - r * 0.25, r * 0.25, r * 0.08, -0.2, 0, Math.PI * 2); c.stroke();
    }
    // flores
    const petals = ['#ff6b9a', '#ffd23a', '#ffffff', '#b38cff', '#ff8a3a'];
    for (const [x, y, k] of spots(L, W, H, 90, 11, ts * 0.9)) {
      for (let j = 0; j < 3; j++) {
        const fx = x + (rnd(k * 50 + j) - 0.5) * ts * 0.6, fy = y + (rnd(k * 60 + j) - 0.5) * ts * 0.5, r = ts * 0.07;
        c.fillStyle = petals[Math.floor(rnd(k * 70 + j) * petals.length)];
        for (let p = 0; p < 5; p++) blob(c, fx + Math.cos(p * 1.257) * r, fy + Math.sin(p * 1.257) * r, r * 0.75);
        c.fillStyle = '#ffe9a0'; blob(c, fx, fy, r * 0.55);
      }
    }
    // arbustos e árvores (vistos de cima)
    const tree = (x, y, r, fruit) => {
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x + r * 0.25, y + r * 0.3, r * 1.05, r * 0.85, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * 6.28, d = i ? r * 0.55 : 0, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
        const gg = c.createRadialGradient(cx - r * 0.2, cy - r * 0.25, 0, cx, cy, r * 0.6);
        gg.addColorStop(0, '#6fcf5a'); gg.addColorStop(1, '#22702a');
        c.fillStyle = gg; blob(c, cx, cy, r * 0.55);
      }
      if (fruit) { c.fillStyle = '#e8343a'; for (let i = 0; i < 6; i++) blob(c, x + (rnd(x + i) - 0.5) * r * 1.3, y + (rnd(y + i) - 0.5) * r * 1.2, r * 0.08); }
    };
    for (const [x, y, k] of spots(L, W, H, 12, 33, ts * 1.6)) tree(x, y, ts * (0.8 + k * 0.6), k > 0.6);
    for (const [x, y, k] of spots(L, W, H, 18, 55, ts * 0.9)) tree(x, y, ts * (0.35 + k * 0.2), false);
    // pedras
    for (const [x, y, k] of spots(L, W, H, 14, 99, ts * 0.8)) {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x + 3, y + 4, ts * 0.22, ts * 0.13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = k > 0.5 ? '#a9adb8' : '#8d929e'; c.beginPath(); c.ellipse(x, y, ts * 0.22, ts * 0.14, k, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x - ts * 0.06, y - ts * 0.04, ts * 0.08, ts * 0.04, k, 0, Math.PI * 2); c.fill();
    }
  }

  function bgIce(c, W, H, L) {
    const ts = L.ts;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9cc3e6'); g.addColorStop(1, '#5d8fc4');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // montinhos de neve
    for (let i = 0; i < 160; i++) {
      const x = rnd(i * 1.7) * W, y = rnd(i * 2.3) * H, r = ts * (0.4 + rnd(i * 3.1) * 1.2);
      c.fillStyle = 'rgba(40,80,140,0.12)'; c.beginPath(); c.ellipse(x + r * 0.15, y + r * 0.2, r, r * 0.55, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(240,250,255,0.35)'; c.beginPath(); c.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); c.fill();
    }
    pathRing(c, L, '#eef8ff', '#a8c8e6', ts * 0.55);
    // lago congelado
    const lk = spots(L, W, H, 1, 41, ts * 3.5)[0];
    if (lk) {
      const [px, py] = lk, r = ts * 1.9;
      const ig = c.createLinearGradient(px - r, py - r, px + r, py + r); ig.addColorStop(0, '#d8f6ff'); ig.addColorStop(1, '#7cc4e8');
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(px, py, r * 1.1, r * 0.75, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = ig; c.beginPath(); c.ellipse(px, py, r, r * 0.65, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) { c.beginPath(); let x = px + (rnd(i) - 0.5) * r, y = py + (rnd(i + 9) - 0.5) * r * 0.6; c.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (rnd(i * 7 + j) - 0.5) * r * 0.5; y += (rnd(i * 5 + j) - 0.5) * r * 0.3; c.lineTo(x, y); } c.stroke(); }
    }
    // pinheiros com neve (vistos de cima)
    const pine = (x, y, r) => {
      c.fillStyle = 'rgba(20,50,90,0.3)'; c.beginPath(); c.ellipse(x + r * 0.3, y + r * 0.35, r, r * 0.8, 0, 0, Math.PI * 2); c.fill();
      for (let layer = 0; layer < 3; layer++) {
        const rr = r * (1 - layer * 0.28), n = 8, rot = layer * 0.4;
        c.fillStyle = ['#1d5a48', '#26705a', '#2f8a6a'][layer];
        c.beginPath();
        for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, d = i % 2 ? rr * 0.6 : rr; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
        c.closePath(); c.fill();
        // neve acumulada no lado de cima de cada camada
        c.save(); c.clip();
        c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(x - rr * 0.25, y - rr * 0.35, rr * 0.7, rr * 0.4, -0.4, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      c.fillStyle = '#ffffff'; blob(c, x - r * 0.05, y - r * 0.08, r * 0.12);
    };
    for (const [x, y, k] of spots(L, W, H, 16, 21, ts * 1.4)) pine(x, y, ts * (0.6 + k * 0.6));
    // pedras com neve
    for (const [x, y, k] of spots(L, W, H, 12, 63, ts * 0.8)) {
      c.fillStyle = '#5f7790'; c.beginPath(); c.ellipse(x, y, ts * 0.25, ts * 0.17, k, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x - ts * 0.03, y - ts * 0.06, ts * 0.2, ts * 0.1, k, 0, Math.PI * 2); c.fill();
    }
  }

  // rios de lava: guardados para o brilho animado
  function lavaRivers(L, W, H) {
    const ts = L.ts, out = [], left = L.ox, right = W - (L.ox + COLS * ts);
    if (left > ts * 1.5) out.push([[left * 0.45, L.hud], [left * 0.15, H * 0.4], [left * 0.75, H * 0.65], [left * 0.35, H]]);
    if (right > ts * 1.5) { const x0 = L.ox + COLS * ts; out.push([[x0 + right * 0.6, L.hud], [x0 + right * 0.9, H * 0.35], [x0 + right * 0.25, H * 0.6], [x0 + right * 0.55, H]]); }
    out.push([[L.ox - ts, H - ts * 0.3], [W * 0.35, H - ts * 0.9], [W * 0.65, H + ts * 0.2], [L.ox + COLS * ts + ts, H - ts * 0.4]]);
    return out;
  }
  const riverPath = (c, p) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); c.bezierCurveTo(p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]); };
  function bgVolcano(c, W, H, L) {
    const ts = L.ts;
    const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, '#3a1d17'); g.addColorStop(1, '#130806');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { // textura de pedra
      c.fillStyle = rnd(i) > 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,150,100,0.06)';
      blob(c, rnd(i * 1.9) * W, rnd(i * 2.7) * H, ts * (0.03 + rnd(i * 4) * 0.08));
    }
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 2;
    for (let i = 0; i < 40; i++) { // rachaduras
      let x = rnd(i * 3.3) * W, y = rnd(i * 5.1) * H; c.beginPath(); c.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += (rnd(i * 9 + j) - 0.5) * ts * 1.4; y += (rnd(i * 7 + j) - 0.5) * ts * 1.4; c.lineTo(x, y); }
      c.stroke();
    }
    for (const p of lavaRivers(L, W, H)) {
      c.lineCap = 'round';
      for (const [w, col] of [[1.25, '#2a0b05'], [1.0, '#8a1c06'], [0.72, '#e2430e'], [0.42, '#ff8a1f'], [0.16, '#ffd36a']]) { c.strokeStyle = col; c.lineWidth = ts * w; riverPath(c, p); c.stroke(); }
    }
    pathRing(c, L, '#2b2020', '#120a0a', ts * 0.5);
    for (const [x, y, k] of spots(L, W, H, 20, 17, ts * 0.9)) { // pedregulhos
      const r = ts * (0.25 + k * 0.35);
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(x + r * 0.2, y + r * 0.25, r, r * 0.7, 0, 0, Math.PI * 2); c.fill();
      const rg = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      rg.addColorStop(0, '#6a4a44'); rg.addColorStop(1, '#2a1a18');
      c.fillStyle = rg; c.beginPath();
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, d = r * (0.8 + rnd(k * 40 + i) * 0.3); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75); }
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,120,40,0.35)'; c.lineWidth = 1.5; c.stroke();
    }
  }

  function cityRoads(L, W, H) {
    const ts = L.ts, rx = [], ry = [];
    for (let x = ts * 2.5; x < W; x += ts * 6) rx.push(x);
    for (let y = L.hud + ts * 2; y < H; y += ts * 5) ry.push(y);
    return { rx, ry, w: ts * 0.9 };
  }
  function bgNeon(c, W, H, L) {
    const ts = L.ts;
    c.fillStyle = '#0b0718'; c.fillRect(0, 0, W, H);
    const R = cityRoads(L, W, H);
    // quarteirões com telhados
    const xs = [0, ...R.rx, W], ys = [0, ...R.ry, H];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const x0 = xs[i] + R.w / 2 + ts * 0.15, x1 = xs[i + 1] - R.w / 2 - ts * 0.15, y0 = ys[j] + R.w / 2 + ts * 0.15, y1 = ys[j + 1] - R.w / 2 - ts * 0.15;
      if (x1 - x0 < ts || y1 - y0 < ts) continue;
      c.fillStyle = '#1a1633'; c.fillRect(x0 - ts * 0.1, y0 - ts * 0.1, x1 - x0 + ts * 0.2, y1 - y0 + ts * 0.2); // calçada
      const n = 1 + Math.floor(rnd(i * 13 + j * 7) * 2);
      for (let b = 0; b < n; b++) {
        const bw = (x1 - x0) / n, bx = x0 + b * bw + ts * 0.08, by = y0 + ts * 0.08, ww = bw - ts * 0.16, hh = y1 - y0 - ts * 0.16, k = rnd(i * 31 + j * 17 + b);
        c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(bx + ts * 0.2, by + ts * 0.25, ww, hh);
        const bg = c.createLinearGradient(bx, by, bx + ww, by + hh); bg.addColorStop(0, k > 0.5 ? '#2b2558' : '#25304f'); bg.addColorStop(1, '#151229');
        c.fillStyle = bg; c.fillRect(bx, by, ww, hh);
        // detalhes do telhado: caixas de ar, caixa d'água, heliponto
        c.fillStyle = '#3a3570';
        for (let q = 0; q < 3; q++) c.fillRect(bx + ww * (0.15 + rnd(k * 9 + q) * 0.6), by + hh * (0.15 + rnd(k * 11 + q) * 0.6), ts * 0.3, ts * 0.22);
        if (k > 0.7 && ww > ts * 1.6 && hh > ts * 1.6) {
          c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.beginPath(); c.arc(bx + ww / 2, by + hh / 2, ts * 0.55, 0, Math.PI * 2); c.stroke();
          c.font = `900 ${Math.round(ts * 0.6)}px Segoe UI`; c.textAlign = 'center'; c.fillStyle = '#ffd23a'; c.fillText('H', bx + ww / 2, by + hh / 2 + ts * 0.22);
        } else if (k < 0.3) { c.fillStyle = '#4a4590'; blob(c, bx + ww * 0.7, by + hh * 0.3, ts * 0.25); }
        // borda de neon
        const neon = ['#ff4fd8', '#21d4fd', '#b26bff', '#5fffb0'][Math.floor(k * 4)];
        c.shadowColor = neon; c.shadowBlur = ts * 0.3; c.strokeStyle = neon; c.lineWidth = 2;
        c.strokeRect(bx + 2, by + 2, ww - 4, hh - 4); c.shadowBlur = 0;
      }
    }
    // ruas com faixas
    c.fillStyle = '#16132a';
    for (const x of R.rx) c.fillRect(x - R.w / 2, 0, R.w, H);
    for (const y of R.ry) c.fillRect(0, y - R.w / 2, W, R.w);
    c.strokeStyle = 'rgba(255,210,60,0.35)'; c.lineWidth = 2; c.setLineDash([ts * 0.3, ts * 0.3]);
    for (const x of R.rx) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (const y of R.ry) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.setLineDash([]);
    pathRing(c, L, '#1c1838', '#ff4fd855', ts * 0.5);
  }

  // ---- Praia Tropical ----
  const shoreX = (L, y) => Math.max(L.ox * 0.6, L.ts * 2.2) + Math.sin(y / (L.ts * 1.7)) * L.ts * 0.45;
  function bgBeach(c, W, H, L) {
    const ts = L.ts;
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f6dea0'); g.addColorStop(1, '#e8c47a');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { c.fillStyle = rnd(i) > 0.5 ? 'rgba(160,120,60,0.25)' : 'rgba(255,255,255,0.35)'; c.fillRect(rnd(i * 1.7) * W, rnd(i * 2.3) * H, 1.5, 1.5); }
    // mar à esquerda: fundo, raso e espuma
    const sea = (off, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); for (let y = 0; y <= H; y += 6) c.lineTo(shoreX(L, y) - off, y); c.lineTo(0, H); c.closePath(); c.fill(); };
    sea(-ts * 0.25, '#d9c38a'); sea(0, '#5fd6e0'); sea(ts * 0.5, '#2fb6d0'); sea(ts * 1.3, '#1f8fbf'); sea(ts * 2.3, '#17709f');
    c.fillStyle = 'rgba(255,255,255,0.3)';
    for (let i = 0; i < 40; i++) { const y = rnd(i * 3) * H, x = rnd(i * 5) * (shoreX(L, y) - ts * 0.6); c.beginPath(); c.ellipse(x, y, ts * 0.25, ts * 0.04, 0, 0, Math.PI * 2); c.fill(); }
    // calçadão de madeira em volta da arena
    pathRing(c, L, '#c99a5c', '#8a6236', ts * 0.55);
    c.strokeStyle = 'rgba(90,60,30,0.35)'; c.lineWidth = 1;
    const m = ts * 0.55, x0 = L.ox - m, y0 = L.oy - m - ts * 0.2, w = COLS * ts + m * 2, h = ROWS * ts + m * 2 + ts * 0.2;
    for (let x = x0; x < x0 + w; x += ts * 0.3) { c.beginPath(); c.moveTo(x, y0 - ts * 0.27); c.lineTo(x, y0 + ts * 0.27); c.moveTo(x, y0 + h - ts * 0.27); c.lineTo(x, y0 + h + ts * 0.27); c.stroke(); }
    for (let y = y0; y < y0 + h; y += ts * 0.3) { c.beginPath(); c.moveTo(x0 - ts * 0.27, y); c.lineTo(x0 + ts * 0.27, y); c.moveTo(x0 + w - ts * 0.27, y); c.lineTo(x0 + w + ts * 0.27, y); c.stroke(); }
    // conchas e estrelas-do-mar
    for (const [x, y, k] of spots(L, W, H, 40, 21, ts * 0.9)) {
      if (x < shoreX(L, y) + ts * 0.3) continue;
      if (k < 0.5) { c.fillStyle = k < 0.25 ? '#ff9a7a' : '#ffe0f0'; c.beginPath(); c.moveTo(x, y + ts * 0.08); c.arc(x, y, ts * 0.09, Math.PI * 0.85, Math.PI * 2.15); c.closePath(); c.fill(); c.strokeStyle = 'rgba(150,80,60,0.6)'; c.lineWidth = 1; for (let j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(x, y + ts * 0.08); c.lineTo(x + j * ts * 0.035, y - ts * 0.07); c.stroke(); } }
      else { c.fillStyle = k < 0.75 ? '#ff7a3a' : '#ffb03a'; c.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? ts * 0.05 : ts * 0.13; c.lineTo(x + Math.cos(a + k) * r, y + Math.sin(a + k) * r); } c.closePath(); c.fill(); }
    }
    // toalhas e guarda-sóis
    for (const [x, y, k] of spots(L, W, H, 5, 61, ts * 1.4)) {
      if (x < shoreX(L, y) + ts) continue;
      c.save(); c.translate(x, y); c.rotate((k - 0.5) * 0.6);
      c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(-ts * 0.45 + 3, -ts * 0.25 + 3, ts * 0.9, ts * 0.5);
      for (let j = 0; j < 5; j++) { c.fillStyle = j % 2 ? '#ffffff' : ['#ff5a7a', '#3ec8ff', '#ffd23a'][Math.floor(k * 3)]; c.fillRect(-ts * 0.45 + j * ts * 0.18, -ts * 0.25, ts * 0.18, ts * 0.5); }
      c.restore();
      const ux = x + ts * 0.7, uy = y - ts * 0.3, ur = ts * 0.6;
      c.fillStyle = 'rgba(0,0,0,0.2)'; blob(c, ux + ts * 0.2, uy + ts * 0.25, ur);
      for (let j = 0; j < 8; j++) { c.fillStyle = j % 2 ? '#ffffff' : (k > 0.5 ? '#ff4a5a' : '#2f8cff'); c.beginPath(); c.moveTo(ux, uy); c.arc(ux, uy, ur, j * Math.PI / 4, (j + 1) * Math.PI / 4); c.closePath(); c.fill(); }
      c.fillStyle = '#ffd23a'; blob(c, ux, uy, ts * 0.06);
    }
    // coqueiros (vistos de cima)
    for (const [x, y, k] of spots(L, W, H, 9, 41, ts * 1.4)) {
      if (x < shoreX(L, y) + ts * 0.5) continue;
      const r = ts * (0.9 + k * 0.5);
      c.fillStyle = 'rgba(0,0,0,0.18)'; blob(c, x + r * 0.3, y + r * 0.3, r * 0.8);
      for (let j = 0; j < 7; j++) {
        const a = j / 7 * 6.28 + k * 3, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
        c.strokeStyle = '#2f8a3a'; c.lineWidth = ts * 0.2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 0.3) * r * 0.6, y + Math.sin(a + 0.3) * r * 0.6, ex, ey); c.stroke();
        c.strokeStyle = '#58c050'; c.lineWidth = ts * 0.07; c.stroke();
      }
      c.fillStyle = '#7a4a22'; for (let j = 0; j < 3; j++) blob(c, x + Math.cos(j * 2.1) * ts * 0.12, y + Math.sin(j * 2.1) * ts * 0.12, ts * 0.12);
    }
  }

  // ---- Terra dos Doces ----
  function bgCandy(c, W, H, L) {
    const ts = L.ts;
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#bff3e0'); g.addColorStop(1, '#ffc8e6');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // rio de chocolate
    c.lineCap = 'round';
    for (const [w, col] of [[ts * 1.3, '#4a2410'], [ts * 1.05, '#6e3a1c'], [ts * 0.25, 'rgba(255,255,255,0.12)']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-ts, H * 0.85); c.bezierCurveTo(W * 0.3, H * 0.6, W * 0.6, H * 1.1, W + ts, H * 0.8); c.stroke();
    }
    // granulado no chão
    const sp = ['#ff5a8a', '#ffd23a', '#3ec8ff', '#7ae07a', '#b46bff', '#ffffff'];
    for (let i = 0; i < 500; i++) { c.save(); c.translate(rnd(i * 1.3) * W, rnd(i * 2.7) * H); c.rotate(rnd(i * 4) * 6.28); c.fillStyle = sp[i % sp.length]; roundRect(c, -ts * 0.06, -ts * 0.018, ts * 0.12, ts * 0.036, ts * 0.018); c.fill(); c.restore(); }
    pathRing(c, L, '#e8b468', '#a8723a', ts * 0.55); // trilha de biscoito
    c.fillStyle = 'rgba(140,80,30,0.5)';
    for (let i = 0; i < 120; i++) { const k = rnd(i * 9.1), side = Math.floor(rnd(i * 3.3) * 4), m = ts * 0.55, x0 = L.ox - m, y0 = L.oy - m - ts * 0.2, w = COLS * ts + m * 2, h = ROWS * ts + m * 2 + ts * 0.2; const [x, y] = side === 0 ? [x0 + k * w, y0] : side === 1 ? [x0 + w, y0 + k * h] : side === 2 ? [x0 + k * w, y0 + h] : [x0, y0 + k * h]; blob(c, x + (rnd(i * 6) - 0.5) * ts * 0.3, y + (rnd(i * 8) - 0.5) * ts * 0.3, ts * 0.03); }
    // gotas de goma
    for (const [x, y, k] of spots(L, W, H, 30, 13, ts * 0.9)) {
      const col = sp[Math.floor(k * 5)];
      c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(x + 3, y + 4, ts * 0.2, ts * 0.1, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(x - ts * 0.2, y + ts * 0.08); c.quadraticCurveTo(x - ts * 0.2, y - ts * 0.25, x, y - ts * 0.25); c.quadraticCurveTo(x + ts * 0.2, y - ts * 0.25, x + ts * 0.2, y + ts * 0.08); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)'; blob(c, x - ts * 0.07, y - ts * 0.12, ts * 0.04);
    }
    // pirulitos em espiral
    for (const [x, y, k] of spots(L, W, H, 10, 47, ts * 1.2)) {
      const r = ts * (0.45 + k * 0.3);
      c.fillStyle = 'rgba(0,0,0,0.15)'; blob(c, x + r * 0.2, y + r * 0.25, r);
      c.fillStyle = '#ffffff'; blob(c, x, y, r);
      c.strokeStyle = ['#ff4a7a', '#3ec8ff', '#b46bff', '#7ae07a'][Math.floor(k * 4)]; c.lineWidth = r * 0.22;
      c.beginPath(); for (let a = 0; a < 6.28 * 2.6; a += 0.2) { const rr = r * a / (6.28 * 2.8); c.lineTo(x + Math.cos(a + k * 6) * rr, y + Math.sin(a + k * 6) * rr); } c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.12, -0.6, 0, Math.PI * 2); c.fill();
    }
    // bengalinhas listradas
    for (const [x, y, k] of spots(L, W, H, 8, 71, ts)) {
      c.save(); c.translate(x, y); c.rotate(k * 6.28);
      c.lineCap = 'round'; c.lineWidth = ts * 0.16; c.strokeStyle = '#ffffff';
      c.beginPath(); c.moveTo(0, ts * 0.6); c.lineTo(0, -ts * 0.2); c.arc(ts * 0.2, -ts * 0.2, ts * 0.2, Math.PI, 0); c.stroke();
      c.setLineDash([ts * 0.1, ts * 0.12]); c.strokeStyle = '#ff3a5a'; c.stroke(); c.setLineDash([]);
      c.restore();
    }
    // nuvens de algodão-doce
    for (const [x, y, k] of spots(L, W, H, 6, 83, ts * 1.5)) {
      c.fillStyle = k > 0.5 ? 'rgba(255,170,215,0.9)' : 'rgba(180,210,255,0.9)';
      for (let j = 0; j < 6; j++) blob(c, x + Math.cos(j) * ts * 0.45, y + Math.sin(j * 1.7) * ts * 0.25, ts * (0.35 + rnd(k * 9 + j) * 0.2));
    }
  }

  // ---- Castelo Assombrado ----
  function bgCastle(c, W, H, L) {
    const ts = L.ts;
    const g = c.createRadialGradient(W * 0.8, H * 0.1, 0, W * 0.5, H * 0.5, Math.max(W, H));
    g.addColorStop(0, '#4a3a78'); g.addColorStop(0.5, '#2a1f48'); g.addColorStop(1, '#140f26');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // grama seca
    for (let i = 0; i < 700; i++) { const x = rnd(i * 1.3) * W, y = rnd(i * 2.9) * H, h = ts * (0.06 + rnd(i * 4.1) * 0.1); c.strokeStyle = rnd(i) > 0.5 ? 'rgba(90,110,70,0.45)' : 'rgba(50,60,40,0.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + h * 0.3, y - h); c.stroke(); }
    // fosso de água escura em volta + muralha
    pathRing(c, L, '#2a3a5a', '#0f1628', ts * 0.6);
    // lápides
    for (const [x, y, k] of spots(L, W, H, 16, 17, ts * 0.9)) {
      const w = ts * 0.4, h = ts * 0.5;
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x + 4, y + h * 0.45, w * 0.7, h * 0.18, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = k > 0.5 ? '#8a8aa0' : '#6f7088';
      c.beginPath(); c.moveTo(x - w / 2, y + h / 2); c.lineTo(x - w / 2, y - h * 0.1); c.arc(x, y - h * 0.1, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y + h / 2); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - h * 0.25); c.lineTo(x, y + h * 0.1); c.moveTo(x - w * 0.18, y - h * 0.12); c.lineTo(x + w * 0.18, y - h * 0.12); c.stroke();
      c.fillStyle = 'rgba(90,140,70,0.7)'; blob(c, x - w * 0.35, y + h * 0.4, ts * 0.06); blob(c, x + w * 0.3, y + h * 0.42, ts * 0.05);
    }
    // árvores secas (de cima)
    for (const [x, y, k] of spots(L, W, H, 8, 29, ts * 1.3)) {
      c.strokeStyle = '#1a1220'; c.lineCap = 'round';
      const br = (bx, by, a, len, w, d) => { if (d > 3) return; const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; c.lineWidth = w; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke(); br(ex, ey, a - 0.5, len * 0.65, w * 0.6, d + 1); br(ex, ey, a + 0.45, len * 0.6, w * 0.6, d + 1); };
      for (let j = 0; j < 4; j++) br(x, y, j * 1.57 + k, ts * 0.5, ts * 0.12, 0);
      c.fillStyle = '#2a1a22'; blob(c, x, y, ts * 0.15);
    }
    // cerquinha de ferro
    c.strokeStyle = '#0d0a16'; c.lineWidth = 2;
    for (const [x, y] of spots(L, W, H, 6, 91, ts * 1.2)) for (let j = 0; j < 6; j++) { const fx = x + j * ts * 0.18; c.beginPath(); c.moveTo(fx, y); c.lineTo(fx, y - ts * 0.4); c.stroke(); c.beginPath(); c.moveTo(fx - 3, y - ts * 0.33); c.lineTo(fx, y - ts * 0.45); c.lineTo(fx + 3, y - ts * 0.33); c.stroke(); }
  }

  function background(ctx, A, W, H, t, L) {
    dpr = (ctx.getTransform ? ctx.getTransform().a : window.RENDER_SCALE) || 1; // (TVs antigas não têm getTransform)
    const key = `bg:${A.id}:${W}:${H}:${L.ts}:${COLS}x${ROWS}:${dpr}`;
    const fn = { jardim: bgGarden, gelo: bgIce, vulcao: bgVolcano, neon: bgNeon, praia: bgBeach, doces: bgCandy, castelo: bgCastle }[A.id];
    if (!fn) { ctx.fillStyle = A.bg[1]; ctx.fillRect(0, 0, W, H); return; }
    ctx.drawImage(sprite(key, W, H, c => fn(c, W, H, L)), 0, 0, W, H);
    // partes animadas do fundo
    if (A.id === 'vulcao') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      const rivers = lavaRivers(L, W, H);
      if (!lite) { // brilho pulsando nos rios (pesado: pinta uma faixa larga na tela toda)
        ctx.strokeStyle = `rgba(255,150,40,${0.18 + Math.sin(t * 2) * 0.08})`; ctx.lineWidth = L.ts * 1.6;
        for (const p of rivers) { riverPath(ctx, p); ctx.stroke(); }
      }
      // bolhas estourando na lava
      for (const [ri, p] of rivers.entries()) for (let i = 0; i < 5; i++) {
        const ph = (t * 0.6 + i * 0.21 + ri * 0.13) % 1, u = rnd(i * 7 + ri * 3 + Math.floor(t * 0.6 + i * 0.21 + ri * 0.13));
        const q = 1 - u, bx = q * q * q * p[0][0] + 3 * q * q * u * p[1][0] + 3 * q * u * u * p[2][0] + u * u * u * p[3][0];
        const by = q * q * q * p[0][1] + 3 * q * q * u * p[1][1] + 3 * q * u * u * p[2][1] + u * u * u * p[3][1];
        ctx.strokeStyle = `rgba(255,230,140,${(1 - ph) * 0.8})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(bx, by, L.ts * 0.08 + ph * L.ts * 0.22, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    } else if (A.id === 'neon') {
      // farois de carros andando nas ruas
      const R = cityRoads(L, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      R.rx.forEach((x, i) => { for (let k = 0; k < 2; k++) {
        const y = ((t * 140 * (k ? 1 : -1) + i * 300 + k * 500) % (H + 200) + H + 200) % (H + 200) - 100, col = k ? '#fff6c0' : '#ff3b3b';
        const gr = ctx.createLinearGradient(0, y, 0, y + (k ? -1 : 1) * L.ts * 1.2); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(x + (k ? -R.w * 0.3 : R.w * 0.1), y, R.w * 0.2, (k ? -1 : 1) * L.ts * 1.2);
      } });
      R.ry.forEach((y, i) => { for (let k = 0; k < 2; k++) {
        const x = ((t * 170 * (k ? 1 : -1) + i * 400 + k * 300) % (W + 200) + W + 200) % (W + 200) - 100, col = k ? '#fff6c0' : '#ff3b3b';
        const gr = ctx.createLinearGradient(x, 0, x + (k ? -1 : 1) * L.ts * 1.2, 0); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(x, y + (k ? -R.w * 0.3 : R.w * 0.1), (k ? -1 : 1) * L.ts * 1.2, R.w * 0.2);
      } });
      ctx.restore();
    } else if (A.id === 'gelo') {
      // brilhinhos na neve
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 25; i++) {
        const k = (Math.sin(t * 2 + i * 1.7) + 1) / 2; if (k < 0.8) continue;
        const x = rnd(i * 13.7) * W, y = rnd(i * 17.3) * H, r = L.ts * 0.15 * (k - 0.8) * 5;
        ctx.strokeStyle = `rgba(255,255,255,${(k - 0.8) * 5})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
      }
      ctx.restore();
    } else if (A.id === 'praia') { // espuma das ondas indo e voltando + brilho na água
      ctx.save();
      const ts = L.ts;
      for (const [k, al] of [[0, 0.9], [1, 0.4]]) {
        const off = (Math.sin(t * 1.2 - k * 1.4) + 1) * ts * 0.2 - k * ts * 0.45;
        ctx.strokeStyle = `rgba(255,255,255,${al})`; ctx.lineWidth = ts * (0.09 - k * 0.03); ctx.beginPath();
        for (let y = 0; y <= H; y += 6) { const x = shoreX(L, y) + off - ts * 0.15 + Math.sin(y * 0.05 + t * 2) * 2; if (y) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) {
        const k = (Math.sin(t * 2.5 + i * 2.3) + 1) / 2; if (k < 0.7) continue;
        const y = rnd(i * 7.7) * H, x = rnd(i * 3.1) * (shoreX(L, y) - ts * 0.8);
        ctx.fillStyle = `rgba(255,255,255,${(k - 0.7) * 2.5})`; ctx.beginPath(); ctx.ellipse(x, y, ts * 0.18 * k, ts * 0.03, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (A.id === 'castelo') { // lua cheia brilhando
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const mx = W - L.ts * 1.6, my = L.hud + L.ts * 1.4, r = L.ts * 0.9;
      const gl = ctx.createRadialGradient(mx, my, r * 0.5, mx, my, r * 3.5);
      gl.addColorStop(0, `rgba(255,250,210,${0.35 + Math.sin(t) * 0.05})`); gl.addColorStop(1, 'rgba(255,250,210,0)');
      ctx.fillStyle = gl; blob(ctx, mx, my, r * 3.5);
      ctx.restore();
      ctx.fillStyle = '#fff6d0'; blob(ctx, mx, my, r);
      ctx.fillStyle = 'rgba(200,190,150,0.5)'; blob(ctx, mx - r * 0.3, my - r * 0.2, r * 0.2); blob(ctx, mx + r * 0.25, my + r * 0.3, r * 0.15); blob(ctx, mx + r * 0.35, my - r * 0.35, r * 0.1);
    }
  }

  // ---------------- CHÃO ----------------
  function floorTile(c, A, X, Y, ts, x, y) {
    const k = rnd(x * 17 + y * 31), base = (x + y) % 2 ? A.floorA : A.floorB;
    c.fillStyle = base; c.fillRect(X, Y, ts + 0.5, ts + 0.5);
    const lg = c.createLinearGradient(X, Y, X + ts, Y + ts);
    lg.addColorStop(0, 'rgba(255,255,255,0.08)'); lg.addColorStop(1, 'rgba(0,0,0,0.06)');
    c.fillStyle = lg; c.fillRect(X, Y, ts, ts);
    if (A.id === 'jardim') {
      for (let i = 0; i < 7; i++) {
        const gx = X + rnd(k * 90 + i) * ts, gy = Y + rnd(k * 70 + i) * ts, h = ts * 0.1;
        c.strokeStyle = i % 2 ? 'rgba(40,110,40,0.45)' : 'rgba(190,255,150,0.45)'; c.lineWidth = 1.3;
        c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - h * 0.3, gy - h); c.moveTo(gx, gy); c.lineTo(gx + h * 0.35, gy - h * 0.9); c.stroke();
      }
      if (k < 0.12) { // florzinha
        const fx = X + ts * (0.25 + rnd(k * 5) * 0.5), fy = Y + ts * (0.25 + rnd(k * 7) * 0.5), r = ts * 0.045;
        c.fillStyle = k < 0.06 ? '#ffffff' : '#ffe14a';
        for (let p = 0; p < 5; p++) blob(c, fx + Math.cos(p * 1.257) * r, fy + Math.sin(p * 1.257) * r, r * 0.8);
        c.fillStyle = '#ff9a2a'; blob(c, fx, fy, r * 0.6);
      } else if (k < 0.2) { // trevo
        const fx = X + ts * 0.5, fy = Y + ts * 0.55, r = ts * 0.05;
        c.fillStyle = 'rgba(40,140,50,0.7)'; for (let p = 0; p < 3; p++) blob(c, fx + Math.cos(p * 2.09) * r, fy + Math.sin(p * 2.09) * r, r);
      }
    } else if (A.id === 'gelo') {
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); // reflexo diagonal
      c.moveTo(X + ts * 0.15, Y + ts); c.lineTo(X + ts * 0.35, Y + ts); c.lineTo(X + ts, Y + ts * 0.35); c.lineTo(X + ts, Y + ts * 0.15); c.closePath(); c.fill();
      if (k < 0.45) {
        c.strokeStyle = 'rgba(120,180,230,0.6)'; c.lineWidth = 1;
        let px = X + rnd(k * 3) * ts, py = Y + rnd(k * 4) * ts; c.beginPath(); c.moveTo(px, py);
        for (let j = 0; j < 3; j++) { px += (rnd(k * 11 + j) - 0.5) * ts * 0.5; py += (rnd(k * 13 + j) - 0.5) * ts * 0.5; c.lineTo(px, py); }
        c.stroke();
      }
      if (k > 0.82) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(X + ts * 0.2, Y + ts * 0.85, ts * 0.22, ts * 0.1, 0, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = 'rgba(150,200,240,0.35)'; c.lineWidth = 1; c.strokeRect(X + 0.5, Y + 0.5, ts - 1, ts - 1);
    } else if (A.id === 'vulcao') {
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(X, Y, ts, ts * 0.06);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(X, Y + ts * 0.94, ts, ts * 0.06); c.fillRect(X + ts * 0.94, Y, ts * 0.06, ts);
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.2;
      let px = X + rnd(k * 3) * ts, py = Y + rnd(k * 4) * ts; c.beginPath(); c.moveTo(px, py);
      for (let j = 0; j < 3; j++) { px += (rnd(k * 11 + j) - 0.5) * ts * 0.6; py += (rnd(k * 13 + j) - 0.5) * ts * 0.6; c.lineTo(px, py); }
      c.stroke();
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,0.25)'; blob(c, X + rnd(k * 20 + i) * ts, Y + rnd(k * 30 + i) * ts, ts * 0.03); }
    } else if (A.id === 'neon') {
      c.fillStyle = 'rgba(255,255,255,0.03)'; roundRect(c, X + ts * 0.08, Y + ts * 0.08, ts * 0.84, ts * 0.84, ts * 0.1); c.fill();
      c.strokeStyle = 'rgba(120,110,220,0.25)'; c.lineWidth = 1; roundRect(c, X + ts * 0.08, Y + ts * 0.08, ts * 0.84, ts * 0.84, ts * 0.1); c.stroke();
    } else if (A.id === 'praia') {
      for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? 'rgba(170,120,60,0.35)' : 'rgba(255,255,255,0.5)'; c.fillRect(X + rnd(k * 40 + i) * ts, Y + rnd(k * 50 + i) * ts, 1.6, 1.6); }
      c.strokeStyle = 'rgba(190,150,90,0.35)'; c.lineWidth = 1.2; // ondinhas que o vento faz na areia
      for (let j = 0; j < 2; j++) { const yy = Y + ts * (0.3 + j * 0.4 + rnd(k * 3 + j) * 0.1); c.beginPath(); c.moveTo(X + ts * 0.1, yy); c.quadraticCurveTo(X + ts * 0.5, yy - ts * 0.08, X + ts * 0.9, yy); c.stroke(); }
      if (k < 0.07) { c.fillStyle = '#ffb0a0'; c.beginPath(); c.moveTo(X + ts * 0.5, Y + ts * 0.6); c.arc(X + ts * 0.5, Y + ts * 0.52, ts * 0.08, Math.PI * 0.85, Math.PI * 2.15); c.closePath(); c.fill(); }
    } else if (A.id === 'doces') {
      c.fillStyle = 'rgba(255,255,255,0.35)'; roundRect(c, X + ts * 0.06, Y + ts * 0.06, ts * 0.88, ts * 0.88, ts * 0.2); c.fill();
      c.fillStyle = (x + y) % 2 ? A.floorA : A.floorB; roundRect(c, X + ts * 0.1, Y + ts * 0.1, ts * 0.8, ts * 0.8, ts * 0.17); c.fill();
      const sp = ['#ff5a8a', '#ffd23a', '#3ec8ff', '#7ae07a', '#b46bff'];
      if (k < 0.45) for (let i = 0; i < 4; i++) { c.save(); c.translate(X + ts * (0.2 + rnd(k * 30 + i) * 0.6), Y + ts * (0.2 + rnd(k * 40 + i) * 0.6)); c.rotate(rnd(k * 50 + i) * 6.28); c.fillStyle = sp[(i + Math.floor(k * 10)) % 5]; roundRect(c, -ts * 0.05, -ts * 0.016, ts * 0.1, ts * 0.032, ts * 0.016); c.fill(); c.restore(); }
    } else if (A.id === 'castelo') {
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(X, Y, ts, ts * 0.05); c.fillRect(X, Y, ts * 0.05, ts);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(X, Y + ts * 0.95, ts, ts * 0.05); c.fillRect(X + ts * 0.95, Y, ts * 0.05, ts);
      if (k < 0.35) { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; let px = X + rnd(k * 3) * ts, py = Y + rnd(k * 4) * ts; c.beginPath(); c.moveTo(px, py); for (let j = 0; j < 3; j++) { px += (rnd(k * 11 + j) - 0.5) * ts * 0.5; py += (rnd(k * 13 + j) - 0.5) * ts * 0.5; c.lineTo(px, py); } c.stroke(); }
      if (k > 0.8) { c.fillStyle = 'rgba(90,140,80,0.55)'; blob(c, X + ts * 0.1, Y + ts * 0.9, ts * 0.08); blob(c, X + ts * 0.2, Y + ts * 0.93, ts * 0.06); }
    }
  }
  // camada que brilha (pulsando) por cima do chão
  function floorGlowTile(c, A, X, Y, ts, x, y) {
    const k = rnd(x * 17 + y * 31 + 5);
    if (A.id === 'vulcao' && k < 0.28 && x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1) {
      c.lineCap = 'round';
      let px = X + ts * (0.2 + rnd(k * 3) * 0.3), py = Y + ts * (0.2 + rnd(k * 5) * 0.3);
      const pts = [[px, py]];
      for (let j = 0; j < 3; j++) { px += ts * (0.1 + rnd(k * 7 + j) * 0.2); py += (rnd(k * 9 + j) - 0.3) * ts * 0.3; pts.push([px, py]); }
      for (const [w, col] of [[ts * 0.14, 'rgba(255,80,10,0.35)'], [ts * 0.06, 'rgba(255,140,30,0.9)'], [ts * 0.025, 'rgba(255,230,140,1)']]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
      }
    } else if (A.id === 'neon') {
      c.strokeStyle = 'rgba(33,212,253,0.35)'; c.lineWidth = 1.5; c.strokeRect(X, Y, ts, ts);
      if (k < 0.22) { // trilhas de circuito
        c.strokeStyle = k < 0.11 ? 'rgba(255,79,216,0.8)' : 'rgba(33,212,253,0.8)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(X + ts * 0.2, Y + ts * 0.3); c.lineTo(X + ts * 0.5, Y + ts * 0.3); c.lineTo(X + ts * 0.7, Y + ts * 0.5); c.lineTo(X + ts * 0.7, Y + ts * 0.8); c.stroke();
        c.fillStyle = c.strokeStyle; blob(c, X + ts * 0.2, Y + ts * 0.3, ts * 0.04); blob(c, X + ts * 0.7, Y + ts * 0.8, ts * 0.04);
      }
    }
  }
  // part: 'base' = só o chão; 'glow' = só o brilho pulsando; 'still' = só o brilho, parado; nada = tudo
  function floor(ctx, A, L, t, part) {
    const ts = L.ts, w = COLS * ts, h = ROWS * ts;
    if (part !== 'glow' && part !== 'still') ctx.drawImage(sprite(`fl:${A.id}:${ts}:${COLS}x${ROWS}:${dpr}`, w, h, c => { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) floorTile(c, A, x * ts, y * ts, ts, x, y); }), L.ox, L.oy, w, h);
    if (part !== 'base' && (A.id === 'vulcao' || A.id === 'neon')) {
      const glow = sprite(`fg:${A.id}:${ts}:${COLS}x${ROWS}:${dpr}`, w, h, c => { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) floorGlowTile(c, A, x * ts, y * ts, ts, x, y); });
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = part === 'still' ? (A.id === 'vulcao' ? 0.6 : 0.65) : A.id === 'vulcao' ? 0.55 + Math.sin(t * 2.2) * 0.3 : 0.6 + Math.sin(t * 3) * 0.25;
      ctx.drawImage(glow, L.ox, L.oy, w, h);
      if (A.id === 'neon' && part !== 'still') { // faixa de luz varrendo o chão
        const sy = L.oy + ((t * 0.25) % 1) * h, gr = ctx.createLinearGradient(0, sy - ts, 0, sy + ts);
        gr.addColorStop(0, 'rgba(255,79,216,0)'); gr.addColorStop(0.5, 'rgba(255,79,216,0.12)'); gr.addColorStop(1, 'rgba(255,79,216,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(L.ox, sy - ts, w, ts * 2);
      }
      ctx.restore();
    }
  }

  // ---------------- BLOCOS ----------------
  // sprite: largura ts, altura 1.35ts; o quadrado do bloco começa em y = 0.35ts
  const OY = 0.35;
  function hardSprite(c, A, ts, v) {
    const oy = ts * OY, d = ts * 0.22;
    // frente
    const sg = c.createLinearGradient(0, oy + ts * 0.6, 0, oy + ts);
    sg.addColorStop(0, A.wallSide); sg.addColorStop(1, shade(A.wallSide, -25));
    c.fillStyle = sg; roundRect(c, 0, oy - d + ts * 0.1, ts, ts + d * 0.4, ts * 0.12); c.fill();
    // topo
    const top = A.wallTop.length === 7 ? A.wallTop : '#888888';
    const gr = c.createLinearGradient(0, oy - d, 0, oy - d + ts);
    gr.addColorStop(0, A.wallEdge); gr.addColorStop(0.25, top); gr.addColorStop(1, shade(top, -25));
    c.fillStyle = gr; roundRect(c, ts * 0.03, oy - d, ts * 0.94, ts * 0.9, ts * 0.12); c.fill();
    const tx = ts * 0.03, ty = oy - d, tw = ts * 0.94, th = ts * 0.9;
    if (A.id === 'jardim') {
      // pedras do topo (2x2) com rejunte
      for (let i = 0; i < 4; i++) {
        const px = tx + ts * 0.07 + (i % 2) * tw * 0.45, py = ty + ts * 0.07 + Math.floor(i / 2) * th * 0.45;
        c.fillStyle = shade(top, Math.round((rnd(v * 10 + i) - 0.5) * 30)); roundRect(c, px, py, tw * 0.42, th * 0.4, ts * 0.06); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(c, px + ts * 0.03, py + ts * 0.02, tw * 0.3, ts * 0.05, ts * 0.03); c.fill();
      }
      // musgo
      c.fillStyle = 'rgba(70,150,60,0.85)';
      for (let i = 0; i < 4; i++) blob(c, tx + rnd(v * 7 + i) * tw, ty + th * (0.75 + rnd(v * 3 + i) * 0.2), ts * (0.05 + rnd(v + i) * 0.05));
      // tijolos na frente
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1;
      const fy = oy + ts * 0.68;
      c.beginPath(); c.moveTo(0, fy + ts * 0.14); c.lineTo(ts, fy + ts * 0.14);
      for (let i = 1; i < 3; i++) { c.moveTo(ts * i / 3, fy); c.lineTo(ts * i / 3, fy + ts * 0.14); c.moveTo(ts * (i / 3 - 0.16), fy + ts * 0.14); c.lineTo(ts * (i / 3 - 0.16), fy + ts * 0.28); }
      c.stroke();
      c.strokeStyle = '#3f9a3a'; c.lineWidth = 1.5; // tufos de grama na base
      for (let i = 0; i < 4; i++) { const gx = ts * (0.1 + i * 0.27 + rnd(v + i) * 0.1), gy = oy + ts * 0.97; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 2, gy - ts * 0.08); c.moveTo(gx, gy); c.lineTo(gx + 3, gy - ts * 0.07); c.stroke(); }
    } else if (A.id === 'gelo') {
      // capa de neve com bordas onduladas e pingentes de gelo na frente
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(tx, ty + ts * 0.1);
      c.quadraticCurveTo(tx, ty, tx + ts * 0.12, ty);
      c.lineTo(tx + tw - ts * 0.12, ty); c.quadraticCurveTo(tx + tw, ty, tx + tw, ty + ts * 0.1);
      for (let i = 6; i >= 0; i--) { const px = tx + tw * i / 6, py = ty + th * (0.55 + 0.12 * Math.sin(i * 2.1 + v)); c.lineTo(px, py); }
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(160,200,240,0.6)'; c.beginPath(); c.ellipse(tx + tw * 0.6, ty + th * 0.3, tw * 0.25, th * 0.08, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(220,245,255,0.95)';
      for (let i = 0; i < 4; i++) {
        const ix = ts * (0.15 + i * 0.22 + rnd(v * 3 + i) * 0.05), iy = oy + ts * 0.68, ih = ts * (0.1 + rnd(v * 5 + i) * 0.15);
        c.beginPath(); c.moveTo(ix - ts * 0.04, iy); c.lineTo(ix + ts * 0.04, iy); c.lineTo(ix, iy + ih); c.closePath(); c.fill();
      }
    } else if (A.id === 'vulcao') {
      // facetas do basalto
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(tx + tw * 0.3, ty); c.lineTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx, ty + th * 0.6);
      c.moveTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx + tw, ty + th * 0.35); c.moveTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx + tw * 0.6, ty + th); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.moveTo(tx + tw * 0.3, ty); c.lineTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx, ty + th * 0.6); c.lineTo(tx, ty); c.fill();
    } else if (A.id === 'neon') {
      c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1;
      roundRect(c, tx + ts * 0.14, ty + ts * 0.14, tw - ts * 0.28, th - ts * 0.28, ts * 0.06); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [a, b] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) blob(c, tx + tw * a, ty + th * b, ts * 0.025);
      c.shadowColor = A.wallEdge; c.shadowBlur = ts * 0.2; c.strokeStyle = A.wallEdge; c.lineWidth = 2;
      roundRect(c, ts * 0.06, oy - d + ts * 0.03, ts * 0.88, ts * 0.84, ts * 0.1); c.stroke(); c.shadowBlur = 0;
      c.fillStyle = '#21d4fd'; for (let i = 0; i < 3; i++) blob(c, ts * (0.3 + i * 0.2), oy + ts * 0.82, ts * 0.025);
    } else if (A.id === 'praia') {
      // arenito em camadas + conchinha/estrela-do-mar no topo
      c.strokeStyle = 'rgba(120,80,40,0.35)'; c.lineWidth = 1.5;
      for (let i = 1; i < 4; i++) { const yy = oy + ts * (0.6 + i * 0.1); c.beginPath(); c.moveTo(0, yy); c.quadraticCurveTo(ts * 0.5, yy + (rnd(v + i) - 0.5) * ts * 0.08, ts, yy); c.stroke(); }
      c.strokeStyle = 'rgba(150,110,60,0.3)';
      for (let i = 1; i < 3; i++) { const yy = ty + th * i / 3; c.beginPath(); c.moveTo(tx + ts * 0.08, yy); c.quadraticCurveTo(tx + tw * 0.5, yy + ts * 0.05, tx + tw - ts * 0.08, yy); c.stroke(); }
      if (v === 0) { c.fillStyle = '#ff7a3a'; c.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? ts * 0.06 : ts * 0.15; c.lineTo(tx + tw * 0.5 + Math.cos(a) * r, ty + th * 0.45 + Math.sin(a) * r); } c.closePath(); c.fill(); }
      else if (v === 1) { c.fillStyle = '#ffe0ea'; c.beginPath(); c.moveTo(tx + tw * 0.6, ty + th * 0.55); c.arc(tx + tw * 0.6, ty + th * 0.45, ts * 0.1, Math.PI * 0.85, Math.PI * 2.15); c.closePath(); c.fill(); }
    } else if (A.id === 'doces') {
      // barra de chocolate com quadradinhos
      for (let i = 0; i < 4; i++) {
        const px = tx + ts * 0.06 + (i % 2) * tw * 0.46, py = ty + ts * 0.06 + Math.floor(i / 2) * th * 0.45, pw2 = tw * 0.42, ph2 = th * 0.4;
        c.fillStyle = shade(top, -15); roundRect(c, px, py, pw2, ph2, ts * 0.05); c.fill();
        c.fillStyle = shade(top, 18); roundRect(c, px + ts * 0.03, py + ts * 0.03, pw2 - ts * 0.06, ph2 - ts * 0.07, ts * 0.04); c.fill();
      }
      c.fillStyle = '#fff4f8'; // cobertura branca escorrendo na frente
      c.beginPath(); c.moveTo(0, oy + ts * 0.6);
      for (let i = 0; i <= 5; i++) { const px = ts * i / 5, dd = ts * (0.06 + rnd(v * 7 + i) * 0.14); c.lineTo(px, oy + ts * 0.6 + dd); }
      c.lineTo(ts, oy + ts * 0.58); c.closePath(); c.fill();
    } else if (A.id === 'castelo') {
      // tijolos de pedra
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.2;
      for (let r = 0; r < 3; r++) { const yy = ty + th * (r + 1) / 3; c.beginPath(); c.moveTo(tx, yy); c.lineTo(tx + tw, yy); c.stroke(); for (const f of (r % 2 ? [0.5] : [0.25, 0.75])) { const xx = tx + tw * f; c.beginPath(); c.moveTo(xx, yy - th / 3); c.lineTo(xx, yy); c.stroke(); } }
      const fy = oy + ts * 0.68; c.beginPath(); c.moveTo(0, fy + ts * 0.14); c.lineTo(ts, fy + ts * 0.14); for (let i = 1; i < 3; i++) { c.moveTo(ts * i / 3, fy); c.lineTo(ts * i / 3, fy + ts * 0.14); c.moveTo(ts * (i / 3 - 0.16), fy + ts * 0.14); c.lineTo(ts * (i / 3 - 0.16), fy + ts * 0.28); } c.stroke();
      c.fillStyle = 'rgba(80,130,70,0.7)'; for (let i = 0; i < 3; i++) blob(c, tx + rnd(v * 7 + i) * tw, ty + th * (0.8 + rnd(v * 3 + i) * 0.15), ts * 0.05);
      if (v === 0) { // velinha
        c.fillStyle = '#f2ecd8'; roundRect(c, tx + tw * 0.44, ty + th * 0.25, tw * 0.12, th * 0.32, ts * 0.02); c.fill();
        c.fillStyle = '#ffcf4a'; c.beginPath(); c.ellipse(tx + tw * 0.5, ty + th * 0.18, ts * 0.04, ts * 0.08, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,240,200,0.9)'; c.beginPath(); c.ellipse(tx + tw * 0.5, ty + th * 0.2, ts * 0.018, ts * 0.04, 0, 0, Math.PI * 2); c.fill();
      }
    }
    // brilho na quina de cima
    c.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(c, ts * 0.12, oy - d + ts * 0.06, ts * 0.76, ts * 0.08, ts * 0.04); c.fill();
  }
  function hardGlow(c, A, ts, v) {
    if (A.id !== 'vulcao') return;
    const oy = ts * OY; c.lineCap = 'round';
    const pts = [[ts * (0.2 + rnd(v) * 0.2), oy + ts * 0.7], [ts * 0.45, oy + ts * 0.82], [ts * (0.6 + rnd(v * 3) * 0.2), oy + ts * 0.76], [ts * 0.85, oy + ts * 0.92]];
    for (const [w, col] of [[ts * 0.1, 'rgba(255,70,10,0.4)'], [ts * 0.04, 'rgba(255,150,40,0.95)'], [ts * 0.015, '#ffe7a0']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
    }
  }

  function softSprite(c, A, ts, v) {
    const oy = ts * OY, d = ts * 0.16;
    const tx = ts * 0.06, ty = oy - d, tw = ts * 0.88, th = ts * 0.86;
    if (A.id === 'vulcao') {
      // pedra de magma arredondada e irregular
      const cx = ts / 2, cy = oy + ts * 0.36, r = ts * 0.46;
      c.fillStyle = A.softB; c.beginPath();
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, dd = r * (0.88 + rnd(v * 20 + i) * 0.14); c.lineTo(cx + Math.cos(a) * dd, cy + ts * 0.1 + Math.sin(a) * dd * 0.9); }
      c.closePath(); c.fill();
      const rg = c.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 0, cx, cy, r * 1.1);
      rg.addColorStop(0, '#b0603a'); rg.addColorStop(0.5, '#6e2c14'); rg.addColorStop(1, '#3a1208');
      c.fillStyle = rg; c.beginPath();
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, dd = r * (0.85 + rnd(v * 20 + i) * 0.14); c.lineTo(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd * 0.9); }
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < 5; i++) blob(c, cx + (rnd(v * 4 + i) - 0.5) * r * 1.2, cy + (rnd(v * 6 + i) - 0.4) * r, ts * 0.05);
      return;
    }
    if (A.id === 'praia') { // castelinho de areia com bandeirinha
      const bx = ts * 0.08, bw = ts * 0.84, by0 = oy + ts * 0.05, bh = ts * 0.88;
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(ts / 2, oy + ts * 0.95, ts * 0.46, ts * 0.1, 0, 0, Math.PI * 2); c.fill();
      const sg = c.createLinearGradient(0, by0, 0, by0 + bh); sg.addColorStop(0, '#f8dc96'); sg.addColorStop(1, '#c99a52');
      c.fillStyle = sg; roundRect(c, bx, by0 + bh * 0.3, bw, bh * 0.7, ts * 0.06); c.fill(); // base
      for (const tx2 of [bx, bx + bw * 0.68]) { roundRect(c, tx2, by0, bw * 0.32, bh * 0.55, ts * 0.04); c.fill(); for (let j = 0; j < 2; j++) { c.fillRect(tx2 + j * bw * 0.2, by0 - ts * 0.07, bw * 0.12, ts * 0.08); } }
      roundRect(c, bx + bw * 0.3, by0 + bh * 0.12, bw * 0.4, bh * 0.4, ts * 0.04); c.fill();
      c.fillStyle = '#8a6030'; roundRect(c, ts * 0.42, by0 + bh * 0.62, ts * 0.16, bh * 0.38, ts * 0.08); c.fill(); // portinha
      c.fillStyle = 'rgba(120,80,30,0.45)'; for (let i = 0; i < 8; i++) blob(c, bx + rnd(v * 9 + i) * bw, by0 + bh * (0.35 + rnd(v * 4 + i) * 0.6), ts * 0.018);
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(bx + ts * 0.03, by0 + ts * 0.03, ts * 0.05, bh * 0.45);
      c.strokeStyle = '#5a3a1a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ts * 0.5, by0 + bh * 0.12); c.lineTo(ts * 0.5, by0 - ts * 0.2); c.stroke();
      c.fillStyle = ['#ff4a5a', '#2f8cff', '#ffd23a', '#3fbf5a'][v]; c.beginPath(); c.moveTo(ts * 0.5, by0 - ts * 0.2); c.lineTo(ts * 0.72, by0 - ts * 0.13); c.lineTo(ts * 0.5, by0 - ts * 0.06); c.closePath(); c.fill();
      return;
    }
    if (A.id === 'doces') { // bolo com cobertura escorrendo, granulado e cereja
      const bx = ts * 0.07, bw = ts * 0.86, by0 = oy - ts * 0.02, bh = ts * 0.92;
      c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(ts / 2, oy + ts * 0.95, ts * 0.46, ts * 0.1, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c9864a'; roundRect(c, bx, by0 + bh * 0.25, bw, bh * 0.75, ts * 0.1); c.fill(); // massa
      c.fillStyle = '#ff8ab8'; c.fillRect(bx, by0 + bh * 0.6, bw, bh * 0.08); // recheio
      const ic = ['#ffd0e4', '#fff4f8', '#c8f0ff', '#e8d0ff'][v];
      c.fillStyle = ic; c.beginPath(); c.moveTo(bx, by0 + bh * 0.2);
      c.quadraticCurveTo(bx, by0, bx + ts * 0.1, by0); c.lineTo(bx + bw - ts * 0.1, by0); c.quadraticCurveTo(bx + bw, by0, bx + bw, by0 + bh * 0.2);
      for (let i = 5; i >= 0; i--) { const px = bx + bw * i / 5, dd = bh * (0.32 + rnd(v * 5 + i) * 0.2); c.lineTo(px, by0 + dd); if (i) c.quadraticCurveTo(px - bw * 0.1, by0 + dd + ts * 0.08, px - bw * 0.2, by0 + bh * 0.3); }
      c.closePath(); c.fill();
      const sp = ['#ff5a8a', '#ffd23a', '#3ec8ff', '#7ae07a', '#b46bff'];
      for (let i = 0; i < 7; i++) { c.save(); c.translate(bx + bw * (0.15 + rnd(v * 3 + i) * 0.7), by0 + bh * (0.06 + rnd(v * 7 + i) * 0.2)); c.rotate(rnd(v + i) * 6.28); c.fillStyle = sp[i % 5]; roundRect(c, -ts * 0.04, -ts * 0.013, ts * 0.08, ts * 0.026, ts * 0.013); c.fill(); c.restore(); }
      c.fillStyle = '#e8203a'; blob(c, ts * 0.5, by0 - ts * 0.04, ts * 0.09);
      c.fillStyle = 'rgba(255,255,255,0.7)'; blob(c, ts * 0.47, by0 - ts * 0.07, ts * 0.025);
      c.strokeStyle = '#3a8a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ts * 0.5, by0 - ts * 0.12); c.quadraticCurveTo(ts * 0.55, by0 - ts * 0.22, ts * 0.62, by0 - ts * 0.22); c.stroke();
      return;
    }
    if (A.id === 'castelo') { // abóbora (a carinha acende no brilho)
      const cx = ts / 2, cy = oy + ts * 0.45, r = ts * 0.44;
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx, oy + ts * 0.93, r, ts * 0.1, 0, 0, Math.PI * 2); c.fill();
      for (const [ox, w, col] of [[-0.55, 0.5, '#c8560f'], [0.55, 0.5, '#c8560f'], [-0.28, 0.55, '#e8701a'], [0.28, 0.55, '#e8701a'], [0, 0.55, '#f88a26']]) {
        const g2 = c.createLinearGradient(cx + ox * r, cy - r, cx + ox * r, cy + r); g2.addColorStop(0, shade(col, 25)); g2.addColorStop(1, shade(col, -30));
        c.fillStyle = g2; c.beginPath(); c.ellipse(cx + ox * r, cy, r * w, r * 0.86, 0, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#3a6a2a'; roundRect(c, cx - ts * 0.04, cy - r * 0.98, ts * 0.08, ts * 0.14, ts * 0.02); c.fill();
      c.strokeStyle = '#4a8a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx + ts * 0.02, cy - r * 0.9); c.quadraticCurveTo(cx + ts * 0.18, cy - r * 1.05, cx + ts * 0.2, cy - r * 0.8); c.stroke();
      // carinha (escura; o brilho acende por cima)
      c.fillStyle = '#3a1406';
      const face = (cc) => {
        cc.beginPath(); cc.moveTo(cx - r * 0.45, cy - r * 0.1); cc.lineTo(cx - r * 0.25, cy - r * 0.42); cc.lineTo(cx - r * 0.08, cy - r * 0.1); cc.closePath();
        cc.moveTo(cx + r * 0.45, cy - r * 0.1); cc.lineTo(cx + r * 0.25, cy - r * 0.42); cc.lineTo(cx + r * 0.08, cy - r * 0.1); cc.closePath();
        cc.moveTo(cx - r * 0.5, cy + r * 0.15); cc.quadraticCurveTo(cx, cy + r * 0.75, cx + r * 0.5, cy + r * 0.15);
        cc.lineTo(cx + r * 0.25, cy + r * 0.3); cc.lineTo(cx + r * 0.12, cy + r * 0.18); cc.lineTo(cx, cy + r * 0.32); cc.lineTo(cx - r * 0.12, cy + r * 0.18); cc.lineTo(cx - r * 0.25, cy + r * 0.3); cc.closePath(); cc.fill();
      };
      face(c);
      return;
    }
    c.fillStyle = A.softB; roundRect(c, ts * 0.04, oy - d + ts * 0.14, ts * 0.92, ts * 0.86 + d * 0.3, ts * 0.12); c.fill();
    const gr = c.createLinearGradient(tx, ty, tx + tw, ty + th);
    gr.addColorStop(0, A.softDeco); gr.addColorStop(0.35, A.softA); gr.addColorStop(1, A.softB);
    c.fillStyle = gr; roundRect(c, tx, ty, tw, th, ts * 0.12); c.fill();
    if (A.id === 'jardim') {
      // caixote: tábuas, veios da madeira, travessa, cantoneiras e pregos
      c.save(); roundRect(c, tx, ty, tw, th, ts * 0.12); c.clip();
      c.strokeStyle = 'rgba(90,50,20,0.55)'; c.lineWidth = 1.3;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(tx, ty + th * i / 4); c.lineTo(tx + tw, ty + th * i / 4); c.stroke(); }
      c.strokeStyle = 'rgba(120,70,30,0.3)'; c.lineWidth = 1;
      for (let i = 0; i < 6; i++) { const yy = ty + th * (rnd(v * 9 + i) * 0.95); c.beginPath(); c.moveTo(tx, yy); c.bezierCurveTo(tx + tw * 0.3, yy - 3, tx + tw * 0.6, yy + 3, tx + tw, yy - 1); c.stroke(); }
      c.restore();
      c.strokeStyle = A.softB; c.lineWidth = ts * 0.07; roundRect(c, tx + ts * 0.05, ty + ts * 0.05, tw - ts * 0.1, th - ts * 0.1, ts * 0.06); c.stroke();
      c.lineWidth = ts * 0.06; c.beginPath(); c.moveTo(tx + ts * 0.1, ty + ts * 0.1); c.lineTo(tx + tw - ts * 0.1, ty + th - ts * 0.1); c.stroke();
      c.strokeStyle = 'rgba(255,220,170,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(tx + ts * 0.12, ty + ts * 0.08); c.lineTo(tx + tw - ts * 0.08, ty + th - ts * 0.12); c.stroke();
      c.fillStyle = '#8d939e';
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const px = tx + (a ? tw - ts * 0.16 : 0), py = ty + (b ? th - ts * 0.16 : 0);
        roundRect(c, px, py, ts * 0.16, ts * 0.16, ts * 0.04); c.fill();
      }
      c.fillStyle = '#d8dce4'; for (const [a, b] of [[0.08, 0.08], [0.92, 0.08], [0.08, 0.92], [0.92, 0.92]]) blob(c, tx + tw * a, ty + th * b, ts * 0.025);
    } else if (A.id === 'gelo') {
      // cubo de gelo: bisel claro, bolhas, rachadura e brilho
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = ts * 0.035; roundRect(c, tx + ts * 0.07, ty + ts * 0.07, tw - ts * 0.14, th - ts * 0.14, ts * 0.08); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(tx + ts * 0.1, ty + ts * 0.1); c.lineTo(tx + tw * 0.55, ty + ts * 0.1); c.lineTo(tx + ts * 0.1, ty + th * 0.55); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(tx + tw * (0.3 + rnd(v * 3 + i) * 0.5), ty + th * (0.35 + rnd(v * 5 + i) * 0.5), ts * (0.02 + rnd(v + i) * 0.03), 0, Math.PI * 2); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(tx + tw * 0.62, ty + th * 0.45); c.lineTo(tx + tw * 0.72, ty + th * 0.6); c.lineTo(tx + tw * 0.68, ty + th * 0.75); c.moveTo(tx + tw * 0.72, ty + th * 0.6); c.lineTo(tx + tw * 0.85, ty + th * 0.62); c.stroke();
      c.fillStyle = '#ffffff'; const sx = tx + tw * 0.25, sy = ty + th * 0.25, r = ts * 0.07;
      c.beginPath(); c.moveTo(sx, sy - r); c.lineTo(sx + r * 0.25, sy - r * 0.25); c.lineTo(sx + r, sy); c.lineTo(sx + r * 0.25, sy + r * 0.25); c.lineTo(sx, sy + r); c.lineTo(sx - r * 0.25, sy + r * 0.25); c.lineTo(sx - r, sy); c.lineTo(sx - r * 0.25, sy - r * 0.25); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(tx + tw * 0.5, ty + ts * 0.02, tw * 0.4, ts * 0.05, 0, 0, Math.PI * 2); c.fill();
    } else if (A.id === 'neon') {
      // caixa holográfica
      c.fillStyle = 'rgba(5,10,40,0.55)'; roundRect(c, tx + ts * 0.08, ty + ts * 0.08, tw - ts * 0.16, th - ts * 0.16, ts * 0.06); c.fill();
      c.strokeStyle = 'rgba(181,245,255,0.35)'; c.lineWidth = 1;
      for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(tx + ts * 0.1, ty + th * i / 5); c.lineTo(tx + tw - ts * 0.1, ty + th * i / 5); c.stroke(); }
      c.shadowColor = A.softA; c.shadowBlur = ts * 0.25; c.strokeStyle = A.softDeco; c.lineWidth = 2;
      roundRect(c, tx + ts * 0.08, ty + ts * 0.08, tw - ts * 0.16, th - ts * 0.16, ts * 0.06); c.stroke(); c.shadowBlur = 0;
    }
  }
  function softGlow(c, A, ts, v) {
    const oy = ts * OY, d = ts * 0.16, tx = ts * 0.06, ty = oy - d, tw = ts * 0.88, th = ts * 0.86;
    if (A.id === 'vulcao') {
      const cx = ts / 2, cy = oy + ts * 0.36; c.lineCap = 'round';
      const pts = [[cx - ts * 0.25, cy - ts * 0.1], [cx - ts * 0.05, cy + ts * 0.02], [cx + ts * 0.05, cy - ts * 0.18], [cx + ts * 0.22, cy + ts * 0.1]];
      if (v % 2) pts.reverse();
      for (const [w, col] of [[ts * 0.1, 'rgba(255,80,10,0.45)'], [ts * 0.04, 'rgba(255,170,50,0.95)'], [ts * 0.015, '#fff0b0']]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
      }
    } else if (A.id === 'neon') {
      // símbolo luminoso no meio da caixa
      c.strokeStyle = v % 2 ? '#ff4fd8' : '#21d4fd'; c.lineWidth = ts * 0.05; c.lineCap = 'round';
      const cx = tx + tw / 2, cy = ty + th / 2, r = ts * 0.16;
      c.beginPath(); c.moveTo(cx - r, cy - r * 0.6); c.lineTo(cx, cy + r * 0.4); c.lineTo(cx + r, cy - r * 0.6); c.stroke();
      c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx, cy + r); c.lineTo(cx + r, cy); c.stroke();
    } else if (A.id === 'castelo') { // carinha da abóbora acesa
      const cx = ts / 2, cy = oy + ts * 0.45, r = ts * 0.44;
      const gl = c.createRadialGradient(cx, cy, 0, cx, cy, r);
      gl.addColorStop(0, '#fff6a0'); gl.addColorStop(1, '#ff9a1a');
      c.fillStyle = gl;
      c.beginPath(); c.moveTo(cx - r * 0.45, cy - r * 0.1); c.lineTo(cx - r * 0.25, cy - r * 0.42); c.lineTo(cx - r * 0.08, cy - r * 0.1); c.closePath();
      c.moveTo(cx + r * 0.45, cy - r * 0.1); c.lineTo(cx + r * 0.25, cy - r * 0.42); c.lineTo(cx + r * 0.08, cy - r * 0.1); c.closePath();
      c.moveTo(cx - r * 0.5, cy + r * 0.15); c.quadraticCurveTo(cx, cy + r * 0.75, cx + r * 0.5, cy + r * 0.15);
      c.lineTo(cx + r * 0.25, cy + r * 0.3); c.lineTo(cx + r * 0.12, cy + r * 0.18); c.lineTo(cx, cy + r * 0.32); c.lineTo(cx - r * 0.12, cy + r * 0.18); c.lineTo(cx - r * 0.25, cy + r * 0.3); c.closePath(); c.fill();
    }
  }

  // part: 'base' = só o bloco; 'glow' = só o brilho; nada = os dois
  const hasGlow = (A, kind) => kind === 'h' ? A.id === 'vulcao' : (A.id === 'vulcao' || A.id === 'neon' || A.id === 'castelo');
  function hard(ctx, A, X, Y, ts, x, y, t, part) {
    const v = Math.floor(rnd(x * 7 + y * 13) * 4);
    if (part !== 'glow') ctx.drawImage(sprite(`h:${A.id}:${ts}:${v}:${dpr}`, ts, ts * 1.35, c => hardSprite(c, A, ts, v)), X, Y - ts * OY, ts, ts * 1.35);
    if (part !== 'base' && A.id === 'vulcao') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 2 + x * 0.7 + y * 1.3);
      ctx.drawImage(sprite(`hg:${A.id}:${ts}:${v}:${dpr}`, ts, ts * 1.35, c => hardGlow(c, A, ts, v)), X, Y - ts * OY, ts, ts * 1.35);
      ctx.restore();
    }
  }
  function soft(ctx, A, X, Y, ts, x, y, t, part) {
    const v = Math.floor(rnd(x * 11 + y * 5) * 4);
    if (part !== 'glow') ctx.drawImage(sprite(`s:${A.id}:${ts}:${v}:${dpr}`, ts, ts * 1.35, c => softSprite(c, A, ts, v)), X, Y - ts * OY, ts, ts * 1.35);
    if (part !== 'base' && hasGlow(A, 's')) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = A.id === 'castelo' ? 0.75 + 0.25 * Math.sin(t * 9 + x * 3.1) * Math.sin(t * 5.3 + y) : A.id === 'vulcao' ? 0.5 + 0.4 * Math.sin(t * 3 + x + y) : 0.45 + 0.35 * Math.sin(t * 4 + x * 1.3 + y);
      ctx.drawImage(sprite(`sg:${A.id}:${ts}:${v}:${dpr}`, ts, ts * 1.35, c => softGlow(c, A, ts, v)), X, Y - ts * OY, ts, ts * 1.35);
      ctx.restore();
    }
  }

  // ---------------- CLIMA (por cima de tudo) ----------------
  function ambient(ctx, A, W, H, t, L) {
    const ts = L.ts;
    ctx.save();
    if (A.id === 'gelo') { // neve caindo
      for (let i = 0, n = lite ? 30 : 70; i < n; i++) {
        const sp = 20 + rnd(i * 3) * 40, r = 1 + rnd(i * 5) * 2.5;
        const y = (rnd(i * 7) * H + t * sp) % (H + 20) - 10, x = (rnd(i * 11) * W + Math.sin(t * 0.8 + i) * 18 + t * 8) % W;
        ctx.fillStyle = `rgba(255,255,255,${0.45 + rnd(i) * 0.4})`; blob(ctx, x, y, r);
      }
    } else if (A.id === 'vulcao') { // brasas subindo
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0, n = lite ? 20 : 45; i < n; i++) {
        const sp = 25 + rnd(i * 3) * 45, life = ((rnd(i * 7) * H + t * sp) % H) / H;
        const y = H - life * H, x = rnd(i * 11) * W + Math.sin(t * 1.5 + i) * 15;
        ctx.fillStyle = `rgba(255,${120 + Math.floor(rnd(i) * 100)},40,${(1 - life) * 0.8})`; blob(ctx, x, y, 1 + rnd(i * 5) * 2.2);
      }
    } else if (A.id === 'jardim') { // borboletas e pétalas
      for (let i = 0; i < 5; i++) {
        const x = (rnd(i * 3) * W + t * (20 + i * 6)) % (W + 80) - 40, y = L.hud + rnd(i * 5) * (H - L.hud) + Math.sin(t * 1.3 + i * 2) * ts * 0.8;
        const flap = Math.abs(Math.sin(t * 14 + i)), s = ts * 0.13, col = ['#ffd23a', '#ff8ad8', '#8ad8ff', '#ffffff', '#ff9a3a'][i];
        ctx.fillStyle = col; ctx.strokeStyle = 'rgba(60,30,10,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x - s * 0.5 * flap, y, s * flap, s * 0.8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x + s * 0.5 * flap, y, s * flap, s * 0.8, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3a2010'; ctx.fillRect(x - 1, y - s * 0.6, 2, s * 1.2);
      }
      for (let i = 0, n = lite ? 5 : 12; i < n; i++) {
        const y = (rnd(i * 7) * H + t * 18) % (H + 20) - 10, x = (rnd(i * 13) * W + t * 25 + Math.sin(t + i) * 20) % W;
        ctx.fillStyle = 'rgba(255,190,220,0.7)'; ctx.beginPath(); ctx.ellipse(x, y, 3.5, 2, t * 2 + i, 0, Math.PI * 2); ctx.fill();
      }
    } else if (A.id === 'neon') { // garoa com reflexo neon
      ctx.strokeStyle = 'rgba(160,200,255,0.18)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0, n = lite ? 30 : 60; i < n; i++) {
        const y = (rnd(i * 7) * H + t * 500) % (H + 40) - 20, x = (rnd(i * 13) * W + t * 60) % W;
        ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 14);
      }
      ctx.stroke();
    } else if (A.id === 'praia') { // gaivotas planando
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const x = (rnd(i * 3) * W + t * (35 + i * 8)) % (W + 100) - 50, y = L.hud + rnd(i * 5) * (H - L.hud) * 0.8 + Math.sin(t * 0.9 + i) * ts * 0.5;
        const f = Math.sin(t * 6 + i * 2) * ts * 0.1, s = ts * 0.22;
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(x + ts * 0.6, y + ts * 1.1, s * 0.8, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - s, y + f); ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.4, x, y); ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.4, x + s, y + f); ctx.stroke();
      }
    } else if (A.id === 'doces') { // granulado caindo
      const sp = ['#ff5a8a', '#ffd23a', '#3ec8ff', '#7ae07a', '#b46bff', '#ffffff'];
      for (let i = 0, n = lite ? 16 : 40; i < n; i++) {
        const sp2 = 25 + rnd(i * 3) * 35, y = (rnd(i * 7) * H + t * sp2) % (H + 20) - 10, x = (rnd(i * 11) * W + Math.sin(t + i) * 15) % W;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.fillStyle = sp[i % sp.length]; ctx.globalAlpha = 0.85;
        roundRect(ctx, -ts * 0.06, -ts * 0.02, ts * 0.12, ts * 0.04, ts * 0.02); ctx.fill(); ctx.restore();
      }
    } else if (A.id === 'castelo') { // morcegos e névoa
      for (let i = 0; i < (lite ? 0 : 3); i++) {
        const fx = (rnd(i * 13) * W + t * (18 + i * 5)) % (W + 300) - 150, fy = L.hud + rnd(i * 17) * (H - L.hud);
        const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, ts * 3);
        fg.addColorStop(0, 'rgba(200,190,255,0.12)'); fg.addColorStop(1, 'rgba(200,190,255,0)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(fx, fy, ts * 3, ts * 1.4, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#120a1c';
      for (let i = 0; i < 4; i++) {
        const x = (rnd(i * 3) * W + t * (55 + i * 12)) % (W + 100) - 50, y = L.hud + rnd(i * 5) * (H - L.hud) * 0.9 + Math.sin(t * 2 + i * 3) * ts * 0.6;
        const f = Math.sin(t * 16 + i) * 0.7, s = ts * 0.2;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x - s * 0.6, y - s * f - s * 0.2, x - s * 1.3, y - s * f * 0.6);
        ctx.quadraticCurveTo(x - s * 0.9, y + s * 0.1, x - s * 0.6, y + s * 0.15); ctx.quadraticCurveTo(x - s * 0.3, y + s * 0.05, x, y + s * 0.2);
        ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.05, x + s * 0.6, y + s * 0.15); ctx.quadraticCurveTo(x + s * 0.9, y + s * 0.1, x + s * 1.3, y - s * f * 0.6);
        ctx.quadraticCurveTo(x + s * 0.6, y - s * f - s * 0.2, x, y); ctx.fill();
        ctx.fillStyle = '#ffd23a'; blob(ctx, x - s * 0.1, y + s * 0.02, 1.2); blob(ctx, x + s * 0.1, y + s * 0.02, 1.2); ctx.fillStyle = '#120a1c';
      }
    }
    ctx.restore();
  }

  return { background, floor, hard, soft, ambient, setLite, hasGlow };
})();
