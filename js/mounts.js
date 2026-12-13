// ===== Bichinhos de montaria (desenho) e o ovo de onde eles nascem =====
// Estilo igual ao dos personagens: redondinhos, com sombreado, contorno escuro e olhos grandes brilhantes.
const MountArt = (() => {
  const OL = '#2a1830';
  let KO = false; // desenhando o bichinho desmaiado: olhos viram "x"
  const PAL = {
    pulo:    { body: '#ffc4e3', dark: '#e2679f', belly: '#fff6fb', inner: '#ff8fc0', iris: '#d23a7e' },               // coelhinha
    turbo:   { body: '#f3d6b4', dark: '#b07a4a', belly: '#fff1e0', inner: '#ffb3c8', iris: '#2a6fb0', shell: '#4aa8e0' }, // tatu
    chute:   { body: '#ffcf66', dark: '#c98a1c', belly: '#fff3c8', inner: '#ffb04a', iris: '#8a5a14' },               // canguru
    empurra: { body: '#a3e39e', dark: '#3c9a48', belly: '#e8ffe4', inner: '#ffb3c8', iris: '#2f7a3a' },               // elefantinho
    fileira: { body: '#c9a6ff', dark: '#7440cc', belly: '#f4ecff', inner: '#ff9ad2', iris: '#f0a818' },               // lagartixa
  };
  // clareia/escurece uma cor "#rrggbb" e devolve no mesmo formato (dá para encadear)
  const sh = (hex, amt) => { const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, v + amt)); return '#' + ((1 << 24) + (c(n >> 16) << 16) + (c((n >> 8) & 255) << 8) + c(n & 255)).toString(16).slice(1); };
  function ell(ctx, x, y, rx, ry, fill, lw, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = OL; ctx.stroke(); }
  }
  // bola com volume (luz em cima à esquerda, sombra embaixo)
  function blob(ctx, x, y, rx, ry, base, lw, rot) {
    const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry) * 1.15);
    g.addColorStop(0, sh(base, 42)); g.addColorStop(0.55, base); g.addColorStop(1, sh(base, -40));
    ell(ctx, x, y, rx, ry, g, lw, rot);
  }
  const lite = () => typeof artLite === 'function' && artLite();
  // brilho especular: mancha suave + pontinho forte (luz vindo de cima/esquerda)
  const shine = (ctx, x, y, rx, ry) => { ell(ctx, x, y, rx, ry, 'rgba(255,255,255,0.5)', 0, -0.5); ell(ctx, x - rx * 0.3, y + ry * 0.05, rx * 0.32, ry * 0.42, 'rgba(255,255,255,0.85)', 0, -0.5); };
  // luz de borda (contraluz) no lado de baixo/direita de uma forma oval
  function rim(ctx, x, y, rx, ry, rot, lw) {
    if (lite()) return;
    ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = Math.max(0.8, lw * 0.5); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(x, y, rx * 0.84, ry * 0.84, rot || 0, -0.05, Math.PI * 0.42); ctx.stroke(); ctx.lineCap = 'butt';
  }
  const blush = (ctx, x, y, r) => ell(ctx, x, y, r, r * 0.6, 'rgba(255,105,155,0.5)');
  function eye(ctx, x, y, r, look, iris, lash) {
    if (KO) { ctx.strokeStyle = OL; ctx.lineWidth = r * 0.32; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 0.6); ctx.lineTo(x + r * 0.6, y + r * 0.6); ctx.moveTo(x + r * 0.6, y - r * 0.6); ctx.lineTo(x - r * 0.6, y + r * 0.6); ctx.stroke(); return; }
    ell(ctx, x, y, r, r * 1.15, '#ffffff', r * 0.26);
    const ix = x + look * r * 0.25, iy = y + r * 0.1;
    const g = ctx.createRadialGradient(ix, iy + r * 0.25, 0, ix, iy, r * 0.75);
    g.addColorStop(0, sh(iris, 60)); g.addColorStop(1, sh(iris, -45));
    ell(ctx, ix, iy, r * 0.66, r * 0.8, g);
    ell(ctx, ix, iy + r * 0.05, r * 0.34, r * 0.42, '#1b1026');
    ell(ctx, ix - r * 0.22, iy - r * 0.28, r * 0.25, r * 0.25, '#ffffff');
    ell(ctx, ix + r * 0.22, iy + r * 0.3, r * 0.1, r * 0.1, '#ffffff');
    // pálpebra de cima mais marcada: olho bem definido mesmo pequeno
    ctx.strokeStyle = OL; ctx.lineWidth = r * 0.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.15, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); ctx.lineCap = 'butt';
    if (lash) { ctx.strokeStyle = OL; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + lash * r * 0.8, y - r * 0.6); ctx.lineTo(x + lash * r * 1.15, y - r * 0.95); ctx.stroke(); }
  }
  function mouthW(ctx, x, y, w, lw) { // boquinha em "w"
    ctx.strokeStyle = OL; ctx.lineWidth = lw * 0.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 0.5, y + w * 0.9, x, y); ctx.quadraticCurveTo(x + w * 0.5, y + w * 0.9, x + w, y); ctx.stroke();
  }
  function curve(ctx, w, color, lw, path) { // traço grosso com contorno (rabos, tromba)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = OL; ctx.lineWidth = w + lw * 2; ctx.beginPath(); path(); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); path(); ctx.stroke();
    ctx.lineCap = 'butt';
  }

  // ======== CABEÇAS ========
  // f: -1 olhando para a esquerda, 1 direita, 0 de frente; back: de costas
  const HEADS = {
    // Saltita, a coelhinha: orelhonas (uma dobradinha), topete, dentinhos e focinho que mexe
    pulo(ctx, hx, hy, hr, f, back, P, lw, t) {
      const ears = f ? [[-f * 0.15 - 0.05, false], [-f * 0.15 + 0.32, true]] : [[-0.42, false], [0.42, true]];
      for (const [e, fold] of ears) {
        const ex = hx + e * hr, wob = Math.sin(t * 6 + e * 3) * 0.07;
        ctx.save(); ctx.translate(ex, hy - hr * 0.65); ctx.rotate((f ? -f * 0.2 : e * 0.35) + wob);
        if (!fold) {
          blob(ctx, 0, -hr * 0.85, hr * 0.3, hr * 0.95, P.body, lw);
          if (!back) ell(ctx, 0, -hr * 0.78, hr * 0.15, hr * 0.7, P.inner);
        } else { // orelha dobrada na pontinha
          blob(ctx, 0, -hr * 0.5, hr * 0.3, hr * 0.6, P.body, lw);
          if (!back) ell(ctx, 0, -hr * 0.45, hr * 0.15, hr * 0.42, P.inner);
          ctx.translate(0, -hr * 1.0); ctx.rotate((e > 0 ? 1 : -1) * 1.1);
          blob(ctx, 0, -hr * 0.32, hr * 0.27, hr * 0.42, sh(P.body, -8), lw);
        }
        ctx.restore();
      }
      blob(ctx, hx, hy, hr, hr * 0.93, P.body, lw); rim(ctx, hx, hy, hr, hr * 0.93, 0, lw);
      // topete fofo
      for (const k of [-1, 0, 1]) ell(ctx, hx + f * hr * 0.1 + k * hr * 0.16, hy - hr * 0.86 + Math.abs(k) * hr * 0.06, hr * 0.14, hr * 0.13, P.body);
      if (back) return;
      shine(ctx, hx - hr * 0.42, hy - hr * 0.45, hr * 0.22, hr * 0.12);
      const mx = hx + f * hr * 0.55, my = hy + hr * 0.3, tw = Math.sin(t * 18) > 0.7 ? hr * 0.02 : 0;
      for (const k of f ? [0] : [-1, 1]) ell(ctx, mx + k * hr * 0.15, my + hr * 0.05, hr * 0.18, hr * 0.15, P.belly, lw * 0.6);
      ell(ctx, mx + f * hr * 0.12, my - hr * 0.1 - tw, hr * 0.12, hr * 0.08, '#ff4f93', lw * 0.6);
      if (!f) {
        ctx.fillStyle = '#fff'; ctx.strokeStyle = OL; ctx.lineWidth = lw * 0.6;
        for (const k of [-1, 1]) { ctx.beginPath(); ctx.rect(mx + (k < 0 ? -hr * 0.11 : 0), my + hr * 0.17, hr * 0.11, hr * 0.15); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = OL; for (const k of [-1, 1]) for (const j of [0, 1]) { ctx.beginPath(); ctx.arc(mx + k * hr * (0.22 + j * 0.08), my + hr * (0.02 + j * 0.08), hr * 0.025, 0, Math.PI * 2); ctx.fill(); }
      }
      if (f) eye(ctx, hx + f * hr * 0.12, hy - hr * 0.15, hr * 0.27, f, P.iris, f);
      else for (const e of [-1, 1]) eye(ctx, hx + e * hr * 0.42, hy - hr * 0.18, hr * 0.25, 0, P.iris, e);
      if (!f) for (const e of [-1, 1]) blush(ctx, hx + e * hr * 0.72, hy + hr * 0.24, hr * 0.15);
      else blush(ctx, hx - f * hr * 0.25, hy + hr * 0.22, hr * 0.15);
    },
    // Rolinho, o tatu: capacete de placas, focinho comprido e fino, orelhinhas redondas
    turbo(ctx, hx, hy, hr, f, back, P, lw, t) {
      for (const e of f ? [-f * 0.35] : [-0.62, 0.62]) { blob(ctx, hx + e * hr, hy - hr * 0.72, hr * 0.24, hr * 0.3, P.body, lw); if (!back) ell(ctx, hx + e * hr, hy - hr * 0.7, hr * 0.12, hr * 0.17, P.inner); }
      if (f && !back) { // focinho comprido de lado
        ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.3, hy - hr * 0.3); ctx.quadraticCurveTo(hx + f * hr * 1.6, hy - hr * 0.02, hx + f * hr * 1.9, hy + hr * 0.3);
        ctx.quadraticCurveTo(hx + f * hr * 1.4, hy + hr * 0.55, hx + f * hr * 0.3, hy + hr * 0.6); ctx.closePath();
        ctx.fillStyle = sh(P.body, 12); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = OL; ctx.stroke();
        ell(ctx, hx + f * hr * 1.86, hy + hr * 0.28, hr * 0.13, hr * 0.11, '#ff7aa8', lw * 0.7);
      }
      blob(ctx, hx, hy, hr * 0.92, hr * 0.9, P.body, lw); rim(ctx, hx, hy, hr * 0.92, hr * 0.9, 0, lw);
      // capacete de placas
      ctx.save(); ctx.beginPath(); ctx.ellipse(hx, hy, hr * 0.92, hr * 0.9, 0, 0, Math.PI * 2); ctx.clip();
      const cg = ctx.createLinearGradient(hx, hy - hr, hx, hy - hr * 0.1); cg.addColorStop(0, sh(P.shell, 35)); cg.addColorStop(1, sh(P.shell, -25));
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(hx, hy - hr * 0.72, hr * 1.05, hr * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sh(P.shell, -60); ctx.lineWidth = lw * 0.7;
      for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(hx + k * hr, hy - hr); ctx.lineTo(hx + k * hr * 0.8, hy - hr * 0.14); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(hx, hy - hr * 0.72, hr * 1.05, hr * 0.62, 0, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.restore();
      if (back) return;
      shine(ctx, hx - hr * 0.35, hy - hr * 0.55, hr * 0.2, hr * 0.1);
      if (f) { eye(ctx, hx + f * hr * 0.2, hy - hr * 0.08, hr * 0.24, f, P.iris); blush(ctx, hx - f * hr * 0.15, hy + hr * 0.3, hr * 0.14); return; }
      // focinho de frente: cone descendo até o narizinho rosa
      ctx.beginPath(); ctx.moveTo(hx - hr * 0.3, hy + hr * 0.05); ctx.quadraticCurveTo(hx - hr * 0.22, hy + hr * 0.75, hx - hr * 0.1, hy + hr * 0.95);
      ctx.lineTo(hx + hr * 0.1, hy + hr * 0.95); ctx.quadraticCurveTo(hx + hr * 0.22, hy + hr * 0.75, hx + hr * 0.3, hy + hr * 0.05); ctx.closePath();
      ctx.fillStyle = sh(P.body, 12); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = OL; ctx.stroke();
      ell(ctx, hx, hy + hr * 0.95, hr * 0.15, hr * 0.1, '#ff7aa8', lw * 0.7);
      ctx.strokeStyle = sh(P.body, -45); ctx.lineWidth = lw * 0.5; for (const k of [0.35, 0.55]) { ctx.beginPath(); ctx.moveTo(hx - hr * 0.22, hy + hr * k); ctx.lineTo(hx + hr * 0.22, hy + hr * k); ctx.stroke(); }
      for (const e of [-1, 1]) eye(ctx, hx + e * hr * 0.45, hy - hr * 0.08, hr * 0.22, 0, P.iris);
      for (const e of [-1, 1]) blush(ctx, hx + e * hr * 0.62, hy + hr * 0.3, hr * 0.13);
    },
    // Quiqui, a canguru: orelhas compridas, focinho alongado, cílios
    chute(ctx, hx, hy, hr, f, back, P, lw, t) {
      for (const e of f ? [-0.32, 0.22] : [-1, 1]) {
        const ex = hx + (f ? e * hr * 0.7 - f * hr * 0.2 : e * hr * 0.55), wob = Math.sin(t * 5 + e) * 0.05;
        ctx.save(); ctx.translate(ex, hy - hr * 0.62); ctx.rotate((f ? -f * 0.35 : e * 0.38) + wob);
        ctx.beginPath(); ctx.moveTo(-hr * 0.28, 0); ctx.quadraticCurveTo(-hr * 0.24, -hr * 0.95, 0, -hr * 1.12); ctx.quadraticCurveTo(hr * 0.24, -hr * 0.95, hr * 0.28, 0); ctx.closePath();
        ctx.fillStyle = P.body; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = OL; ctx.stroke();
        if (!back) { ctx.beginPath(); ctx.moveTo(-hr * 0.13, -hr * 0.1); ctx.quadraticCurveTo(0, -hr * 0.9, hr * 0.13, -hr * 0.1); ctx.fillStyle = P.inner; ctx.fill(); }
        ctx.restore();
      }
      if (f && !back) blob(ctx, hx + f * hr * 0.6, hy + hr * 0.2, hr * 0.55, hr * 0.38, P.body, lw); // focinho de lado
      blob(ctx, hx, hy, hr * 0.95, hr * 1.0, P.body, lw); rim(ctx, hx, hy, hr * 0.95, hr * 1.0, 0, lw);
      if (back) return;
      shine(ctx, hx - hr * 0.4, hy - hr * 0.5, hr * 0.2, hr * 0.11);
      if (f) {
        ell(ctx, hx + f * hr * 0.75, hy + hr * 0.25, hr * 0.38, hr * 0.28, P.belly);
        ell(ctx, hx + f * hr * 1.05, hy + hr * 0.08, hr * 0.12, hr * 0.09, '#3a2030');
        eye(ctx, hx + f * hr * 0.1, hy - hr * 0.2, hr * 0.27, f, P.iris, f);
        blush(ctx, hx - f * hr * 0.2, hy + hr * 0.25, hr * 0.15); return;
      }
      ell(ctx, hx, hy + hr * 0.42, hr * 0.48, hr * 0.4, P.belly, lw * 0.7);
      ctx.beginPath(); ctx.moveTo(hx - hr * 0.13, hy + hr * 0.2); ctx.lineTo(hx + hr * 0.13, hy + hr * 0.2); ctx.lineTo(hx, hy + hr * 0.34); ctx.closePath(); ctx.fillStyle = '#3a2030'; ctx.fill();
      mouthW(ctx, hx, hy + hr * 0.42, hr * 0.13, lw);
      for (const e of [-1, 1]) eye(ctx, hx + e * hr * 0.42, hy - hr * 0.22, hr * 0.26, 0, P.iris, e);
      for (const e of [-1, 1]) blush(ctx, hx + e * hr * 0.7, hy + hr * 0.22, hr * 0.15);
    },
    // Tromba, o elefantinho: orelhonas que abanam, tromba enrugada com a ponta enrolada, presinhas
    empurra(ctx, hx, hy, hr, f, back, P, lw, t) {
      const flap = Math.sin(t * 5) * 0.1;
      for (const e of f ? [-f] : [-1, 1]) {
        const ex = hx + e * hr * (f ? 0.3 : 0.95);
        blob(ctx, ex, hy - hr * 0.05, hr * (f ? 0.72 : 0.66) * (1 + flap), hr * 0.85, P.body, lw);
        if (!back) ell(ctx, ex + e * hr * 0.05, hy - hr * 0.02, hr * (f ? 0.48 : 0.42) * (1 + flap), hr * 0.6, P.inner);
      }
      blob(ctx, hx, hy, hr, hr * 0.95, P.body, lw); rim(ctx, hx, hy, hr, hr * 0.95, 0, lw);
      // topetinho
      ctx.strokeStyle = OL; ctx.lineWidth = lw * 0.8; ctx.lineCap = 'round';
      for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(hx + k * hr * 0.08, hy - hr * 0.92); ctx.quadraticCurveTo(hx + k * hr * 0.2, hy - hr * 1.2, hx + k * hr * 0.3 + hr * 0.05, hy - hr * 1.12); ctx.stroke(); }
      if (back) return;
      shine(ctx, hx - hr * 0.4, hy - hr * 0.5, hr * 0.22, hr * 0.11);
      const sw = Math.sin(t * 4) * hr * 0.22, tw = hr * 0.42;
      // presinhas
      for (const k of f ? [f] : [-1, 1]) {
        const tx0 = hx + (f ? f * hr * 0.55 : k * hr * 0.3), ty0 = hy + hr * 0.45;
        ctx.beginPath(); ctx.moveTo(tx0 - hr * 0.07, ty0); ctx.quadraticCurveTo(tx0 + (f ? f : k) * hr * 0.05, ty0 + hr * 0.3, tx0 + (f ? f : k) * hr * 0.15, ty0 + hr * 0.28); ctx.lineTo(tx0 + hr * 0.07, ty0); ctx.closePath();
        ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = lw * 0.6; ctx.strokeStyle = OL; ctx.stroke();
      }
      // tromba
      let ex, ey;
      const path = f
        ? () => { ctx.moveTo(hx + f * hr * 0.55, hy + hr * 0.2); ctx.quadraticCurveTo(hx + f * hr * 1.45, hy + hr * 0.35, (ex = hx + f * hr * 1.55 + sw * 0.3), (ey = hy - hr * 0.25)); }
        : () => { ctx.moveTo(hx, hy + hr * 0.25); ctx.quadraticCurveTo(hx + sw, hy + hr * 1.05, (ex = hx + hr * 0.42 + sw), (ey = hy + hr * 0.98)); };
      curve(ctx, tw, P.body, lw, path);
      ctx.strokeStyle = sh(P.body, -45); ctx.lineWidth = lw * 0.55;
      for (const k of [0.35, 0.55, 0.75]) {
        const px = f ? hx + f * hr * (0.55 + k * 0.95) : hx + sw * k * 0.8, py = f ? hy + hr * (0.25 - k * 0.15) : hy + hr * (0.25 + k * 0.75);
        ctx.beginPath(); if (f) { ctx.moveTo(px, py - tw * 0.4); ctx.lineTo(px + f * hr * 0.04, py + tw * 0.4); } else { ctx.moveTo(px - tw * 0.4, py); ctx.lineTo(px + tw * 0.4, py + hr * 0.03); } ctx.stroke();
      }
      ell(ctx, ex, ey, tw * 0.55, tw * 0.45, sh(P.body, 10), lw * 0.8);
      ell(ctx, ex - hr * 0.06, ey, hr * 0.05, hr * 0.06, '#3a2030'); ell(ctx, ex + hr * 0.07, ey, hr * 0.05, hr * 0.06, '#3a2030');
      if (f) eye(ctx, hx + f * hr * 0.15, hy - hr * 0.2, hr * 0.25, f, P.iris);
      else for (const e of [-1, 1]) eye(ctx, hx + e * hr * 0.4, hy - hr * 0.22, hr * 0.24, 0, P.iris);
      if (!f) for (const e of [-1, 1]) blush(ctx, hx + e * hr * 0.68, hy + hr * 0.22, hr * 0.15);
      else blush(ctx, hx - f * hr * 0.25, hy + hr * 0.2, hr * 0.15);
    },
    // Zigue, a lagartixa: cabeça larga, olhões dourados em cima, sorrisão e pintinhas
    fileira(ctx, hx, hy, hr, f, back, P, lw, t) {
      blob(ctx, hx + f * hr * 0.15, hy, hr * (f ? 1.15 : 1.12), hr * 0.78, P.body, lw);
      if (back) { for (const e of [-1, 1]) blob(ctx, hx + e * hr * 0.5, hy - hr * 0.5, hr * 0.32, hr * 0.32, P.body, lw); return; }
      ctx.save(); ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.15, hy, hr * (f ? 1.15 : 1.12), hr * 0.78, 0, 0, Math.PI * 2); ctx.clip();
      ell(ctx, hx + f * hr * 0.2, hy + hr * 0.55, hr * 0.85, hr * 0.38, P.belly);
      for (const [ox, oy] of [[-0.55, -0.2], [0.5, -0.25], [0, -0.45], [-0.85, 0.1], [0.85, 0.05]]) ell(ctx, hx + ox * hr, hy + oy * hr, hr * 0.08, hr * 0.07, P.dark);
      ctx.restore();
      rim(ctx, hx + f * hr * 0.15, hy, hr * (f ? 1.15 : 1.12), hr * 0.78, 0, lw);
      shine(ctx, hx - hr * 0.5, hy - hr * 0.35, hr * 0.22, hr * 0.1);
      const bl = Math.sin(t * 1.7) > 0.97; // pisca de vez em quando
      const eyes = f ? [[hx + f * hr * 0.38, f]] : [[hx - hr * 0.5, 0], [hx + hr * 0.5, 0]];
      for (const [exx, lk] of eyes) {
        blob(ctx, exx, hy - hr * 0.5, hr * 0.38, hr * 0.38, P.body, lw);
        if (bl) { ctx.strokeStyle = OL; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(exx, hy - hr * 0.5, hr * 0.2, 0.2, Math.PI - 0.2); ctx.stroke(); }
        else eye(ctx, exx, hy - hr * 0.52, hr * 0.3, lk, P.iris);
      }
      ctx.strokeStyle = OL; ctx.lineWidth = lw * 0.9; ctx.lineCap = 'round'; ctx.beginPath();
      if (f) ctx.arc(hx + f * hr * 0.65, hy + hr * 0.02, hr * 0.42, 0.25, Math.PI * 0.72);
      else ctx.arc(hx, hy + hr * 0.0, hr * 0.58, 0.28, Math.PI - 0.28);
      ctx.stroke();
      ctx.fillStyle = OL; for (const k of f ? [f] : [-1, 1]) { ctx.beginPath(); ctx.arc(hx + (f ? f * hr * 1.05 : k * hr * 0.14), hy - hr * 0.05, hr * 0.04, 0, Math.PI * 2); ctx.fill(); }
      if (!f) for (const e of [-1, 1]) blush(ctx, hx + e * hr * 0.75, hy + hr * 0.25, hr * 0.15);
      else blush(ctx, hx + f * hr * 0.4, hy + hr * 0.28, hr * 0.15);
    },
  };

  // ======== RABOS (do lado oposto da cabeça) ========
  function tail(ctx, kind, x, y, s, side, P, lw, t) {
    const r = s * 0.1, wag = Math.sin(t * 8) * 0.25, sd = side || 0;
    ctx.save(); ctx.translate(x, y); ctx.rotate(wag * (side || 1) * (kind === 'pulo' ? 0.3 : 1));
    switch (kind) {
      case 'pulo': // pompom de algodão
        for (const [ox, oy] of [[0, 0], [-0.45, -0.3], [0.45, -0.25], [-0.35, 0.35], [0.4, 0.35], [0, -0.5]]) ell(ctx, ox * r, oy * r, r * 0.6, r * 0.55, '#ffffff', lw * 0.8);
        ell(ctx, 0, 0, r * 0.7, r * 0.6, '#ffffff'); ell(ctx, -r * 0.2, -r * 0.2, r * 0.25, r * 0.15, '#fff7fb');
        break;
      case 'turbo': { // rabo com anéis de casco, afinando
        const tip = [sd ? -sd * r * 2.4 : 0, sd ? r * 0.5 : r * 2.2];
        curve(ctx, r * 0.75, P.shell, lw, () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(tip[0] * 0.5, tip[1] * 0.2 + r * 0.3, tip[0], tip[1]); });
        ctx.strokeStyle = sh(P.shell, -60); ctx.lineWidth = lw * 0.6;
        for (const k of [0.3, 0.55, 0.8]) { const px = tip[0] * k, py = tip[1] * k * k + r * 0.3 * k * (1 - k) * 2; ctx.beginPath(); ctx.arc(px, py, r * 0.38 * (1 - k * 0.4), 0, Math.PI * 2); ctx.stroke(); }
        break;
      }
      case 'chute': // rabão grosso de canguru com a ponta mais clara
        curve(ctx, r * 1.3, P.body, lw, () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(-sd * r * 2.5 || 0, r * 1.2, -sd * r * 3.4 || 0, sd ? r * 2.6 : r * 3); });
        ell(ctx, -sd * r * 3.3 || 0, sd ? r * 2.5 : r * 2.9, r * 0.55, r * 0.5, P.belly);
        break;
      case 'empurra': // rabinho fino com tufinho
        ctx.strokeStyle = OL; ctx.lineWidth = lw * 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-sd * r * 1.5 || 0, r, -sd * r * 1.2 || 0, r * 2); ctx.stroke();
        for (const k of [-1, 0, 1]) ell(ctx, (-sd * r * 1.2 || 0) + k * r * 0.18, r * 2.2, r * 0.2, r * 0.35, P.dark, lw * 0.6, k * 0.4);
        break;
      case 'fileira': // rabo enroladinho listrado
        curve(ctx, r * 0.9, P.body, lw, () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(-sd * r * 2.4 || 0, 0, -sd * r * 2.6 || 0, -r * 1.2); ctx.arc(-sd * r * 2.1 || 0, -r * 1.3, r * 0.5, 0, Math.PI * 1.6 * (side || 1), side < 0); });
        ctx.fillStyle = P.dark; for (const k of [0.3, 0.6, 0.85]) { ctx.beginPath(); ctx.arc(-sd * r * 2.5 * k || 0, -r * 0.4 * k * k, r * 0.16, 0, Math.PI * 2); ctx.fill(); }
        break;
    }
    ctx.restore();
  }

  // ======== PERNAS (o bichinho fica em pé, sobre duas patas) ========
  // hipY: altura do quadril; gy: chão; step: -1..1 enquanto anda
  function legs(ctx, kind, x, hipY, gy, s, side, P, lw, step) {
    const big = kind === 'chute' ? 1.45 : kind === 'pulo' ? 1.25 : kind === 'empurra' ? 1.1 : 1;
    const thick = kind === 'empurra' ? 0.075 : kind === 'fileira' ? 0.045 : kind === 'turbo' ? 0.05 : 0.055;
    for (const [k, i] of [[-1, 0], [1, 1]]) {
      const ph = i ? step : -step;
      const hx = side ? x + side * k * s * 0.05 : x + k * s * 0.11;
      const fx = side ? hx + side * ph * s * 0.07 : hx + k * s * 0.02;
      const fy = gy - Math.max(0, ph) * s * 0.06;
      const col = side && k < 0 ? sh(P.body, -22) : P.body; // a perna de trás fica mais escura
      const legC = kind === 'turbo' ? sh(P.dark, side && k < 0 ? -20 : 0) : col;
      ctx.lineCap = 'round';
      ctx.strokeStyle = OL; ctx.lineWidth = s * thick * 2 + lw * 2;
      ctx.beginPath(); ctx.moveTo(hx, hipY); ctx.lineTo(fx, fy - s * 0.03); ctx.stroke();
      ctx.strokeStyle = legC; ctx.lineWidth = s * thick * 2;
      ctx.beginPath(); ctx.moveTo(hx, hipY); ctx.lineTo(fx, fy - s * 0.03); ctx.stroke();
      ctx.lineCap = 'butt';
      // coxa redondinha
      blob(ctx, hx, hipY - s * 0.01, s * (thick + 0.04), s * (thick + 0.05), col, lw);
      // pé
      const fw = s * 0.068 * big, fh = s * 0.04, fox = side ? side * fw * 0.4 : 0;
      if (kind === 'pulo' || kind === 'chute') { // pezões compridos de pular
        blob(ctx, fx + fox, fy, side ? fw * 1.15 : fw * 0.8, fh, col, lw);
        for (const j of [-1, 0, 1]) ell(ctx, fx + fox + (side ? side * fw * 0.75 : j * fw * 0.35), fy + fh * (side ? 0.1 + j * 0.3 : 0.4), s * 0.011, s * 0.009, P.inner);
      } else if (kind === 'empurra') { // patona redonda com unhinhas
        blob(ctx, fx + fox * 0.5, fy - s * 0.005, fw * 0.85, fh * 1.25, col, lw);
        for (const j of [-1, 0, 1]) ell(ctx, fx + fox * 0.5 + (side ? side * fw * 0.6 : j * fw * 0.36), fy + fh * 0.65 + (side ? j * fh * 0.3 : 0), s * 0.013, s * 0.01, '#fffaf0', lw * 0.4);
      } else if (kind === 'fileira') { // dedinhos grudentos
        ell(ctx, fx + fox * 0.5, fy, fw * 0.7, fh * 0.9, col, lw);
        for (const j of [-1, 0, 1]) ell(ctx, fx + fox * 0.5 + (side ? side * fw * 0.6 : j * fw * 0.5), fy + fh * 0.6 + (side ? j * fh * 0.35 : -Math.abs(j) * fh * 0.25), s * 0.016, s * 0.016, sh(P.body, 25), lw * 0.5);
      } else { // tatu: pezinho escuro com garrinhas
        blob(ctx, fx + fox, fy, side ? fw * 1.05 : fw * 0.8, fh, P.dark, lw);
        ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = lw * 0.6; ctx.lineCap = 'round';
        for (const j of [-1, 0, 1]) { const cx = fx + fox + (side ? side * fw * 0.9 : j * fw * 0.4), cy = fy + (side ? j * fh * 0.35 : fh * 0.7); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + (side ? side * s * 0.018 : 0), cy + (side ? 0 : s * 0.016)); ctx.stroke(); }
        ctx.lineCap = 'butt';
      }
    }
  }
  // bracinhos curtinhos na frente do corpo
  function arms(ctx, x, cy, rx, ry, s, side, P, lw, t) {
    const sw = Math.sin(t * 6) * s * 0.008;
    const list = side ? [[x + side * rx * 0.72, cy + ry * 0.25]] : [[x - rx * 0.92, cy + ry * 0.12], [x + rx * 0.92, cy + ry * 0.12]];
    for (const [ax, ay] of list) blob(ctx, ax, ay + sw, s * 0.042, s * 0.06, P.body, lw, side ? side * 0.5 : (ax < x ? 0.35 : -0.35));
  }

  // ======== CORPO (em pé, oval, com sela na cor do jogador) ========
  function body(ctx, kind, x, cy, s, side, back, P, lw, t, color) {
    const rx = s * (side ? 0.22 : 0.2), ry = s * (side ? 0.19 : 0.2), rot = side ? -side * 0.25 : 0;
    blob(ctx, x, cy, rx, ry, P.body, lw, rot);
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, rot, 0, Math.PI * 2); ctx.clip();
    if (!back) ell(ctx, x + side * rx * 0.45, cy + ry * 0.3, rx * (side ? 0.5 : 0.68), ry * 0.62, P.belly);
    if (kind === 'turbo') { // casco de tatu nas costas
      const g = ctx.createLinearGradient(x, cy - ry, x, cy + ry * 0.4); g.addColorStop(0, sh(P.shell, 40)); g.addColorStop(1, sh(P.shell, -30));
      const shx = x - side * rx * 0.25, shy = cy - ry * (back ? 0.05 : 0.35);
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(shx, shy, rx * (side ? 0.95 : 1.05), ry * (back ? 1.0 : 0.72), rot, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sh(P.shell, -70); ctx.lineWidth = lw * 0.8;
      for (const o of [-0.5, -0.17, 0.17, 0.5]) { ctx.beginPath(); ctx.moveTo(shx + o * rx, shy - ry); ctx.quadraticCurveTo(shx + o * rx * 1.15, shy, shx + o * rx, shy + ry * 0.8); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; for (const o of [-0.34, 0, 0.34]) { ctx.beginPath(); ctx.ellipse(shx + o * rx, shy - ry * 0.35, rx * 0.1, ry * 0.08, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    if (kind === 'pulo') { ctx.fillStyle = P.belly; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(x + side * rx * 0.3 + i * rx * 0.28, cy + ry * 0.05, rx * 0.16, 0, Math.PI * 2); ctx.fill(); } }
    if (kind === 'empurra') { ctx.strokeStyle = sh(P.body, -40); ctx.lineWidth = lw * 0.55; for (const k of side ? [-side] : [-1, 1]) for (const j of [0, 1]) { ctx.beginPath(); ctx.arc(x + k * rx * (0.7 + j * 0.14), cy + ry * 0.05, rx * 0.22, k > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, k > 0 ? Math.PI * 1.4 : Math.PI * 0.4); ctx.stroke(); } }
    if (kind === 'fileira') { for (const [ox, oy] of [[-0.55, -0.4], [0.5, -0.45], [0, -0.7], [0.75, 0.05], [-0.75, 0.1], [-0.25, -0.1], [0.3, -0.05]]) ell(ctx, x + ox * rx, cy + oy * ry, rx * 0.12, ry * 0.1, P.dark); }
    ctx.restore();
    rim(ctx, x, cy, rx, ry, rot, lw);
    if (kind === 'chute' && side) { // bolsinha com o filhote espiando
      const px = x + side * rx * 0.55, py = cy + ry * 0.45;
      ell(ctx, px, py, s * 0.08, s * 0.06, P.belly, lw * 0.7);
      const jb = Math.sin(t * 3) * s * 0.006, jx = px + side * s * 0.01, jy = py - s * 0.05 + jb;
      for (const e of [-1, 1]) ell(ctx, jx + e * s * 0.02, jy - s * 0.035, s * 0.011, s * 0.025, P.body, lw * 0.5, e * 0.3);
      blob(ctx, jx, jy, s * 0.032, s * 0.028, P.body, lw * 0.6);
      ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(jx + side * s * 0.012, jy - s * 0.004, s * 0.005, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(px - s * 0.075, py - s * 0.02); ctx.quadraticCurveTo(px, py + s * 0.005, px + s * 0.075, py - s * 0.02); ctx.stroke();
    }
    // selinha na cor do jogador, com costura e estribo
    const base = color && color.length === 7 ? color : '#ff5a5a', syy = cy - ry * 0.72;
    ctx.strokeStyle = OL; ctx.lineWidth = lw;
    for (const k of side ? [0] : [-1, 1]) { ctx.fillStyle = sh(base, -40); ctx.beginPath(); ctx.rect(x + k * rx * 0.75 - s * 0.016, syy + s * 0.02, s * 0.032, s * 0.12); ctx.fill(); ctx.stroke(); }
    const sg = ctx.createLinearGradient(x, syy - s * 0.07, x, syy + s * 0.06); sg.addColorStop(0, sh(base, 45)); sg.addColorStop(1, sh(base, -35));
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(x - side * s * 0.02, syy, s * 0.17, s * 0.075, rot * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([s * 0.018, s * 0.016]); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = lw * 0.5;
    ctx.beginPath(); ctx.ellipse(x - side * s * 0.02, syy, s * 0.135, s * 0.052, rot * 0.6, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(x - s * 0.06, syy - s * 0.03, s * 0.055, s * 0.018, -0.1, 0, Math.PI * 2); ctx.fill();
    return { rx, ry };
  }

  // layer 'back' = desenhado antes do personagem; 'front' = depois (a cabeça quando ele olha para baixo/lados)
  // extra: { color, alpha, rolling, dx, dy, scale (aparecendo do ovo), ko (0..1 caindo desmaiado) }
  function draw(ctx, kind, x, y, s, dir, t, moving, layer, extra) {
    const P = PAL[kind]; if (!P) return;
    s *= 1.12;
    extra = extra || {};
    const lw = Math.max(1, s * 0.028);
    const side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0, back = dir === 'up';
    const step = moving ? Math.sin(t * 14) : 0;
    const bob = moving ? Math.abs(Math.sin(t * 14)) * s * 0.035 : Math.sin(t * 3) * s * 0.01;
    const gy = y + s * 0.24, cy = y - s * 0.03 - bob, hipY = cy + s * 0.13, hr = s * 0.17;
    ctx.save(); ctx.lineJoin = 'round';
    if (extra.alpha !== undefined) ctx.globalAlpha = extra.alpha;
    if (extra.scale !== undefined && extra.scale !== 1) { ctx.translate(x, gy); ctx.scale(extra.scale, extra.scale); ctx.translate(-x, -gy); }
    if (extra.ko) { ctx.translate(x, gy); ctx.rotate(extra.ko * (side || 1) * 1.45); ctx.translate(-x, -gy); KO = true; }
    if (extra.rolling) { // Rolinho virou uma bola de casco rolando
      const by = y + s * 0.1 - bob;
      if (layer === 'back') {
        const g = ctx.createRadialGradient(x - s * 0.1, by - s * 0.12, s * 0.03, x, by, s * 0.36);
        g.addColorStop(0, sh(P.shell, 45)); g.addColorStop(1, sh(P.shell, -45));
        ell(ctx, x, by, s * 0.32, s * 0.3, g, lw);
        ctx.save(); ctx.beginPath(); ctx.ellipse(x, by, s * 0.32, s * 0.3, 0, 0, Math.PI * 2); ctx.clip();
        ctx.strokeStyle = sh(P.shell, -70); ctx.lineWidth = s * 0.03;
        const ph = (t * 9) % 1;
        for (let i = -2; i <= 2; i++) { const o = (i + ph) * s * 0.16; ctx.beginPath(); if (extra.dx) { ctx.moveTo(x + o * extra.dx, by - s * 0.4); ctx.lineTo(x + o * extra.dx, by + s * 0.4); } else { ctx.moveTo(x - s * 0.4, by + o * extra.dy); ctx.lineTo(x + s * 0.4, by + o * extra.dy); } ctx.stroke(); }
        ctx.restore();
        shine(ctx, x - s * 0.1, by - s * 0.13, s * 0.09, s * 0.05);
      }
      ctx.restore(); return;
    }
    if (layer === 'back') {
      ell(ctx, x, gy + s * 0.025, s * 0.25, s * 0.065, "rgba(0,0,0,0.13)"); // sombra em duas camadas (borda suave + miolo)
      ell(ctx, x, gy + s * 0.025, s * 0.17, s * 0.042, "rgba(0,0,0,0.2)");
      if (side) {
        tail(ctx, kind, x - side * s * 0.19, cy + s * 0.08, s, side, P, lw, t);
        legs(ctx, kind, x, hipY, gy, s, side, P, lw, step);
        const b = body(ctx, kind, x, cy, s, side, back, P, lw, t, extra.color);
        arms(ctx, x, cy, b.rx, b.ry, s, side, P, lw, t);
      } else if (back) {
        legs(ctx, kind, x, hipY, gy, s, 0, P, lw, step);
        HEADS[kind](ctx, x, cy - s * 0.24, hr, 0, true, P, lw, t);
        const b = body(ctx, kind, x, cy, s, 0, true, P, lw, t, extra.color);
        arms(ctx, x, cy, b.rx, b.ry, s, 0, P, lw, t);
        tail(ctx, kind, x, cy + s * 0.13, s, 0, P, lw, t);
      } else {
        tail(ctx, kind, x + s * 0.06, cy - s * 0.1, s, 0, P, lw, t);
        legs(ctx, kind, x, hipY, gy, s, 0, P, lw, step);
        const b = body(ctx, kind, x, cy, s, 0, false, P, lw, t, extra.color);
        arms(ctx, x, cy, b.rx, b.ry, s, 0, P, lw, t);
      }
    } else if (!back) {
      if (side) HEADS[kind](ctx, x + side * s * 0.22, cy - s * 0.19, hr, side, false, P, lw, t);
      else HEADS[kind](ctx, x, cy + s * 0.01, hr, 0, false, P, lw, t);
    }
    if (extra.ko && layer !== 'back' && extra.ko >= 1) { // estrelinhas de tontura
      ctx.fillStyle = '#fff27a';
      for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.1, px = x + (side || 1) * s * 0.35 + Math.cos(a) * s * 0.16, py = gy - s * 0.18 + Math.sin(a) * s * 0.05; ctx.beginPath(); for (let j = 0; j < 10; j++) { const aa = -Math.PI / 2 + j * Math.PI / 5, rr = j % 2 ? s * 0.016 : s * 0.04; ctx.lineTo(px + Math.cos(aa) * rr, py + Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); }
    }
    KO = false;
    ctx.restore();
  }

  // ======== O OVO (item) ========
  // formato de ovo de verdade (mais alto que largo, ponta de cima mais fina), com as cores e as
  // pintas do bichinho que vai nascer, faixa em zigue-zague, rachadinha quando treme e brilhinhos
  function egg(ctx, x, y, s, t, kind) {
    const K = Object.keys(PAL);
    if (!PAL[kind]) kind = K[Math.floor(t / 1.3) % K.length]; // sem bichinho definido (menus): vai trocando
    const P = PAL[kind], acc = P.shell || P.dark;
    const w = s * 0.24, h = s * 0.58; // mais alto que largo
    const shake = Math.sin(t * 11 + x * 0.01) > 0.85;
    const rock = Math.sin(t * 3 + x * 0.01) * 0.1 + (shake ? Math.sin(t * 70) * 0.09 : 0);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + h * 0.5, w * 0.85, h * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    const pulse = 0.35 + Math.sin(t * 4) * 0.12, glowC = sh(P.body, 30);
    const aura = ctx.createRadialGradient(x, y, w * 0.3, x, y, w * 2.1);
    aura.addColorStop(0, glowC + Math.round(pulse * 255).toString(16).padStart(2, '0')); aura.addColorStop(1, glowC + '00');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(x, y, w * 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.translate(x, y + h * 0.48); ctx.rotate(rock); ctx.translate(0, -h * 0.48);
    const path = () => {
      ctx.beginPath(); ctx.moveTo(0, -h * 0.52);
      ctx.bezierCurveTo(w * 0.6, -h * 0.52, w, -h * 0.02, w, h * 0.16);
      ctx.bezierCurveTo(w, h * 0.4, w * 0.56, h * 0.5, 0, h * 0.5);
      ctx.bezierCurveTo(-w * 0.56, h * 0.5, -w, h * 0.4, -w, h * 0.16);
      ctx.bezierCurveTo(-w, -h * 0.02, -w * 0.6, -h * 0.52, 0, -h * 0.52); ctx.closePath();
    };
    const g = ctx.createRadialGradient(-w * 0.35, -h * 0.25, w * 0.06, 0, h * 0.05, h * 0.75);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, sh(P.belly, -4)); g.addColorStop(1, sh(P.body, -10));
    path(); ctx.fillStyle = g; ctx.fill();
    ctx.save(); path(); ctx.clip();
    // faixa em zigue-zague na cor do bichinho
    const zy = h * 0.05, zh = h * 0.11, n = 6;
    ctx.beginPath(); ctx.moveTo(-w * 1.1, zy);
    for (let i = 0; i <= n; i++) ctx.lineTo(-w * 1.1 + (i / n) * w * 2.2, zy + (i % 2 ? -zh : zh) * 0.5);
    for (let i = n; i >= 0; i--) ctx.lineTo(-w * 1.1 + (i / n) * w * 2.2, zy + zh + (i % 2 ? -zh : zh) * 0.5);
    ctx.closePath();
    const zg = ctx.createLinearGradient(0, zy - zh, 0, zy + zh * 1.5); zg.addColorStop(0, sh(acc, 35)); zg.addColorStop(1, sh(acc, -20));
    ctx.fillStyle = zg; ctx.fill(); ctx.strokeStyle = 'rgba(42,24,48,0.35)'; ctx.lineWidth = Math.max(1, s * 0.01); ctx.stroke();
    // pintas com volume
    [[-0.45, -0.25, 0.2, acc], [0.4, -0.3, 0.16, P.inner], [0.02, -0.58, 0.13, acc], [-0.5, 0.42, 0.15, P.inner], [0.48, 0.36, 0.18, acc], [0.0, 0.47, 0.11, P.dark]].forEach(([ox, oy, r, c]) => {
      ell(ctx, ox * w, oy * h, r * w, r * w * 0.9, sh(c, -30));
      ell(ctx, ox * w - r * w * 0.1, oy * h - r * w * 0.1, r * w * 0.82, r * w * 0.74, c);
      ell(ctx, ox * w - r * w * 0.35, oy * h - r * w * 0.3, r * w * 0.28, r * w * 0.18, 'rgba(255,255,255,0.6)');
    });
    ctx.restore();
    path(); ctx.lineWidth = Math.max(1, s * 0.032); ctx.strokeStyle = OL; ctx.stroke();
    if (shake) { // rachadinha
      ctx.strokeStyle = OL; ctx.lineWidth = Math.max(1, s * 0.018); ctx.lineJoin = 'miter';
      ctx.beginPath(); ctx.moveTo(-w * 0.18, -h * 0.46); ctx.lineTo(-w * 0.02, -h * 0.36); ctx.lineTo(-w * 0.16, -h * 0.26); ctx.lineTo(w * 0.06, -h * 0.16); ctx.stroke();
    }
    ell(ctx, -w * 0.42, -h * 0.22, w * 0.16, h * 0.1, 'rgba(255,255,255,0.85)', 0, -0.45);
    ell(ctx, -w * 0.6, -h * 0.02, w * 0.06, w * 0.06, 'rgba(255,255,255,0.7)');
    ctx.restore();
    // brilhinhos de 4 pontas girando em volta
    ctx.save(); ctx.fillStyle = '#fffbe0';
    for (let i = 0; i < 3; i++) {
      const a = t * 1.6 + i * 2.1, rr = w * 1.6, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.7 - h * 0.05;
      const sz = s * 0.05 * (0.6 + 0.4 * Math.abs(Math.sin(t * 5 + i)));
      ctx.beginPath(); ctx.moveTo(px, py - sz); ctx.quadraticCurveTo(px, py, px + sz, py); ctx.quadraticCurveTo(px, py, px, py + sz); ctx.quadraticCurveTo(px, py, px - sz, py); ctx.quadraticCurveTo(px, py, px, py - sz); ctx.fill();
    }
    ctx.restore();
  }

  return { draw, egg, PAL };
})();
