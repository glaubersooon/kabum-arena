// ===== Telas: pausa, campeão, teste de controles, como jogar =====

// --------- PAUSA ---------
const PAUSE_ITEMS = ['CONTINUAR', 'REINICIAR PARTIDA', 'VOLTAR ÀS REGRAS', 'SOM', 'VOLTAR PARA O INÍCIO'];
const PAUSE_SOM = 3;
function pauseResume() { goto('game'); App.fade = 0; Audio2.music(true, !!(App.game && App.game.hurry)); }
// recomeça a partida do zero (placar zerado), com os mesmos jogadores, NPCs e regras
function pauseRestart() {
  const M = App.match; if (!M) return pauseResume();
  M.wins = App.slots.map(() => 0); M.round = 0;
  nextRound();
}
function pauseUpdate() {
  const N = PAUSE_ITEMS.length;
  for (const d of Input.list()) {
    const n = Input.nav(d.id);
    if (n.up) { App.pauseSel = (App.pauseSel + N - 1) % N; Audio2.sfx.move(); }
    if (n.down) { App.pauseSel = (App.pauseSel + 1) % N; Audio2.sfx.move(); }
    if (Input.pressed(d.id, 'start') || Input.pressed(d.id, 'back')) { pauseResume(); return; }
    if (Input.pressed(d.id, 'confirm')) {
      Audio2.sfx.select();
      const k = App.pauseSel;
      if (k === 0) pauseResume();
      else if (k === 1) pauseRestart();
      else if (k === 2) { Audio2.music(false); App.rules.sel = 0; goto('rules'); }
      else if (k === PAUSE_SOM) openSom('pause');
      else { Audio2.music(false); App.sel = 0; goto('title'); } // tela inicial
      return;
    }
  }
}
function pauseDraw(ctx, W, H) {
  Render.draw(ctx, App.game, W, H);
  ctx.fillStyle = 'rgba(6,4,20,0.65)'; ctx.fillRect(0, 0, W, H);
  const s = Math.min(W, H), big = touchOn(), pw = Math.min(W * 0.8, s * (big ? 0.95 : 0.6)), ph = Math.min(H * 0.86, s * (big ? 0.95 : 0.6)), px = W / 2 - pw / 2, py = H / 2 - ph / 2 - (big ? s * 0.03 : 0);
  // o painel abre com um "pop"
  const kp = Math.max(0, Math.min(1, (App.t - (App.sceneT || -9)) / 0.25)), pop = kp < 1 ? 0.8 + 0.2 * (1 - Math.pow(1 - kp, 3)) + Math.sin(kp * Math.PI) * 0.04 : 1;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(pop, pop); ctx.translate(-W / 2, -H / 2);
  UI.glass(ctx, px, py, pw, ph, 24, '#ffd23a', true);
  UI.title(ctx, 'PAUSA', W / 2, py + ph * 0.16, s * 0.075, '#ffd23a');
  const step = ph * 0.142, bh = ph * 0.108, y0 = py + ph * 0.25;
  PAUSE_ITEMS.forEach((it, i) => {
    UI.button(ctx, px + pw * 0.12, y0 + i * step, pw * 0.76, bh, it, App.pauseSel === i, App.t);
    Toque.zone(px + pw * 0.08, y0 + i * step - (step - bh) / 2, pw * 0.84, step, () => { App.pauseSel = i; Toque.press('confirm'); });
  });
  ctx.restore();
  UI.hints(ctx, [['A', 'escolher'], ['START', 'voltar ao jogo']], W / 2, py + ph + s * 0.05, s * 0.022, W * 0.9, 'Toque numa opção');
}

