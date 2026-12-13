// ===== Peças visuais das telas (fundo, logo, botões, ícones) =====
const UI = (() => {
  const floaters = [];
  for (let i = 0; i < 18; i++) floaters.push({ x: Math.random(), y: Math.random(), r: 0.012 + Math.random() * 0.02, sp: 0.02 + Math.random() * 0.04, rot: Math.random() * 6, kind: i % 3 });

  function bg(ctx, W, H, t, tint) {
    const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
    g.addColorStop(0, tint ? tint[0] : '#3b1d8f'); g.addColorStop(0.55, tint ? tint[1] : '#1a2a86'); g.addColorStop(1, '#090b1f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // manchas de luz que se movem
    const blobs = [['#ff4fd8', 0.2, 0.25], ['#21d4fd', 0.8, 0.3], ['#ffd23a', 0.55, 0.85], ['#5fe07a', 0.1, 0.8]];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    blobs.forEach(([c, bx, by], i) => {
      const x = W * (bx + Math.sin(t * 0.3 + i * 2) * 0.08), y = H * (by + Math.cos(t * 0.25 + i) * 0.08), r = Math.max(W, H) * 0.35;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, c + '30'); rg.addColorStop(1, c + '00');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    });
    ctx.restore();
    // listras diagonais
    ctx.save(); ctx.globalAlpha = 0.05; ctx.fillStyle = '#fff';
    const s = 90, off = (t * 30) % (s * 2);
    for (let x = -H - s * 2; x < W + s * 2; x += s * 2) {
      ctx.beginPath(); ctx.moveTo(x + off, 0); ctx.lineTo(x + off + s, 0); ctx.lineTo(x + off + s + H, H); ctx.lineTo(x + off + H, H); ctx.fill();
    }
    ctx.restore();
    // bombinhas e estrelas flutuando
    const m = Math.min(W, H);
    for (const f of floaters) {
      const y = ((f.y - t * f.sp) % 1 + 1) % 1, x = f.x + Math.sin(t * 0.7 + f.rot) * 0.01;
      ctx.save(); ctx.globalAlpha = 0.35; ctx.translate(x * W, y * H * 1.1 - H * 0.05); ctx.rotate(f.rot + t * 0.3);
      if (f.kind === 0) miniBomb(ctx, 0, 0, f.r * m, t);
      else if (f.kind === 1) star(ctx, 0, 0, f.r * m * 0.9, '#ffd23a');
      else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, f.r * m * 0.25, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    // vinheta
    const v = ctx.createRadialGradient(W / 2, H / 2, m * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  function miniBomb(ctx, x, y, r, t) {
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#7a7aa0'); g.addColorStop(1, '#14142a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#555'; ctx.fillRect(x - r * 0.25, y - r * 1.2, r * 0.5, r * 0.3);
    ctx.strokeStyle = '#c9a36b'; ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath(); ctx.moveTo(x, y - r * 1.15); ctx.quadraticCurveTo(x + r * 0.4, y - r * 1.6, x + r * 0.65, y - r * 1.4); ctx.stroke();
    ctx.fillStyle = Math.sin(t * 25 + x) > 0 ? '#fff6a0' : '#ff8a2b';
    ctx.beginPath(); ctx.arc(x + r * 0.65, y - r * 1.4, r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.14, -0.7, 0, Math.PI * 2); ctx.fill();
  }

  function star(ctx, x, y, r, color) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }

  function logo(ctx, cx, cy, size, t) {
    const word = 'KABUM!';
    ctx.save();
    ctx.font = `900 ${size}px "Segoe UI Black", "Arial Black", Segoe UI`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    const widths = [...word].map(c => ctx.measureText(c).width * 0.92);
    const total = widths.reduce((a, b) => a + b, 0);
    // bomba grande atrás
    miniBomb(ctx, cx + total * 0.5 + size * 0.25, cy - size * 0.12 + Math.sin(t * 3) * size * 0.04, size * 0.38, t);
    let x = cx - total / 2;
    [...word].forEach((c, i) => {
      const w = widths[i], lx = x + w / 2, ly = cy + Math.sin(t * 4 + i * 0.7) * size * 0.05, rot = Math.sin(t * 2 + i) * 0.05;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(c, size * 0.04, size * 0.07);
      ctx.lineWidth = size * 0.17; ctx.strokeStyle = '#1a0b33'; ctx.strokeText(c, 0, 0);
      const g = ctx.createLinearGradient(0, -size * 0.45, 0, size * 0.45);
      g.addColorStop(0, '#fffbd0'); g.addColorStop(0.45, '#ffd23a'); g.addColorStop(1, '#ff6a00');
      ctx.fillStyle = g; ctx.fillText(c, 0, 0);
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; ctx.save(); ctx.beginPath(); ctx.rect(-w, -size * 0.45, w * 2, size * 0.22); ctx.clip(); ctx.fillText(c, 0, 0); ctx.restore();
      // reflexo que atravessa a palavra a cada 3,5 s
      const sp = ((t % 3.5) / 1.1) * (total + size * 2) - size - (lx - (cx - total / 2));
      if (sp > -size && sp < size) { const sg = ctx.createLinearGradient(sp - size * 0.5, -size * 0.5, sp + size * 0.2, size * 0.5); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.9)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = 1; ctx.fillStyle = sg; ctx.fillText(c, 0, 0); }
      ctx.restore();
      x += w;
    });
    // faixa "ARENA"
    const bw = size * 2.1, bh = size * 0.42, by = cy + size * 0.62;
    const rg = ctx.createLinearGradient(0, by, 0, by + bh); rg.addColorStop(0, '#ff5c6c'); rg.addColorStop(1, '#c8193b');
    ctx.fillStyle = rg; roundRect(ctx, cx - bw / 2, by - bh * 0.1, bw, bh, bh * 0.2); ctx.fill();
    ctx.font = `900 ${Math.round(bh * 0.72)}px Segoe UI`; ctx.fillStyle = '#fff';
    ctx.fillText('A  R  E  N  A', cx, by + bh * 0.42);
    ctx.restore();
  }

  function glass(ctx, x, y, w, h, r, accent, strong) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, strong ? 'rgba(40,44,95,0.92)' : 'rgba(30,34,80,0.78)'); g.addColorStop(1, strong ? 'rgba(14,16,40,0.95)' : 'rgba(12,14,36,0.82)');
    ctx.fillStyle = g; roundRect(ctx, x, y, w, h, r); ctx.fill();
    ctx.restore();
    ctx.save(); roundRect(ctx, x, y, w, h, r); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x, y, w, h * 0.35);
    ctx.restore();
    ctx.strokeStyle = accent || 'rgba(255,255,255,0.14)'; ctx.lineWidth = accent ? 3 : 1.5;
    roundRect(ctx, x, y, w, h, r); ctx.stroke();
  }

  function button(ctx, x, y, w, h, label, on, t, opts = {}) {
    ctx.save();
    const sc = on ? 1 + Math.sin(t * 6) * 0.015 : 1;
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(sc, sc); ctx.translate(-w / 2, -h / 2);
    if (on) {
      ctx.shadowColor = opts.glow || '#ffb31a'; ctx.shadowBlur = 26;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, opts.c1 || '#ffe36b'); g.addColorStop(1, opts.c2 || '#ff8a1a');
      ctx.fillStyle = g; roundRect(ctx, 0, 0, w, h, h / 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; roundRect(ctx, h * 0.3, h * 0.08, w - h * 0.6, h * 0.3, h * 0.15); ctx.fill();
      { const k = (t % 2.4) / 0.9; if (k < 1) { ctx.save(); roundRect(ctx, 0, 0, w, h, h / 2); ctx.clip(); const x = -h + k * (w + h * 2); const sg = ctx.createLinearGradient(x - h, 0, x + h, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(x - h * 0.6, h); ctx.lineTo(x, 0); ctx.lineTo(x + h * 0.5, 0); ctx.lineTo(x - h * 0.1, h); ctx.closePath(); ctx.fill(); ctx.restore(); } }
      miniBomb(ctx, -h * 0.55 + Math.sin(t * 8) * h * 0.08, h * 0.55, h * 0.3, t);
    } else {
      ctx.fillStyle = 'rgba(20,24,60,0.75)'; roundRect(ctx, 0, 0, w, h, h / 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; roundRect(ctx, 0, 0, w, h, h / 2); ctx.stroke();
    }
    fit(ctx, label, w / 2, h * 0.64, w - h, Math.round(h * 0.42), on ? '#3a1600' : '#fff', '900', 'center');
    ctx.restore();
  }

  // texto que encolhe para caber
  function fit(ctx, s, x, y, maxW, size, color, weight = 'bold', align = 'center', outline) {
    let fs = Math.max(8, Math.round(size));
    ctx.font = `${weight} ${fs}px Segoe UI`;
    while (fs > 8 && ctx.measureText(s).width > maxW) { fs--; ctx.font = `${weight} ${fs}px Segoe UI`; }
    ctx.textAlign = align;
    if (outline) { ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.18; ctx.strokeStyle = outline; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
    return fs;
  }

  // ícones de botões do controle
  const BTN = { A: '#3ccf5a', B: '#ff4a5a', X: '#3a8bff', Y: '#ffd23a' };
  function btnIcon(ctx, k, x, y, r) {
    ctx.save();
    if (k === 'START' || k === 'L/R' || k === 'ESC') {
      const w = r * (k === 'START' ? 3.4 : 2.6);
      ctx.fillStyle = '#2a2f55'; roundRect(ctx, x - w / 2, y - r * 0.75, w, r * 1.5, r * 0.75); ctx.fill();
      ctx.strokeStyle = '#8890c0'; ctx.lineWidth = 1.5; roundRect(ctx, x - w / 2, y - r * 0.75, w, r * 1.5, r * 0.75); ctx.stroke();
      ctx.font = `900 ${Math.round(r * 0.85)}px Segoe UI`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(k, x, y + r * 0.3);
      ctx.restore(); return w;
    }
    if (k === 'DPAD') {
      ctx.fillStyle = '#e6e8ff'; const a = r * 0.38;
      roundRect(ctx, x - a, y - r, a * 2, r * 2, a * 0.4); ctx.fill(); roundRect(ctx, x - r, y - a, r * 2, a * 2, a * 0.4); ctx.fill();
      ctx.fillStyle = '#2a2f55'; ctx.beginPath(); ctx.arc(x, y, a * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore(); return r * 2;
    }
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, BTN[k] || '#888'); g.addColorStop(1, shade(BTN[k] || '#888888', -70));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.font = `900 ${Math.round(r * 1.1)}px Segoe UI`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.lineWidth = r * 0.2; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.strokeText(k, x, y + r * 0.4); ctx.fillText(k, x, y + r * 0.4);
    ctx.restore(); return r * 2;
  }

  // barra de dicas: [['A','confirmar'], ['B','voltar']]
  // touchText: no celular (Toque) mostra esta dica de toque no lugar dos botões do controle
  // (true = mostra os botões mesmo assim; sem texto = não mostra nada)
  function hints(ctx, list, cx, y, size, maxW, touchText) {
    if (typeof Toque !== 'undefined' && Toque.active && touchText !== true) {
      if (!touchText) return;
      ctx.save();
      ctx.font = `bold ${Math.round(size)}px Segoe UI`;
      const w = Math.min(maxW || 9999, ctx.measureText('👆 ' + touchText).width + size * 1.6);
      ctx.fillStyle = 'rgba(8,10,30,0.6)'; roundRect(ctx, cx - w / 2, y - size * 1.05, w, size * 2.1, size); ctx.fill();
      fit(ctx, '👆 ' + touchText, cx, y + size * 0.36, w - size * 1.2, size, '#e8eaff', 'bold', 'center');
      ctx.restore(); return;
    }
    ctx.save();
    ctx.font = `bold ${Math.round(size)}px Segoe UI`;
    const r = size * 0.72, gap = size * 1.2;
    const parts = list.map(([k, l]) => {
      const keys = k.split('+');
      const iw = keys.reduce((s, kk) => s + (kk === 'START' ? r * 3.4 : kk === 'L/R' || kk === 'ESC' ? r * 2.6 : r * 2) + r * 0.3, 0);
      return { keys, l, w: iw + r * 0.3 + ctx.measureText(l).width };
    });
    let total = parts.reduce((s, p) => s + p.w, 0) + gap * (parts.length - 1);
    const scale = maxW && total > maxW ? maxW / total : 1;
    ctx.translate(cx, y); ctx.scale(scale, scale);
    let x = -total / 2;
    const bw = total + size * 1.6;
    ctx.fillStyle = 'rgba(8,10,30,0.6)'; roundRect(ctx, -bw / 2, -size * 1.05, bw, size * 2.1, size); ctx.fill();
    for (const p of parts) {
      for (const k of p.keys) { const w = k === 'START' ? r * 3.4 : k === 'L/R' || k === 'ESC' ? r * 2.6 : r * 2; btnIcon(ctx, k, x + w / 2, 0, r); x += w + r * 0.3; }
      x += r * 0.3;
      ctx.textAlign = 'left'; ctx.fillStyle = '#e8eaff'; ctx.fillText(p.l, x, size * 0.36);
      x += ctx.measureText(p.l).width + gap;
    }
    ctx.restore();
  }

  function padIcon(ctx, x, y, s, color) {
    ctx.save(); ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x - s * 0.32, y + s * 0.08, s * 0.28, s * 0.3, 0.3, 0, Math.PI * 2);
    ctx.ellipse(x + s * 0.32, y + s * 0.08, s * 0.28, s * 0.3, -0.3, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, x - s * 0.45, y - s * 0.22, s * 0.9, s * 0.4, s * 0.18); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - s * 0.42, y - s * 0.03, s * 0.18, s * 0.06); ctx.fillRect(x - s * 0.36, y - s * 0.09, s * 0.06, s * 0.18);
    for (const [dx, dy] of [[0.3, -0.08], [0.38, 0], [0.3, 0.08], [0.22, 0]]) { ctx.beginPath(); ctx.arc(x + s * dx, y + s * dy, s * 0.035, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  function keyboardIcon(ctx, x, y, s, color) {
    ctx.save(); ctx.fillStyle = color; roundRect(ctx, x - s * 0.5, y - s * 0.25, s, s * 0.5, s * 0.08); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) ctx.fillRect(x - s * 0.42 + c * s * 0.14, y - s * 0.18 + r * s * 0.13, s * 0.1, s * 0.09);
    ctx.restore();
  }

  function rays(ctx, x, y, r, color, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.4);
    ctx.fillStyle = color;
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, -r * 0.12); ctx.lineTo(r, r * 0.12); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }

  function title(ctx, text, cx, y, size, color = '#fff') {
    ctx.save();
    ctx.font = `900 ${Math.round(size)}px Segoe UI`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillText(text, cx + size * 0.04, y + size * 0.06);
    ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#140a2c'; ctx.strokeText(text, cx, y);
    const g = ctx.createLinearGradient(0, y - size * 0.8, 0, y);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, color);
    ctx.fillStyle = g; ctx.fillText(text, cx, y);
    ctx.restore();
  }

  // transição entre telas: faixas diagonais roxas com fio dourado que saem de cena, uma depois da outra
  function wipe(ctx, W, H, k) {
    const N = 7, bh = H / N + 2, skew = H * 0.35, e = 1 - k;
    ctx.save();
    for (let i = 0; i < N; i++) {
      const p = Math.max(0, Math.min(1, e * 1.7 - i * 0.09)), q = p * p * (3 - 2 * p);
      if (q >= 1) continue;
      const y = i * (H / N), x = -q * (W + skew * 2);
      ctx.fillStyle = i % 2 ? '#2a1466' : '#3b1d8f';
      ctx.beginPath(); ctx.moveTo(x - skew, y); ctx.lineTo(x + W + skew, y); ctx.lineTo(x + W + skew * 0.6, y + bh); ctx.lineTo(x - skew, y + bh); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.moveTo(x + W + skew, y); ctx.lineTo(x + W + skew + 6, y); ctx.lineTo(x + W + skew * 0.6 + 6, y + bh); ctx.lineTo(x + W + skew * 0.6, y + bh); ctx.closePath(); ctx.fill();
    }
    if (k > 0.55) { ctx.globalAlpha = Math.min(1, (k - 0.55) * 4); miniBomb(ctx, W / 2, H / 2, Math.min(W, H) * 0.06, performance.now() / 1000); }
    ctx.restore();
  }

  return { bg, miniBomb, star, logo, glass, button, fit, btnIcon, hints, padIcon, keyboardIcon, rays, title, wipe };
})();
