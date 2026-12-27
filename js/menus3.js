// ===== Telas extras das regras: Power-ups e Personagens da CPU =====

// ---------- POWER-UPS ----------
const ITEM_ORDER = ['bomb', 'fire', 'maxfire', 'speed', 'kick', 'shield', 'remote', 'pierce', 'line', 'glove', 'grab', 'bpass', 'egg', 'skull'];
const ITEM_MAX = 12;
const mkItems = (a) => { const o = {}; ITEM_ORDER.forEach((k, i) => o[k] = a[i]); return o; };
//                                  bomb fire max spd kick shld rem prf lin luva muq fant ovo cav
const ITEM_PRESETS = [
  ['Normal',            mkItems([5, 5, 1, 3, 2, 2, 1, 1, 1, 1, 1, 1, 3, 2])],
  ['Poucos',            mkItems([3, 3, 0, 2, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1])],
  ['Muitos',            mkItems([8, 8, 2, 5, 3, 3, 2, 2, 2, 2, 2, 2, 5, 3])],
  ['Sem especiais',     mkItems([5, 5, 1, 3, 2, 2, 0, 0, 0, 0, 0, 0, 0, 2])],
  ['Festa das especiais', mkItems([3, 3, 1, 2, 2, 1, 3, 3, 3, 3, 3, 3, 4, 1])],
  ['Caveiras!',         mkItems([4, 4, 1, 3, 2, 1, 0, 0, 0, 0, 0, 0, 1, 8])],
  ['Nenhum',            mkItems([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])],
];
const itemsEqual = (a, b) => ITEM_ORDER.every(k => (a[k] | 0) === (b[k] | 0));
const itemsTotal = c => ITEM_ORDER.reduce((s, k) => s + (c[k] | 0), 0);
function itemsPreset(c) { const p = ITEM_PRESETS.find(pr => itemsEqual(pr[1], c)); return p ? p[0] : null; }
function itemsSummary() {
  const c = App.rules.itemCounts, n = itemsTotal(c), p = itemsPreset(c);
  return `${p || 'Personalizado'} (${n} ${n === 1 ? 'item' : 'itens'})`;
}
// regras salvas antes desta versão não têm estes campos
(() => {
  const R = App.rules;
  if (!R.itemCounts || typeof R.itemCounts !== 'object') R.itemCounts = Object.assign({}, ITEM_PRESETS[0][1]);
  if (R.itemCounts.egg === undefined) R.itemCounts.egg = 3; // ovos chegaram depois
  if (R.itemCounts.bpass === undefined) R.itemCounts.bpass = (R.itemCounts.glove | 0) ? Math.min(R.itemCounts.glove | 0, 3) : 0; // Fantasma chegou depois
  if (R.itemCounts.grab === undefined) R.itemCounts.grab = Math.min(R.itemCounts.glove | 0, 3); // Muque chegou depois
  for (const k of ITEM_ORDER) R.itemCounts[k] = Math.max(0, Math.min(ITEM_MAX, R.itemCounts[k] | 0));
  if (!Array.isArray(R.cpuChars)) R.cpuChars = [];
  while (R.cpuChars.length < App.slots.length) R.cpuChars.push(-1); // regras salvas com 4 vagas ganham a 5ª sorteada
  R.cpuChars.length = App.slots.length;
  if (R.chv !== 2 && R.chv !== 3) { R.cpuChars = R.cpuChars.map(v => v >= 10 ? v + 1 : v); R.chv = 2; } // Gustavo entrou depois dos 10 humanos: bichos andaram uma casa
  const idx = id => CHARACTERS.findIndex(c => c.id === id);
  if (R.chv === 2) { // até aqui os NPCs escolhidos eram guardados pelo número na lista antiga
    const OLD = ['joao', 'bianca', 'giovanna', 'bruno', 'regina', 'glauber', 'hingrid', 'camila', 'rhavi', 'natasha', 'gustavo',
      'faisca', 'pingo', 'brasa', 'lima', 'nuvem', 'jabu', 'pipoca', 'tuim', 'beethoven'];
    R.cpuChars = R.cpuChars.map(v => v >= 0 && OLD[v] ? idx(OLD[v]) : -1); R.chv = 3;
  } else if (Array.isArray(R.cpuIds)) R.cpuChars = R.cpuChars.map((v, i) => R.cpuIds[i] ? idx(R.cpuIds[i]) : -1); // agora pelo nome: a ordem pode mudar à vontade
  R.cpuChars = R.cpuChars.map(v => (Number.isInteger(v) && v >= -1 && v < CHARACTERS.length) ? v : -1);
  if (!(R.board >= 0 && R.board < BOARD_FORMATS.length)) R.board = 0;
  setBoardFormat(R.board);
  // personagem que cada vaga (J1..J5) usou na última partida
  if (Array.isArray(R.lastChars)) R.lastChars.forEach((id, i) => { const k = idx(id); if (App.slots[i] && k >= 0) App.slots[i].ch = k; });
})();
// guarda o personagem de cada vaga junto com as regras (chamado ao começar a partida)
function saveLastChars() { App.rules.lastChars = App.slots.map(s => CHARACTERS[s.ch] ? CHARACTERS[s.ch].id : null); saveRules(); }
// "Restaurar padrão": regras, power-ups, NPCs e analógico voltam ao jeito original
// (os personagens que os jogadores acabaram de escolher continuam)
function resetRules() {
  const R = App.rules;
  for (const k of Object.keys(R)) delete R[k];
  Object.assign(R, JSON.parse(JSON.stringify(RULES_DEFAULT)), { itemCounts: Object.assign({}, ITEM_PRESETS[0][1]), cpuChars: App.slots.map(() => -1), board: 0, revengeHurry: 0, chv: 3 });
  setBoardFormat(0); App.preview = null;
  Input.setStickLevel(2);
  saveRules();
}
function saveRules() {
  const R = App.rules;
  R.cpuIds = (R.cpuChars || []).map(v => v >= 0 && CHARACTERS[v] ? CHARACTERS[v].id : null);
  try { localStorage.setItem('kabum-rules', JSON.stringify(R)); } catch (e) {}
}

