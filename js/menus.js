// ===== Telas: título, seleção de personagens e regras =====
const App = {
  scene: 'title', t: 0, sel: 0, fade: 0,
  slots: [0, 1, 2, 3, 4].map(i => ({ type: 'off', device: null, ch: i * 2, ready: false, bump: 0 })),
  rules: { arena: 0, teams: 0, portals: 0, wins: 3, time: 2, hurry: 0, fall: 1, revenge: 0, items: 1, specials: 0, cpus: 'auto', level: 1, sel: 0 },
  match: null, game: null, pauseSel: 0, confetti: [],
};
// regras do jeito original (usadas pelo "Restaurar padrão")
const RULES_DEFAULT = JSON.parse(JSON.stringify(App.rules));
// a configuração da última partida fica salva (regras, NPCs e personagem de cada vaga)
try { Object.assign(App.rules, JSON.parse(localStorage.getItem('kabum-rules') || '{}'), { sel: 0 }); } catch (e) {}
if (!(App.rules.cpus === 'auto' || [0, 1, 2, 3, 4].includes(App.rules.cpus))) App.rules.cpus = 'auto';

const TIME_OPTS = [[60, '1:00'], [90, '1:30'], [120, '2:00'], [180, '3:00'], [300, '5:00'], [0, 'Sem limite']];
const HURRY_OPTS = [['spiral', 'Espiral (de fora p/ dentro)'], ['random', 'Chuva em toda a tela'], ['off', 'Desligada']];
const LEVELS = ['Fácil', 'Normal', 'Difícil'];

function goto(scene) { App.scene = scene; App.sel = 0; }
function S(W, H) { return Math.min(W, H); }

// --------- TÍTULO ---------
const TITLE_ITEMS = ['JOGAR', 'PERSONAGENS', 'RECORDES', 'TESTE DE CONTROLES', 'COMO JOGAR', 'SOM'];
// o dono do jogo vê também os pedidos de personagem esperando aprovação
const titleItems = () => typeof Personalizar !== 'undefined' && Personalizar.dono ? TITLE_ITEMS.concat([`📩 PEDIDOS (${Personalizar.pendentes})`]) : TITLE_ITEMS;
function titleUpdate(dt) {
  const items = titleItems();
  if (demoAnyInput()) App.idleT = 0; else demoIdle(dt);
  if (App.scene !== 'title') return;
  if (App.sel >= items.length) App.sel = 0;
  for (const d of Input.list()) {
    const n = Input.nav(d.id);
    if (n.up) { App.sel = (App.sel + items.length - 1) % items.length; Audio2.sfx.move(); }
    if (n.down) { App.sel = (App.sel + 1) % items.length; Audio2.sfx.move(); }
    if (Input.pressed(d.id, 'confirm')) {
      Audio2.sfx.select();
      const it = items[App.sel];
      if (it === 'JOGAR') openSelect(d.id);
      else if (it === 'PERSONAGENS') Personalizar.abrirEditor(0);
      else if (it === 'RECORDES') goto('recordes');
      else if (it === 'TESTE DE CONTROLES') goto('pads');
      else if (it === 'COMO JOGAR') goto('help');
      else if (it === 'SOM') openSom('title');
      else Personalizar.abrirPedidos();
      return;
    }
  }
}
function titleDraw(ctx, W, H) {
  const s = S(W, H), t = App.t;
  UI.bg(ctx, W, H, t);
  // palco com os personagens
  const floorY = H * 0.86;
  const fg = ctx.createLinearGradient(0, floorY - s * 0.02, 0, H);
  fg.addColorStop(0, 'rgba(255,255,255,0.10)'); fg.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = fg; ctx.fillRect(0, floorY - s * 0.02, W, H);
  // desfile: todos os personagens passeando pelo palco
  const n = CHARACTERS.length, span = Math.max(W + 200, n * s * 0.12), csz = s * 0.12;
  CHARACTERS.forEach((c, i) => {
    const x = ((i / n) * span + t * 45) % span - 100;
    const hop = Math.max(0, Math.sin(t * 5 - i * 0.9)) * s * 0.015;
    drawCharacter(ctx, c, x, floorY - hop, csz, { t: t + i, moving: true, dir: 'right' });
  });
  const el = t - (App.sceneT || -9), ease = k => { k = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - k, 3); };
  { const k = Math.max(0, Math.min(1, el / 0.55)), drop = k < 1 ? (1 - k) * (1 - k) * -H * 0.35 + Math.sin(k * Math.PI) * s * 0.02 : 0;
    ctx.save(); ctx.translate(0, drop); UI.logo(ctx, W / 2 - s * 0.05, H * 0.2, s * 0.15, t); ctx.restore(); }
  const touch = typeof Toque !== 'undefined' && Toque.active;
  const items = titleItems(), by0 = H * (touch ? 0.37 : 0.4);
  // (celular deitado com 5 botões: encolhe um pouco para caber acima do palco)
  const bw = Math.min(W * 0.7, s * 0.55), bh = Math.min(s * (touch ? 0.085 : 0.062), (floorY - csz * 0.9 - by0) / (items.length * 1.3));
  items.forEach((it, i) => {
    const label = it;
    const by = by0 + i * bh * 1.3, k = ease((el - 0.15 - i * 0.07) / 0.35);
    if (k < 1) { ctx.save(); ctx.globalAlpha = k; ctx.translate((1 - k) * (i % 2 ? 1 : -1) * W * 0.4, 0); }
    UI.button(ctx, W / 2 - bw / 2, by, bw, bh, label, App.sel === i, t);
    if (k < 1) ctx.restore();
    Toque.zone(W / 2 - bw / 2 - 10, by - bh * 0.15, bw + 20, bh * 1.3, () => { App.sel = i; Toque.press('confirm'); });
  });
  // controles conectados
  const pads = Input.pads(), cy = by0 + items.length * bh * 1.3 + s * 0.015;
  if (touch && !pads.length) { if (cy + s * 0.05 < floorY - csz) UI.fit(ctx, 'Toque em JOGAR para começar', W / 2, cy + s * 0.03, W * 0.9, s * 0.03, '#ffcf7a', 'bold', 'center', '#120a24'); }
  else if (pads.length) {
    const cw = s * 0.17, total = pads.length * (cw + 10) - 10;
    pads.forEach((d, i) => {
      const x = W / 2 - total / 2 + i * (cw + 10);
      ctx.fillStyle = 'rgba(8,10,30,0.6)'; roundRect(ctx, x, cy, cw, s * 0.045, s * 0.0225); ctx.fill();
      UI.padIcon(ctx, x + s * 0.03, cy + s * 0.0225, s * 0.04, PLAYER_COLORS[i % PLAYER_COLORS.length]);
      UI.fit(ctx, `Controle ${i + 1} ✓`, x + s * 0.06, cy + s * 0.031, cw - s * 0.07, s * 0.022, '#d8ffe0', 'bold', 'left');
    });
  } else if (TV) {
    UI.fit(ctx, soCelular() ? '📱 Para jogar: leia o QR code com o celular  •  Controle remoto: setas e OK para os menus' : '🎮 Controle USB: ligue na TV e aperte um botão  •  Controle remoto: setas e OK', W / 2, cy + s * 0.03, W * 0.92, s * 0.026, '#ffcf7a', 'bold', 'center', '#120a24');
  } else {
    UI.fit(ctx, 'Ligue o controle e aperte qualquer botão  •  ou jogue com teclado e mouse (clique em JOGAR)', W / 2, cy + s * 0.03, W * 0.9, s * 0.024, '#ffcf7a', 'bold', 'center', '#120a24');
  }
  // TV: o som só liga depois de um botão apertado na própria TV (o celular não conta)
  if (TV && !Audio2.ready && Math.floor(t * 2) % 2 === 0)
    UI.fit(ctx, '🔈 Aperte OK no controle remoto da TV para ligar o som', W / 2, cy + s * 0.085, W * 0.9, s * 0.026, '#9fe8ff', 'bold', 'center', '#120a24');
  // modo festa: QR code da sala no canto (ou dica de como ligar) — na TV, bem maior
  if (typeof Online !== 'undefined') {
    if (Online.available && touch && W < H) {
      // celular em pé: QR grande no espaço livre entre os botões e o palco (+ botão de compartilhar a sala)
      const y0 = cy + s * 0.11, qh = Math.min(floorY - csz * 1.25 - y0, W * 0.42), pw = Math.min(W * 0.9, qh * 2.6);
      if (qh > 60) Online.drawJoin(ctx, W / 2 - pw / 2, y0, pw, qh, true, true);
    } else if (Online.available && TV) {
      // TV: QR grande no espaço livre à direita dos botões
      Online.drawJoin(ctx, W * 0.7, H * 0.36, W * 0.25, Math.min(H * 0.39, floorY - csz * 1.2 - H * 0.36), false);
      Online.drawAviso(ctx, W * 0.71, H * 0.38, W * 0.26, Math.min(H * 0.32, floorY - csz * 1.2 - H * 0.38));
    } else if (Online.available) {
      const pw = touch ? Math.min(s * 0.75, W * 0.3) : Math.min(s * 0.5, W * 0.3);
      Online.drawJoin(ctx, W - pw - s * 0.03, s * 0.03, pw, s * (touch ? 0.3 : 0.2), true, true);
    }
    else if (location.protocol === 'file:') UI.fit(ctx, '📱 Para usar celulares como controle, abra o jogo pelo "JOGAR ONLINE"', W - s * 0.03, s * 0.04, W * 0.45, s * 0.02, '#cfd3ff', 'bold', 'right', '#120a24');
  }
  UI.hints(ctx, [['DPAD', 'escolher'], ['A', 'confirmar']], W / 2, H - s * 0.035, s * 0.022, W * 0.9);
}
// celular: a vaga do controle 'tc' (jogo rodando na tela de toque)
function touchSlot() { return App.slots.find(s => s.device === Toque.dev); } // celular: tela de toque; PC: teclado + mouse
// posição dos cards dos jogadores (seleção e NPCs): n cards lado a lado; tela em pé: um embaixo do outro
// (wide = card deitado, desenhado com o personagem à esquerda e as informações à direita)
// opt (opcional): xl/xr = faixa livre na horizontal, yb = onde os cards terminam,
// weights = altura relativa de cada card em pé (ex.: o card de quem está jogando maior que as vagas vazias)
function slotRects(W, H, n, opt) {
  opt = opt || {};
  const s = S(W, H), gap = Math.max(8, W * 0.012), out = [];
  const xl = opt.xl || 0, xr = opt.xr || W, aw = xr - xl;
  if (W < H * 0.9) {
    const y0 = Math.max(H * 0.12, s * 0.2), y1 = opt.yb || H * 0.88, cw = aw * 0.94;
    const wt = opt.weights || new Array(n).fill(1), unit = (y1 - y0 - gap * (n - 1)) / wt.reduce((a, b) => a + b, 0);
    let y = y0;
    for (let i = 0; i < n; i++) { const ch = Math.min(unit * wt[i], W * 0.5); out.push({ x: xl + (aw - cw) / 2, y, cw, ch, wide: true }); y += ch + gap; }
    return out;
  }
  const cw = Math.min((aw - gap * (n + 1)) / n, s * 0.52), ch = Math.min(H * 0.7, (opt.yb || H) - H * 0.14), x0 = xl + (aw - (cw * n + gap * (n - 1))) / 2;
  for (let i = 0; i < n; i++) out.push({ x: x0 + i * (cw + gap), y: H * 0.14, cw, ch });
  return out;
}
// vagas que aparecem na seleção: J1 a J4 sempre; a J5 só quando um 5º jogador entra
const shownSlots = () => App.slots.map((_, i) => i).filter(i => i < 4 || App.slots[i].type === 'human');
// card deitado: partes (cabeçalho, coluna do personagem, coluna de informações)
function wideParts(r, s) {
  const hh = Math.min(r.ch * 0.2, s * 0.075), by = r.y + hh, bh = r.ch - hh, lw = Math.min(r.cw * 0.38, bh * 1.35);
  const rx = r.x + lw + r.cw * 0.02;
  return { hh, by, bh, lw, rx, rw: r.x + r.cw - rx - r.cw * 0.035 };
}
const touchOn = () => typeof Toque !== 'undefined' && Toque.active;