// --------- SOM (volumes; abre pelo título e pela pausa) ---------
const SOM_ROWS = [
  ['all', 'TODOS OS SONS', 'liga ou desliga todo o som do jogo', '#ffd23a'],
  ['music', 'MÚSICA DE FUNDO', 'a trilha das telas e da partida', '#7ad7ff'],
  ['voice', 'VOZES', 'os personagens e os bichinhos', '#ff9ad5'],
  ['fx', 'EFEITOS', 'itens, chute, avisos e menus', '#9dff8a'],
  ['boom', 'BOMBAS', 'bomba no chão e explosões', '#ffb347'],
];
let somSel = 0;
function openSom(from) { goto('som'); App.somFrom = from; somSel = 0; }
// toca uma amostra para ouvir o volume escolhido (a música já está tocando)
function somPreview(k) {
  if (k === 'voice') Audio2.voice(CHARACTERS[(Math.random() * CHARACTERS.length) | 0], 'yay', true);
  else if (k === 'fx') Audio2.sfx.powerup();
  else if (k === 'boom') Audio2.sfx.boom();
}
function somToggle() { Audio2.setMute(!Audio2.muted); if (!Audio2.muted) Audio2.sfx.select(); }
function somSet(k, v) { if (v < 0 || v > 10 || v === Audio2.vol(k)) return; Audio2.setVol(k, v); somPreview(k); }
function somClose() {
  Audio2.sfx.back();
  if (App.somFrom === 'pause' && App.game) { Audio2.music(false); goto('pause'); App.pauseSel = PAUSE_SOM; }
  else { goto('title'); App.sel = TITLE_ITEMS.indexOf('SOM'); }
}
function somUpdate() {
  const N = SOM_ROWS.length + 1;
  for (const d of Input.list()) {
    const n = Input.nav(d.id);
    if (n.up) { somSel = (somSel + N - 1) % N; Audio2.sfx.move(); }
    if (n.down) { somSel = (somSel + 1) % N; Audio2.sfx.move(); }
    const dir = n.left ? -1 : n.right ? 1 : 0;
    if (dir && somSel < SOM_ROWS.length) { const k = SOM_ROWS[somSel][0]; if (k === 'all') { if (Audio2.muted !== (dir < 0)) somToggle(); } else somSet(k, Audio2.vol(k) + dir); }
    if (Input.pressed(d.id, 'back') || Input.pressed(d.id, 'start') || (Input.pressed(d.id, 'confirm') && somSel === N - 1)) { somClose(); return; }
    if (Input.pressed(d.id, 'confirm')) { if (somSel === 0) somToggle(); else somPreview(SOM_ROWS[somSel][0]); }
  }
}
function somDraw(ctx, W, H) {
  const s = Math.min(W, H), t = App.t, big = touchOn();
  if (App.somFrom === 'pause' && App.game) { Render.draw(ctx, App.game, W, H); ctx.fillStyle = 'rgba(6,4,20,0.8)'; ctx.fillRect(0, 0, W, H); }
  else UI.bg(ctx, W, H, t);
  UI.title(ctx, 'SOM', W / 2, H * 0.11, Math.min(s * 0.08, W * 0.07), '#ffd23a');
  const pw = Math.min(W * 0.94, s * (big ? 1.9 : 1.05)), px = (W - pw) / 2, top = H * 0.18;
  const rowH = Math.min(s * (big ? 0.16 : 0.12), (H * 0.8 - top) / (SOM_ROWS.length + 1.1));
  SOM_ROWS.forEach(([k, name, desc, color], i) => {
    const y = top + i * rowH, h = rowH * 0.86, on = somSel === i, all = k === 'all', v = all ? 0 : Audio2.vol(k);
    ctx.fillStyle = on ? 'rgba(255,210,58,0.2)' : (i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.11)');
    roundRect(ctx, px, y, pw, h, h * 0.3); ctx.fill();
    if (on) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2.5; roundRect(ctx, px, y, pw, h, h * 0.3); ctx.stroke(); }
    if (all) {
      // chave liga/desliga de todo o som
      const off = Audio2.muted;
      UI.fit(ctx, name, px + h * 0.3, y + h * 0.47, pw * 0.4, h * 0.32, '#fff', '900', 'left');
      UI.fit(ctx, desc, px + h * 0.3, y + h * 0.78, pw * 0.4, h * 0.19, '#aab0d8', 'normal', 'left');
      const sw = Math.min(pw * 0.42, h * 4.2), sx = px + pw - h * 0.15 - sw, sy = y + h * 0.14, shh = h * 0.72;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, sx, sy, sw, shh, shh / 2); ctx.fill();
      ctx.fillStyle = off ? '#d9435a' : '#2fbf4a'; roundRect(ctx, off ? sx : sx + sw / 2, sy, sw / 2, shh, shh / 2); ctx.fill();
      UI.fit(ctx, 'DESLIGADO', sx + sw / 4, sy + shh * 0.64, sw / 2 - 8, shh * 0.4, off ? '#fff' : '#8a8fb8', '900', 'center');
      UI.fit(ctx, 'LIGADO', sx + sw * 0.75, sy + shh * 0.64, sw / 2 - 8, shh * 0.4, off ? '#8a8fb8' : '#fff', '900', 'center');
      Toque.zone(px, y, pw, h, () => { somSel = i; somToggle(); });
      if (off) ctx.globalAlpha = 0.4; // com tudo desligado, os volumes ficam apagadinhos
      return;
    }
    Toque.zone(px, y, pw * 0.4, h, () => { somSel = i; somPreview(k); });
    UI.fit(ctx, name, px + h * 0.3, y + h * 0.47, pw * 0.36, h * 0.3, v ? '#fff' : '#8a8fb8', 'bold', 'left');
    UI.fit(ctx, desc, px + h * 0.3, y + h * 0.78, pw * 0.36, h * 0.19, '#aab0d8', 'normal', 'left');
    UI.fit(ctx, v ? v * 10 + '%' : 'MUDO', px + pw * 0.455, y + h * 0.6, pw * 0.08, h * 0.28, v ? color : '#ff7a7a', 'bold', 'center');
    // ◀ barrinhas ▶
    const aw = h * 0.7, ax0 = px + pw * 0.505, ax1 = px + pw - h * 0.15 - aw, bx0 = ax0 + aw + h * 0.12, bx1 = ax1 - h * 0.12, seg = (bx1 - bx0) / 10;
    for (const [ax, lbl, dir] of [[ax0, '◀', -1], [ax1, '▶', 1]]) {
      ctx.fillStyle = on ? '#ffd23a' : 'rgba(120,130,220,0.45)'; roundRect(ctx, ax, y + h * 0.15, aw, h * 0.7, h * 0.22); ctx.fill();
      UI.fit(ctx, lbl, ax + aw / 2, y + h * 0.64, aw, h * 0.4, on ? '#3a1600' : '#fff', '900', 'center');
      Toque.zone(ax - 4, y, aw + 8, h, () => { somSel = i; somSet(k, v + dir); });
    }
    for (let j = 0; j < 10; j++) {
      const sh = h * (0.18 + 0.5 * (j + 1) / 10), sx = bx0 + j * seg + seg * 0.12;
      ctx.fillStyle = j < v ? color : 'rgba(255,255,255,0.13)';
      roundRect(ctx, sx, y + h * 0.82 - sh, seg * 0.76, sh, Math.min(seg * 0.2, 5)); ctx.fill();
      Toque.zone(bx0 + j * seg, y, seg, h, () => { somSel = i; somSet(k, j + 1); });
    }
  });
  ctx.globalAlpha = 1;
  const yO = top + SOM_ROWS.length * rowH + rowH * 0.1, okW = Math.min(pw * 0.4, s * 0.4), hO = rowH * 0.8;
  UI.button(ctx, W / 2 - okW / 2, yO, okW, hO, 'OK', somSel === SOM_ROWS.length, t, { c1: '#9dff8a', c2: '#2fbf4a', glow: '#5fe07a' });
  Toque.zone(W / 2 - okW / 2 - 8, yO - 4, okW + 16, hO + 8, () => { somSel = SOM_ROWS.length; Toque.press('start'); });
  UI.hints(ctx, [['DPAD', '▲▼ escolher  ◀▶ volume'], ['A', 'ouvir'], ['B', 'voltar']], W / 2, H * 0.96, s * 0.022, W * 0.92, 'Toque nas barrinhas ou nas setas');
}