let itemsSel = 0, itemsRoom = 0;
function openItems() {
  itemsSel = 0;
  // quantos blocos quebráveis existem na arena escolhida (para avisar se não couber)
  const A = App.rules.arena === ARENAS.length ? ARENAS[0] : ARENAS[App.rules.arena];
  const m = buildMap(A); itemsRoom = 0;
  for (const row of m) for (const c of row) if (c === 2) itemsRoom++;
  App.scene = 'items';
}
function itemsUpdate() {
  const R = App.rules, C = R.itemCounts, N = ITEM_ORDER.length + 2;
  for (const d of Input.list()) {
    if (!mexeMenu(d.id)) continue;
    const n = Input.nav(d.id);
    if (n.up) { itemsSel = (itemsSel + N - 1) % N; Audio2.sfx.move(); }
    if (n.down) { itemsSel = (itemsSel + 1) % N; Audio2.sfx.move(); }
    const dir = n.left ? -1 : n.right ? 1 : 0;
    if (dir) {
      if (itemsSel < ITEM_ORDER.length) {
        const k = ITEM_ORDER[itemsSel], v = Math.max(0, Math.min(ITEM_MAX, C[k] + dir));
        if (v !== C[k]) { C[k] = v; Audio2.sfx.move(); }
      } else if (itemsSel === ITEM_ORDER.length) {
        const i = ITEM_PRESETS.findIndex(pr => itemsEqual(pr[1], C));
        const ni = i < 0 ? (dir > 0 ? 0 : ITEM_PRESETS.length - 1) : (i + dir + ITEM_PRESETS.length) % ITEM_PRESETS.length;
        R.itemCounts = Object.assign({}, ITEM_PRESETS[ni][1]); Audio2.sfx.move();
      }
      saveRules();
    }
    const done = Input.pressed(d.id, 'back') || Input.pressed(d.id, 'start') || (Input.pressed(d.id, 'confirm') && itemsSel === N - 1);
    if (done) { Audio2.sfx.back(); saveRules(); App.rules.sel = 8; App.scene = 'rules'; return; }
    if (Input.pressed(d.id, 'confirm')) { itemsSel = N - 1; Audio2.sfx.move(); }
  }
}
// celular: itens em 2 colunas (deitado) com ◀ ▶ grandes; modelo pronto e OK embaixo
function itemsDrawTouch(ctx, W, H) {
  const s = Math.min(W, H), t = App.t, C = App.rules.itemCounts, NI = ITEM_ORDER.length;
  UI.bg(ctx, W, H, t);
  UI.title(ctx, 'POWER-UPS', W / 2, H * 0.08, Math.min(s * 0.075, W * 0.05), '#ffd23a');
  const tot = itemsTotal(C), over = itemsRoom && tot > itemsRoom;
  UI.fit(ctx, tot === 0 ? 'Nenhum item: partida só na raça!' : `Total: ${tot} itens por rodada` + (itemsRoom ? `  •  esta arena tem ${itemsRoom} blocos` : ''), W / 2, H * 0.125, W * 0.9, s * 0.03, over ? '#ffb070' : '#d8ffe0', 'bold', 'center');
  const land = W > H, cols = land ? 2 : 1, per = Math.ceil(NI / cols);
  const mx = W * 0.03, gap = W * 0.02, cw = (W - mx * 2 - gap * (cols - 1)) / cols, top = H * 0.15;
  const rowH = Math.min(s * 0.14, (H * 0.97 - top) / (per + (land ? 1 : 2)));
  const arrowsRow = (x, y, w, h, i, label, on, dim) => {
    const aw = h * 0.85, vx1 = x + w - h * 0.12, vx0 = vx1 - aw * 2 - Math.max(h * 1.6, w * 0.22);
    for (const [ax, lbl, k] of [[vx0, '◀', 'left'], [vx1 - aw, '▶', 'right']]) {
      ctx.fillStyle = on ? '#ffd23a' : 'rgba(120,130,220,0.45)'; roundRect(ctx, ax, y + h * 0.1, aw, h * 0.8, h * 0.25); ctx.fill();
      UI.fit(ctx, lbl, ax + aw / 2, y + h * 0.66, aw, h * 0.45, on ? '#3a1600' : '#fff', '900', 'center');
      Toque.zone(ax - 4, y, aw + 8, h, () => { itemsSel = i; Toque.press(k); });
    }
    UI.fit(ctx, label, (vx0 + aw + vx1 - aw) / 2, y + h * 0.64, vx1 - vx0 - aw * 2 - 6, h * 0.4, on ? '#ffd23a' : (dim ? '#8a8fb8' : '#9fe8ff'), 'bold', 'center');
    return vx0;
  };
  ITEM_ORDER.forEach((k, i) => {
    const c = Math.floor(i / per), r = i % per, x = mx + c * (cw + gap), y = top + r * rowH, h = rowH * 0.86, on = itemsSel === i, v = C[k] | 0;
    const info = HELP_ITEMS.find(hh => hh[0] === k) || [k, k, ''];
    ctx.fillStyle = on ? 'rgba(255,210,58,0.2)' : (r % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)');
    roundRect(ctx, x, y, cw, h, h * 0.3); ctx.fill();
    if (on) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2.5; roundRect(ctx, x, y, cw, h, h * 0.3); ctx.stroke(); }
    Toque.zone(x, y, cw, h, () => { itemsSel = i; });
    ctx.globalAlpha = v ? 1 : 0.35; Render.drawItem(ctx, k, x + h * 0.6, y + h * 0.5, h * 0.85, t); ctx.globalAlpha = 1;
    const vx0 = arrowsRow(x, y, cw, h, i, v ? String(v) : 'não aparece', on, !v);
    UI.fit(ctx, info[1], x + h * 1.2, y + h * 0.64, vx0 - x - h * 1.3, h * 0.42, v ? '#fff' : '#8a8fb8', 'bold', 'left');
  });
  // modelo pronto + OK
  const y = top + per * rowH, h = rowH * 0.86, onP = itemsSel === NI;
  const pw = land ? cw : W - mx * 2, okW = land ? cw * 0.6 : W * 0.5;
  const yP = y, yO = land ? y : y + rowH;
  ctx.fillStyle = onP ? 'rgba(255,210,58,0.2)' : 'rgba(120,140,255,0.16)'; roundRect(ctx, mx, yP, pw, h, h * 0.3); ctx.fill();
  Toque.zone(mx, yP, pw, h, () => { itemsSel = NI; });
  const vx0 = arrowsRow(mx, yP, pw, h, NI, itemsPreset(C) || 'Personalizado', onP);
  UI.fit(ctx, 'Modelo pronto', mx + h * 0.35, yP + h * 0.64, vx0 - mx - h * 0.5, h * 0.4, '#fff', 'bold', 'left');
  const ox = land ? mx + cw + gap + (cw - okW) / 2 : (W - okW) / 2;
  UI.button(ctx, ox, yO, okW, h, 'OK', true, t, { c1: '#9dff8a', c2: '#2fbf4a', glow: '#5fe07a' });
  Toque.zone(ox - 8, yO - 4, okW + 16, h + 8, () => Toque.press('start'));
}
// mouse no PC: clicar na linha escolhe; metade esquerda/direita da quantidade diminui/aumenta
function itemZones(x, y, w, h, i) {
  Toque.zone(x, y, w * 0.66, h, () => { itemsSel = i; });
  Toque.zone(x + w * 0.66, y, w * 0.17, h, () => { itemsSel = i; Toque.press('left'); });
  Toque.zone(x + w * 0.83, y, w * 0.17, h, () => { itemsSel = i; Toque.press('right'); });
}
function itemsDraw(ctx, W, H) {
  if (touchOn()) return itemsDrawTouch(ctx, W, H);
  const s = Math.min(W, H), t = App.t, C = App.rules.itemCounts;
  UI.bg(ctx, W, H, t);
  UI.title(ctx, 'POWER-UPS', W / 2, H * 0.08, Math.min(s * 0.055, W * 0.05), '#ffd23a');
  UI.fit(ctx, 'Escolha quais itens ficam escondidos nos blocos e quantos de cada', W / 2, H * 0.125, W * 0.9, s * 0.022, '#cfd3ff', 'normal', 'center');
  const rows = ITEM_ORDER.length + 2, top = H * 0.15, rowH = Math.min(s * 0.062, (H * 0.73) / rows);
  const pw = Math.min(W * 0.9, s * 1.25), px = (W - pw) / 2;
  ITEM_ORDER.forEach((k, i) => {
    const y = top + i * rowH, on = itemsSel === i, v = C[k] | 0;
    const info = HELP_ITEMS.find(h => h[0] === k) || [k, k, ''];
    itemZones(px, y, pw, rowH * 0.88, i);
    ctx.fillStyle = on ? 'rgba(255,210,58,0.18)' : (i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)');
    roundRect(ctx, px, y, pw, rowH * 0.88, rowH * 0.3); ctx.fill();
    if (on) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2.5; roundRect(ctx, px, y, pw, rowH * 0.88, rowH * 0.3); ctx.stroke(); }
    ctx.globalAlpha = v ? 1 : 0.35;
    Render.drawItem(ctx, k, px + rowH * 0.6, y + rowH * 0.44, rowH * 0.78, t);
    ctx.globalAlpha = 1;
    UI.fit(ctx, info[1], px + rowH * 1.15, y + rowH * 0.58, pw * 0.24, rowH * 0.42, v ? '#fff' : '#8a8fb8', 'bold', 'left');
    UI.fit(ctx, info[2], px + rowH * 1.15 + pw * 0.25, y + rowH * 0.57, pw * 0.36, rowH * 0.3, '#aab0d8', 'normal', 'left');
    // bolinhas mostrando a quantidade
    const bx = px + pw * 0.68, bw = pw * 0.2, dot = bw / ITEM_MAX;
    for (let j = 0; j < ITEM_MAX; j++) {
      ctx.fillStyle = j < v ? Render.ITEM_STYLE[k][1] : 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.arc(bx + dot * (j + 0.5), y + rowH * 0.44, Math.min(dot * 0.36, rowH * 0.12), 0, Math.PI * 2); ctx.fill();
    }
    const label = v ? String(v) : 'não aparece';
    UI.fit(ctx, on ? `◀ ${label} ▶` : label, px + pw - rowH * 0.35, y + rowH * 0.58, pw * 0.11, rowH * (v ? 0.42 : 0.3), on ? '#ffd23a' : (v ? '#9fe8ff' : '#8a8fb8'), 'bold', 'right');
  });
  // linha de modelos prontos
  const yP = top + ITEM_ORDER.length * rowH, onP = itemsSel === ITEM_ORDER.length;
  itemZones(px, yP, pw, rowH * 0.88, ITEM_ORDER.length);
  ctx.fillStyle = onP ? 'rgba(255,210,58,0.18)' : 'rgba(120,140,255,0.14)'; roundRect(ctx, px, yP, pw, rowH * 0.88, rowH * 0.3); ctx.fill();
  if (onP) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2.5; roundRect(ctx, px, yP, pw, rowH * 0.88, rowH * 0.3); ctx.stroke(); }
  UI.fit(ctx, 'Modelo pronto', px + rowH * 0.4, yP + rowH * 0.58, pw * 0.4, rowH * 0.42, '#fff', 'bold', 'left');
  const pn = itemsPreset(C) || 'Personalizado';
  UI.fit(ctx, onP ? `◀  ${pn}  ▶` : pn, px + pw - rowH * 0.35, yP + rowH * 0.58, pw * 0.5, rowH * 0.42, onP ? '#ffd23a' : '#9fe8ff', 'bold', 'right');
  // OK
  const yO = top + (ITEM_ORDER.length + 1) * rowH;
  Toque.zone(W / 2 - pw * 0.2, yO, pw * 0.4, rowH * 1.1, () => Toque.press('start'));
  UI.button(ctx, W / 2 - pw * 0.2, yO + rowH * 0.1, pw * 0.4, rowH * 0.9, 'OK', itemsSel === rows - 1, t, { c1: '#9dff8a', c2: '#2fbf4a', glow: '#5fe07a' });
  // total
  const tot = itemsTotal(C), over = itemsRoom && tot > itemsRoom;
  const msg = tot === 0 ? 'Nenhum item: partida só na raça!' : `Total: ${tot} itens por rodada` + (itemsRoom ? `  •  esta arena tem ${itemsRoom} blocos` : '') + (over ? ' (os que sobrarem ficam de fora)' : '');
  UI.fit(ctx, msg, W / 2, yO + rowH * 1.45, W * 0.9, s * 0.022, over ? '#ffb070' : '#d8ffe0', 'bold', 'center');
  UI.hints(ctx, [['DPAD', '▲▼ escolher  ◀▶ quantidade'], ['A', 'OK'], ['B', 'voltar']], W / 2, H * 0.965, s * 0.021, W * 0.92);
}