// --------- SELEÇÃO DE PERSONAGENS ---------
// TV com a sala aberta: só celular ocupa vaga. O controle remoto (que chega como teclado) e os
// outros aparelhos ligados na TV só mexem nos menus. Sem sala (sem internet), o remoto volta a jogar.
const soCelular = () => TV && typeof Online !== 'undefined' && !!Online.code;
const ehCelular = id => typeof id === 'string' && id.startsWith('ph');
const mexeMenu = id => App.slots.some(s => s.device === id) || (soCelular() && !ehCelular(id));
function openSelect(firstDevice) {
  for (const s of App.slots) { if (s.type === 'human' && !Input.get(s.device)) { s.type = 'off'; s.device = null; } s.ready = false; }
  if (firstDevice && !App.slots.some(s => s.device === firstDevice)) join(firstDevice);
  goto('select');
}
function join(dev) {
  const s = App.slots.find(s => s.type === 'off');
  if (!s || (soCelular() && !ehCelular(dev))) return;
  s.type = 'human'; s.device = dev; s.ready = false; s.bump = 1; Audio2.sfx.select();
}
function selectUpdate(dt) {
  for (const sl of App.slots) sl.bump = Math.max(0, sl.bump - dt * 4);
  // libera a vaga de celular que sumiu de vez (1 min fora) e, na TV, a do remoto se a sala abriu depois
  for (const sl of App.slots) if (sl.type === 'human' && ((ehCelular(sl.device) && !Input.get(sl.device)) || (soCelular() && !ehCelular(sl.device)))) { sl.type = 'off'; sl.device = null; sl.ready = false; }
  for (const d of Input.list()) {
    const slot = App.slots.find(s => s.device === d.id);
    if (!slot && soCelular() && !ehCelular(d.id)) { // controle remoto: OK continua quando todos estão prontos, voltar sai
      if (Input.pressed(d.id, 'back')) { Audio2.sfx.back(); goto('title'); return; }
      const hs = App.slots.filter(s => s.type === 'human');
      if ((Input.pressed(d.id, 'confirm') || Input.pressed(d.id, 'start')) && hs.length && hs.every(s => s.ready)) { Audio2.sfx.select(); App.rules.sel = 0; if (cpuCount() > 0) openCpuPick(true); else goto('rules'); return; }
      continue;
    }
    if (!slot) {
      if (Input.pressed(d.id, 'confirm')) join(d.id);
      else if (Input.pressed(d.id, 'back') && !App.slots.some(s => s.type === 'human')) { Audio2.sfx.back(); goto('title'); }
      continue;
    }
    const n = Input.nav(d.id);
    if (!slot.ready) {
      const ch = slot.ch;
      if (n.left) slot.ch = (slot.ch + CHARACTERS.length - 1) % CHARACTERS.length;
      if (n.right) slot.ch = (slot.ch + 1) % CHARACTERS.length;
      if (n.down) slot.ch = (slot.ch + HUMANS.length) % CHARACTERS.length;
      if (n.up) slot.ch = (slot.ch + CHARACTERS.length - HUMANS.length) % CHARACTERS.length;
      if (slot.ch !== ch) { slot.bump = 1; Audio2.sfx.move(); }
      if (Input.pressed(d.id, 'confirm')) { slot.ready = true; slot.bump = 1; Audio2.sfx.select(); }
      else if (Input.pressed(d.id, 'back')) { slot.type = 'off'; slot.device = null; Audio2.sfx.back(); if (!App.slots.some(s => s.type === 'human')) goto('title'); }
    } else {
      if (Input.pressed(d.id, 'back')) { slot.ready = false; Audio2.sfx.back(); }
      else if (Input.pressed(d.id, 'start') || Input.pressed(d.id, 'confirm')) {
        const humans = App.slots.filter(s => s.type === 'human');
        if (humans.every(s => s.ready)) { Audio2.sfx.select(); App.rules.sel = 0; if (cpuCount() > 0) openCpuPick(true); else goto('rules'); return; }
      }
    }
  }
}
function statBar(ctx, label, val, max, x, y, w, h, color, ls) {
  if (ls) UI.fit(ctx, label, x, y + h / 2 + ls * 0.36, w * 0.42, ls, '#cfd3ff', 'bold', 'left');
  else UI.fit(ctx, label, x, y + h * 0.85, w * 0.42, h * 1.05, '#cfd3ff', 'bold', 'left');
  const bx = x + w * 0.45, bw = w * 0.55;
  ctx.fillStyle = 'rgba(255,255,255,0.1)'; roundRect(ctx, bx, y, bw, h, h / 2); ctx.fill();
  const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, color); g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g; roundRect(ctx, bx, y, Math.max(h, bw * Math.min(1, val / max)), h, h / 2); ctx.fill();
}
function selectDraw(ctx, W, H) {
  const s = S(W, H), t = App.t;
  UI.bg(ctx, W, H, t);
  UI.title(ctx, 'ESCOLHA SEU PERSONAGEM', W / 2, H * 0.09, Math.min(s * 0.06, W * 0.045), '#ffd23a');
  const shown = shownSlots(), touch = touchOn(), mine = touchSlot();
  const humans = App.slots.filter(s => s.type === 'human');
  const allReady = humans.length && humans.every(s => s.ready);
  // celular jogando na própria tela: os botões (direcional, A, B, START) ficam na tela também aqui.
  // Em pé: cards acima deles (o card de quem joga maior). Deitado: cards no meio, entre os botões.
  const portrait = W < H * 0.9, M = touch ? Toque.margins(W, H) : null;
  const ctlTop = touch && portrait ? H - (H * 0.03 + W * 0.55) - 6 : H; // topo do START
  const bbh = Math.max(36, s * (touch ? 0.085 : 0.065)); // botão TODOS PRONTOS
  const opt = !touch ? null : portrait
    ? { yb: ctlTop - (allReady ? bbh + 14 : s * 0.075), weights: shown.map(i => App.slots[i].type === 'human' ? 2 : 1) }
    : { xl: M.x, xr: W - M.x, yb: H * 0.86 };
  const rects = slotRects(W, H, shown.length, opt);
  const footW = touch && !portrait ? W - M.x * 2 : W * 0.92; // largura livre para dicas/botão
  const elS = t - (App.sceneT || -9);
  const drawCard = (i, k) => {
    const sl = App.slots[i];
    if (rects[k].wide) return selectCardWide(ctx, sl, i, rects[k], s, t, touch, mine);
    const { x, y, cw, ch } = rects[k], col = PLAYER_COLORS[i];
    const human = sl.type === 'human';
    // celular: tocar na vaga vazia entra; no seu card, setas/rostinhos trocam e o personagem confirma
    if (!human && !mine) Toque.zone(x, y, cw, ch, () => Toque.press('confirm'));
    if (mine && sl === mine) {
      if (sl.ready) Toque.zone(x, y, cw, ch, () => Toque.press('back'));
      else {
        Toque.zone(x, y + ch * 0.085, cw, ch * 0.78, () => Toque.press('confirm'));
        Toque.zone(x, y + ch * 0.12, cw * 0.28, ch * 0.42, () => Toque.press('left'));
        Toque.zone(x + cw * 0.72, y + ch * 0.12, cw * 0.28, ch * 0.42, () => Toque.press('right'));
        const N = CHARACTERS.length, rs = Math.min(cw / 8.5, ch * 0.065);
        for (let d = -3; d <= 3; d++) if (d) Toque.zone(x + cw / 2 + (d - 0.5) * rs * 1.15, y + ch * 0.87, rs * 1.15, ch * 0.13, () => { sl.ch = (sl.ch + d + N) % N; sl.bump = 1; Audio2.sfx.move(); });
      }
    }
    UI.glass(ctx, x, y, cw, ch, 20, human ? col : null, human);
    ctx.save(); roundRect(ctx, x, y, cw, ch, 20); ctx.clip();
    // faixa do jogador
    const hh = ch * 0.085;
    ctx.fillStyle = human ? col : 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, cw, hh);
    UI.fit(ctx, `J${i + 1}`, x + cw * 0.05, y + hh * 0.72, cw * 0.2, hh * 0.62, human ? '#10122a' : col, '900', 'left');
    if (human) {
      const dev = Input.get(sl.device);
      const jw = ctx.measureText(`J${i + 1}`).width, ix = x + cw * 0.05 + jw + hh * 0.7;
      if (dev && dev.kind === 'gp') UI.padIcon(ctx, ix, y + hh / 2, hh * 0.8, '#10122a'); else if (dev && (dev.kind === 'phone' || dev.kind === 'touch')) drawPhoneIcon(ctx, ix, y + hh / 2, hh * 0.8, '#10122a'); else UI.keyboardIcon(ctx, ix, y + hh / 2, hh * 0.8, '#10122a');
      UI.fit(ctx, dev ? dev.name : 'desconectado', ix + hh * 0.55, y + hh * 0.66, x + cw - (ix + hh * 0.55) - 8, hh * 0.45, '#10122a', 'bold', 'left');
    }
    if (!human) {
      const pulse = 0.6 + Math.sin(t * 4 + i) * 0.4;
      ctx.globalAlpha = 0.25; drawCharacter(ctx, CHARACTERS[(Math.floor(t * 1.5) + i * 3) % CHARACTERS.length], x + cw / 2, y + ch * 0.47, cw * 0.45, { t }); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(8,10,30,0.55)'; ctx.fillRect(x, y + ch * 0.25, cw, ch * 0.35);
      ctx.save(); ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = col; ctx.globalAlpha = 0.35 + pulse * 0.3; ctx.lineWidth = 3; roundRect(ctx, x + 6, y + hh + 6, cw - 12, ch - hh - 12, 14); ctx.stroke(); ctx.restore();
      ctx.globalAlpha = pulse;
      if (soCelular()) drawPhoneIcon(ctx, x + cw / 2, y + ch * 0.35, s * 0.07, '#fff');
      else if (!touch) UI.btnIcon(ctx, 'A', x + cw / 2, y + ch * 0.36, s * 0.03);
      ctx.globalAlpha = 1;
      UI.fit(ctx, touch ? (mine ? 'VAGA LIVRE' : 'TOQUE PARA ENTRAR') : soCelular() ? 'ENTRE PELO CELULAR' : 'APERTE PARA ENTRAR', x + cw / 2, y + ch * 0.46, cw * 0.86, s * 0.028, '#fff', '900', 'center');
      UI.fit(ctx, soCelular() ? 'Leia o QR e aperte A no celular' : 'Vaga vazia vira CPU', x + cw / 2, y + ch * 0.53, cw * 0.86, s * 0.02, '#aab0d8', 'normal', 'center');
      if (typeof Online !== 'undefined') Online.drawJoin(ctx, x + cw * 0.08, y + ch * 0.6, cw * 0.84, ch * 0.38, false);
      ctx.restore();
      return;
    }
    const c = CHARACTERS[sl.ch];
    // raios, holofote e pedestal
    UI.rays(ctx, x + cw / 2, y + ch * 0.36, cw * 0.6, c.color + '22', t);
    const sp = ctx.createLinearGradient(0, y + hh, 0, y + ch * 0.5);
    sp.addColorStop(0, 'rgba(255,255,255,0.18)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sp; ctx.beginPath(); ctx.moveTo(x + cw * 0.4, y + hh); ctx.lineTo(x + cw * 0.6, y + hh); ctx.lineTo(x + cw * 0.85, y + ch * 0.5); ctx.lineTo(x + cw * 0.15, y + ch * 0.5); ctx.fill();
    const py = y + ch * 0.49;
    const pg = ctx.createLinearGradient(0, py - ch * 0.02, 0, py + ch * 0.05);
    pg.addColorStop(0, c.color); pg.addColorStop(1, shade(c.color, -90));
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(x + cw / 2, py + ch * 0.012, cw * 0.34, ch * 0.045, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(x + cw / 2, py, cw * 0.3, ch * 0.03, 0, 0, Math.PI * 2); ctx.fill();
    const bump = 1 + sl.bump * 0.12;
    drawCharacter(ctx, c, x + cw / 2, py - ch * 0.04, Math.min(cw * 0.5, ch * 0.3) * bump, { t, moving: sl.ready, dir: 'down', squash: -sl.bump * 0.1 });
    if (!sl.ready) {
      const ax = cw * 0.08 + Math.sin(t * 6) * 3;
      UI.fit(ctx, '◀', x + ax, y + ch * 0.36, cw * 0.1, s * 0.045, '#fff', '900', 'center', '#140a2c');
      UI.fit(ctx, '▶', x + cw - ax, y + ch * 0.36, cw * 0.1, s * 0.045, '#fff', '900', 'center', '#140a2c');
    }
    UI.fit(ctx, c.name.toUpperCase(), x + cw / 2, y + ch * 0.62, cw * 0.9, s * 0.05, c.nameColor || c.color, '900', 'center', '#140a2c');
    UI.fit(ctx, c.desc, x + cw / 2, y + ch * 0.67, cw * 0.9, s * 0.021, '#dfe2ff', 'normal', 'center');
    const p = c.perk || {}, bx = x + cw * 0.1, bw = cw * 0.8, bh = Math.max(6, ch * 0.022);
    statBar(ctx, 'Bombas', 1 + (p.bombs || 0), 3, bx, y + ch * 0.705, bw, bh, '#7c7cff');
    statBar(ctx, 'Fogo', 2 + (p.fire || 0), 4, bx, y + ch * 0.745, bw, bh, '#ff7a2b');
    statBar(ctx, 'Velocidade', 1 + (p.speed || 0), 3, bx, y + ch * 0.785, bw, bh, '#5fe07a');
    ctx.fillStyle = 'rgba(255,210,58,0.15)'; roundRect(ctx, x + cw * 0.08, y + ch * 0.82, cw * 0.84, ch * 0.05, ch * 0.025); ctx.fill();
    UI.fit(ctx, '★ ' + c.perkText, x + cw / 2, y + ch * 0.855, cw * 0.8, s * 0.02, '#ffd23a', 'bold', 'center');
    // lista de rostinhos
    // carrossel com os vizinhos do personagem escolhido
    const N = CHARACTERS.length, rs = Math.min(cw / 8.5, ch * 0.065);
    for (let d = -3; d <= 3; d++) {
      const k = (sl.ch + d + N) % N, cc = CHARACTERS[k];
      const rx = x + cw / 2 + d * rs * 1.15, ry = y + ch * 0.935;
      if (d === 0) { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, ry - rs * 0.25, rs * 0.6, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = d === 0 ? 1 : 0.55 - Math.abs(d) * 0.1;
      drawCharacter(ctx, cc, rx, ry, rs * (d === 0 ? 1 : 0.85), { t: 0 });
      ctx.globalAlpha = 1;
    }
    UI.fit(ctx, `${sl.ch + 1} / ${N}`, x + cw - 10, y + ch * 0.985, cw * 0.2, s * 0.016, '#9aa0d0', 'bold', 'right');
    if (sl.ready) { // carimbo PRONTO!
      ctx.save(); ctx.translate(x + cw / 2, y + ch * 0.3); ctx.rotate(-0.18); ctx.scale(1 + sl.bump * 0.4, 1 + sl.bump * 0.4);
      ctx.fillStyle = 'rgba(30,140,60,0.85)'; roundRect(ctx, -cw * 0.36, -s * 0.035, cw * 0.72, s * 0.07, 10); ctx.fill();
      ctx.strokeStyle = '#b8ffc8'; ctx.lineWidth = 3; roundRect(ctx, -cw * 0.36, -s * 0.035, cw * 0.72, s * 0.07, 10); ctx.stroke();
      UI.fit(ctx, 'PRONTO!', 0, s * 0.017, cw * 0.66, s * 0.048, '#fff', '900', 'center');
      ctx.restore();
    }
    ctx.restore();
  };
  // os cards sobem um depois do outro quando a tela abre
  shown.forEach((i, k) => {
    const kk = Math.max(0, Math.min(1, (elS - 0.08 - k * 0.07) / 0.35));
    if (kk >= 1) return drawCard(i, k);
    if (kk <= 0) return;
    const e = 1 - Math.pow(1 - kk, 3);
    ctx.save(); ctx.globalAlpha = e; ctx.translate(0, (1 - e) * H * 0.25); drawCard(i, k); ctx.restore();
  });
  const touchHint = touch ? 'Toque nas setas ◀ ▶ ou use o direcional  •  toque no personagem ou aperte A para confirmar'
    : rects[0] && rects[0].wide ? 'Toque nas setas ◀ ▶ para trocar  •  toque no personagem para confirmar'
    : 'Toque nas setas ◀ ▶ ou nos rostinhos para trocar  •  toque no personagem para confirmar';
  if (allReady) {
    const bw = Math.min(footW, W * 0.6, s * 0.7), bh = bbh, bx = W / 2 - bw / 2, by = touch && portrait ? ctlTop - bh - 6 : H * 0.975 - bh;
    UI.button(ctx, bx, by, bw, bh, 'TODOS PRONTOS!  CONTINUAR ▶', true, t, { c1: '#9dff8a', c2: '#2fbf4a', glow: '#5fe07a' });
    Toque.zone(bx - 10, by - 6, bw + 20, bh + 12, () => Toque.press('start'));
  } else if (soCelular()) UI.fit(ctx, '📱 Só celulares jogam: leia o QR e aperte A para pegar uma vaga  •  Vaga vazia vira CPU', W / 2, H * 0.93, W * 0.9, s * 0.026, '#ffcf7a', 'bold', 'center', '#120a24');
  else UI.hints(ctx, [['DPAD', 'escolher'], ['A', 'confirmar'], ['B', 'sair'], ['A', 'novo jogador entra']], W / 2, touch && portrait ? ctlTop - s * 0.03 : H * 0.93, s * 0.022, footW, !mine ? 'Toque numa vaga para entrar' : mine.ready ? 'Esperando os outros  •  toque no seu card ou aperte B para trocar' : touchHint);
  if (!touch && !allReady && !soCelular()) UI.fit(ctx, 'Teclado: setas ou WASD para andar  •  Espaço ou Enter = bomba  •  Esc = voltar  •  Mouse: clique nos menus; na partida, clique = bomba e botão direito = especial', W / 2, H * 0.975, W * 0.9, s * 0.017, '#8f95c8', 'normal', 'center');
}

// cabeçalho colorido do card (J1, ícone do controle, nome) — usado nos cards deitados
function cardHeader(ctx, r, P, i, on, right, rightColor) {
  const col = PLAYER_COLORS[i], hh = P.hh;
  ctx.fillStyle = on ? col : 'rgba(255,255,255,0.08)'; ctx.fillRect(r.x, r.y, r.cw, hh);
  UI.fit(ctx, `J${i + 1}`, r.x + hh * 0.45, r.y + hh * 0.74, hh * 1.4, hh * 0.66, on ? '#10122a' : col, '900', 'left');
  if (right) UI.fit(ctx, right, r.x + r.cw - hh * 0.45, r.y + hh * 0.7, r.cw * 0.45, hh * 0.5, rightColor || (on ? '#10122a' : '#8a8fb8'), '900', 'right');
}
// personagem em cima do pedestal colorido, na coluna da esquerda do card deitado
function wideStage(ctx, r, P, c, t, bump, opts) {
  const cx = r.x + P.lw / 2, feet = P.by + P.bh * 0.84, size = Math.min(P.lw * 0.62, P.bh * 0.76) * bump;
  UI.rays(ctx, cx, P.by + P.bh * 0.45, P.lw * 0.55, c.color + '22', t);
  const pg = ctx.createLinearGradient(0, feet - P.bh * 0.04, 0, feet + P.bh * 0.08);
  pg.addColorStop(0, c.color); pg.addColorStop(1, shade(c.color, -90));
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(cx, feet + P.bh * 0.02, P.lw * 0.34, P.bh * 0.075, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(cx, feet, P.lw * 0.29, P.bh * 0.05, 0, 0, Math.PI * 2); ctx.fill();
  drawCharacter(ctx, c, cx, feet - size * 0.32, size, Object.assign({ t, dir: 'down' }, opts));
}
function wideArrows(ctx, r, P, t, s) {
  const ax = P.lw * 0.07 + Math.sin(t * 6) * 2, ay = P.by + P.bh * 0.52;
  UI.fit(ctx, '◀', r.x + ax, ay, P.lw * 0.14, s * 0.05, '#fff', '900', 'center', '#140a2c');
  UI.fit(ctx, '▶', r.x + P.lw - ax, ay, P.lw * 0.14, s * 0.05, '#fff', '900', 'center', '#140a2c');
}
// seleção, tela em pé: card deitado (personagem à esquerda, nome e atributos à direita)
function selectCardWide(ctx, sl, i, r, s, t, touch, mine) {
  const { x, y, cw, ch } = r, col = PLAYER_COLORS[i], human = sl.type === 'human', P = wideParts(r, s);
  if (!human && !mine) Toque.zone(x, y, cw, ch, () => Toque.press('confirm'));
  if (mine && sl === mine) {
    if (sl.ready) Toque.zone(x, y, cw, ch, () => Toque.press('back'));
    else {
      Toque.zone(x, P.by, P.lw * 0.3, P.bh, () => Toque.press('left'));
      Toque.zone(x + P.lw * 0.7, P.by, P.lw * 0.3, P.bh, () => Toque.press('right'));
      Toque.zone(x + P.lw * 0.3, P.by, P.lw * 0.4, P.bh, () => Toque.press('confirm'));
    }
  }
  UI.glass(ctx, x, y, cw, ch, 18, human ? col : null, human);
  ctx.save(); roundRect(ctx, x, y, cw, ch, 18); ctx.clip();
  if (!human) {
    cardHeader(ctx, r, P, i, false);
    const cx = x + P.lw / 2, pulse = 0.6 + Math.sin(t * 4 + i) * 0.4;
    ctx.globalAlpha = 0.22; drawCharacter(ctx, CHARACTERS[(Math.floor(t * 1.5) + i * 3) % CHARACTERS.length], cx, P.by + P.bh * 0.6, Math.min(P.lw * 0.5, P.bh * 0.6), { t }); ctx.globalAlpha = 1;
    if (!touch) { ctx.globalAlpha = pulse; UI.btnIcon(ctx, 'A', cx, P.by + P.bh * 0.28, s * 0.03); ctx.globalAlpha = 1; }
    UI.fit(ctx, touch ? (mine ? 'VAGA LIVRE' : 'TOQUE PARA ENTRAR') : 'APERTE PARA ENTRAR', cx, P.by + P.bh * 0.58, P.lw * 0.9, Math.min(s * 0.04, P.bh * 0.14), '#fff', '900', 'center', '#140a2c');
    UI.fit(ctx, 'Vaga vazia vira CPU', cx, P.by + P.bh * 0.75, P.lw * 0.9, Math.min(s * 0.03, P.bh * 0.1), '#aab0d8', 'normal', 'center');
    if (typeof Online !== 'undefined') { const qh = P.bh * 0.78; Online.drawJoin(ctx, P.rx + 4, P.by + (P.bh - qh) / 2, P.rw - 4, qh, true); }
    ctx.restore();
    return;
  }
  const dev = Input.get(sl.device), c = CHARACTERS[sl.ch], N = CHARACTERS.length, hh = P.hh;
  cardHeader(ctx, r, P, i, true, `${sl.ch + 1} / ${N}`);
  const jw = hh * 1.4, ix = x + hh * 0.45 + jw * 0.75;
  if (dev && dev.kind === 'gp') UI.padIcon(ctx, ix, y + hh / 2, hh * 0.8, '#10122a'); else if (dev && (dev.kind === 'phone' || dev.kind === 'touch')) drawPhoneIcon(ctx, ix, y + hh / 2, hh * 0.8, '#10122a'); else UI.keyboardIcon(ctx, ix, y + hh / 2, hh * 0.8, '#10122a');
  UI.fit(ctx, dev ? dev.name : 'desconectado', ix + hh * 0.6, y + hh * 0.68, cw * 0.5, hh * 0.48, '#10122a', 'bold', 'left');
  wideStage(ctx, r, P, c, t, 1 + sl.bump * 0.12, { moving: sl.ready, squash: -sl.bump * 0.1 });
  if (!sl.ready) wideArrows(ctx, r, P, t, s);
  // informações
  const { rx, rw, by, bh } = P;
  UI.fit(ctx, c.name.toUpperCase(), rx, by + bh * 0.24, rw, Math.min(s * 0.06, bh * 0.2), c.nameColor || c.color, '900', 'left', '#140a2c');
  UI.fit(ctx, c.desc, rx, by + bh * 0.37, rw, Math.min(s * 0.032, bh * 0.1), '#dfe2ff', 'normal', 'left');
  const p = c.perk || {}, sh = Math.max(6, bh * 0.07), ls = Math.min(s * 0.03, bh * 0.095);
  statBar(ctx, 'Bombas', 1 + (p.bombs || 0), 3, rx, by + bh * 0.45, rw, sh, '#7c7cff', ls);
  statBar(ctx, 'Fogo', 2 + (p.fire || 0), 4, rx, by + bh * 0.56, rw, sh, '#ff7a2b', ls);
  statBar(ctx, 'Velocidade', 1 + (p.speed || 0), 3, rx, by + bh * 0.67, rw, sh, '#5fe07a', ls);
  const ph = bh * 0.16;
  ctx.fillStyle = 'rgba(255,210,58,0.15)'; roundRect(ctx, rx, by + bh * 0.78, rw, ph, ph / 2); ctx.fill();
  UI.fit(ctx, '★ ' + c.perkText, rx + rw / 2, by + bh * 0.78 + ph * 0.7, rw * 0.92, ph * 0.6, '#ffd23a', 'bold', 'center');
  if (sl.ready) { // carimbo PRONTO!
    ctx.save(); ctx.translate(x + P.lw / 2, by + bh * 0.45); ctx.rotate(-0.18); ctx.scale(1 + sl.bump * 0.4, 1 + sl.bump * 0.4);
    const w = P.lw * 0.9, h = Math.min(bh * 0.3, s * 0.08);
    ctx.fillStyle = 'rgba(30,140,60,0.88)'; roundRect(ctx, -w / 2, -h / 2, w, h, 10); ctx.fill();
    ctx.strokeStyle = '#b8ffc8'; ctx.lineWidth = 3; roundRect(ctx, -w / 2, -h / 2, w, h, 10); ctx.stroke();
    UI.fit(ctx, 'PRONTO!', 0, h * 0.25, w * 0.86, h * 0.7, '#fff', '900', 'center');
    ctx.restore();
  }
  ctx.restore();
}

// --------- REGRAS / ARENA ---------
const RULE_ROWS = [
  ['Arena', 'Onde a batalha acontece. "Aleatória" sorteia uma arena a cada rodada.'],
  ['Formato da arena', 'Quadrada: a arena clássica (15 x 13). Larga 16:9: uma arena mais comprida (21 x 11) que preenche a tela da TV de ponta a ponta.'],
  ['Vitórias para ganhar', 'Quantas rodadas alguém precisa vencer para ser o campeão.'],
  ['Tempo da rodada', 'Quando o relógio zera, blocos começam a cair do céu e fecham a arena.'],
  ['Blocos caindo','Espiral: os blocos fecham da borda para o centro. Chuva: caem em lugares sorteados por toda a tela.'],
  ['Velocidade da queda', 'De quanto em quanto tempo cai um novo bloco do céu.'],
  ['Vingança', 'Quem é eliminado anda num carrinho pela borda e arremessa bombas; se acertar alguém, volta para a arena. Sempre: continua até o fim. Até a queda: os carrinhos vão embora quando os blocos começam a cair.'],
  ['Times', 'Todos contra todos: cada um por si. Vermelho x Azul: J1, J3 e J5 contra J2 e J4 — vence o time que sobrar (cuidado: a bomba do seu time também machuca!).'],
  ['Power-ups', 'Aperte A para escolher quais itens aparecem escondidos nos blocos e quantos de cada. ◀ ▶ troca entre os modelos prontos.'],
  ['Quantidade de NPCs', 'Quantos jogadores controlados pelo computador (NPCs) entram na partida.'],
  ['NPCs (contra quem jogar)', 'Aperte A para escolher os personagens dos NPCs, ou deixar cada um sorteado (?).'],
  ['Dificuldade dos NPCs', 'Fácil: NPCs distraídos, que demoram a fugir e quase não caçam ninguém. Normal: equilibrado. Difícil: espertos e agressivos.'],
  ['Sensibilidade do analógico', 'Quanto precisa empurrar o analógico para o personagem andar. Alta/Máxima: responde com um toquinho. Baixa: só andando com o analógico bem empurrado.'],
  ['COMEÇAR!', 'Aperte A ou START para começar a partida.'],
  ['Mais opções', 'Formato da arena, portais mágicos, blocos caindo, velocidade da queda, Vingança, analógico e Restaurar padrão.'],
  ['Restaurar padrão', 'Volta todas as regras da partida para o jeito original. Pergunta antes se você tem certeza.'],
  ['Voltar', 'Volta para as regras principais.'],
  ['Portais mágicos', 'Liga dois pares de portais na arena: entrou num, sai no outro do mesmo par (mesma cor). Ótimo para fugir das bombas!'],
];
// a tela fica em duas páginas: as regras principais e "Mais opções" (o resto, menos usado)
const RS_START = 13, RS_MORE = 14, RS_RESET = 15, RS_BACK = 16;
// tudo numa tela só (a sensibilidade do analógico saiu do menu)
const RULES_MAIN = [0, 1, 7, 2, 3, 8, 9, 10, 11, 4, 5, 6, 17, RS_RESET, RS_START];
const RULES_EXTRA = [];
const RULE_ACTIONS = [RS_MORE, RS_RESET, RS_BACK];
const rulesMore = () => RULES_EXTRA.includes(App.rules.sel);
const rulesIds = () => rulesMore() ? RULES_EXTRA : RULES_MAIN;
const REVENGE_OPTS = ['Sempre', 'Até a queda', 'Desligada'];
const revengeMode = R => R.revenge ? 2 : (R.revengeHurry ? 1 : 0);
function rulesUpdate() {
  const R = App.rules;
  if (App.rulesAsk) return rulesAskUpdate();
  const ids = rulesIds(), N = ids.length;
  if (!ids.includes(R.sel)) R.sel = ids[0];
  for (const d of Input.list()) {
    if (!mexeMenu(d.id) && d.id !== Toque.dev) continue; // toque e mouse sempre mexem nas regras
    const n = Input.nav(d.id), k = ids.indexOf(R.sel);
    if (n.up) { R.sel = ids[(k + N - 1) % N]; Audio2.sfx.move(); }
    if (n.down) { R.sel = ids[(k + 1) % N]; Audio2.sfx.move(); }
    const dir = n.left ? -1 : n.right ? 1 : 0;
    if (dir) {
      Audio2.sfx.move();
      const cyc = (v, m) => (v + dir + m) % m;
      if (R.sel === 0) R.arena = cyc(R.arena, ARENAS.length + 1);
      if (R.sel === 1) { R.board = cyc(R.board || 0, BOARD_FORMATS.length); setBoardFormat(R.board); }
      if (R.sel === 7) R.teams = R.teams ? 0 : 1;
      if (R.sel === 17) R.portals = R.portals ? 0 : 1;
      if (R.sel === 2) R.wins = Math.max(1, Math.min(7, R.wins + dir));
      if (R.sel === 3) R.time = cyc(R.time, TIME_OPTS.length);
      if (R.sel === 4) R.hurry = cyc(R.hurry, HURRY_OPTS.length);
      if (R.sel === 5) R.fall = cyc(R.fall, 3);
      if (R.sel === 6) { const m = cyc(revengeMode(R), 3); R.revenge = m === 2 ? 1 : 0; R.revengeHurry = m === 1 ? 1 : 0; }
      if (R.sel === 8) { const k = ITEM_PRESETS.findIndex(pr => itemsEqual(pr[1], R.itemCounts)); R.itemCounts = Object.assign({}, ITEM_PRESETS[(Math.max(0, k) + dir + ITEM_PRESETS.length) % ITEM_PRESETS.length][1]); }
      if (R.sel === 9) { const opts = ['auto', 0, 1, 2, 3, 4]; R.cpus = opts[(opts.indexOf(R.cpus) + dir + opts.length) % opts.length]; }
      if (R.sel === 11) R.level = cyc(R.level, 3);
      if (R.sel === 12) Input.setStickLevel(Input.stickLevel + dir);
      saveRules();
    }
    if (Input.pressed(d.id, 'back')) {
      Audio2.sfx.back();
      if (rulesMore()) { R.sel = RS_MORE; return; } // de "Mais opções" volta para as regras principais
      for (const s of App.slots) s.ready = false; goto('select'); return;
    }
    if (Input.pressed(d.id, 'start') || (Input.pressed(d.id, 'confirm') && R.sel === RS_START)) { startMatch(); return; }
    if (Input.pressed(d.id, 'confirm')) {
      if (R.sel === 8) { Audio2.sfx.select(); openItems(); return; }
      if (R.sel === 10) { Audio2.sfx.select(); openCpuPick(); return; }
      if (R.sel === RS_MORE) { Audio2.sfx.select(); R.sel = RULES_EXTRA[0]; return; }
      if (R.sel === RS_BACK) { Audio2.sfx.back(); R.sel = RS_MORE; return; }
      if (R.sel === RS_RESET) { Audio2.sfx.select(); App.rulesAsk = { sel: 1 }; return; }
      R.sel = rulesMore() ? RS_BACK : RS_START; Audio2.sfx.move();
    }
  }
}
// "Restaurar padrão": pergunta "tem certeza?" (começa no Cancelar)
function rulesAskUpdate() {
  const A = App.rulesAsk;
  for (const d of Input.list()) {
    if (!mexeMenu(d.id)) continue;
    const n = Input.nav(d.id);
    if (n.left || n.right || n.up || n.down) { A.sel = 1 - A.sel; Audio2.sfx.move(); }
    if (Input.pressed(d.id, 'back')) { Audio2.sfx.back(); App.rulesAsk = null; return; }
    if (Input.pressed(d.id, 'confirm') || Input.pressed(d.id, 'start')) {
      App.rulesAsk = null;
      if (A.sel === 0) { resetRules(); App.rules.sel = RS_RESET; App.rulesMsg = App.t; Audio2.sfx.select(); }
      else Audio2.sfx.back();
      return;
    }
  }
}
function rulesAskDraw(ctx, W, H) {
  const s = S(W, H), A = App.rulesAsk, t = App.t;
  ctx.fillStyle = 'rgba(8,6,24,0.78)'; ctx.fillRect(0, 0, W, H);
  Toque.zone(0, 0, W, H, () => {}); // nada embaixo responde enquanto a pergunta está aberta
  const pw = Math.min(W * 0.9, s * 1.05), ph = Math.min(H * 0.6, s * 0.5), px = (W - pw) / 2, py = (H - ph) / 2;
  UI.glass(ctx, px, py, pw, ph, 18, '#ffd23a', true);
  UI.fit(ctx, 'RESTAURAR PADRÃO?', W / 2, py + ph * 0.2, pw * 0.9, ph * 0.12, '#ffd23a', '900', 'center', '#140a2c');
  UI.fit(ctx, 'Tem certeza? Todas as regras da partida', W / 2, py + ph * 0.38, pw * 0.88, ph * 0.075, '#e6e8ff', 'normal', 'center');
  UI.fit(ctx, 'voltam ao jeito original.', W / 2, py + ph * 0.48, pw * 0.88, ph * 0.075, '#e6e8ff', 'normal', 'center');
  const bh = ph * 0.2, bw = pw * 0.4, by = py + ph * 0.66;
  [['SIM, RESTAURAR', 0, { c1: '#ff9a8a', c2: '#d8384a', glow: '#ff6a6a' }], ['CANCELAR', 1, {}]].forEach(([lbl, k, opt], j) => {
    const bx = j ? px + pw * 0.55 : px + pw * 0.05;
    UI.button(ctx, bx, by, bw, bh, lbl, A.sel === k, t, opt);
    Toque.zone(bx, by, bw, bh, () => { A.sel = k; Toque.press('confirm'); });
  });
}
// aviso rápido depois de restaurar
function rulesMsgDraw(ctx, W, H) {
  const s = S(W, H), k = App.t - (App.rulesMsg || -9);
  if (k > 2.2) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, (2.2 - k) * 3);
  const w = Math.min(W * 0.7, s * 0.6), h = s * 0.07, x = (W - w) / 2, y = H * 0.8;
  ctx.fillStyle = 'rgba(30,140,60,0.92)'; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  UI.fit(ctx, '✔ Regras restauradas!', W / 2, y + h * 0.66, w * 0.9, h * 0.5, '#fff', '900', 'center');
  ctx.restore();
}
function cpuCount() {
  const humans = App.slots.filter(s => s.type === 'human').length;
  // Completar enche até 4 (cantos); o centro (J5) só entra com 5 pessoas ou escolhendo o número de NPCs
  let n = App.rules.cpus === 'auto' ? Math.max(0, 4 - humans) : App.rules.cpus;
  n = Math.min(n, App.slots.length - humans);
  if (humans + n < 2) n = 2 - humans;
  return n;
}
function ruleValues() {
  const R = App.rules;
  return [
    R.arena === ARENAS.length ? 'Aleatória' : ARENAS[R.arena].name, BOARD_FORMATS[R.board || 0][0], String(R.wins), TIME_OPTS[R.time][1], HURRY_OPTS[R.hurry][1],
    ['Lenta', 'Normal', 'Rápida'][R.fall], REVENGE_OPTS[revengeMode(R)], R.teams ? 'Vermelho x Azul' : 'Todos contra todos', itemsSummary(),
    (R.cpus === 'auto' ? 'Completar (' + cpuCount() + ')' : String(cpuCount())), cpuCharsSummary(), LEVELS[R.level], Input.STICK_NAMES[Input.stickLevel], '',
    '', '', '', R.portals ? 'Ligados' : 'Desligados',
  ];
}
// botão quadrado com seta desenhada (diminuir ◀ / aumentar ▶): tem borda grossa embaixo e afunda ao ser tocado
let arrowHit = null; // { i, k, t } última seta tocada, para a animação de afundar
function arrowBtn(ctx, x, y, sz, dir, on, i) {
  const down = arrowHit && arrowHit.i === i && arrowHit.k === dir && App.t - arrowHit.t < 0.14, d = Math.max(2, sz * 0.09), off = down ? d * 0.8 : 0, r = sz * 0.22;
  ctx.fillStyle = on ? '#9a5a00' : '#1c1f3a'; roundRect(ctx, x, y + d, sz, sz - d, r); ctx.fill(); // lateral (a "altura" do botão)
  const g = ctx.createLinearGradient(0, y + off, 0, y + off + sz - d);
  if (on) { g.addColorStop(0, '#ffe680'); g.addColorStop(1, '#f2a019'); } else { g.addColorStop(0, '#5a5f86'); g.addColorStop(1, '#343852'); }
  ctx.fillStyle = g; roundRect(ctx, x, y + off, sz, sz - d, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = Math.max(1, sz * 0.04); ctx.beginPath(); ctx.moveTo(x + r, y + off + sz * 0.05); ctx.lineTo(x + sz - r, y + off + sz * 0.05); ctx.stroke();
  const cx = x + sz / 2, cy = y + off + (sz - d) / 2, a = sz * 0.2, sg = dir === 'left' ? -1 : 1;
  ctx.fillStyle = on ? '#4a2400' : '#fff'; ctx.beginPath(); ctx.moveTo(cx + sg * a, cy); ctx.lineTo(cx - sg * a * 0.75, cy - a); ctx.lineTo(cx - sg * a * 0.75, cy + a); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.07; ctx.strokeStyle = ctx.fillStyle; ctx.fill(); ctx.stroke();
  Toque.zone(x - 4, y - 4, sz + 8, sz + 8, () => { App.rules.sel = i; arrowHit = { i, k: dir, t: App.t }; Toque.press(dir); });
}
// celular: opções grandes para o dedo (2 colunas deitado), ◀ ▶ em cada linha, explicação e COMEÇAR embaixo
function rulesDrawTouch(ctx, W, H) {
  const s = S(W, H), R = App.rules, t = App.t, vals = ruleValues(), more = rulesMore();
  UI.bg(ctx, W, H, t);
  UI.title(ctx, more ? 'MAIS OPÇÕES' : 'REGRAS DA PARTIDA', W / 2, H * 0.085, Math.min(s * 0.075, W * 0.05), '#5fe07a');
  const land = W > H, cols = land ? 2 : 1;
  // deitado: opções em 2 colunas à esquerda, arena + explicação + COMEÇAR à direita
  // em pé: em cima a arena grande (esquerda) com Arena/Formato e a explicação ao lado (direita); depois as outras opções e, embaixo, o COMEÇAR
  const ids = rulesIds().filter(i => i !== RS_START && (land || more || i > 1));
  const per = Math.ceil(ids.length / cols);
  const mx = W * 0.03, gap = W * 0.02, areaW = land ? W * 0.72 : W - mx * 2, cw = (areaW - gap * (cols - 1)) / cols, top = Math.max(H * 0.12, Math.max(20, s * 0.055) * 2 + s * 0.045); // abaixo do botão de voltar
  const prevW = land ? 0 : W * 0.5, prevH = land ? 0 : Math.min(H * 0.22, s * 0.06 + prevW / (COLS + 0.8) * (ROWS + 0.9));
  const btnH = Math.max(38, s * 0.1), foot = land ? s * 0.02 : btnH + s * 0.045;
  const rowsTop = land ? top : top + prevH + s * 0.03; // em pé: as opções começam abaixo da arena
  const rowH = Math.min(s * 0.12, (H - rowsTop - foot) / per), rh = rowH * 0.86, labW = cw * (land ? 0.49 : 0.44) - rh * 0.35 - 6;
  // nomes das opções todos do mesmo tamanho (o do maior que couber); deitado, os mais compridos ficam curtos
  const SHORT = { 9: 'Nº de NPCs', 10: 'Quais NPCs', 11: 'Nível dos NPCs', 12: 'Analógico' }, lab = i => (land && SHORT[i]) || RULE_ROWS[i][0];
  let lfs = rh * 0.4; ctx.font = `bold ${Math.round(lfs)}px Segoe UI`;
  for (const i of ids) if (!RULE_ACTIONS.includes(i)) lfs = Math.min(lfs, rh * 0.4 * labW / Math.max(1, ctx.measureText(lab(i)).width));
  lfs = Math.max(8, lfs);
  ids.forEach((i, p) => {
    const c = Math.floor(p / per), r = p % per, x = mx + c * (cw + gap), y = rowsTop + r * rowH, h = rowH * 0.86, on = R.sel === i;
    if (RULE_ACTIONS.includes(i)) { // botões discretos: Mais opções ›, Restaurar padrão, ‹ Voltar
      const txt = { [RS_MORE]: 'Mais opções  ›', [RS_RESET]: '↺  Restaurar padrão', [RS_BACK]: '‹  Voltar' }[i];
      const col = i === RS_RESET ? '#ff9a8a' : '#9fe8ff';
      ctx.fillStyle = on ? 'rgba(255,210,58,0.2)' : 'rgba(255,255,255,0.04)'; roundRect(ctx, x, y, cw, h, h * 0.3); ctx.fill();
      ctx.save(); ctx.setLineDash(on ? [] : [6, 5]); ctx.strokeStyle = on ? '#ffd23a' : 'rgba(160,170,240,0.45)'; ctx.lineWidth = on ? 2.5 : 1.5; roundRect(ctx, x, y, cw, h, h * 0.3); ctx.stroke(); ctx.restore();
      UI.fit(ctx, txt, x + cw / 2, y + h * 0.5 + lfs * 0.36, cw * 0.9, lfs, on ? '#ffd23a' : col, 'bold', 'center');
      Toque.zone(x, y, cw, h, () => { R.sel = i; Toque.press('confirm'); });
      return;
    }
    ctx.fillStyle = on ? 'rgba(255,210,58,0.2)' : (r % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)');
    roundRect(ctx, x, y, cw, h, h * 0.3); ctx.fill();
    if (on) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2.5; roundRect(ctx, x, y, cw, h, h * 0.3); ctx.stroke(); }
    UI.fit(ctx, lab(i), x + h * 0.35, y + h * 0.5 + lfs * 0.36, labW, lfs, '#fff', 'bold', 'left');
    const opens = i === 8 || i === 10, arrows = i !== 10;
    const vx0 = x + cw * (land ? 0.49 : 0.44), vx1 = x + cw - h * 0.08, aw = land ? Math.min(h * 0.9, cw * 0.11) : h * 0.92;
    Toque.zone(x, y, cw, h, () => { R.sel = i; if (opens) Toque.press('confirm'); else if (R.sel === i) Audio2.sfx.move(); });
    if (arrows) {
      arrowBtn(ctx, vx0, y + (h - aw) / 2, aw, 'left', on, i);
      arrowBtn(ctx, vx1 - aw, y + (h - aw) / 2, aw, 'right', on, i);
    }
    const vl = arrows ? vx0 + aw : vx0, vr = arrows ? vx1 - aw : vx1;
    UI.fit(ctx, (i === 4 ? ['Espiral', 'Chuva', 'Desligada'][R.hurry] : vals[i]) + (opens ? '  ›' : ''), (vl + vr) / 2, y + h * 0.64, vr - vl - 8, h * 0.4, on ? '#ffd23a' : '#9fe8ff', 'bold', 'center');
  });
  // arena escolhida + explicação da opção escolhida + COMEÇAR
  const px = land ? mx + areaW + W * 0.025 : mx, pw = land ? W - mx - px : prevW;
  const bw = land ? pw : W * 0.7, bx = land ? px : (W - bw) / 2, by = H - btnH - s * 0.02;
  const on = R.sel === RS_START;
  UI.button(ctx, bx, by, bw, btnH, 'COMEÇAR!', true, t, { c1: '#9dff8a', c2: '#2fbf4a', glow: '#5fe07a' });
  Toque.zone(bx - 8, by - 6, bw + 16, btnH + 12, () => { R.sel = RS_START; Toque.press('start'); });
  const py = top, ph = land ? Math.min(H * 0.42, pw * 0.72) : prevH;
  arenaPreview(ctx, px, py, pw, ph, t, s);
  // tocar na arena troca para a próxima
  if (!more) Toque.zone(px, py, pw, ph, () => { R.sel = 0; Toque.press('right'); });
  const sel = on ? 0 : R.sel, fs = land ? s * 0.034 : s * 0.024;
  let dx = land ? px : px + pw + W * 0.03, dw = land ? pw : W - mx - dx, dy0 = land ? py + ph + s * 0.02 : py, dh = land ? by - dy0 - s * 0.02 : ph;
  if (!land && !more) {
    // em pé: Arena e Formato bem discretos ao lado da arena (◀ valor ▶)
    // a caixa da Arena começa na mesma altura do quadro da arena (abaixo do nome dela)
    const lh2 = s * 0.032, sh = Math.min(s * 0.075, ph * 0.17), boxTop = py + Math.min(ph * 0.13, s * 0.04) * 1.5;
    dy0 = boxTop - lh2 * 1.15; dh = py + ph - dy0;
    [0, 1].forEach(i => {
      const y0 = dy0 + i * (lh2 + sh + s * 0.025), y = y0 + lh2 * 1.15, onR = R.sel === i, aw = sh * 0.88;
      UI.fit(ctx, i ? 'Formato' : 'Arena', dx, y0 + lh2 * 0.85, dw, lh2 * 0.85, onR ? '#ffd23a' : '#aab0d8', 'bold', 'left');
      ctx.fillStyle = onR ? 'rgba(255,210,58,0.18)' : 'rgba(255,255,255,0.08)'; roundRect(ctx, dx, y, dw, sh, sh * 0.35); ctx.fill();
      if (onR) { ctx.strokeStyle = 'rgba(255,210,58,0.8)'; ctx.lineWidth = 1.5; roundRect(ctx, dx, y, dw, sh, sh * 0.35); ctx.stroke(); }
      Toque.zone(dx, y, dw, sh, () => { R.sel = i; });
      arrowBtn(ctx, dx + 2, y + sh * 0.06, aw, 'left', onR, i); arrowBtn(ctx, dx + dw - aw - 2, y + sh * 0.06, aw, 'right', onR, i);
      UI.fit(ctx, vals[i], dx + dw / 2, y + sh * 0.62, dw - aw * 2 - 10, sh * 0.38, onR ? '#ffd23a' : '#9fe8ff', 'bold', 'center');
    });
    const used = 2 * (lh2 + sh + s * 0.025) + s * 0.01;
    dy0 += used; dh -= used;
  }
  ctx.font = `normal ${Math.round(fs)}px Segoe UI`;
  const lines = []; let line = '';
  for (const w of RULE_ROWS[sel][1].split(' ')) { const tt = line ? line + ' ' + w : w; if (ctx.measureText(tt).width > dw * 0.97) { lines.push(line); line = w; } else line = tt; }
  lines.push(line);
  const lh = fs * 1.2, nl = Math.max(1, Math.floor(dh / lh) - 1);
  UI.fit(ctx, RULE_ROWS[sel][0] + ':', dx, dy0 + lh * 0.85, dw, fs * 1.05, '#ffd23a', '900', 'left');
  lines.slice(0, nl).forEach((l, k) => UI.fit(ctx, l + (k === nl - 1 && lines.length > nl ? '…' : ''), dx, dy0 + lh * (k + 1.85), dw, fs, '#e6e8ff', 'normal', 'left'));
  rulesMsgDraw(ctx, W, H);
  if (App.rulesAsk) rulesAskDraw(ctx, W, H);
}
// miniatura da arena escolhida, com a aparência real (cenário, chão, blocos e personagens nos cantos)
function arenaPreview(ctx, x, y, w, h, t, s) {
  const R = App.rules, rnd = R.arena === ARENAS.length, A = rnd ? ARENAS[Math.floor(t * 0.8) % ARENAS.length] : ARENAS[R.arena];
  const nSp = App.slots.filter(q => q.type === 'human').length + cpuCount() > 4 ? 5 : 4;
  if (!App.preview || App.preview.id !== A.id || App.preview.cols !== COLS || App.preview.n !== nSp) App.preview = { id: A.id, cols: COLS, n: nSp, map: buildMap(A, nSp) };
  const lab = Math.min(h * 0.13, s * 0.04), ts = Math.min(w / (COLS + 0.8), (h - lab * 1.5) / (ROWS + 0.9));
  if (ts < 3) return;
  const bw = ts * (COLS + 0.8), bh = ts * (ROWS + 0.9), bx = x + (w - bw) / 2, by = y + lab * 1.5;
  UI.fit(ctx, rnd ? 'Arena aleatória' : A.name, x + w / 2, y + lab * 1.05, w, lab, A.accent, '900', 'center', '#140a2c');
  ctx.save();
  roundRect(ctx, bx, by, bw, bh, ts * 0.6); ctx.clip();
  ctx.translate(bx, by);
  const PL = { ox: (bw - ts * COLS) / 2, oy: (bh - ts * ROWS) / 2, ts, hud: 0 };
  Scenery.background(ctx, A, bw, bh, t, PL);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, PL.ox - ts * 0.1, PL.oy + ts * 0.1, ts * COLS + ts * 0.2, ts * ROWS + ts * 0.1, ts * 0.3); ctx.fill();
  Scenery.floor(ctx, A, PL, t);
  for (let yy = 0; yy < ROWS; yy++) {
    for (let xx = 0; xx < COLS; xx++) {
      const c = App.preview.map[yy][xx];
      if (c === 1) Scenery.hard(ctx, A, PL.ox + xx * ts, PL.oy + yy * ts, ts, xx, yy, t);
      else if (c === 2) Scenery.soft(ctx, A, PL.ox + xx * ts, PL.oy + yy * ts, ts, xx, yy, t);
    }
    SPAWNS.forEach(([sx, sy], i) => { if (sy === yy && i < nSp) drawCharacter(ctx, CHARACTERS[(i * 2) % CHARACTERS.length], PL.ox + (sx + 0.5) * ts, PL.oy + (sy + 0.5) * ts, ts * 1.05, { t: t + i }); });
  }
  Scenery.ambient(ctx, A, bw, bh, t, PL);
  ctx.restore();
  ctx.strokeStyle = A.accent; ctx.lineWidth = 2.5; roundRect(ctx, bx, by, bw, bh, ts * 0.6); ctx.stroke();
}
function rulesDraw(ctx, W, H) {
  if (touchOn()) return rulesDrawTouch(ctx, W, H);
  const s = S(W, H), R = App.rules, t = App.t;
  UI.bg(ctx, W, H, t);
  const more = rulesMore();
  UI.title(ctx, more ? 'MAIS OPÇÕES' : 'REGRAS DA PARTIDA', W / 2, H * 0.085, Math.min(s * 0.055, W * 0.05), '#5fe07a');
  const vals = ruleValues(), ids = rulesIds();
  const wide = W > H * 1.2;
  const lw = wide ? W * 0.52 : W * 0.9, lx = wide ? W * 0.04 : W * 0.05, top = H * 0.13;
  const rowH = Math.min(s * 0.075, (H * (wide ? 0.74 : 0.5)) / Math.max(10, ids.length));
  ids.forEach((i, p) => {
    const label = RULE_ROWS[i][0], y = top + p * rowH, on = R.sel === i;
    if (i === RS_START) { Toque.zone(lx + lw * 0.2, y, lw * 0.6, rowH * 1.1, () => { R.sel = i; Toque.press('start'); }); UI.button(ctx, lx + lw * 0.2, y + rowH * 0.12, lw * 0.6, rowH * 0.9, 'COMEÇAR!', on, t, { c1: '#9dff8a', c2: '#2fbf4a', glow: '#5fe07a' }); return; }
    if (RULE_ACTIONS.includes(i)) { // Mais opções ›, Restaurar padrão, ‹ Voltar
      const txt = { [RS_MORE]: 'Mais opções  ›', [RS_RESET]: '↺  Restaurar padrão', [RS_BACK]: '‹  Voltar' }[i], h = rowH * 0.88;
      ctx.fillStyle = on ? 'rgba(255,210,58,0.18)' : 'rgba(255,255,255,0.03)'; roundRect(ctx, lx, y, lw, h, rowH * 0.3); ctx.fill();
      ctx.save(); ctx.setLineDash(on ? [] : [6, 5]); ctx.strokeStyle = on ? '#ffd23a' : 'rgba(160,170,240,0.45)'; ctx.lineWidth = on ? 2.5 : 1.5; roundRect(ctx, lx, y, lw, h, rowH * 0.3); ctx.stroke(); ctx.restore();
      UI.fit(ctx, txt, lx + lw / 2, y + rowH * 0.58, lw * 0.9, rowH * 0.4, on ? '#ffd23a' : i === RS_RESET ? '#ff9a8a' : '#9fe8ff', 'bold', 'center');
      Toque.zone(lx, y, lw, h, () => { R.sel = i; Toque.press('confirm'); });
      return;
    }
    ctx.fillStyle = on ? 'rgba(255,210,58,0.18)' : (p % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)');
    roundRect(ctx, lx, y, lw, rowH * 0.88, rowH * 0.3); ctx.fill();
    if (on) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2.5; roundRect(ctx, lx, y, lw, rowH * 0.88, rowH * 0.3); ctx.stroke(); }
    UI.fit(ctx, label, lx + rowH * 0.4, y + rowH * 0.58, lw * 0.44, rowH * 0.4, '#fff', 'bold', 'left');
    const vx = lx + lw - rowH * 0.4, zh = rowH * 0.88;
    // mouse: clicar no nome escolhe; na metade esquerda/direita do valor diminui/aumenta
    Toque.zone(lx, y, lw, zh, () => { R.sel = i; if (i === 8 || i === 10) Toque.press('confirm'); });
    if (i === 10) UI.fit(ctx, vals[i] + '  ›', vx, y + rowH * 0.58, lw * 0.5, rowH * 0.4, on ? '#ffd23a' : '#9fe8ff', 'bold', 'right');
    else {
      const sq = zh * 0.86, ax0 = lx + lw * 0.5, ax1 = lx + lw - rowH * 0.12 - sq, sy = y + (zh - sq) / 2;
      arrowBtn(ctx, ax0, sy, sq, 'left', on, i); arrowBtn(ctx, ax1, sy, sq, 'right', on, i);
      UI.fit(ctx, vals[i], (ax0 + sq + ax1) / 2, y + rowH * 0.58, ax1 - ax0 - sq - 10, rowH * 0.4, on ? '#ffd23a' : '#9fe8ff', 'bold', 'center');
    }
  });
  // painel da direita: prévia da arena + explicação
  const px = wide ? W * 0.59 : W * 0.05, pw = wide ? W * 0.37 : W * 0.9, py = wide ? top : top + rowH * Math.max(10, ids.length) + 10;
  const ph = wide ? H * 0.74 : Math.max(60, H * 0.9 - py);
  UI.glass(ctx, px, py, pw, ph, 18, null, true);
  const A = R.arena === ARENAS.length ? ARENAS[Math.floor(t * 0.8) % ARENAS.length] : ARENAS[R.arena];
  UI.fit(ctx, R.arena === ARENAS.length ? 'Arena aleatória' : A.name, px + pw / 2, py + s * 0.05, pw * 0.9, s * 0.032, A.accent, '900', 'center', '#140a2c');
  const nSp = App.slots.filter(s => s.type === 'human').length + cpuCount() > 4 ? 5 : 4; // com 5 jogadores o centro aparece livre
  if (!App.preview || App.preview.id !== A.id || App.preview.cols !== COLS || App.preview.n !== nSp) App.preview = { id: A.id, cols: COLS, n: nSp, map: buildMap(A, nSp) };
  const ts = Math.max(0, Math.min((pw * 0.8) / COLS, (ph - s * 0.27) / (ROWS + 1.2))), showPrev = ts >= 5, mx = px + (pw - ts * COLS) / 2, my = py + s * 0.08 + ts * 0.5;
  // prévia com a aparência real da arena (mesmo cenário, chão e blocos do jogo)
  const bx = px + pw * 0.03, by = showPrev ? my - ts * 0.75 : py + s * 0.04, bw = pw * 0.94, bh = showPrev ? ts * (ROWS + 1.3) : 0;
  if (showPrev) { // janela estreita demais: sem miniatura, só a explicação
  ctx.save();
  roundRect(ctx, bx, by, bw, bh, ts * 0.6); ctx.clip();
  ctx.translate(bx, by);
  const PL = { ox: mx - bx, oy: my - by, ts, hud: 0 };
  Scenery.background(ctx, A, bw, bh, t, PL);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, PL.ox - ts * 0.1, PL.oy + ts * 0.1, ts * COLS + ts * 0.2, ts * ROWS + ts * 0.1, ts * 0.3); ctx.fill();
  Scenery.floor(ctx, A, PL, t);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const c = App.preview.map[y][x];
      if (c === 1) Scenery.hard(ctx, A, PL.ox + x * ts, PL.oy + y * ts, ts, x, y, t);
      else if (c === 2) Scenery.soft(ctx, A, PL.ox + x * ts, PL.oy + y * ts, ts, x, y, t);
    }
    SPAWNS.forEach(([x, yy], i) => { if (yy === y && i < nSp) drawCharacter(ctx, CHARACTERS[(i * 2) % CHARACTERS.length], PL.ox + (x + 0.5) * ts, PL.oy + (y + 0.5) * ts, ts * 1.05, { t: t + i }); });
  }
  Scenery.ambient(ctx, A, bw, bh, t, PL);
  ctx.restore();
  ctx.strokeStyle = A.accent; ctx.lineWidth = 2.5; roundRect(ctx, bx, by, bw, bh, ts * 0.6); ctx.stroke();
  }
  // explicação da opção escolhida
  const desc = RULE_ROWS[R.sel][1];
  const words = desc.split(' '); const lines = []; let line = '';
  ctx.font = `normal ${Math.round(s * 0.022)}px Segoe UI`;
  for (const w of words) { const tt = line ? line + ' ' + w : w; if (ctx.measureText(tt).width > pw * 0.86) { lines.push(line); line = w; } else line = tt; }
  lines.push(line);
  const dy = by + bh + s * 0.04;
  UI.fit(ctx, RULE_ROWS[R.sel][0], px + pw / 2, dy, pw * 0.9, s * 0.026, '#ffd23a', '900', 'center');
  lines.slice(0, 4).forEach((l, i) => UI.fit(ctx, l, px + pw / 2, dy + s * 0.035 * (i + 1), pw * 0.9, s * 0.022, '#e6e8ff', 'normal', 'center'));
  UI.hints(ctx, [['DPAD', 'escolher / mudar'], ['START', 'começar'], ['B', 'voltar']], W / 2, H * 0.94, s * 0.022, W * 0.92);
  rulesMsgDraw(ctx, W, H);
  if (App.rulesAsk) rulesAskDraw(ctx, W, H);
}