// --------- CAMPEÃO ---------
function championUpdate() {
  if (App.t - App.champT < 1.5) return;
  for (const d of Input.list()) if (Input.pressed(d.id, 'confirm') || Input.pressed(d.id, 'start')) { Audio2.sfx.select(); openAwards(); return; }
}
function championDraw(ctx, W, H) {
  const s = Math.min(W, H), t = App.t, w = App.champ, M = App.match, el = t - App.champT;
  UI.bg(ctx, W, H, t, ['#3a1a6b', '#7a1d4a']);
  // holofotes cruzando no palco
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const bx = W * (0.1 + i * 0.27), a = Math.sin(t * 0.7 + i * 1.7) * 0.35, tx = W / 2 + Math.sin(a) * W * 0.5, ty = H * 0.85;
    const gr = ctx.createLinearGradient(bx, 0, tx, ty); gr.addColorStop(0, ['rgba(255,230,120,0.22)', 'rgba(120,200,255,0.18)', 'rgba(255,120,200,0.18)', 'rgba(160,255,160,0.16)'][i]); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx - s * 0.01, 0); ctx.lineTo(bx + s * 0.01, 0); ctx.lineTo(tx + s * 0.12, ty); ctx.lineTo(tx - s * 0.12, ty); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  UI.rays(ctx, W / 2, H * 0.42, Math.max(W, H) * 0.7, 'rgba(255,230,120,0.07)', t);
  // fogos de artifício
  App.fw = App.fw || [];
  if (Math.random() < 0.045) {
    const fx = W * (0.1 + Math.random() * 0.8), fy = H * (0.08 + Math.random() * 0.3), col = PLAYER_COLORS[(Math.random() * PLAYER_COLORS.length) | 0];
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, sp = s * (0.12 + Math.random() * 0.12); App.fw.push({ x: fx, y: fy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.1, c: Math.random() < 0.3 ? '#ffffff' : col }); }
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const p of App.fw) { p.x += p.vx / 60; p.y += p.vy / 60; p.vy += s * 0.15 / 60; p.vx *= 0.985; p.life -= 1 / 60; ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, s * 0.004 + p.life * s * 0.003, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  App.fw = App.fw.filter(p => p.life > 0);
  // confete
  if (App.confetti.length < 160) App.confetti.push({ x: Math.random() * W, y: -10, vy: 70 + Math.random() * 120, c: PLAYER_COLORS[(Math.random() * PLAYER_COLORS.length) | 0], r: Math.random() * 6, k: Math.random() < 0.5 });
  for (const c of App.confetti) {
    c.y += c.vy / 60; if (c.y > H) c.y = -10;
    ctx.save(); ctx.translate(c.x + Math.sin(t * 3 + c.r) * 14, c.y); ctx.rotate(t * 4 + c.r); ctx.scale(1, Math.abs(Math.cos(t * 5 + c.r)) + 0.2); ctx.fillStyle = c.c;
    if (c.k) ctx.fillRect(-4, -6, 8, 12); else { ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // título
  const pop = Math.min(1, el / 0.5), ts2 = s * 0.11 * (pop < 1 ? 0.6 + pop * 0.5 : 1 + Math.sin(t * 3) * 0.02);
  UI.title(ctx, 'CAMPEÃO!', W / 2, H * 0.12, ts2, '#ffd23a');
  const tm = App.game && App.game.opts.teams;
  const who = tm ? `TIME ${TEAM_NAMES[w.slot % 2]} venceu o campeonato!` : `${w.ch.name}${w.cpu ? ' NPC' : ''} venceu o campeonato!`;
  UI.fit(ctx, who, W / 2, H * 0.215, W * 0.9, s * 0.045, tm ? TEAM_COLORS[w.slot % 2][0] : PLAYER_COLORS[w.slot], '900', 'center', '#140a2c');
  // ranking: campeão primeiro, depois por vitórias
  const rank = [w].concat(M.players.filter(p => p !== w).sort((a, b) => M.wins[b.slot] - M.wins[a.slot]));
  // em pé sobra altura: o pódio sobe um pouco e o 4º/5º ficam no chão na frente; deitado, ficam dos lados
  const podW = Math.min(W * 0.27, s * 0.36), portrait = H > W * 1.15, baseY = H * (portrait ? 0.76 : 0.85), gap = podW;
  const dep = podW * 0.17; // profundidade do tampo (vista um pouco de cima)
  const ph = portrait ? [0.27, 0.2, 0.16] : [0.21, 0.18, 0.155]; // deitado: blocos mais baixos para caber o campeão
  const slots = [{ p: rank[1], x: W / 2 - gap, h: s * ph[1], place: 2 }, { p: rank[2], x: W / 2 + gap, h: s * ph[2], place: 3 }, { p: rank[0], x: W / 2, h: s * ph[0], place: 1 }];
  const MED = { 1: ['#fff3a0', '#ffd23a', '#b37400'], 2: ['#ffffff', '#cfd6f0', '#6d769e'], 3: ['#ffd0a8', '#e0915a', '#8a4518'] };
  // chão do palco: tablado redondo com borda clara, e a sombra dos blocos
  const fr = gap * 2.3, fy = baseY + dep * 0.2;
  const fg = ctx.createRadialGradient(W / 2, fy, 0, W / 2, fy, fr); fg.addColorStop(0, 'rgba(255,220,150,0.28)'); fg.addColorStop(0.7, 'rgba(60,20,80,0.5)'); fg.addColorStop(1, 'rgba(20,8,40,0.65)');
  ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(W / 2, fy, fr, fr * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,170,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(W / 2, baseY + dep * 0.15, gap * 1.6, dep * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  for (const S of slots) {
    if (!S.p) continue;
    const p = S.p, [c0, c1, c2] = MED[S.place], rise = Math.min(1, Math.max(0, (el - (3 - S.place) * 0.25) / 0.6)), hh = S.h * (1 - Math.pow(1 - rise, 3));
    const x0 = S.x - podW / 2, y0 = baseY - hh, ins = podW * 0.06;
    // tampo em perspectiva (é onde o personagem pisa)
    const tg = ctx.createLinearGradient(0, y0 - dep, 0, y0); tg.addColorStop(0, shade(c0, -10)); tg.addColorStop(1, c0);
    ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + ins, y0 - dep); ctx.lineTo(x0 + podW - ins, y0 - dep); ctx.lineTo(x0 + podW, y0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
    // frente do bloco: degradê, brilho na quina, faixa da cor do jogador
    const g = ctx.createLinearGradient(0, y0, 0, baseY); g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.fillRect(x0, y0, podW, hh);
    const sg = ctx.createLinearGradient(x0, 0, x0 + podW, 0); sg.addColorStop(0, 'rgba(255,255,255,0.28)'); sg.addColorStop(0.18, 'rgba(255,255,255,0)'); sg.addColorStop(0.82, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = sg; ctx.fillRect(x0, y0, podW, hh);
    ctx.fillStyle = p.color; ctx.fillRect(x0, y0 + Math.min(hh, s * 0.012), podW, Math.min(Math.max(0, hh - s * 0.012), s * 0.01));
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x0, y0, podW, Math.min(hh, 2));
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, podW, hh);
    if (rise < 1) continue;
    // número com medalha
    const mr = s * 0.032, mx = S.x, my = y0 + s * 0.018 + mr;
    const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr); mg.addColorStop(0, c0); mg.addColorStop(1, c2);
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#140a2c'; ctx.lineWidth = 2; ctx.stroke();
    UI.fit(ctx, `${S.place}º`, mx, my + mr * 0.35, mr * 1.6, mr * 1.0, '#fff', '900', 'center', '#140a2c');
    // nome e estrelas na frente do bloco
    const pl = Math.min(s * 0.034, hh - s * 0.12), ply = baseY - s * 0.034 - pl; // plaquinha do nome
    ctx.fillStyle = 'rgba(20,10,44,0.22)'; roundRect(ctx, x0 + podW * 0.07, ply, podW * 0.86, pl, pl / 2); ctx.fill();
    UI.fit(ctx, `${p.ch.name} · ${p.cpu ? 'NPC' : 'J' + (p.slot + 1)}`, S.x, ply + pl * 0.72, podW * 0.8, pl * 0.66, '#140a2c', '900', 'center');
    const nw = M.wins[p.slot] | 0, sr = s * 0.013;
    for (let i = 0; i < Math.max(nw, 1); i++) {
      const sx2 = S.x + (i - (Math.max(nw, 1) - 1) / 2) * sr * 2.6, sy2 = baseY - s * 0.016;
      ctx.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? sr * 0.45 : sr; ctx.lineTo(sx2 + Math.cos(a) * r, sy2 + Math.sin(a) * r); } ctx.closePath();
      ctx.fillStyle = nw ? '#ffd23a' : 'rgba(0,0,0,0.25)'; ctx.fill(); ctx.strokeStyle = '#6b4300'; ctx.lineWidth = 1; if (nw) ctx.stroke();
    }
    // personagem em cima (campeão pulando de alegria, os outros balançando)
    // pés no meio do tampo; a sombra fica no tampo (no pulo do campeão ela encolhe e o corpo sobe)
    const champ = S.place === 1;
    let size = Math.min(champ ? s * 0.33 : s * 0.24, podW * (champ ? 1.15 : 0.9));
    const hop = champ ? Math.abs(Math.sin(t * 5)) * s * 0.035 : 0;
    const feet = y0 - dep * 0.5;
    if (champ) size = Math.min(size, (feet - s * 0.035 - H * 0.26) / 1.2); // tela baixa: a coroa não passa por cima do nome
    const gy = feet - size * 0.32, cy = gy - hop;
    if (champ) { // holofote e brilho atrás do campeão
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(S.x, cy, 0, S.x, cy, size * 0.9); hg.addColorStop(0, 'rgba(255,240,160,0.45)'); hg.addColorStop(1, 'rgba(255,240,160,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(S.x, cy, size * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    drawCharacter(ctx, p.ch, S.x, gy, size, { t: t * (champ ? 1.6 : 1) + S.place, moving: champ, lift: hop });
    if (champ) { // coroa
      const cw = size * 0.34, chy = cy - size * 0.62 + Math.sin(t * 5) * size * 0.01;
      ctx.save(); ctx.translate(S.x, chy); ctx.rotate(Math.sin(t * 2.5) * 0.08);
      ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = Math.max(1.5, size * 0.012);
      ctx.beginPath(); ctx.moveTo(-cw / 2, 0); ctx.lineTo(-cw / 2, -cw * 0.45); ctx.lineTo(-cw * 0.25, -cw * 0.18); ctx.lineTo(0, -cw * 0.55); ctx.lineTo(cw * 0.25, -cw * 0.18); ctx.lineTo(cw / 2, -cw * 0.45); ctx.lineTo(cw / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const [jx, jc] of [[-0.25, '#ff4a7a'], [0, '#3ec8ff'], [0.25, '#7ae07a']]) { ctx.fillStyle = jc; ctx.beginPath(); ctx.arc(jx * cw, -cw * 0.1, cw * 0.06, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
  }
  // 4º à direita e 5º à esquerda, em pé no chão do palco (dos lados se couber; senão na frente do pódio)
  const sideRoom = W / 2 + gap * 1.5 + s * 0.12 < W - s * 0.02;
  for (const [k, side] of [[3, 1], [4, -1]]) {
    if (!rank[k] || el <= 1) continue;
    const p = rank[k], size = s * 0.15;
    const xk = sideRoom ? W / 2 + side * (gap * 1.5 + s * 0.09) : W / 2 + side * gap * 0.55, fk = sideRoom ? baseY + dep * 0.2 : baseY + s * 0.13;
    drawCharacter(ctx, p.ch, xk, fk - size * 0.32, size, { t: t + k });
    UI.fit(ctx, `${k + 1}º ${p.ch.name}${p.cpu ? ' NPC' : ''}`, xk, fk + s * 0.04, sideRoom ? s * 0.2 : gap * 1.05, s * 0.024, '#e6e8ff', 'bold', 'center', '#140a2c');
  }
  if (el > 1.5) UI.hints(ctx, [['A', 'ver os prêmios']], W / 2, H * 0.94, s * 0.026, W * 0.9, 'Toque na tela para ver os prêmios');
  if (el > 1.5) Toque.zone(0, 0, W, H, () => Toque.press('confirm'));
}

// --------- TESTE DE CONTROLES ---------
const CFG_LABELS = { A: 'A (de baixo)', B: 'B (da direita)', X: 'X (da esquerda)', Y: 'Y (de cima)', L: 'L (gatilho de cima, esquerda)', R: 'R (gatilho de cima, direita)', L2: 'L2 (gatilho de baixo, esquerda)', R2: 'R2 (gatilho de baixo, direita)', SELECT: 'SELECT', START: 'START' };
function padsUpdate(dt) {
  const C = App.cfg;
  if (C) { cfgUpdate(C); return; }
  if (Input.pressed('kb', 'back')) { Audio2.sfx.back(); goto('title'); return; }
  for (const d of Input.pads()) {
    // segurar 2 botões quaisquer juntos por 1,5 s = configurar este controle
    const raw = Input.rawPressed(d.raw);
    d.holdCfg = raw.length >= 2 ? (d.holdCfg || 0) + dt : 0;
    if (d.holdCfg > 1.5) { d.holdCfg = 0; App.cfg = { pad: d.raw.index, id: d.raw.id, step: 0, map: {}, wait: true, done: 0 }; Audio2.sfx.select(); return; }
    // para sair segura-se B por 1 segundo (B também é testado aqui)
    d.holdBack = Input.held(d.id, 'back') && raw.length < 2 ? (d.holdBack || 0) + dt : 0;
    if (d.holdBack > 1) { d.holdBack = 0; Audio2.sfx.back(); goto('title'); return; }
    if (Input.pressed(d.id, 'bomb')) Audio2.sfx.place();
  }
  // tecla Delete volta todos os controles para o mapa padrão
  if (Input.pressed('kb', 'reset')) { for (const d of Input.pads()) Input.setMap(d.raw.id, null); Audio2.sfx.back(); }
  if (Input.pressed('tc', 'bomb')) Audio2.sfx.place(); // botões da tela (celular)
  if (Input.pressed('tc', 'special')) Audio2.sfx.boing();
}
function cfgUpdate(C) {
  if (Input.pressed('kb', 'back')) { App.cfg = null; Audio2.sfx.back(); return; }
  if (C.done) { C.done -= 1 / 60; if (C.done <= 0) App.cfg = null; return; }
  const p = navigator.getGamepads()[C.pad];
  if (!p) { App.cfg = null; return; }
  const raw = Input.rawPressed(p);
  if (C.wait) { if (!raw.length) C.wait = false; return; }
  const used = Object.values(C.map);
  const idx = raw.find(i => !used.includes(i));
  // Espaço no teclado pula um botão que o controle não tem
  if (Input.pressed('kb', 'confirm')) { C.step++; C.wait = true; Audio2.sfx.move(); }
  else if (idx !== undefined) { C.map[Input.BTN_NAMES[C.step]] = idx; C.step++; C.wait = true; Audio2.sfx.select(); }
  if (C.step >= Input.BTN_NAMES.length) {
    Input.setMap(C.id, C.map); C.done = 1.6; Audio2.sfx.powerup();
  }
}
function drawPadDiagram(ctx, d, x, y, w, color, highlight) {
  const h = w * 0.55, nm = (d.cur && d.cur.named) || {};
  const on = k => nm[k] || highlight === k && Math.sin(App.t * 10) > 0;
  // corpo
  ctx.save();
  ctx.fillStyle = '#20233f';
  ctx.beginPath();
  ctx.ellipse(x - w * 0.3, y + h * 0.15, w * 0.22, h * 0.48, 0.35, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.3, y + h * 0.15, w * 0.22, h * 0.48, -0.35, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, x - w * 0.42, y - h * 0.32, w * 0.84, h * 0.5, h * 0.2); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; roundRect(ctx, x - w * 0.42, y - h * 0.32, w * 0.84, h * 0.5, h * 0.2); ctx.stroke();
  // L / R
  const lr = (cx, lit, lbl) => { ctx.fillStyle = lit ? '#ffd23a' : '#3a3f6a'; roundRect(ctx, cx - w * 0.1, y - h * 0.45, w * 0.2, h * 0.12, h * 0.05); ctx.fill(); UI.fit(ctx, lbl, cx, y - h * 0.36, w * 0.18, h * 0.08, lit ? '#140a2c' : '#ccd', 'bold', 'center'); };
  const lr2 = (cx, lit, lbl) => { ctx.fillStyle = lit ? '#ffd23a' : '#2c3058'; roundRect(ctx, cx - w * 0.08, y - h * 0.56, w * 0.16, h * 0.1, h * 0.05); ctx.fill(); UI.fit(ctx, lbl, cx, y - h * 0.48, w * 0.14, h * 0.07, lit ? '#140a2c' : '#aab', 'bold', 'center'); };
  lr2(x - w * 0.3, on('L2'), 'L2'); lr2(x + w * 0.3, on('R2'), 'R2');
  lr(x - w * 0.3, on('L'), 'L'); lr(x + w * 0.3, on('R'), 'R');
  // direcional
  const c = d.cur, dx = x - w * 0.27, dy = y - h * 0.08, a = w * 0.035;
  const seg = (ox, oy, lit) => { ctx.fillStyle = lit ? '#5fe07a' : '#4a4f7a'; roundRect(ctx, dx + ox - a, dy + oy - a, a * 2, a * 2, a * 0.4); ctx.fill(); };
  seg(0, 0, false); seg(0, -a * 2, c.up); seg(0, a * 2, c.down); seg(-a * 2, 0, c.left); seg(a * 2, 0, c.right);
  // botões da face (lidos pelo mapa do controle)
  const face = { Y: [0, -1], B: [1, 0], A: [0, 1], X: [-1, 0] };
  const fx = x + w * 0.27, fy = y - h * 0.08, r = w * 0.032;
  for (const lbl in face) {
    const [ox, oy] = face[lbl], lit = on(lbl);
    ctx.save(); if (lit) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 18; }
    UI.btnIcon(ctx, lbl, fx + ox * r * 2.3, fy + oy * r * 2.3, lit ? r * 1.25 : r);
    ctx.restore();
  }
  // select / start
  const mid = (cx, lit, lbl) => { ctx.fillStyle = lit ? '#ffd23a' : '#4a4f7a'; roundRect(ctx, cx - w * 0.045, y - h * 0.13, w * 0.09, h * 0.07, h * 0.035); ctx.fill(); UI.fit(ctx, lbl, cx, y - h * 0.16, w * 0.12, h * 0.06, '#ccd', 'bold', 'center'); };
  mid(x - w * 0.07, on('SELECT'), 'SELECT'); mid(x + w * 0.07, on('START'), 'START');
  ctx.restore();
}
function padsDraw(ctx, W, H) {
  const s = Math.min(W, H), t = App.t;
  UI.bg(ctx, W, H, t);
  UI.title(ctx, 'TESTE DE CONTROLES', W / 2, H * 0.09, Math.min(s * 0.055, W * 0.05), '#21d4fd');
  const pads = Input.pads();
  // celular: os botões da tela aparecem aqui também, para testar (e os controles USB ligados no celular)
  const touch = touchOn(), tcd = touch ? Input.get('tc') : null;
  const list = (tcd ? [tcd] : []).concat(pads);
  const M = touch ? Toque.margins(W, H) : { x: 0, bottom: 0 };
  const top = touch ? H * 0.17 : H * 0.15, areaW = (W - M.x * 2) * 0.94, areaH = touch ? H - M.bottom - top - s * 0.03 : H * 0.72;
  if (touch) UI.fit(ctx, 'Toque nos botões para testar  •  controles USB ligados no celular também aparecem aqui', W / 2, H * 0.14, W * 0.94, s * 0.03, '#ffcf7a', 'bold', 'center', '#120a24');
  if (!list.length) {
    const pw = Math.min(W * 0.85, s * 1.1), px = W / 2 - pw / 2;
    UI.glass(ctx, px, H * 0.22, pw, H * 0.45, 20, '#ffb347', true);
    UI.padIcon(ctx, W / 2, H * 0.32, s * 0.12, '#ffb347');
    UI.fit(ctx, 'Nenhum controle detectado ainda', W / 2, H * 0.43, pw * 0.9, s * 0.04, '#ffcf7a', '900', 'center');
    (TV ? ['1. Ligue o receptor USB (dongle) numa entrada USB da TV.', '2. Ligue o controle (botão HOME/MODE) e espere a luz parar de piscar.', '3. Aperte qualquer botão do controle.', 'Não apareceu? O navegador desta TV não lê controles USB: use os celulares (QR code).']
      : ['1. O receptor USB (dongle) precisa estar no computador.', '2. Ligue o controle (botão HOME/MODE) e espere a luz parar de piscar.', '3. Aperte qualquer botão do controle com esta janela em primeiro plano.'])
      .forEach((l, i) => UI.fit(ctx, l, W / 2, H * 0.5 + i * s * 0.045, pw * 0.9, s * 0.025, i === 3 ? '#9fe8ff' : '#fff', i === 3 ? 'bold' : 'normal', 'center'));
  }
  const n = list.length, cols = (touch && W < H) ? 1 : n > 2 ? 2 : n || 1, rows = Math.ceil(n / cols) || 1;
  const cw = Math.min((areaW - (cols - 1) * 16) / cols, s * 0.9), chh = Math.min((areaH - (rows - 1) * 16) / rows, cw * 0.62);
  list.forEach((d, i) => {
    const col = i % cols, row = Math.floor(i / cols), color = PLAYER_COLORS[i % PLAYER_COLORS.length];
    const x = W / 2 - (cols * cw + (cols - 1) * 16) / 2 + col * (cw + 16), y = top + row * (chh + 16);
    const isTc = d.kind === 'touch', c = d.cur;
    if (isTc) c.named = { A: c.bomb && !c.back ? 1 : 0, B: c.back, L: c.special, START: c.start };
    UI.glass(ctx, x, y, cw, chh, 18, color, true);
    UI.fit(ctx, isTc ? 'BOTÕES DA TELA' : `CONTROLE ${i + (tcd ? 0 : 1)}`, x + cw / 2, y + chh * 0.1, cw * 0.9, chh * 0.07, color, '900', 'center');
    UI.fit(ctx, isTc ? 'este celular' : d.raw.id, x + cw / 2, y + chh * 0.17, cw * 0.9, chh * 0.045, '#9aa0d0', 'normal', 'center');
    drawPadDiagram(ctx, d, x + cw / 2, y + chh * 0.5, Math.min(cw * 0.7, chh * 1.1), color);
    const acts = [];
    if (c.bomb) acts.push('💣 BOMBA'); if (c.special) acts.push('✋ ESPECIAL'); if (c.start) acts.push('▶ START'); if (c.back) acts.push('↩ VOLTAR');
    UI.fit(ctx, acts.length ? acts.join('   ') : 'aperte os botões para testar', x + cw / 2, y + chh * 0.86, cw * 0.9, chh * 0.065, acts.length ? '#5fe07a' : '#cfd3ff', 'bold', 'center');
    if (isTc) return;
    const btns = d.raw.buttons.map((b, k) => (b.pressed || b.value > 0.4) ? k : null).filter(v => v !== null);
    UI.fit(ctx, `botões: ${btns.join(', ') || '—'}   •   eixos: ${d.raw.axes.map(a => a.toFixed(1)).join(' ')}`, x + cw / 2, y + chh * 0.95, cw * 0.9, chh * 0.035, '#7d84b8', 'normal', 'center');
  });
  if (App.cfg) { cfgDraw(ctx, W, H); return; }
  if (touch) return; // no celular a parte de baixo é dos botões da tela
  UI.fit(ctx, 'Algum botão acende errado? Segure 2 botões juntos por 2 segundos para CONFIGURAR aquele controle.', W / 2, H * 0.875, W * 0.92, s * 0.024, '#ffd23a', 'bold', 'center', '#140a2c');
  UI.hints(ctx, [['B', 'segure 1 s para voltar'], ['ESC', 'voltar (teclado)']], W / 2, H * 0.94, s * 0.022, W * 0.92, 'Esta tela testa controles USB ligados no computador');
}
function cfgDraw(ctx, W, H) {
  const s = Math.min(W, H), C = App.cfg;
  ctx.fillStyle = 'rgba(6,4,20,0.75)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W * 0.9, s * 1.2), ph = H * 0.8, px = W / 2 - pw / 2, py = H * 0.1, color = PLAYER_COLORS[C.pad % PLAYER_COLORS.length];
  UI.glass(ctx, px, py, pw, ph, 22, color, true);
  UI.fit(ctx, `CONFIGURAR CONTROLE ${C.pad + 1}`, W / 2, py + ph * 0.1, pw * 0.9, s * 0.045, color, '900', 'center', '#140a2c');
  const names = Input.BTN_NAMES;
  if (C.done) {
    UI.fit(ctx, 'Pronto! Botões salvos ✓', W / 2, py + ph * 0.5, pw * 0.9, s * 0.06, '#5fe07a', '900', 'center', '#140a2c');
    UI.fit(ctx, 'Vale para todos os controles iguais a este.', W / 2, py + ph * 0.6, pw * 0.9, s * 0.028, '#fff', 'normal', 'center');
    return;
  }
  const cur = names[C.step];
  const fake = { cur: { named: {} } };
  drawPadDiagram(ctx, fake, W / 2, py + ph * 0.45, Math.min(pw * 0.6, ph * 0.9), color, cur);
  UI.fit(ctx, `Aperte o botão ${CFG_LABELS[cur]}`, W / 2, py + ph * 0.76, pw * 0.9, s * 0.045, '#ffd23a', '900', 'center', '#140a2c');
  UI.fit(ctx, `${C.step + 1} de ${names.length}  •  Espaço no teclado pula  •  Esc cancela`, W / 2, py + ph * 0.84, pw * 0.9, s * 0.024, '#cfd3ff', 'normal', 'center');
  // bolinhas de progresso
  names.forEach((n, i) => {
    ctx.fillStyle = i < C.step ? '#5fe07a' : i === C.step ? '#ffd23a' : 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.arc(W / 2 + (i - (names.length - 1) / 2) * s * 0.035, py + ph * 0.92, s * 0.01, 0, Math.PI * 2); ctx.fill();
  });
}

// --------- COMO JOGAR ---------
function helpUpdate() {
  for (const d of Input.list()) if (Input.pressed(d.id, 'back') || Input.pressed(d.id, 'confirm')) { Audio2.sfx.back(); goto('title'); return; }
}
const HELP_ITEMS = [
  ['bomb', '+1 Bomba', 'mais bombas ao mesmo tempo'], ['fire', '+1 Fogo', 'explosão maior'], ['maxfire', 'Fogo Máximo', 'alcance total'],
  ['speed', 'Velocidade', 'anda mais rápido'], ['kick', 'Chute', 'empurre bombas andando contra elas'], ['shield', 'Escudo', 'aguenta uma explosão'],
  ['remote', 'Bomba Remota', 'explode quando você aperta L/R'], ['pierce', 'Perfurante', 'a explosão atravessa os blocos'],
  ['line', 'Fileira', 'parado em cima da sua bomba, aperte A:\nas outras bombas saem em fila à frente'], ['glove', 'Luva', 'de frente para uma bomba, aperte L/R:\nela voa 3 casas'],
  ['grab', 'Muque', 'L/R segura a bomba ou o jogador da frente;\nA ou L/R de novo arremessa'],
  ['bpass', 'Fantasma', 'passa por cima das bombas'],
  ['egg', 'Ovo', 'bichinho de montar (L/R = habilidade);\nprotege você de 1 explosão'],
  ['skull', 'Caveira', 'maldição! passa ao encostar em alguém'],
];
function helpDraw(ctx, W, H) {
  const s = Math.min(W, H), t = App.t;
  UI.bg(ctx, W, H, t);
  UI.title(ctx, 'COMO JOGAR', W / 2, H * 0.09, Math.min(s * 0.055, W * 0.05), '#ff8ad8');
  const pw = W * 0.92, px = W * 0.04;
  // controles
  UI.glass(ctx, px, H * 0.13, pw, H * 0.17, 16, null, true);
  const pc = !touchOn(), ctl = [['DPAD', 'andar'], ['A', pc ? 'bomba (ou clique)' : 'bomba'], ['L/R', 'detonar / segurar / arremessar / parar chute' + (pc ? ' (ou botão direito)' : '')], ['START', 'pausa']];
  const big = pc ? 1 : 1.4; // celular: letras maiores
  UI.hints(ctx, ctl, W / 2, H * 0.18, s * 0.024 * big, pw * 0.95, true);
  UI.fit(ctx, 'O último que sobrar vence a rodada. Quando o tempo acaba, começa a PRESSA e blocos caem do céu!', W / 2, H * 0.24, pw * 0.94, s * 0.022 * big, '#fff', 'normal', 'center');
  UI.fit(ctx, 'Eliminado? No carrinho da VINGANÇA, ande pela borda com o direcional e aperte A onde a mira estiver. Acertou alguém? Você volta!', W / 2, H * 0.28, pw * 0.94, s * 0.022 * big, '#ffd23a', 'bold', 'center');
  // itens em duas colunas
  const cols = W > H ? 2 : 1, per = Math.ceil(HELP_ITEMS.length / cols);
  const iy = H * 0.33, ih = (H * 0.56) / per, colW = pw / cols;
  HELP_ITEMS.forEach(([k, name, desc], i) => {
    const c = Math.floor(i / per), r = i % per, x = px + c * colW, y = iy + r * ih;
    ctx.fillStyle = r % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)'; roundRect(ctx, x + 4, y, colW - 8, ih * 0.9, 10); ctx.fill();
    const isz = Math.min(ih * 0.75, s * 0.06);
    Render.drawItem(ctx, k, x + 10 + isz * 0.6, y + ih * 0.45, isz, t);
    UI.fit(ctx, name, x + isz * 1.4 + 14, y + ih * 0.42, colW * 0.3, ih * 0.36, '#ffd23a', '900', 'left');
    const dl = desc.split('\n'), dx = x + isz * 1.4 + 14 + colW * 0.31, dw = colW - isz * 1.4 - colW * 0.31 - 30;
    if (dl.length > 1) dl.forEach((ln, j) => UI.fit(ctx, ln, dx, y + ih * (0.26 + j * 0.34), dw, ih * 0.27, '#e6e8ff', 'normal', 'left')); // explicação em 2 linhas
    else UI.fit(ctx, desc, dx, y + ih * 0.42, dw, ih * 0.3, '#e6e8ff', 'normal', 'left');
  });
  UI.hints(ctx, [['A', 'voltar']], W / 2, H * 0.95, s * 0.022, W * 0.9, 'Toque na tela para voltar');
  Toque.zone(0, 0, W, H, () => Toque.press('back'));
}