// ---------- PERSONAGENS DA CPU ----------
function cpuSlots() {
  const n = cpuCount(), out = [];
  for (let i = 0; i < App.slots.length && out.length < n; i++) if (App.slots[i].type !== 'human') out.push(i);
  return out;
}
function cpuCharsSummary() {
  const sl = cpuSlots();
  if (!sl.length) return 'Nenhum NPC';
  const ids = sl.map(i => App.rules.cpuChars[i]);
  if (ids.every(v => v < 0)) return 'Sorteados';
  return ids.map(v => v < 0 ? '?' : CHARACTERS[v].name).join(', ');
}
let cpuSel = 0;
const cpuBump = [0, 0, 0, 0, 0];
let cpuFrom = 'rules';
function openCpuPick(fromSelect) { cpuSel = 0; cpuFrom = fromSelect ? 'select' : 'rules'; App.scene = 'cpupick'; }
function cpuPickUpdate(dt) {
  const R = App.rules, list = cpuSlots(), N = CHARACTERS.length;
  for (let i = 0; i < cpuBump.length; i++) cpuBump[i] = Math.max(0, cpuBump[i] - dt * 4);
  if (cpuSel >= list.length) cpuSel = 0;
  for (const d of Input.list()) {
    if (!mexeMenu(d.id)) continue;
    const n = Input.nav(d.id);
    if (list.length) {
      if (n.up) { cpuSel = (cpuSel + list.length - 1) % list.length; Audio2.sfx.move(); }
      if (n.down || Input.pressed(d.id, 'special')) { cpuSel = (cpuSel + 1) % list.length; Audio2.sfx.move(); }
      const dir = n.left ? -1 : n.right ? 1 : 0;
      if (dir) {
        const si = list[cpuSel];
        R.cpuChars[si] = (R.cpuChars[si] + 1 + dir + N + 1) % (N + 1) - 1; // -1 = sorteado
        cpuBump[si] = 1; Audio2.sfx.move(); saveRules();
        if (R.cpuChars[si] >= 0) Audio2.voice(CHARACTERS[R.cpuChars[si]], 'yay', true);
      }
    }
    if (Input.pressed(d.id, 'back') && cpuFrom === 'select') { Audio2.sfx.back(); saveRules(); for (const s of App.slots) s.ready = false; App.scene = 'select'; return; }
    if (Input.pressed(d.id, 'back') || Input.pressed(d.id, 'confirm') || Input.pressed(d.id, 'start')) {
      if (cpuFrom === 'select') Audio2.sfx.select(); else Audio2.sfx.back();
      saveRules(); App.rules.sel = cpuFrom === 'select' ? 0 : 10; App.scene = 'rules'; return;
    }
  }
}
// tela em pé: card deitado do NPC (personagem à esquerda; nome, vantagem e rostinhos à direita)
function cpuCardWide(ctx, i, ci, r, s, t, touch) {
  const R = App.rules, N = CHARACTERS.length, { x, y, cw, ch } = r, col = PLAYER_COLORS[i], on = ci === cpuSel, P = wideParts(r, s);
  const pick = d => { cpuSel = ci; R.cpuChars[i] = ((R.cpuChars[i] + 1 + d) % (N + 1) + N + 1) % (N + 1) - 1; cpuBump[i] = 1; Audio2.sfx.move(); saveRules(); if (R.cpuChars[i] >= 0) Audio2.voice(CHARACTERS[R.cpuChars[i]], 'yay', true); };
  Toque.zone(x, y, cw, ch, () => { cpuSel = ci; });
  Toque.zone(x, P.by, P.lw * 0.32, P.bh, () => { cpuSel = ci; Toque.press('left'); });
  Toque.zone(x + P.lw * 0.68, P.by, P.lw * 0.32, P.bh, () => { cpuSel = ci; Toque.press('right'); });
  UI.glass(ctx, x, y, cw, ch, 18, on ? col : null, on);
  ctx.save(); roundRect(ctx, x, y, cw, ch, 18); ctx.clip();
  cardHeader(ctx, r, P, i, true, `NPC ${ci + 1}`);
  const v = R.cpuChars[i], bump = 1 + cpuBump[i] * 0.12, { rx, rw, by, bh } = P;
  if (v < 0) {
    const c = CHARACTERS[Math.floor(t * 3 + i * 5) % N], cx = x + P.lw / 2;
    ctx.globalAlpha = 0.28; drawCharacter(ctx, c, cx, by + bh * 0.84 - P.bh * 0.24, Math.min(P.lw * 0.6, bh * 0.74) * bump, { t, dir: 'down' }); ctx.globalAlpha = 1;
    UI.fit(ctx, '?', cx, by + bh * 0.72, P.lw * 0.5, bh * 0.6, '#ffd23a', '900', 'center', '#140a2c');
    UI.fit(ctx, 'SORTEADO', rx, by + bh * 0.28, rw, Math.min(s * 0.06, bh * 0.2), '#ffd23a', '900', 'left', '#140a2c');
    UI.fit(ctx, 'um personagem diferente a cada partida', rx, by + bh * 0.43, rw, Math.min(s * 0.032, bh * 0.1), '#dfe2ff', 'normal', 'left');
  } else {
    const c = CHARACTERS[v];
    wideStage(ctx, r, P, c, t, bump, { squash: -cpuBump[i] * 0.1 });
    UI.fit(ctx, c.name.toUpperCase(), rx, by + bh * 0.28, rw, Math.min(s * 0.06, bh * 0.2), c.nameColor || c.color, '900', 'left', '#140a2c');
    UI.fit(ctx, c.desc, rx, by + bh * 0.43, rw, Math.min(s * 0.032, bh * 0.1), '#dfe2ff', 'normal', 'left');
    UI.fit(ctx, '★ ' + c.perkText, rx, by + bh * 0.57, rw, Math.min(s * 0.03, bh * 0.095), '#ffd23a', 'bold', 'left');
  }
  if (on || touch) wideArrows(ctx, r, P, t, s);
  // rostinhos: "?" + personagens (tocar troca)
  const rs = Math.min(rw / 8.2, bh * 0.2), ry = by + bh * 0.86;
  for (let d = -3; d <= 3; d++) {
    const k = ((v + 1 + d) % (N + 1) + N + 1) % (N + 1) - 1, fx = rx + rw / 2 + d * rs * 1.15;
    if (d) Toque.zone(fx - rs * 0.58, ry - rs * 1.1, rs * 1.15, rs * 1.5, () => pick(d));
    if (d === 0) { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(fx, ry - rs * 0.25, rs * 0.6, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = d === 0 ? 1 : 0.55 - Math.abs(d) * 0.1;
    if (k < 0) UI.fit(ctx, '?', fx, ry, rs, rs * 1.1, '#ffd23a', '900', 'center');
    else drawCharacter(ctx, CHARACTERS[k], fx, ry, rs * (d === 0 ? 1 : 0.85), { t: 0 });
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function cpuPickDraw(ctx, W, H) {
  const s = Math.min(W, H), t = App.t, R = App.rules, list = cpuSlots(), N = CHARACTERS.length;
  UI.bg(ctx, W, H, t);
  UI.title(ctx, 'CONTRA QUEM VAMOS JOGAR?', W / 2, H * 0.09, Math.min(s * 0.055, W * 0.045), '#9fe8ff');
  // só as vagas dos NPCs (os jogadores já escolheram na tela anterior)
  const rects = slotRects(W, H, Math.max(1, list.length)), touch = touchOn();
  for (let ci = 0; ci < list.length; ci++) {
    const i = list[ci];
    if (rects[ci].wide) { cpuCardWide(ctx, i, ci, rects[ci], s, t, touch); continue; }
    const { x, y, cw, ch } = rects[ci], col = PLAYER_COLORS[i], sl = App.slots[i];
    const isCpu = true, on = ci === cpuSel;
    // celular: tocar no card escolhe o NPC; setas e rostinhos trocam o personagem
    if (isCpu) {
      Toque.zone(x, y, cw, ch, () => { cpuSel = ci; });
      Toque.zone(x, y + ch * 0.12, cw * 0.28, ch * 0.42, () => { cpuSel = ci; Toque.press('left'); });
      Toque.zone(x + cw * 0.72, y + ch * 0.12, cw * 0.28, ch * 0.42, () => { cpuSel = ci; Toque.press('right'); });
      const rs = Math.min(cw / 8.5, ch * 0.065);
      for (let d = -3; d <= 3; d++) if (d) Toque.zone(x + cw / 2 + (d - 0.5) * rs * 1.15, y + ch * 0.83, rs * 1.15, ch * 0.17, () => {
        cpuSel = ci; R.cpuChars[i] = ((R.cpuChars[i] + 1 + d) % (N + 1) + N + 1) % (N + 1) - 1; cpuBump[i] = 1; Audio2.sfx.move(); saveRules();
        if (R.cpuChars[i] >= 0) Audio2.voice(CHARACTERS[R.cpuChars[i]], 'yay', true);
      });
    }
    UI.glass(ctx, x, y, cw, ch, 20, on ? col : null, on);
    ctx.save(); roundRect(ctx, x, y, cw, ch, 20); ctx.clip();
    const hh = ch * 0.085;
    ctx.fillStyle = isCpu ? col : 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, cw, hh);
    UI.fit(ctx, `J${i + 1}`, x + cw * 0.05, y + hh * 0.72, cw * 0.2, hh * 0.62, isCpu ? '#10122a' : col, '900', 'left');
    UI.fit(ctx, sl.type === 'human' ? 'JOGADOR' : isCpu ? `NPC ${ci + 1}` : 'VAZIO', x + cw * 0.95, y + hh * 0.7, cw * 0.5, hh * 0.5, isCpu ? '#10122a' : '#8a8fb8', '900', 'right');
    if (!isCpu) {
      if (sl.type === 'human') {
        ctx.globalAlpha = 0.45; drawCharacter(ctx, CHARACTERS[sl.ch], x + cw / 2, y + ch * 0.45, Math.min(cw * 0.42, ch * 0.25), { t, dir: 'down' }); ctx.globalAlpha = 1;
        UI.fit(ctx, CHARACTERS[sl.ch].name, x + cw / 2, y + ch * 0.6, cw * 0.86, s * 0.032, '#cfd3ff', '900', 'center');
        UI.fit(ctx, 'escolhido pelo jogador', x + cw / 2, y + ch * 0.65, cw * 0.86, s * 0.019, '#8a8fb8', 'normal', 'center');
      } else UI.fit(ctx, 'Sem jogador', x + cw / 2, y + ch * 0.45, cw * 0.86, s * 0.026, '#8a8fb8', 'bold', 'center');
      ctx.restore(); continue;
    }
    const v = R.cpuChars[i], bump = 1 + cpuBump[i] * 0.12, py = y + ch * 0.49, size = Math.min(cw * 0.5, ch * 0.3) * bump;
    if (v < 0) {
      // sorteado: personagens passando bem clarinhos + interrogação
      const c = CHARACTERS[Math.floor(t * 3 + i * 5) % N];
      ctx.globalAlpha = 0.28; drawCharacter(ctx, c, x + cw / 2, py - ch * 0.04, size, { t, dir: 'down' }); ctx.globalAlpha = 1;
      UI.fit(ctx, '?', x + cw / 2, y + ch * 0.4, cw * 0.4, s * 0.14, '#ffd23a', '900', 'center', '#140a2c');
      UI.fit(ctx, 'SORTEADO', x + cw / 2, y + ch * 0.62, cw * 0.9, s * 0.045, '#ffd23a', '900', 'center', '#140a2c');
      UI.fit(ctx, 'um personagem diferente a cada partida', x + cw / 2, y + ch * 0.67, cw * 0.9, s * 0.019, '#dfe2ff', 'normal', 'center');
    } else {
      const c = CHARACTERS[v];
      UI.rays(ctx, x + cw / 2, y + ch * 0.36, cw * 0.6, c.color + '22', t);
      const pg = ctx.createLinearGradient(0, py - ch * 0.02, 0, py + ch * 0.05);
      pg.addColorStop(0, c.color); pg.addColorStop(1, shade(c.color, -90));
      ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(x + cw / 2, py + ch * 0.012, cw * 0.34, ch * 0.045, 0, 0, Math.PI * 2); ctx.fill();
      drawCharacter(ctx, c, x + cw / 2, py - ch * 0.04, size, { t, dir: 'down', squash: -cpuBump[i] * 0.1 });
      UI.fit(ctx, c.name.toUpperCase(), x + cw / 2, y + ch * 0.62, cw * 0.9, s * 0.05, c.nameColor || c.color, '900', 'center', '#140a2c');
      UI.fit(ctx, c.desc, x + cw / 2, y + ch * 0.67, cw * 0.9, s * 0.021, '#dfe2ff', 'normal', 'center');
      UI.fit(ctx, '★ ' + c.perkText, x + cw / 2, y + ch * 0.72, cw * 0.86, s * 0.02, '#ffd23a', 'bold', 'center');
    }
    if (on || touch) {
      const ax = cw * 0.08 + Math.sin(t * 6) * 3;
      UI.fit(ctx, '◀', x + ax, y + ch * 0.36, cw * 0.1, s * 0.045, '#fff', '900', 'center', '#140a2c');
      UI.fit(ctx, '▶', x + cw - ax, y + ch * 0.36, cw * 0.1, s * 0.045, '#fff', '900', 'center', '#140a2c');
    }
    // carrossel: "?" + personagens
    const rs = Math.min(cw / 8.5, ch * 0.065);
    for (let d = -3; d <= 3; d++) {
      const k = ((v + 1 + d) % (N + 1) + N + 1) % (N + 1) - 1, rx = x + cw / 2 + d * rs * 1.15, ry = y + ch * 0.9;
      if (d === 0) { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, ry - rs * 0.25, rs * 0.6, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = d === 0 ? 1 : 0.55 - Math.abs(d) * 0.1;
      if (k < 0) UI.fit(ctx, '?', rx, ry, rs, rs * 1.1, '#ffd23a', '900', 'center');
      else drawCharacter(ctx, CHARACTERS[k], rx, ry, rs * (d === 0 ? 1 : 0.85), { t: 0 });
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  if (!list.length) UI.fit(ctx, 'Nenhum NPC nesta partida — mude "Quantidade de NPCs" nas regras', W / 2, H * 0.88, W * 0.9, s * 0.026, '#ffcf7a', 'bold', 'center', '#120a24');
  {
    const s2 = Math.min(W, H), bw = Math.min(W * 0.5, s2 * 0.6), bh = Math.max(36, s2 * (touch ? 0.085 : 0.06)), bx = W / 2 - bw / 2, by = H * 0.975 - bh;
    UI.button(ctx, bx, by, bw, bh, cpuFrom === 'select' ? 'CONTINUAR ▶' : 'OK', true, t, { c1: '#9dff8a', c2: '#2fbf4a', glow: '#5fe07a' });
    Toque.zone(bx - 8, by - 6, bw + 16, bh + 12, () => Toque.press('confirm'));
  }
  UI.hints(ctx, [['DPAD', '◀▶ personagem (ou ? sorteado)  ▲▼ outro NPC'], ['A', cpuFrom === 'select' ? 'continuar' : 'OK'], ['B', 'voltar']], W / 2, rects[0].wide ? H * 0.905 : H * 0.875, s * 0.02, W * 0.92);
}

// --------- PRÊMIOS (depois do campeão) ---------
// Quatro destaques da partida, com o retrato de quem ganhou cada um.
const AWARDS = [
  { k: 'k', icon: '💥', title: 'MAIS EXPLOSIVO', unit: n => n === 1 ? '1 adversário derrubado' : n + ' adversários derrubados', best: 'max', color: '#ff6a3a' },
  { k: 'b', icon: '📦', title: 'DESTRUIDOR', unit: n => n + ' blocos quebrados', best: 'max', color: '#e0a050' },
  { k: 'i', icon: '🎁', title: 'COLECIONADOR', unit: n => n + ' itens pegos', best: 'max', color: '#5fe07a' },
  { k: 'd', icon: '🛡️', title: 'SOBREVIVENTE', unit: n => n === 0 ? 'nunca caiu!' : n === 1 ? 'caiu só 1 vez' : 'caiu só ' + n + ' vezes', best: 'min', color: '#4da3ff' },
];
function awardsList() {
  const M = App.match, st = (M && M.stats) || {};
  return AWARDS.map(a => {
    let win = null, val = 0;
    for (const p of M.players) {
      const v = (st[p.slot] || { k: 0, b: 0, i: 0, d: 0 })[a.k];
      if (!win || (a.best === 'max' ? v > val : v < val) || (v === val && (M.wins[p.slot] | 0) > (M.wins[win.slot] | 0))) { win = p; val = v; }
    }
    return { a, p: win, v: val };
  }).filter(x => x.p && !(x.a.best === 'max' && x.v === 0));
}
function openAwards() { App.awT = App.t; App.awards = awardsList(); if (!App.awards.length) { openSelect(); return; } goto('premios'); }
function awardsUpdate() {
  const el = App.t - App.awT, n = App.awards.length;
  // uma "batida" de som a cada cartão que aparece
  const shown = Math.min(n, Math.floor((el - 0.3) / 0.45) + 1);
  if (shown > (App.awShown || 0)) { App.awShown = shown; (Audio2.sfx.award || Audio2.sfx.select)(); }
  if (el < 0.8) return;
  for (const d of Input.list()) if (Input.pressed(d.id, 'confirm') || Input.pressed(d.id, 'start') || Input.pressed(d.id, 'back')) { Audio2.sfx.select(); App.awShown = 0; openSelect(); return; }
}
function awardsDraw(ctx, W, H) {
  const s = Math.min(W, H), t = App.t, el = t - App.awT, L = App.awards, n = L.length;
  UI.bg(ctx, W, H, t, ['#24124f', '#4a1450']);
  UI.rays(ctx, W / 2, H * 0.5, Math.max(W, H) * 0.7, 'rgba(255,230,120,0.05)', t);
  UI.title(ctx, 'PRÊMIOS DA PARTIDA', W / 2, H * 0.12, s * 0.075, '#ffd23a');
  const portrait = H > W, cols = portrait ? 2 : n, rows = Math.ceil(n / cols);
  const gap = s * 0.03, cw = Math.min(s * 0.42, (W * 0.92 - gap * (cols - 1)) / cols), chh = Math.min(cw * 1.35, (H * 0.7 - gap * (rows - 1)) / rows);
  const x0 = W / 2 - (cols * cw + (cols - 1) * gap) / 2, y0 = H * 0.2 + (H * 0.7 - (rows * chh + (rows - 1) * gap)) / 2;
  L.forEach(({ a, p, v }, i) => {
    const k = Math.max(0, Math.min(1, (el - 0.3 - i * 0.45) / 0.4)); if (k <= 0) return;
    const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (chh + gap);
    const sc = k < 1 ? 0.6 + 0.4 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.08 : 1;
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x + cw / 2, y + chh / 2); ctx.scale(sc, sc); ctx.translate(-cw / 2, -chh / 2);
    UI.glass(ctx, 0, 0, cw, chh, s * 0.025, a.color, true);
    const hg = ctx.createRadialGradient(cw / 2, chh * 0.5, 0, cw / 2, chh * 0.5, cw * 0.5); hg.addColorStop(0, a.color + '66'); hg.addColorStop(1, a.color + '00');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, cw, chh);
    UI.fit(ctx, a.icon + ' ' + a.title, cw / 2, chh * 0.13, cw * 0.9, chh * 0.075, a.color, '900', 'center', '#140a2c');
    const cs = Math.min(cw * 0.62, chh * 0.5);
    drawCharacter(ctx, p.ch, cw / 2, chh * 0.5, cs, { t: t * 1.4 + i, moving: true });
    UI.fit(ctx, p.ch.name + (p.cpu ? ' (NPC)' : ' · J' + (p.slot + 1)), cw / 2, chh * 0.8, cw * 0.9, chh * 0.07, '#fff', '900', 'center', '#140a2c');
    UI.fit(ctx, a.unit(v), cw / 2, chh * 0.9, cw * 0.9, chh * 0.05, '#e6e8ff', 'bold', 'center');
    ctx.restore();
  });
  if (el > 0.8) {
    UI.hints(ctx, [['A', 'continuar']], W / 2, H * 0.95, s * 0.024, W * 0.9, 'Toque na tela para continuar');
    Toque.zone(0, 0, W, H, () => Toque.press('confirm'));
  }
}

// --------- RECORDES (hall da fama guardado neste aparelho) ---------
// Ao fim de cada campeonato: +1 título para o campeão (ou para todo o time), e soma rodadas ganhas e derrubadas.
function loadRecords() { try { return JSON.parse(localStorage.getItem('kabum-recordes') || '{}'); } catch (e) { return {}; } }
function saveRecords(M, champ) {
  const R = loadRecords(), teams = App.game && App.game.opts.teams;
  for (const p of M.players) {
    const r = R[p.ch.id] || (R[p.ch.id] = { t: 0, r: 0, k: 0, j: 0 });
    r.j++; r.r += M.wins[p.slot] | 0; r.k += ((M.stats || {})[p.slot] || { k: 0 }).k;
    if (p === champ || (teams && p.slot % 2 === champ.slot % 2)) r.t++;
  }
  try { localStorage.setItem('kabum-recordes', JSON.stringify(R)); } catch (e) {}
}
function recordsUpdate() {
  for (const d of Input.list()) if (Input.pressed(d.id, 'confirm') || Input.pressed(d.id, 'back') || Input.pressed(d.id, 'start')) { Audio2.sfx.back(); goto('title'); App.sel = TITLE_ITEMS.indexOf('RECORDES'); return; }
}
function recordsDraw(ctx, W, H) {
  const s = Math.min(W, H), t = App.t, el = t - (App.sceneT || -9);
  UI.bg(ctx, W, H, t, ['#2a1660', '#123a6a']);
  UI.title(ctx, '🏆 RECORDES', W / 2, H * 0.11, s * 0.075, '#ffd23a');
  const R = loadRecords();
  const list = CHARACTERS.filter(c => R[c.id] && R[c.id].j).map(c => ({ c, r: R[c.id] })).sort((a, b) => b.r.t - a.r.t || b.r.r - a.r.r || b.r.k - a.r.k).slice(0, 10);
  if (!list.length) {
    UI.fit(ctx, 'Ainda não tem recordes neste aparelho.', W / 2, H * 0.45, W * 0.9, s * 0.04, '#fff', 'bold', 'center', '#120a24');
    UI.fit(ctx, 'Jogue um campeonato até o fim para aparecer aqui!', W / 2, H * 0.53, W * 0.9, s * 0.03, '#cfd3ff', 'bold', 'center');
  }
  const cols = W > H ? 2 : 1, per = Math.ceil(list.length / cols), gap = s * 0.02;
  const cw = Math.min(W * 0.44, (W * 0.92 - gap) / cols), rh = Math.min(s * 0.12, (H * 0.74) / Math.max(1, per) - gap * 0.5);
  const x0 = W / 2 - (cols * cw + (cols - 1) * gap) / 2, y0 = H * 0.19;
  const MED = ['#ffd23a', '#d8dcf0', '#e0915a'];
  list.forEach(({ c, r }, i) => {
    const col = Math.floor(i / per), row = i % per, k = Math.max(0, Math.min(1, (el - i * 0.05) / 0.3));
    if (k <= 0) return;
    const x = x0 + col * (cw + gap), y = y0 + row * (rh + gap * 0.5);
    ctx.save(); ctx.globalAlpha = k; ctx.translate((1 - k) * -s * 0.1, 0);
    UI.glass(ctx, x, y, cw, rh, rh * 0.25, i < 3 ? MED[i] : null, i === 0);
    UI.fit(ctx, (i + 1) + 'º', x + rh * 0.42, y + rh * 0.64, rh * 0.7, rh * 0.42, i < 3 ? MED[i] : '#cfd3ff', '900', 'center', '#120a24');
    drawCharacter(ctx, c, x + rh * 1.25, y + rh * 0.56, rh * 0.95, { t: t + i, moving: i === 0 });
    UI.fit(ctx, c.name, x + rh * 1.85, y + rh * 0.42, cw * 0.32, rh * 0.3, c.nameColor || c.color, '900', 'left', '#120a24');
    UI.fit(ctx, `${r.j} partida${r.j > 1 ? 's' : ''}`, x + rh * 1.85, y + rh * 0.78, cw * 0.32, rh * 0.2, '#cfd3ff', 'bold', 'left');
    const stats = [['🏆', r.t], ['⭐', r.r], ['💥', r.k]], sw = (cw - rh * 1.85 - cw * 0.34) / 3;
    stats.forEach(([ic, v], j) => { const sx = x + rh * 1.85 + cw * 0.34 + sw * (j + 0.5); UI.fit(ctx, ic + ' ' + v, sx, y + rh * 0.62, sw * 0.95, rh * 0.3, '#fff', '900', 'center', '#120a24'); });
    ctx.restore();
  });
  UI.fit(ctx, '🏆 títulos   ⭐ rodadas vencidas   💥 adversários derrubados', W / 2, H * 0.955, W * 0.9, s * 0.022, '#cfd3ff', 'bold', 'center');
  if (!(typeof Toque !== 'undefined' && Toque.active)) UI.hints(ctx, [['A', 'voltar']], W / 2, H * 0.91, s * 0.02, W * 0.5);
}

// --------- DEMONSTRAÇÃO (título parado: os NPCs jogam sozinhos, como nos fliperamas) ---------
const DEMO_IDLE = 40; // segundos parado no título até começar
function demoAnyInput() {
  // olha o estado cru (não usa Input.nav, que conta a repetição de quem segura o direcional)
  for (const d of Input.list()) {
    const c = d.cur || {};
    for (const k in c) if (c[k]) return true;
  }
  return false;
}
// chamado pelo título a cada quadro: conta o tempo parado
function demoIdle(dt) {
  App.idleT = (App.idleT || 0) + (dt || 0);
  if (App.idleT > DEMO_IDLE && !(typeof Online !== 'undefined' && Online.count) && !App.cfg) startDemo();
}
function startDemo() {
  App.idleT = 0;
  const pool = CHARACTERS.slice(), players = [];
  for (let i = 0; i < 4; i++) { const k = (Math.random() * pool.length) | 0; players.push({ slot: i, ch: pool.splice(k, 1)[0], cpu: true, level: 2 }); }
  App.demo = new Game({ arena: ARENAS[(Math.random() * ARENAS.length) | 0], players, time: 75, wins: [0, 0, 0, 0, 0], needWins: 1,
    opts: { hurry: 'spiral', fall: 1, revenge: false, portals: Math.random() < 0.4, teams: Math.random() < 0.25 }, round: 1 });
  goto('demo');
}
// sem barulho de bombas e vozes durante a demonstração (só a música do menu)
const DEMO_MUTE = {};
function demoUpdate(dt) {
  const g = App.demo;
  if (!g || demoAnyInput()) { App.demo = null; App.idleT = 0; goto('title'); return; }
  const sfx = Audio2.sfx, voice = Audio2.voice;
  for (const k in sfx) DEMO_MUTE[k] = DEMO_MUTE[k] || (() => {});
  Audio2.sfx = DEMO_MUTE; Audio2.voice = () => {};
  try { g.update(dt, g.players.map(p => (g.phase !== 'play' || (!p.alive && !p.ghost)) ? {} : AI.think(g, p, dt))); }
  finally { Audio2.sfx = sfx; Audio2.voice = voice; }
  if (g.phase === 'end' && g.phaseT <= 0) { App.demo = null; goto('title'); }
}
function demoDraw(ctx, W, H) {
  const g = App.demo; if (!g) return;
  Render.draw(ctx, g, W, H);
  const s = Math.min(W, H), t = App.t;
  // faixa de baixo: DEMONSTRAÇÃO + convite
  const bh = s * 0.075, by = H - bh;
  const gr = ctx.createLinearGradient(0, by, 0, H); gr.addColorStop(0, 'rgba(10,6,30,0)'); gr.addColorStop(0.35, 'rgba(10,6,30,0.85)'); gr.addColorStop(1, 'rgba(10,6,30,0.95)');
  ctx.fillStyle = gr; ctx.fillRect(0, by - bh * 0.4, W, bh * 1.4);
  UI.fit(ctx, 'DEMONSTRAÇÃO', W * 0.04, by + bh * 0.62, W * 0.4, bh * 0.45, '#ffd23a', '900', 'left', '#120a24');
  ctx.globalAlpha = 0.55 + Math.sin(t * 4) * 0.45;
  UI.fit(ctx, (typeof Toque !== 'undefined' && Toque.active) ? 'Toque na tela para jogar!' : 'Aperte qualquer botão para jogar!', W * 0.96, by + bh * 0.62, W * 0.5, bh * 0.4, '#fff', '900', 'right', '#120a24');
  ctx.globalAlpha = 1;
  if (typeof Toque !== 'undefined') Toque.zone(0, 0, W, H, () => Toque.press('confirm'));
}