function startMatch() {
  Audio2.sfx.select();
  setBoardFormat(App.rules.board || 0);
  saveLastChars();
  const players = [];
  App.slots.forEach((s, i) => { if (s.type === 'human') players.push({ slot: i, ch: CHARACTERS[s.ch], device: s.device, cpu: false }); });
  let n = cpuCount();
  const used = new Set(players.map(p => p.ch.id));
  for (let i = 0; i < App.slots.length && n > 0; i++) {
    if (players.some(p => p.slot === i)) continue;
    const free = CHARACTERS.filter(c => !used.has(c.id));
    const want = App.rules.cpuChars[i];
    const ch = want >= 0 && CHARACTERS[want] ? CHARACTERS[want] : free[(Math.random() * free.length) | 0]; used.add(ch.id);
    players.push({ slot: i, ch, device: null, cpu: true, level: App.rules.level + 1 });
    n--;
  }
  players.sort((a, b) => a.slot - b.slot);
  App.match = { players, wins: App.slots.map(() => 0), needWins: App.rules.wins, round: 0 };
  nextRound();
}
function nextRound() {
  const R = App.rules, M = App.match;
  M.round++;
  const arena = R.arena === ARENAS.length ? ARENAS[(Math.random() * ARENAS.length) | 0] : ARENAS[R.arena];
  const opts = { hurry: HURRY_OPTS[R.hurry][0], fall: R.fall, itemCounts: R.itemCounts, revenge: R.revenge === 0, revengeHurry: !R.revengeHurry, teams: !!R.teams, portals: !!R.portals };
  App.game = new Game({ arena, players: M.players, time: TIME_OPTS[R.time][0], wins: M.wins, needWins: M.needWins, opts, round: M.round });
  goto('game'); Audio2.sfx.start(); Audio2.music(true);
}
