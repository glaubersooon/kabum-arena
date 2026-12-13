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
    const ts = L.ts, m = ts * 0.3;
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
    pathRing(c, L, '#c9a066', '#8a6a3c', ts * 0.32);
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
    pathRing(c, L, '#eef8ff', '#a8c8e6', ts * 0.32);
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
    pathRing(c, L, '#2b2020', '#120a0a', ts * 0.3);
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
    pathRing(c, L, '#1c1838', '#ff4fd855', ts * 0.3);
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
    pathRing(c, L, '#c99a5c', '#8a6236', ts * 0.32);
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
    pathRing(c, L, '#e8b468', '#a8723a', ts * 0.32); // trilha de biscoito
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
    pathRing(c, L, '#2a3a5a', '#0f1628', ts * 0.34);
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

  // ---------------- MOLDURA DA ARENA (na imagem pronta do fundo) ----------------
  // faixa com volume (luz de cima-esquerda) colada na muralha, enfeites nos cantos e ao longo da borda
  function ringBox(L, m) { const ts = L.ts; return [L.ox - m, L.oy - m - ts * 0.22, COLS * ts + m * 2, ROWS * ts + m * 2 + ts * 0.22]; }
  // pontos no meio da faixa, um por quadrado da arena (para enfeites)
  function bandSpots(L, m, every) {
    const ts = L.ts, out = [], ex = every || 2;
    for (let i = 1; i < COLS - 1; i += ex) { const x = L.ox + (i + 0.5) * ts; out.push([x, L.oy - ts * 0.22 - m / 2, 0], [x, L.oy + ROWS * ts + m / 2, 2]); }
    for (let j = 1; j < ROWS - 1; j += ex) { const y = L.oy + (j + 0.5) * ts; out.push([L.ox - m / 2, y, 3], [L.ox + COLS * ts + m / 2, y, 1]); }
    return out;
  }
  // (sem enfeites nos cantos da moldura: pedido do dono)
  function cornerSpots() { return []; }
  function frameBand(c, L, st) {
    const ts = L.ts, m = ts * (st.m || 0.34), [x, y, w, h] = ringBox(L, m), r = ts * 0.45;
    c.fillStyle = 'rgba(0,0,0,0.32)'; roundRect(c, x + ts * 0.1, y + ts * 0.16, w, h, r); c.fill(); // sombra para baixo-direita
    const g = c.createLinearGradient(x, y, x + w * 0.25, y + h);
    g.addColorStop(0, st.hi); g.addColorStop(0.5, st.mid); g.addColorStop(1, st.lo);
    c.fillStyle = g; roundRect(c, x, y, w, h, r); c.fill();
    if (st.tex) { c.save(); roundRect(c, x, y, w, h, r); c.clip(); st.tex(c, x, y, w, h, m); c.restore(); }
    const bg = c.createLinearGradient(x, y, x + w * 0.4, y + h);
    bg.addColorStop(0, 'rgba(255,255,255,0.6)'); bg.addColorStop(0.5, 'rgba(255,255,255,0.1)'); bg.addColorStop(1, 'rgba(0,0,0,0.35)');
    c.strokeStyle = bg; c.lineWidth = Math.max(2, ts * 0.06); roundRect(c, x + ts * 0.05, y + ts * 0.05, w - ts * 0.1, h - ts * 0.1, r - ts * 0.05); c.stroke();
    c.strokeStyle = st.edge; c.lineWidth = Math.max(1.5, ts * 0.04); roundRect(c, x, y, w, h, r); c.stroke();
    if (st.stud) for (const [sx, sy, side] of bandSpots(L, m, st.every)) st.stud(c, sx, sy, ts, side);
    if (st.corner) cornerSpots(L, m).forEach(([cx, cy], i) => st.corner(c, cx, cy, ts, i));
  }
  const FRAMES = {
    jardim: { hi: '#e6dfca', mid: '#bdb197', lo: '#857a62', edge: '#4e4636',
      tex: (c, x, y, w, h, m) => { c.strokeStyle = 'rgba(70,60,40,0.35)'; c.lineWidth = 1; for (let i = 0; i < 2 * (w + h) / 30; i++) { const k = rnd(i * 4.3); const px = x + rnd(i * 2.2) * w, py = y + rnd(i * 3.1) * h; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 4 + k * 6, py + (k - 0.5) * 6); c.stroke(); } },
      stud: (c, x, y, ts, side) => { // tufinhos de flor na pedra
        if (rnd(x * 0.37 + y * 0.11) < 0.55) return;
        c.fillStyle = '#4fa548'; blob(c, x, y, ts * 0.1); c.fillStyle = '#6fcf5a'; blob(c, x - ts * 0.03, y - ts * 0.03, ts * 0.06);
        c.fillStyle = ['#ff6b9a', '#ffd23a', '#ffffff'][Math.floor(rnd(x + y) * 3)]; blob(c, x + ts * 0.03, y - ts * 0.02, ts * 0.035);
      },
      corner: (c, x, y, ts) => { // vaso de barro com flores
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x + ts * 0.08, y + ts * 0.1, ts * 0.36, ts * 0.3, 0, 0, Math.PI * 2); c.fill();
        const pg = c.createRadialGradient(x - ts * 0.12, y - ts * 0.12, 0, x, y, ts * 0.36); pg.addColorStop(0, '#f0985a'); pg.addColorStop(1, '#a4471c');
        c.fillStyle = pg; blob(c, x, y, ts * 0.34); c.strokeStyle = '#6a2a0c'; c.lineWidth = Math.max(1.5, ts * 0.035); c.beginPath(); c.arc(x, y, ts * 0.34, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#5a3418'; blob(c, x, y, ts * 0.25);
        for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, d = i ? ts * 0.14 : 0; c.fillStyle = i % 2 ? '#3f9a3a' : '#5cc24e'; blob(c, x + Math.cos(a) * d, y + Math.sin(a) * d, ts * 0.11); }
        const fc = ['#ff6b9a', '#ffd23a', '#ffffff', '#b38cff'];
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6, fx = x + Math.cos(a) * ts * 0.12, fy = y + Math.sin(a) * ts * 0.12, r = ts * 0.045; c.fillStyle = fc[i]; for (let p = 0; p < 5; p++) blob(c, fx + Math.cos(p * 1.257) * r, fy + Math.sin(p * 1.257) * r, r * 0.8); c.fillStyle = '#ffb02a'; blob(c, fx, fy, r * 0.5); }
      } },
    gelo: { hi: '#ffffff', mid: '#e8f4ff', lo: '#a9c8e8', edge: '#6f96c0',
      tex: (c, x, y, w, h) => { c.fillStyle = 'rgba(120,160,210,0.25)'; for (let i = 0; i < (w + h) / 12; i++) { c.beginPath(); c.ellipse(x + rnd(i * 2.7) * w, y + rnd(i * 3.9) * h, 6 + rnd(i) * 10, 2 + rnd(i * 5) * 3, 0, 0, Math.PI * 2); c.fill(); } },
      stud: (c, x, y, ts) => { if (rnd(x * 0.21 + y * 0.43) < 0.6) return; c.fillStyle = 'rgba(255,255,255,0.95)'; blob(c, x, y, ts * 0.12); c.fillStyle = 'rgba(160,200,240,0.6)'; c.beginPath(); c.ellipse(x + ts * 0.03, y + ts * 0.06, ts * 0.1, ts * 0.04, 0, 0, Math.PI * 2); c.fill(); },
      corner: (c, x, y, ts) => { // cristal de gelo
        c.fillStyle = 'rgba(20,60,110,0.3)'; c.beginPath(); c.ellipse(x + ts * 0.1, y + ts * 0.14, ts * 0.34, ts * 0.22, 0, 0, Math.PI * 2); c.fill();
        for (const [a, l, wd] of [[-1.9, 0.5, 0.13], [-1.2, 0.62, 0.16], [-0.5, 0.42, 0.12], [2.6, 0.32, 0.1]]) {
          c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);
          const lg = c.createLinearGradient(-ts * wd, 0, ts * wd, 0); lg.addColorStop(0, '#f4fdff'); lg.addColorStop(0.5, '#9fe0ff'); lg.addColorStop(1, '#3f8fd0');
          c.fillStyle = lg; c.beginPath(); c.moveTo(-ts * wd, 0); c.lineTo(-ts * wd, -ts * l * 0.75); c.lineTo(0, -ts * l); c.lineTo(ts * wd, -ts * l * 0.75); c.lineTo(ts * wd, 0); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(30,80,140,0.6)'; c.lineWidth = 1; c.stroke();
          c.restore();
        }
      } },
    vulcao: { hi: '#5e4a46', mid: '#2e2222', lo: '#120a0a', edge: '#000000',
      tex: (c, x, y, w, h, m) => { // fenda de lava no meio da faixa
        c.strokeStyle = 'rgba(255,90,20,0.35)'; c.lineWidth = m * 0.4; roundRect(c, x + m * 0.5, y + m * 0.5, w - m, h - m, m); c.stroke();
        c.strokeStyle = '#ff8a2a'; c.lineWidth = Math.max(1.5, m * 0.12); roundRect(c, x + m * 0.5, y + m * 0.5, w - m, h - m, m); c.stroke();
        c.strokeStyle = '#ffe08a'; c.lineWidth = 1; roundRect(c, x + m * 0.5, y + m * 0.5, w - m, h - m, m); c.stroke();
      },
      corner: (c, x, y, ts) => { // pedra com cristais de magma
        c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.ellipse(x + ts * 0.1, y + ts * 0.14, ts * 0.4, ts * 0.3, 0, 0, Math.PI * 2); c.fill();
        const rg = c.createRadialGradient(x - ts * 0.12, y - ts * 0.14, 0, x, y, ts * 0.4); rg.addColorStop(0, '#6a5250'); rg.addColorStop(1, '#1e1414');
        c.fillStyle = rg; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, d = ts * (0.32 + rnd(x + i) * 0.08); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85); } c.closePath(); c.fill();
        c.strokeStyle = '#000'; c.lineWidth = 1.5; c.stroke();
        for (const [dx, dy, s] of [[-0.08, -0.06, 0.14], [0.1, -0.02, 0.1], [0, 0.1, 0.08]]) {
          c.fillStyle = '#ff6a1a'; c.beginPath(); c.moveTo(x + ts * dx, y + ts * (dy - s)); c.lineTo(x + ts * (dx + s * 0.5), y + ts * dy); c.lineTo(x + ts * dx, y + ts * (dy + s * 0.4)); c.lineTo(x + ts * (dx - s * 0.5), y + ts * dy); c.closePath(); c.fill();
          c.fillStyle = '#ffd36a'; c.beginPath(); c.moveTo(x + ts * dx, y + ts * (dy - s * 0.7)); c.lineTo(x + ts * (dx + s * 0.2), y + ts * dy); c.lineTo(x + ts * dx, y + ts * (dy + s * 0.1)); c.closePath(); c.fill();
        }
      } },
    neon: { hi: '#55537e', mid: '#25234a', lo: '#0f0c26', edge: '#05030f',
      tex: (c, x, y, w, h, m) => { // trilho de metal com tubo de neon (o brilho que corre é animado)
        c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = m * 0.42; roundRect(c, x + m * 0.5, y + m * 0.5, w - m, h - m, m * 0.8); c.stroke();
        c.shadowColor = '#ff4fd8'; c.shadowBlur = m * 0.6; c.strokeStyle = '#ff4fd8'; c.lineWidth = Math.max(2, m * 0.16);
        roundRect(c, x + m * 0.5, y + m * 0.5, w - m, h - m, m * 0.8); c.stroke(); c.shadowBlur = 0;
        c.strokeStyle = 'rgba(255,220,250,0.9)'; c.lineWidth = 1; roundRect(c, x + m * 0.5, y + m * 0.5, w - m, h - m, m * 0.8); c.stroke();
      },
      corner: (c, x, y, ts, i) => { // placa de neon redonda
        c.fillStyle = '#0c0a1e'; blob(c, x, y, ts * 0.32); c.strokeStyle = '#3a3870'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, ts * 0.32, 0, Math.PI * 2); c.stroke();
        const col = ['#21d4fd', '#ffd23a', '#5fffb0', '#b26bff'][i];
        c.shadowColor = col; c.shadowBlur = ts * 0.25; c.strokeStyle = col; c.lineWidth = Math.max(2, ts * 0.05);
        c.beginPath(); c.arc(x, y, ts * 0.22, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.moveTo(x - ts * 0.06, y - ts * 0.12); c.lineTo(x + ts * 0.04, y - ts * 0.01); c.lineTo(x - ts * 0.04, y + ts * 0.01); c.lineTo(x + ts * 0.06, y + ts * 0.12); c.stroke(); // raio
        c.shadowBlur = 0;
      } },
    praia: { hi: '#e8bf80', mid: '#bf8a50', lo: '#80552a', edge: '#4a2e12',
      tex: (c, x, y, w, h) => { c.strokeStyle = 'rgba(80,45,15,0.45)'; c.lineWidth = 1; for (let i = 0; i < w; i += 9) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + h); c.stroke(); } }, // tábuas
      stud: (c, x, y, ts) => { c.fillStyle = 'rgba(60,35,10,0.8)'; blob(c, x - ts * 0.05, y, ts * 0.02); blob(c, x + ts * 0.05, y, ts * 0.02); },
      corner: (c, x, y, ts) => { // poste de madeira com corda
        c.fillStyle = 'rgba(0,0,0,0.25)'; blob(c, x + ts * 0.08, y + ts * 0.1, ts * 0.24);
        const pg = c.createRadialGradient(x - ts * 0.08, y - ts * 0.08, 0, x, y, ts * 0.24); pg.addColorStop(0, '#d8a466'); pg.addColorStop(1, '#7a4a20');
        c.fillStyle = pg; blob(c, x, y, ts * 0.22); c.strokeStyle = '#4a2a10'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, ts * 0.22, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(90,50,20,0.6)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, ts * 0.12, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = '#efe0b8'; c.lineWidth = Math.max(2, ts * 0.05); c.beginPath(); c.arc(x, y, ts * 0.26, 0.3, 2.4); c.stroke();
      } },
    doces: { hi: '#f8d898', mid: '#e2aa62', lo: '#aa7234', edge: '#6a3e14',
      tex: (c, x, y, w, h) => { c.fillStyle = 'rgba(120,70,20,0.45)'; for (let i = 0; i < (w + h) / 8; i++) blob(c, x + rnd(i * 1.7) * w, y + rnd(i * 2.9) * h, 1.3); }, // furinhos do biscoito
      stud: (c, x, y, ts, side) => { // confeitos coloridos
        const col = ['#ff5a8a', '#ffd23a', '#3ec8ff', '#7ae07a', '#b46bff'][Math.floor(rnd(x * 0.13 + y * 0.29) * 5)];
        c.fillStyle = 'rgba(0,0,0,0.25)'; blob(c, x + 1.5, y + 2, ts * 0.09);
        c.fillStyle = col; blob(c, x, y, ts * 0.09); c.fillStyle = 'rgba(255,255,255,0.6)'; blob(c, x - ts * 0.03, y - ts * 0.03, ts * 0.03);
      }, every: 1,
      corner: (c, x, y, ts, i) => { // bala redonda listrada
        c.fillStyle = 'rgba(0,0,0,0.2)'; blob(c, x + ts * 0.08, y + ts * 0.1, ts * 0.3);
        c.fillStyle = '#ffffff'; blob(c, x, y, ts * 0.3);
        c.save(); c.beginPath(); c.arc(x, y, ts * 0.3, 0, Math.PI * 2); c.clip();
        c.fillStyle = ['#ff3a6a', '#3ec8ff', '#7ae07a', '#b46bff'][i];
        for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, ts * 0.3, k * 1.047 + i, k * 1.047 + i + 0.5); c.closePath(); c.fill(); }
        c.restore();
        c.strokeStyle = 'rgba(120,40,60,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, ts * 0.3, 0, Math.PI * 2); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x - ts * 0.1, y - ts * 0.12, ts * 0.09, ts * 0.04, -0.6, 0, Math.PI * 2); c.fill();
      } },
    castelo: { hi: '#8c88aa', mid: '#5a5676', lo: '#2e2a44', edge: '#0e0a1a',
      tex: (c, x, y, w, h) => { // pedras da muralha
        c.strokeStyle = 'rgba(10,6,20,0.45)'; c.lineWidth = 1.2;
        for (let yy = y; yy < y + h; yy += 10) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); }
        for (let yy = y, r = 0; yy < y + h; yy += 10, r++) for (let xx = x + (r % 2) * 9; xx < x + w; xx += 18) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 10); c.stroke(); }
      },
      corner: (c, x, y, ts) => { // suporte da tocha (a chama é animada)
        c.fillStyle = 'rgba(0,0,0,0.4)'; blob(c, x + ts * 0.08, y + ts * 0.1, ts * 0.26);
        c.fillStyle = '#3a3650'; blob(c, x, y, ts * 0.24); c.strokeStyle = '#0e0a1a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, ts * 0.24, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#2a1a10'; blob(c, x, y, ts * 0.13); c.fillStyle = '#5a3a1a'; blob(c, x - ts * 0.03, y - ts * 0.03, ts * 0.06);
      } },
  };
  function arenaFrame(c, A, L) { const st = FRAMES[A.id]; if (st) frameBand(c, L, st); }
  // partes animadas da moldura (baratas): tochas, luz correndo no neon
  function frameAnim(ctx, A, L, t) {
    const ts = L.ts;
    if (A.id === 'castelo') {
      for (const [x, y] of cornerSpots(L, ts * 0.34)) {
        const f = Math.sin(t * 13 + x) * 0.5 + Math.sin(t * 21 + y) * 0.5;
        if (!lite) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const gl = ctx.createRadialGradient(x, y - ts * 0.15, 0, x, y - ts * 0.15, ts * 1.3);
          gl.addColorStop(0, `rgba(255,170,60,${0.3 + f * 0.06})`); gl.addColorStop(1, 'rgba(255,120,30,0)');
          ctx.fillStyle = gl; ctx.fillRect(x - ts * 1.3, y - ts * 1.45, ts * 2.6, ts * 2.6);
          ctx.restore();
        }
        const fh = ts * (0.38 + f * 0.05);
        ctx.fillStyle = '#ff6a1a'; ctx.beginPath(); ctx.moveTo(x - ts * 0.11, y - ts * 0.02); ctx.quadraticCurveTo(x - ts * 0.12, y - fh * 0.6, x + f * ts * 0.03, y - fh); ctx.quadraticCurveTo(x + ts * 0.12, y - fh * 0.6, x + ts * 0.11, y - ts * 0.02); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.moveTo(x - ts * 0.06, y - ts * 0.02); ctx.quadraticCurveTo(x - ts * 0.06, y - fh * 0.45, x + f * ts * 0.02, y - fh * 0.7); ctx.quadraticCurveTo(x + ts * 0.06, y - fh * 0.45, x + ts * 0.06, y - ts * 0.02); ctx.closePath(); ctx.fill();
      }
    } else if (A.id === 'neon' && !lite) { // pulsos de luz correndo pelo tubo
      const m = ts * 0.34, [x, y, w, h] = ringBox(L, m);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.setLineDash([ts * 0.5, ts * 2.5]); ctx.lineDashOffset = -t * ts * 3;
      ctx.strokeStyle = 'rgba(255,200,245,0.85)'; ctx.lineWidth = Math.max(2, m * 0.2);
      roundRect(ctx, x + m * 0.5, y + m * 0.5, w - m, h - m, m * 0.8); ctx.stroke();
      ctx.setLineDash([]); ctx.restore();
    } else if (A.id === 'vulcao' && !lite) { // a fenda de lava da moldura pulsa
      const m = ts * 0.34, [x, y, w, h] = ringBox(L, m);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255,120,30,${0.18 + Math.sin(t * 2.2) * 0.12})`; ctx.lineWidth = m * 0.5;
      roundRect(ctx, x + m * 0.5, y + m * 0.5, w - m, h - m, m); ctx.stroke(); ctx.restore();
    }
  }

  function background(ctx, A, W, H, t, L) {
    dpr = (ctx.getTransform ? ctx.getTransform().a : window.RENDER_SCALE) || 1; // (TVs antigas não têm getTransform)
    const key = `bg:${A.id}:${W}:${H}:${L.ts}:${COLS}x${ROWS}:${dpr}`;
    const fn = { jardim: bgGarden, gelo: bgIce, vulcao: bgVolcano, neon: bgNeon, praia: bgBeach, doces: bgCandy, castelo: bgCastle }[A.id];
    if (!fn) { ctx.fillStyle = A.bg[1]; ctx.fillRect(0, 0, W, H); return; }
    ctx.drawImage(sprite(key, W, H, c => { fn(c, W, H, L); arenaFrame(c, A, L); }), 0, 0, W, H);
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
    frameAnim(ctx, A, L, t);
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
      if (k < 0.2) for (let i = 0; i < 3; i++) { c.save(); c.translate(X + ts * (0.2 + rnd(k * 30 + i) * 0.6), Y + ts * (0.2 + rnd(k * 40 + i) * 0.6)); c.rotate(rnd(k * 50 + i) * 6.28); c.fillStyle = sp[(i + Math.floor(k * 10)) % 5]; roundRect(c, -ts * 0.05, -ts * 0.016, ts * 0.1, ts * 0.032, ts * 0.016); c.fill(); c.restore(); }
    } else if (A.id === 'castelo') {
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(X, Y, ts, ts * 0.05); c.fillRect(X, Y, ts * 0.05, ts);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(X, Y + ts * 0.95, ts, ts * 0.05); c.fillRect(X + ts * 0.95, Y, ts * 0.05, ts);
      if (k < 0.35) { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; let px = X + rnd(k * 3) * ts, py = Y + rnd(k * 4) * ts; c.beginPath(); c.moveTo(px, py); for (let j = 0; j < 3; j++) { px += (rnd(k * 11 + j) - 0.5) * ts * 0.5; py += (rnd(k * 13 + j) - 0.5) * ts * 0.5; c.lineTo(px, py); } c.stroke(); }
      if (k > 0.8) { c.fillStyle = 'rgba(90,140,80,0.55)'; blob(c, X + ts * 0.1, Y + ts * 0.9, ts * 0.08); blob(c, X + ts * 0.2, Y + ts * 0.93, ts * 0.06); }
    }
  }
  // luz geral do chão: sombra que a muralha da borda projeta (luz de cima-esquerda) e centro um pouco mais claro
  function floorShade(c, A, ts) {
    const w = COLS * ts, h = ROWS * ts, dark = A.id === 'neon' || A.id === 'vulcao' || A.id === 'castelo', k = dark ? 0.34 : 0.2;
    let g = c.createLinearGradient(0, ts, 0, ts * 1.6);
    g.addColorStop(0, 'rgba(0,0,0,' + k + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(ts, ts, w - ts * 2, ts * 0.6);
    g = c.createLinearGradient(ts, 0, ts * 1.4, 0);
    g.addColorStop(0, 'rgba(0,0,0,' + k * 0.8 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(ts, ts, ts * 0.4, h - ts * 2);
    const v = c.createRadialGradient(w * 0.45, h * 0.42, Math.min(w, h) * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.62);
    v.addColorStop(0, dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,230,0.08)'); v.addColorStop(1, 'rgba(0,0,0,' + (dark ? 0.2 : 0.1) + ')');
    c.fillStyle = v; c.fillRect(ts, ts, w - ts * 2, h - ts * 2);
  }
  // camada que brilha (pulsando) por cima do chão
  function floorGlowTile(c, A, X, Y, ts, x, y) {
    const k = rnd(x * 17 + y * 31 + 5);
    if (A.id === 'vulcao' && k < 0.13 && x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1) {
      c.lineCap = 'round';
      let px = X + ts * (0.2 + rnd(k * 3) * 0.3), py = Y + ts * (0.2 + rnd(k * 5) * 0.3);
      const pts = [[px, py]];
      for (let j = 0; j < 3; j++) { px += ts * (0.1 + rnd(k * 7 + j) * 0.2); py += (rnd(k * 9 + j) - 0.3) * ts * 0.3; pts.push([px, py]); }
      for (const [w, col] of [[ts * 0.11, 'rgba(255,80,10,0.25)'], [ts * 0.045, 'rgba(255,130,30,0.7)'], [ts * 0.018, 'rgba(255,220,140,0.85)']]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
      }
    } else if (A.id === 'neon') {
      c.strokeStyle = 'rgba(33,212,253,0.28)'; c.lineWidth = 1.5; c.strokeRect(X, Y, ts, ts);
      if (k < 0.12) { // trilhas de circuito
        c.strokeStyle = k < 0.11 ? 'rgba(255,79,216,0.8)' : 'rgba(33,212,253,0.8)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(X + ts * 0.2, Y + ts * 0.3); c.lineTo(X + ts * 0.5, Y + ts * 0.3); c.lineTo(X + ts * 0.7, Y + ts * 0.5); c.lineTo(X + ts * 0.7, Y + ts * 0.8); c.stroke();
        c.fillStyle = c.strokeStyle; blob(c, X + ts * 0.2, Y + ts * 0.3, ts * 0.04); blob(c, X + ts * 0.7, Y + ts * 0.8, ts * 0.04);
      }
    }
  }
  // part: 'base' = só o chão; 'glow' = só o brilho pulsando; 'still' = só o brilho, parado; nada = tudo
  function floor(ctx, A, L, t, part) {
    const ts = L.ts, w = COLS * ts, h = ROWS * ts;
    if (part !== 'glow' && part !== 'still') ctx.drawImage(sprite(`fl:${A.id}:${ts}:${COLS}x${ROWS}:${dpr}`, w, h, c => { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) floorTile(c, A, x * ts, y * ts, ts, x, y); floorShade(c, A, ts); }), L.ox, L.oy, w, h);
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
  // Luz sempre vindo de cima-esquerda: topo mais claro em cima/esquerda, bisel claro nessas bordas,
  // sombra embaixo/direita e contorno escuro fino (para ler bem o bloco em qualquer tela).
  // sprite: largura ts, altura 1.35ts; o quadrado do bloco começa em y = 0.35ts
  const OY = 0.35;
  const hx = (hex, amt) => { // clareia/escurece #rrggbb e devolve #rrggbb (dá para encadear)
    if (!hex || hex[0] !== '#' || hex.length !== 7) return hex;
    const n = parseInt(hex.slice(1), 16), f = v => ('0' + Math.max(0, Math.min(255, v + amt)).toString(16)).slice(-2);
    return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
  };
  // retângulo com raio diferente em cada canto [cima-esq, cima-dir, baixo-dir, baixo-esq]
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r[0], y);
    c.lineTo(x + w - r[1], y); if (r[1]) c.arcTo(x + w, y, x + w, y + r[1], r[1]);
    c.lineTo(x + w, y + h - r[2]); if (r[2]) c.arcTo(x + w, y + h, x + w - r[2], y + h, r[2]);
    c.lineTo(x + r[3], y + h); if (r[3]) c.arcTo(x, y + h, x, y + h - r[3], r[3]);
    c.lineTo(x, y + r[0]); if (r[0]) c.arcTo(x, y, x + r[0], y, r[0]);
    c.closePath();
  }
  const seg = (c, x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  // paredes da borda viram uma muralha contínua: bits 1 = liga à esquerda, 2 = direita, 4 = cima, 8 = baixo; -1 = pilar do meio
  function wallMask(x, y) {
    if (!(x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1)) return -1;
    const row = y === 0 || y === ROWS - 1, col = x === 0 || x === COLS - 1;
    return (row && x > 0 ? 1 : 0) | (row && x < COLS - 1 ? 2 : 0) | (col && y > 0 ? 4 : 0) | (col && y < ROWS - 1 ? 8 : 0);
  }
  // tijolos alinhados ao quadrado (período = ts), para a muralha emendar sem costura
  function bricks(c, x0, y0, w, h, ts, base, v, mortar, rows) {
    const rh = ts / rows, bw = ts / 2;
    c.fillStyle = mortar; c.fillRect(x0, y0, w, h);
    for (let r = 0; r * rh < h; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let k = -1; k < 3; k++) {
        const bx = k * bw - off, by = y0 + r * rh;
        if (bx + bw < x0 || bx > x0 + w) continue;
        c.fillStyle = hx(base, Math.round((rnd(v * 31 + r * 7 + k * 3) - 0.5) * 26));
        roundRect(c, bx + 1, by + 1, bw - 2, rh - 2, ts * 0.03); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(bx + ts * 0.03, by + 1.5, bw - ts * 0.08, Math.max(1, ts * 0.025));
        c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(bx + ts * 0.03, by + rh - 1.5 - Math.max(1, ts * 0.02), bw - ts * 0.06, Math.max(1, ts * 0.02));
      }
    }
  }

  function hardSprite(c, A, ts, v, m) {
    const pillar = m < 0, cL = !pillar && (m & 1), cR = !pillar && (m & 2), cU = !pillar && (m & 4), cD = !pillar && (m & 8);
    const oy = ts * OY, d = ts * 0.22, rad = ts * 0.13;
    const tx = cL ? 0 : ts * 0.03, tr = cR ? ts : ts * 0.97, tw = tr - tx, ty = oy - d, th = cD ? ts : ts * 0.9;
    const top = A.wallTop.length === 7 ? A.wallTop : '#888888', side = A.wallSide.length === 7 ? A.wallSide : '#555555';
    const corners = [cL || cU ? 0 : rad, cR || cU ? 0 : rad, cR || cD ? 0 : rad, cL || cD ? 0 : rad];
    const bottom = oy + ts * 0.98;
    // ---- frente (só aparece quando não há muralha embaixo) ----
    if (!cD) {
      const fy0 = ty + th - rad, fh = bottom - fy0;
      const sg = c.createLinearGradient(0, ty + th, 0, bottom);
      sg.addColorStop(0, hx(side, 8)); sg.addColorStop(1, hx(side, -42));
      c.fillStyle = sg; rr(c, tx, fy0, tw, fh, [0, 0, cR ? 0 : rad, cL ? 0 : rad]); c.fill();
      c.save(); rr(c, tx, fy0, tw, fh, [0, 0, cR ? 0 : rad, cL ? 0 : rad]); c.clip();
      if (!cL) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(tx, fy0, ts * 0.07, fh); }
      if (!cR) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(tr - ts * 0.09, fy0, ts * 0.09, fh); }
      hardFront(c, A, ts, v, tx, ty + th, tw, bottom - ty - th, pillar);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(tx, bottom - ts * 0.035, tw, ts * 0.035); // sombra de contato
      c.restore();
    }
    // ---- topo ----
    const tg = c.createLinearGradient(tx, ty, tx + tw * 0.5, ty + th);
    tg.addColorStop(0, hx(top, 24)); tg.addColorStop(0.55, top); tg.addColorStop(1, hx(top, -24));
    c.fillStyle = tg; rr(c, tx, ty, tw, th, corners); c.fill();
    c.save(); rr(c, tx, ty, tw, th, corners); c.clip();
    hardTop(c, A, ts, v, tx, ty, tw, th, pillar, m);
    c.restore();
    // ---- bisel: luz em cima/esquerda, sombra embaixo/direita ----
    const bw = Math.max(1.5, ts * 0.04), hb = bw / 2;
    c.lineCap = 'round'; c.lineWidth = bw;
    if (!cU) { c.strokeStyle = 'rgba(255,255,255,0.5)'; seg(c, tx + corners[0] * 0.7, ty + hb, tr - corners[1] * 0.7, ty + hb); }
    if (!cL) { c.strokeStyle = 'rgba(255,255,255,0.3)'; seg(c, tx + hb, ty + corners[0] * 0.7, tx + hb, ty + th - corners[3] * 0.7); }
    if (!cR) { c.strokeStyle = 'rgba(0,0,0,0.22)'; seg(c, tr - hb, ty + corners[1] * 0.7, tr - hb, ty + th - corners[2] * 0.7); }
    if (!cD) { c.strokeStyle = 'rgba(0,0,0,0.32)'; seg(c, tx + corners[3] * 0.5, ty + th, tr - corners[2] * 0.5, ty + th); }
    if (pillar) { // brilho no canto de cima-esquerda
      const sx = tx + tw * 0.22, sy = ty + th * 0.2, sr = ts * 0.32;
      const sp = c.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sp.addColorStop(0, 'rgba(255,255,255,0.28)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sp; c.fillRect(tx, ty, tw * 0.6, th * 0.6);
    }
    if (pillar && A.id === 'neon') { // moldura de neon do pilar
      c.shadowColor = A.wallEdge; c.shadowBlur = ts * 0.25; c.strokeStyle = A.wallEdge; c.lineWidth = Math.max(2, ts * 0.05);
      roundRect(c, tx + ts * 0.06, ty + ts * 0.06, tw - ts * 0.12, th - ts * 0.12, ts * 0.09); c.stroke(); c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,220,250,0.9)'; c.lineWidth = 1; roundRect(c, tx + ts * 0.06, ty + ts * 0.06, tw - ts * 0.12, th - ts * 0.12, ts * 0.09); c.stroke();
    }
    // ---- contorno escuro (só nas bordas de fora) ----
    c.strokeStyle = 'rgba(10,6,20,0.45)'; c.lineWidth = Math.max(1, ts * 0.025);
    if (pillar) { roundRect(c, tx, ty, tw, bottom - ty, rad); c.stroke(); }
    else {
      const ol = c.lineWidth / 2;
      if (!cU) seg(c, tx + corners[0], ty + ol, tr - corners[1], ty + ol);
      if (!cL) seg(c, tx + ol, ty + corners[0], tx + ol, (cD ? ty + th : bottom) - corners[3]);
      if (!cR) seg(c, tr - ol, ty + corners[1], tr - ol, (cD ? ty + th : bottom) - corners[2]);
      if (!cD) seg(c, tx + corners[3], bottom - ol, tr - corners[2], bottom - ol);
    }
  }
  // detalhes do topo de cada arena (já recortado no formato do topo)
  function hardTop(c, A, ts, v, tx, ty, tw, th, pillar, m) {
    const top = A.wallTop.length === 7 ? A.wallTop : '#888888';
    if (A.id === 'jardim') {
      if (pillar) {
        for (let i = 0; i < 4; i++) { // 4 pedras com rejunte
          const px = tx + ts * 0.07 + (i % 2) * tw * 0.45, py = ty + ts * 0.07 + Math.floor(i / 2) * th * 0.45;
          c.fillStyle = 'rgba(40,45,60,0.25)'; roundRect(c, px + 1, py + 2, tw * 0.42, th * 0.4, ts * 0.06); c.fill();
          c.fillStyle = hx(top, Math.round((rnd(v * 10 + i) - 0.5) * 26) + (i === 0 ? 10 : i === 3 ? -10 : 0)); roundRect(c, px, py, tw * 0.42, th * 0.4, ts * 0.06); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.22)'; roundRect(c, px + ts * 0.03, py + ts * 0.025, tw * 0.3, ts * 0.045, ts * 0.02); c.fill();
        }
      } else bricks(c, tx, ty, tw, th, ts, top, v, hx(top, -45), 4);
      // musgo (mais na parte de baixo, onde bate menos sol)
      for (let i = 0; i < (pillar ? 5 : 3); i++) {
        const mx = tx + rnd(v * 7 + i + m) * tw, my = ty + th * (0.72 + rnd(v * 3 + i) * 0.25), mr = ts * (0.05 + rnd(v + i) * 0.05);
        c.fillStyle = '#3f8f3a'; blob(c, mx, my, mr); c.fillStyle = '#6cc256'; blob(c, mx - mr * 0.3, my - mr * 0.35, mr * 0.55);
      }
      if (!pillar && rnd(v * 5 + m) < 0.35) { // florzinha na muralha
        const fx = tx + tw * (0.2 + rnd(v * 9) * 0.6), fy = ty + th * 0.8, r = ts * 0.04;
        c.fillStyle = v % 2 ? '#ffffff' : '#ffd23a'; for (let p = 0; p < 5; p++) blob(c, fx + Math.cos(p * 1.257) * r, fy + Math.sin(p * 1.257) * r, r * 0.8);
        c.fillStyle = '#ff9a2a'; blob(c, fx, fy, r * 0.55);
      }
    } else if (A.id === 'gelo') {
      // rocha com camada de neve em cima (a neve deixa o bloco fixo bem diferente do cubo de gelo)
      c.fillStyle = 'rgba(20,30,60,0.22)';
      c.beginPath(); c.moveTo(tx + tw * 0.15, ty + th * 0.75); c.lineTo(tx + tw * 0.45, ty + th * 0.6); c.lineTo(tx + tw * 0.8, ty + th * 0.85); c.lineTo(tx + tw * 0.45, ty + th); c.closePath(); c.fill();
      const cap = pillar ? 0.5 : (m & 12) ? 1.3 : 0.62; // laterais: só neve (sem listras)
      const snowPath = (dy) => {
        c.beginPath(); c.moveTo(tx - 1, ty - 1); c.lineTo(tx + tw + 1, ty - 1);
        for (let i = 6; i >= 0; i--) { const px = tx + tw * i / 6, py = ty + th * cap + dy + ts * 0.07 * Math.sin(i / 6 * Math.PI * 4 + (pillar ? v : 0)); c.lineTo(px, py); }
        c.closePath();
      };
      c.fillStyle = 'rgba(70,110,170,0.45)'; snowPath(ts * 0.05); c.fill(); // sombra da neve na pedra
      const sg = c.createLinearGradient(0, ty, 0, ty + th * cap);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#dcecfb');
      c.fillStyle = sg; snowPath(0); c.fill();
      c.fillStyle = 'rgba(150,190,235,0.45)'; c.beginPath(); c.ellipse(tx + tw * 0.62, ty + th * cap * 0.55, tw * 0.2, th * 0.06, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; for (let i = 0; i < 2; i++) blob(c, tx + tw * (0.2 + rnd(v * 4 + i) * 0.6), ty + th * cap * 0.35, ts * 0.025);
    } else if (A.id === 'vulcao') {
      if (pillar) { // facetas do basalto
        c.fillStyle = 'rgba(255,255,255,0.09)'; c.beginPath(); c.moveTo(tx + tw * 0.3, ty); c.lineTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx, ty + th * 0.6); c.lineTo(tx, ty); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.moveTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx + tw, ty + th * 0.35); c.lineTo(tx + tw, ty + th); c.lineTo(tx + tw * 0.6, ty + th); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(tx + tw * 0.3, ty); c.lineTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx, ty + th * 0.6);
        c.moveTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx + tw, ty + th * 0.35); c.moveTo(tx + tw * 0.45, ty + th * 0.45); c.lineTo(tx + tw * 0.6, ty + th); c.stroke();
      } else { // muralha de obsidiana em placas
        bricks(c, tx, ty, tw, th, ts, hx(top, -6), v, '#1a1010', 3);
        c.fillStyle = 'rgba(255,110,40,0.12)'; c.fillRect(tx, ty + th - ts * 0.08, tw, ts * 0.08); // reflexo da lava
      }
    } else if (A.id === 'neon') {
      c.fillStyle = 'rgba(0,0,0,0.25)'; roundRect(c, tx + ts * 0.14, ty + ts * 0.14, tw - ts * 0.28, th - ts * 0.28, ts * 0.06); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1;
      roundRect(c, tx + ts * 0.14, ty + ts * 0.14, tw - ts * 0.28, th - ts * 0.28, ts * 0.06); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.4)';
      for (const [a, b] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) blob(c, tx + tw * a, ty + th * b, ts * 0.025);
      if (!pillar) {
        const pg = c.createLinearGradient(0, ty, 0, ty + th); pg.addColorStop(0, '#5d5ba6'); pg.addColorStop(1, '#3a3878');
        c.fillStyle = pg; c.fillRect(tx, ty, tw, th);
        c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 4; i++) c.fillRect(tx, ty + th * (i + 0.5) / 4, tw, 1);
        c.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 4; i++) c.fillRect(tx, ty + th * (i + 0.5) / 4 + 1, tw, 1); // tubo de neon correndo pela muralha inteira
        const cx = tx + tw / 2, cy = ty + th / 2, horiz = (m & 3) !== 0, vert = (m & 12) !== 0;
        c.lineCap = 'butt';
        for (const [w, col] of [[ts * 0.16, 'rgba(255,79,216,0.25)'], [ts * 0.07, '#ff4fd8'], [ts * 0.025, '#ffd0f4']]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath();
          if (horiz) { c.moveTo(m & 1 ? tx : cx, cy); c.lineTo(m & 2 ? tx + tw : cx, cy); }
          if (vert) { c.moveTo(cx, m & 4 ? ty : cy); c.lineTo(cx, m & 8 ? ty + th : cy); }
          c.stroke();
        }
      }
    } else if (A.id === 'praia') {
      // pedra de arenito em camadas + conchinha/estrela-do-mar
      c.strokeStyle = 'rgba(80,95,110,0.35)'; c.lineWidth = 1.5;
      for (let i = 1; i < 3; i++) { const yy = ty + th * i / 3; c.beginPath(); c.moveTo(tx, yy); c.quadraticCurveTo(tx + tw * 0.5, yy + ts * 0.06, tx + tw, yy); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 4; i++) blob(c, tx + rnd(v * 5 + i + m) * tw, ty + rnd(v * 9 + i) * th, ts * 0.02); // cracas
      if (pillar && v === 0 || !pillar && rnd(v * 3 + m * 7) < 0.2) { c.fillStyle = '#ff7a3a'; c.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? ts * 0.06 : ts * 0.15; c.lineTo(tx + tw * 0.5 + Math.cos(a) * r, ty + th * 0.45 + Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = 'rgba(255,220,150,0.8)'; blob(c, tx + tw * 0.5, ty + th * 0.45, ts * 0.03); }
      else if (pillar && v === 1) { c.fillStyle = '#ffe0ea'; c.beginPath(); c.moveTo(tx + tw * 0.6, ty + th * 0.55); c.arc(tx + tw * 0.6, ty + th * 0.45, ts * 0.1, Math.PI * 0.85, Math.PI * 2.15); c.closePath(); c.fill(); }
    } else if (A.id === 'doces') {
      // barra de chocolate com quadradinhos (a muralha emenda: 2 quadradinhos por bloco)
      const n = 2, cw = tw / n, ch = th / n;
      for (let i = 0; i < 4; i++) {
        const px = tx + (i % 2) * cw + ts * 0.04, py = ty + Math.floor(i / 2) * ch + ts * 0.04, pw2 = cw - ts * 0.08, ph2 = ch - ts * 0.08;
        c.fillStyle = hx(top, -22); roundRect(c, px, py, pw2, ph2, ts * 0.05); c.fill();
        c.fillStyle = hx(top, 14); roundRect(c, px + ts * 0.025, py + ts * 0.02, pw2 - ts * 0.05, ph2 - ts * 0.06, ts * 0.04); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(c, px + ts * 0.05, py + ts * 0.04, pw2 * 0.5, ts * 0.03, ts * 0.015); c.fill();
      }
    } else if (A.id === 'castelo') {
      bricks(c, tx, ty, tw, th, ts, top, v, hx(top, -40), pillar ? 3 : 4);
      c.fillStyle = 'rgba(80,130,70,0.75)'; for (let i = 0; i < 3; i++) blob(c, tx + rnd(v * 7 + i + m) * tw, ty + th * (0.8 + rnd(v * 3 + i) * 0.15), ts * 0.045);
      if (pillar && v === 0) { // velinha
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(tx + tw * 0.53, ty + th * 0.58, tw * 0.1, th * 0.04, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f2ecd8'; roundRect(c, tx + tw * 0.44, ty + th * 0.25, tw * 0.12, th * 0.32, ts * 0.02); c.fill();
        c.fillStyle = '#ffcf4a'; c.beginPath(); c.ellipse(tx + tw * 0.5, ty + th * 0.18, ts * 0.04, ts * 0.08, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,240,200,0.9)'; c.beginPath(); c.ellipse(tx + tw * 0.5, ty + th * 0.2, ts * 0.018, ts * 0.04, 0, 0, Math.PI * 2); c.fill();
      }
    }
  }
  // detalhes da face da frente (recortada)
  function hardFront(c, A, ts, v, fx, fy, fw, fh, pillar) {
    if (A.id === 'jardim' || A.id === 'castelo') { // tijolos
      c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(fx, fy + fh * 0.5); c.lineTo(fx + fw, fy + fh * 0.5);
      for (let i = 0; i < 2; i++) { const xx = ts * (i * 0.5 + 0.25); c.moveTo(xx, fy); c.lineTo(xx, fy + fh * 0.5); c.moveTo(xx + ts * 0.25, fy + fh * 0.5); c.lineTo(xx + ts * 0.25, fy + fh); }
      c.stroke();
      if (A.id === 'jardim') { c.strokeStyle = '#3f9a3a'; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const gx = ts * (0.1 + i * 0.27 + rnd(v + i) * 0.1), gy = fy + fh; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 2, gy - ts * 0.08); c.moveTo(gx, gy); c.lineTo(gx + 3, gy - ts * 0.07); c.stroke(); } }
    } else if (A.id === 'gelo') { // pingentes de gelo
      c.fillStyle = 'rgba(225,248,255,0.95)';
      for (let i = 0; i < 4; i++) {
        const ix = ts * (0.15 + i * 0.22 + rnd(v * 3 + i) * 0.05), ih = fh * (0.4 + rnd(v * 5 + i) * 0.5);
        c.beginPath(); c.moveTo(ix - ts * 0.045, fy - 1); c.lineTo(ix + ts * 0.045, fy - 1); c.lineTo(ix, fy + ih); c.closePath(); c.fill();
      }
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(fx, fy - 1, fw, ts * 0.035);
    } else if (A.id === 'praia') {
      c.strokeStyle = 'rgba(40,60,80,0.3)'; c.lineWidth = 1.2;
      for (let i = 1; i < 3; i++) { const yy = fy + fh * i / 3; c.beginPath(); c.moveTo(fx, yy); c.quadraticCurveTo(fx + fw * 0.5, yy + (rnd(v + i) - 0.5) * ts * 0.06, fx + fw, yy); c.stroke(); }
      c.fillStyle = 'rgba(60,140,90,0.55)'; for (let i = 0; i < 3; i++) blob(c, fx + rnd(v * 4 + i) * fw, fy + fh * 0.85, ts * 0.04); // alguinha
    } else if (A.id === 'doces') { // cobertura branca escorrendo
      c.fillStyle = '#fff4f8'; c.beginPath(); c.moveTo(fx, fy - 1);
      for (let i = 0; i <= 5; i++) { const px = fx + fw * i / 5, dd = fh * (0.25 + rnd(v * 7 + i) * 0.5); c.lineTo(px, fy + dd); }
      c.lineTo(fx + fw, fy - 1); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(fx, fy - 1, fw, ts * 0.03);
    } else if (A.id === 'neon') {
      c.fillStyle = '#21d4fd'; for (let i = 0; i < 3; i++) blob(c, ts * (0.3 + i * 0.2), fy + fh * 0.5, ts * 0.025);
      c.fillStyle = 'rgba(255,79,216,0.5)'; c.fillRect(fx, fy, fw, Math.max(1, ts * 0.02));
    } else if (A.id === 'vulcao') {
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; seg(c, fx + fw * 0.35, fy, fx + fw * 0.42, fy + fh);
    }
  }
  function hardGlow(c, A, ts, v) {
    if (A.id !== 'vulcao') return;
    const oy = ts * OY; c.lineCap = 'round';
    const pts = [[ts * (0.2 + rnd(v) * 0.2), oy + ts * 0.72], [ts * 0.45, oy + ts * 0.84], [ts * (0.6 + rnd(v * 3) * 0.2), oy + ts * 0.78], [ts * 0.85, oy + ts * 0.92]];
    for (const [w, col] of [[ts * 0.1, 'rgba(255,70,10,0.4)'], [ts * 0.04, 'rgba(255,150,40,0.95)'], [ts * 0.015, '#ffe7a0']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
    }
  }

  // contorno + luz de cima-esquerda dos blocos quebráveis em forma de caixa
  function softFinish(c, ts, x, y, w, h, r, front) {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.16)');
    c.fillStyle = g; roundRect(c, x, y, w, h, r); c.fill();
    c.strokeStyle = 'rgba(30,15,5,0.5)'; c.lineWidth = Math.max(1, ts * 0.028); roundRect(c, x, y, w, front - y, r); c.stroke();
  }
  function softSprite(c, A, ts, v) {
    const oy = ts * OY, d = ts * 0.16;
    const tx = ts * 0.06, ty = oy - d, tw = ts * 0.88, th = ts * 0.86;
    if (A.id === 'vulcao') {
      // pedra de magma arredondada e irregular (luz de cima-esquerda)
      const cx = ts / 2, cy = oy + ts * 0.36, r = ts * 0.46;
      const shape = (k, dy) => { c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, dd = r * (k + rnd(v * 20 + i) * 0.14); c.lineTo(cx + Math.cos(a) * dd, cy + dy + Math.sin(a) * dd * 0.9); } c.closePath(); };
      c.fillStyle = '#2a0c04'; shape(0.92, ts * 0.11); c.fill();
      c.fillStyle = A.softB; shape(0.88, ts * 0.1); c.fill();
      const rg = c.createRadialGradient(cx - r * 0.38, cy - r * 0.42, 0, cx, cy, r * 1.1);
      rg.addColorStop(0, '#c4724a'); rg.addColorStop(0.45, '#743016'); rg.addColorStop(1, '#3a1208');
      c.fillStyle = rg; shape(0.85, 0); c.fill();
      c.strokeStyle = 'rgba(20,5,0,0.6)'; c.lineWidth = Math.max(1, ts * 0.025); shape(0.92, ts * 0.11); c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 5; i++) blob(c, cx + (rnd(v * 4 + i) - 0.5) * r * 1.2, cy + (rnd(v * 6 + i) - 0.4) * r, ts * 0.05);
      c.fillStyle = 'rgba(255,220,180,0.35)'; c.beginPath(); c.ellipse(cx - r * 0.4, cy - r * 0.48, r * 0.22, r * 0.09, -0.6, 0, Math.PI * 2); c.fill();
      return;
    }
    if (A.id === 'praia') { // castelinho de areia molhada (mais escuro que o chão) com bandeirinha
      const bx = ts * 0.08, bw = ts * 0.84, by0 = oy + ts * 0.05, bh = ts * 0.88;
      const sg = c.createLinearGradient(0, by0, 0, by0 + bh); sg.addColorStop(0, '#f0c06a'); sg.addColorStop(1, '#a8743a');
      const body = () => {
        roundRect(c, bx, by0 + bh * 0.3, bw, bh * 0.7, ts * 0.06); c.fill();
        for (const tx2 of [bx, bx + bw * 0.68]) { roundRect(c, tx2, by0, bw * 0.32, bh * 0.55, ts * 0.04); c.fill(); for (let j = 0; j < 2; j++) c.fillRect(tx2 + j * bw * 0.2, by0 - ts * 0.07, bw * 0.12, ts * 0.08); }
        roundRect(c, bx + bw * 0.3, by0 + bh * 0.12, bw * 0.4, bh * 0.4, ts * 0.04); c.fill();
      };
      c.save(); c.translate(0, 0);
      c.fillStyle = '#6a4420'; c.save(); c.translate(-1.2, -1.2); body(); c.translate(2.4, 0); body(); c.translate(0, 2.4); body(); c.translate(-2.4, 0); body(); c.restore(); // contorno
      c.fillStyle = sg; body();
      c.restore();
      c.fillStyle = 'rgba(255,240,200,0.45)'; c.fillRect(bx + ts * 0.03, by0 + ts * 0.02, ts * 0.05, bh * 0.45); c.fillRect(bx + bw * 0.32, by0 + bh * 0.14, ts * 0.04, bh * 0.3);
      c.fillStyle = 'rgba(80,40,10,0.25)'; c.fillRect(bx + bw * 0.92, by0 + bh * 0.32, bw * 0.08, bh * 0.66);
      c.fillStyle = '#7a4a20'; roundRect(c, ts * 0.42, by0 + bh * 0.62, ts * 0.16, bh * 0.38, ts * 0.08); c.fill(); // portinha
      c.fillStyle = 'rgba(110,70,30,0.5)'; for (let i = 0; i < 8; i++) blob(c, bx + rnd(v * 9 + i) * bw, by0 + bh * (0.35 + rnd(v * 4 + i) * 0.6), ts * 0.018);
      c.strokeStyle = '#5a3a1a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ts * 0.5, by0 + bh * 0.12); c.lineTo(ts * 0.5, by0 - ts * 0.2); c.stroke();
      c.fillStyle = ['#ff4a5a', '#2f8cff', '#ffd23a', '#3fbf5a'][v]; c.beginPath(); c.moveTo(ts * 0.5, by0 - ts * 0.2); c.lineTo(ts * 0.74, by0 - ts * 0.13); c.lineTo(ts * 0.5, by0 - ts * 0.06); c.closePath(); c.fill();
      return;
    }
    if (A.id === 'doces') { // bolo com cobertura escorrendo, granulado e cereja
      const bx = ts * 0.07, bw = ts * 0.86, by0 = oy - ts * 0.02, bh = ts * 0.92;
      c.fillStyle = '#5a3018'; roundRect(c, bx - 1, by0 + bh * 0.25 - 1, bw + 2, bh * 0.75 + 2, ts * 0.11); c.fill(); // contorno
      const mg = c.createLinearGradient(bx, 0, bx + bw, 0); mg.addColorStop(0, '#dc9a5a'); mg.addColorStop(1, '#a8683a');
      c.fillStyle = mg; roundRect(c, bx, by0 + bh * 0.25, bw, bh * 0.75, ts * 0.1); c.fill(); // massa
      c.fillStyle = '#ff7aae'; c.fillRect(bx, by0 + bh * 0.6, bw, bh * 0.08); // recheio
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(bx, by0 + bh * 0.6, bw, bh * 0.025);
      const ic = ['#ffd0e4', '#fff4f8', '#c8f0ff', '#e8d0ff'][v];
      const icing = () => {
        c.beginPath(); c.moveTo(bx, by0 + bh * 0.2);
        c.quadraticCurveTo(bx, by0, bx + ts * 0.1, by0); c.lineTo(bx + bw - ts * 0.1, by0); c.quadraticCurveTo(bx + bw, by0, bx + bw, by0 + bh * 0.2);
        for (let i = 5; i >= 0; i--) { const px = bx + bw * i / 5, dd = bh * (0.32 + rnd(v * 5 + i) * 0.2); c.lineTo(px, by0 + dd); if (i) c.quadraticCurveTo(px - bw * 0.1, by0 + dd + ts * 0.08, px - bw * 0.2, by0 + bh * 0.3); }
        c.closePath();
      };
      c.fillStyle = ic; icing(); c.fill();
      c.strokeStyle = 'rgba(120,60,90,0.45)'; c.lineWidth = Math.max(1, ts * 0.022); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(bx + bw * 0.28, by0 + bh * 0.08, bw * 0.18, bh * 0.035, -0.1, 0, Math.PI * 2); c.fill();
      const sp = ['#ff5a8a', '#ffd23a', '#3ec8ff', '#7ae07a', '#b46bff'];
      for (let i = 0; i < 7; i++) { c.save(); c.translate(bx + bw * (0.15 + rnd(v * 3 + i) * 0.7), by0 + bh * (0.06 + rnd(v * 7 + i) * 0.2)); c.rotate(rnd(v + i) * 6.28); c.fillStyle = sp[i % 5]; roundRect(c, -ts * 0.04, -ts * 0.013, ts * 0.08, ts * 0.026, ts * 0.013); c.fill(); c.restore(); }
      c.fillStyle = '#7a0a1a'; blob(c, ts * 0.51, by0 - ts * 0.03, ts * 0.095);
      c.fillStyle = '#e8203a'; blob(c, ts * 0.5, by0 - ts * 0.04, ts * 0.09);
      c.fillStyle = 'rgba(255,255,255,0.75)'; blob(c, ts * 0.47, by0 - ts * 0.07, ts * 0.025);
      c.strokeStyle = '#3a8a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ts * 0.5, by0 - ts * 0.12); c.quadraticCurveTo(ts * 0.55, by0 - ts * 0.22, ts * 0.62, by0 - ts * 0.22); c.stroke();
      return;
    }
    if (A.id === 'castelo') { // abóbora (a carinha acende no brilho)
      const cx = ts / 2, cy = oy + ts * 0.45, r = ts * 0.44;
      c.fillStyle = '#3a1404'; c.beginPath(); c.ellipse(cx, cy, r * 1.08, r * 0.9, 0, 0, Math.PI * 2); c.fill(); // contorno
      for (const [ox, w, col] of [[-0.55, 0.5, '#c8560f'], [0.55, 0.5, '#b04a0c'], [-0.28, 0.55, '#ee7a22'], [0.28, 0.55, '#d8661a'], [0, 0.55, '#f88a26']]) {
        const g2 = c.createLinearGradient(cx + ox * r - r * 0.3, cy - r, cx + ox * r + r * 0.2, cy + r); g2.addColorStop(0, shade(col, 30)); g2.addColorStop(1, shade(col, -35));
        c.fillStyle = g2; c.beginPath(); c.ellipse(cx + ox * r, cy, r * w, r * 0.86, 0, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = 'rgba(255,230,180,0.35)'; c.beginPath(); c.ellipse(cx - r * 0.4, cy - r * 0.5, r * 0.16, r * 0.08, -0.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3a6a2a'; roundRect(c, cx - ts * 0.04, cy - r * 0.98, ts * 0.08, ts * 0.14, ts * 0.02); c.fill();
      c.strokeStyle = '#4a8a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx + ts * 0.02, cy - r * 0.9); c.quadraticCurveTo(cx + ts * 0.18, cy - r * 1.05, cx + ts * 0.2, cy - r * 0.8); c.stroke();
      c.fillStyle = '#3a1406'; // carinha (escura; o brilho acende por cima)
      c.beginPath(); c.moveTo(cx - r * 0.45, cy - r * 0.1); c.lineTo(cx - r * 0.25, cy - r * 0.42); c.lineTo(cx - r * 0.08, cy - r * 0.1); c.closePath();
      c.moveTo(cx + r * 0.45, cy - r * 0.1); c.lineTo(cx + r * 0.25, cy - r * 0.42); c.lineTo(cx + r * 0.08, cy - r * 0.1); c.closePath();
      c.moveTo(cx - r * 0.5, cy + r * 0.15); c.quadraticCurveTo(cx, cy + r * 0.75, cx + r * 0.5, cy + r * 0.15);
      c.lineTo(cx + r * 0.25, cy + r * 0.3); c.lineTo(cx + r * 0.12, cy + r * 0.18); c.lineTo(cx, cy + r * 0.32); c.lineTo(cx - r * 0.12, cy + r * 0.18); c.lineTo(cx - r * 0.25, cy + r * 0.3); c.closePath(); c.fill();
      return;
    }
    // caixas (jardim: caixote; gelo: cubo de gelo; neon: caixa holográfica)
    const front = oy + ts * 0.9;
    const fg = c.createLinearGradient(0, ty + th, 0, front); fg.addColorStop(0, A.softB); fg.addColorStop(1, hx(A.softB, -35));
    c.fillStyle = fg; roundRect(c, tx, ty + ts * 0.2, tw, front - ty - ts * 0.2, ts * 0.12); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(tx + ts * 0.02, ty + th - 2, ts * 0.06, front - ty - th - ts * 0.04);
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
      // tábuas da frente
      c.strokeStyle = 'rgba(60,30,10,0.4)'; c.lineWidth = 1; seg(c, tx, (ty + th + front) / 2, tx + tw, (ty + th + front) / 2);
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
    } else if (A.id === 'neon') {
      // caixa holográfica
      c.fillStyle = 'rgba(5,10,40,0.55)'; roundRect(c, tx + ts * 0.08, ty + ts * 0.08, tw - ts * 0.16, th - ts * 0.16, ts * 0.06); c.fill();
      c.strokeStyle = 'rgba(181,245,255,0.35)'; c.lineWidth = 1;
      for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(tx + ts * 0.1, ty + th * i / 5); c.lineTo(tx + tw - ts * 0.1, ty + th * i / 5); c.stroke(); }
      c.shadowColor = A.softA; c.shadowBlur = ts * 0.25; c.strokeStyle = A.softDeco; c.lineWidth = 2;
      roundRect(c, tx + ts * 0.08, ty + ts * 0.08, tw - ts * 0.16, th - ts * 0.16, ts * 0.06); c.stroke(); c.shadowBlur = 0;
    }
    softFinish(c, ts, tx, ty, tw, th, ts * 0.12, front);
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
    const v = Math.floor(rnd(x * 7 + y * 13) * 4), m = -1; // borda com o mesmo bloco dos pilares (aparência de antes)
    if (part !== 'glow') ctx.drawImage(sprite(`h:${A.id}:${ts}:${v}:${m}:${dpr}`, ts, ts * 1.35, c => hardSprite(c, A, ts, v, m)), X, Y - ts * OY, ts, ts * 1.35);
    if (part !== 'base' && m < 0 && A.id === 'vulcao') { // (a muralha da borda não tem rachadura acesa: menos desenho por quadro)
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

  // ---------------- VIDA EXTRA NO CENÁRIO (por quadro, barato: formas simples e imagens prontas) ----------------
  let memo = { key: '' };
  function places(W, H, L) { // lugares fixos fora da arena para bichinhos/placas (calculados uma vez por tamanho de tela)
    const key = [W, H, L.ts, L.ox, L.oy, COLS, ROWS].join('|');
    if (memo.key !== key) memo = { key, a: spots(L, W, H, 6, 301, L.ts * 1.2), b: spots(L, W, H, 4, 433, L.ts * 1.6) };
    return memo;
  }
  const softDot = (col) => sprite('dot:' + col, 64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  function neonSign(txt, col, ts) {
    return sprite(`sign:${txt}:${col}:${ts}:${dpr}`, ts * 2.2, ts * 0.9, c => {
      const w = ts * 2.2, h = ts * 0.9;
      c.fillStyle = 'rgba(8,6,20,0.85)'; roundRect(c, ts * 0.08, ts * 0.08, w - ts * 0.16, h - ts * 0.16, ts * 0.12); c.fill();
      c.strokeStyle = '#2a2850'; c.lineWidth = 2; c.stroke();
      c.font = `900 ${Math.round(ts * 0.42)}px Segoe UI, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = col; c.shadowBlur = ts * 0.25; c.fillStyle = col; c.fillText(txt, w / 2, h / 2 + 1);
      c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,0.75)'; c.font = `900 ${Math.round(ts * 0.42)}px Segoe UI, sans-serif`; c.globalAlpha = 0.5; c.fillText(txt, w / 2, h / 2 + 1);
    });
  }
  function ambientExtra(ctx, A, W, H, t, L) {
    const ts = L.ts;
    if (A.id === 'jardim') {
      if (!lite) { // sombras de nuvens passando devagar
        const sh = softDot('rgba(10,50,10,0.16)');
        for (let i = 0; i < 2; i++) { const x = ((t * 14 + i * W * 0.6) % (W + ts * 10)) - ts * 5, y = H * (0.3 + i * 0.4) + Math.sin(t * 0.1 + i) * ts; ctx.drawImage(sh, x - ts * 4, y - ts * 2.2, ts * 8, ts * 4.4); }
      }
      for (let i = 0, n = lite ? 3 : 7; i < n; i++) { // folhas caindo girando
        const y = (rnd(i * 9.1) * H + t * (20 + i * 3)) % (H + 40) - 20, x = ((rnd(i * 4.7) * W + t * 28 + Math.sin(t * 1.1 + i) * ts) % (W + 40)) - 20, s = ts * 0.13;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * (1.2 + rnd(i) * 1.5) + i); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i)));
        ctx.fillStyle = ['#7ccf4a', '#e0b23a', '#5fae3a', '#e8803a'][i % 4]; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.7, s, 0); ctx.quadraticCurveTo(0, s * 0.7, -s, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(40,70,20,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
        ctx.restore();
      }
    } else if (A.id === 'gelo' && !lite) { // flocos grandes na frente (profundidade)
      const fl = softDot('rgba(255,255,255,0.9)');
      for (let i = 0; i < 6; i++) {
        const y = (rnd(i * 5.3) * H + t * (60 + i * 9)) % (H + 60) - 30, x = (rnd(i * 8.1) * W + Math.sin(t * 0.7 + i) * ts + t * 14) % W, r = ts * (0.12 + rnd(i * 2) * 0.1);
        ctx.globalAlpha = 0.55; ctx.drawImage(fl, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
      }
    } else if (A.id === 'vulcao' && !lite) { // fumaça subindo dos rios de lava
      const sm = softDot('rgba(60,45,45,0.55)');
      lavaRivers(L, W, H).forEach((p, ri) => { for (let i = 0; i < 3; i++) {
        const ph = (t * 0.12 + i / 3 + ri * 0.17) % 1, u = 0.2 + 0.6 * rnd(ri * 7 + i), q = 1 - u;
        const bx = q * q * q * p[0][0] + 3 * q * q * u * p[1][0] + 3 * q * u * u * p[2][0] + u * u * u * p[3][0], by = q * q * q * p[0][1] + 3 * q * q * u * p[1][1] + 3 * q * u * u * p[2][1] + u * u * u * p[3][1];
        const r = ts * (0.5 + ph * 1.4); ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.7;
        ctx.drawImage(sm, bx + Math.sin(t + i) * ts * 0.3 - r, by - ph * ts * 3 - r, r * 2, r * 2);
      } });
      ctx.globalAlpha = 1;
    } else if (A.id === 'neon') { // letreiros de neon piscando
      const P = places(W, H, L), signs = [['KABUM', '#ff4fd8'], ['24H', '#21d4fd'], ['BOOM', '#ffd23a'], ['★', '#5fffb0']];
      P.b.forEach(([x, y], i) => {
        const s = signs[i % signs.length], flick = lite ? 1 : (Math.sin(t * 1.7 + i * 2.1) > -0.85 || Math.sin(t * 37 + i) > 0.3) ? 1 : 0.25;
        ctx.globalAlpha = flick; ctx.drawImage(neonSign(s[0], s[1], ts), x - ts * 1.1, y - ts * 0.45, ts * 2.2, ts * 0.9); ctx.globalAlpha = 1;
      });
    } else if (A.id === 'praia') { // caranguejos andando de lado na areia
      const P = places(W, H, L);
      P.a.forEach(([x0, y0], i) => {
        if (x0 < shoreX(L, y0) + ts * 0.8 || i > (lite ? 1 : 3)) return;
        const x = x0 + Math.sin(t * 0.6 + i * 2) * ts * 0.9, y = y0, step = Math.sin(t * 14 + i) * ts * 0.03, s = ts * 0.16;
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x + s * 0.2, y + s * 0.6, s * 1.1, s * 0.35, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c8381a'; ctx.lineWidth = Math.max(1.5, ts * 0.03);
        for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 3; j++) { const lx = x + k * s * 0.7, ly = y + (j - 1) * s * 0.3 + (j % 2 ? step : -step); ctx.beginPath(); ctx.moveTo(x + k * s * 0.4, ly); ctx.lineTo(lx + k * s * 0.4, ly + s * 0.3); ctx.stroke(); }
        ctx.fillStyle = '#e8502a'; ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff7a4a'; ctx.beginPath(); ctx.ellipse(x - s * 0.25, y - s * 0.25, s * 0.45, s * 0.25, -0.3, 0, Math.PI * 2); ctx.fill();
        const cl = Math.abs(Math.sin(t * 3 + i)) * s * 0.15;
        ctx.fillStyle = '#e8502a'; blob(ctx, x - s * 1.15, y - s * 0.6 - cl, s * 0.32); blob(ctx, x + s * 1.15, y - s * 0.6 - cl, s * 0.32);
        ctx.fillStyle = '#ffffff'; blob(ctx, x - s * 0.3, y - s * 0.75, s * 0.18); blob(ctx, x + s * 0.3, y - s * 0.75, s * 0.18);
        ctx.fillStyle = '#1a1a1a'; blob(ctx, x - s * 0.3, y - s * 0.78, s * 0.09); blob(ctx, x + s * 0.3, y - s * 0.78, s * 0.09);
      });
    } else if (A.id === 'doces' && !lite) { // brilhinhos de açúcar
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) {
        const k = (Math.sin(t * 2.2 + i * 1.9) + 1) / 2; if (k < 0.75) continue;
        const x = rnd(i * 11.3) * W, y = L.hud + rnd(i * 6.7) * (H - L.hud), r = ts * 0.18 * (k - 0.75) * 4;
        ctx.fillStyle = `rgba(255,255,255,${(k - 0.75) * 4})`;
        ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.25, y - r * 0.25); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.25, y + r * 0.25); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.25, y + r * 0.25); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.25, y - r * 0.25); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (A.id === 'castelo') { // fantasminhas flutuando nas laterais
      const P = places(W, H, L);
      P.b.forEach(([x0, y0], i) => {
        if (i > (lite ? 0 : 1)) return;
        const x = x0 + Math.sin(t * 0.5 + i * 3) * ts * 0.4, y = y0 + Math.sin(t * 1.3 + i) * ts * 0.25, s = ts * 0.32;
        ctx.globalAlpha = 0.55 + Math.sin(t * 0.9 + i) * 0.2;
        ctx.fillStyle = '#eef0ff'; ctx.beginPath(); ctx.arc(x, y - s * 0.2, s, Math.PI, 0);
        for (let k = 0; k <= 4; k++) { const wx = x + s - k * s * 0.5, wy = y + s * 0.75 + (k % 2 ? -s * 0.2 : 0) + Math.sin(t * 6 + k) * s * 0.06; ctx.lineTo(wx, wy); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2a2040'; blob(ctx, x - s * 0.35, y - s * 0.2, s * 0.14); blob(ctx, x + s * 0.35, y - s * 0.2, s * 0.14);
        ctx.beginPath(); ctx.ellipse(x, y + s * 0.2, s * 0.15, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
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
    ctx.save(); ambientExtra(ctx, A, W, H, t, L); ctx.restore();
  }

  return { background, floor, hard, soft, ambient, setLite, hasGlow };
})();
