// ===== Entrada: teclado + controles USB (Gamepad API) =====
// Funciona com controles "padrão" (Xbox/XInput) e com controles genéricos
// 2.4G / "Twin USB Joystick" (DirectInput), lendo direcional por botões,
// analógico e pelo "hat switch" (eixo 9 no Chrome/Edge).
// Modo TV (navegador de Smart TV, ex.: Samsung/Tizen): liga sozinho pela identificação do navegador.
// Para testar no PC: ?tv=1 (e ?tv=0 desliga).
const TV = (() => {
  const q = new URLSearchParams(location.search).get('tv');
  if (q === '1') return true;
  if (q === '0') return false;
  return /SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|BRAVIA|GoogleTV|AFT[A-Z]/i.test(navigator.userAgent);
})();

const Input = (() => {
  const keys = new Set();
  const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Tab'];
  // Controle remoto da TV: algumas TVs mandam só o número da tecla (keyCode), sem o nome.
  // Voltar (10009) = Esc • vermelho/amarelo = especial • verde = bomba • azul/play/pause = pausa
  const TV_KEYS = { 10009: 'Escape', 461: 'Escape', 403: 'KeyE', 405: 'KeyE', 404: 'Space', 406: 'KeyP', 415: 'KeyP', 19: 'KeyP', 10252: 'KeyP', 413: 'KeyP' };
  const OLD_KEYS = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 13: 'Enter', 32: 'Space', 27: 'Escape', 8: 'Backspace' };
  const codeOf = e => TV_KEYS[e.keyCode] || e.code || OLD_KEYS[e.keyCode] || ('K' + e.keyCode);
  let lastBack = 0;
  window.addEventListener('keydown', e => {
    const c = codeOf(e);
    keys.add(c);
    if (GAME_KEYS.includes(c) || TV_KEYS[e.keyCode] || (TV && c === 'Backspace')) e.preventDefault();
    if (c === 'Escape') lastBack = performance.now();
    Audio2.unlock();
    if (TV) guardBack();
  });
  window.addEventListener('keyup', e => keys.delete(codeOf(e)));
  // TV: o botão Voltar do controle costuma voltar a página do navegador (e fechar o jogo).
  // Guardamos uma "página extra" no histórico: o Voltar cai nela e vira o voltar do jogo.
  let guarded = false;
  function guardBack() {
    if (guarded || !history.pushState) return;
    guarded = true;
    try { history.pushState({ kabum: 1 }, ''); } catch (e) { guarded = false; }
  }
  if (TV) {
    window.addEventListener('popstate', () => {
      guarded = false; guardBack();
      if (performance.now() - lastBack < 400) return; // a tecla já chegou como Esc
      keys.add('Escape'); setTimeout(() => keys.delete('Escape'), 120);
    });
    window.addEventListener('click', guardBack, true);
  }
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('mousedown', () => { Audio2.unlock(); window.focus(); });

  // Um só teclado: setas OU WASD para andar; Espaço, Enter, F, Z ou X para bomba
  const KB = {
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    bomb: ['Space', 'Enter', 'NumpadEnter', 'KeyF', 'KeyZ', 'KeyX', 'Numpad0'],
    special: ['KeyE', 'KeyC', 'ShiftLeft', 'ShiftRight'],
    start: ['Escape', 'KeyP'],
    back: ['Escape', 'Backspace'],
    confirm: ['Space', 'Enter', 'NumpadEnter', 'KeyZ'],
    reset: ['Delete'],
  };

  const devices = {};   // id -> {name, cur, prev}
  const blank = () => ({ up: 0, down: 0, left: 0, right: 0, bomb: 0, special: 0, start: 0, back: 0, confirm: 0, any: 0 });

  function readHat(v) {
    // Chrome/Edge DirectInput hat: -1 cima ... 1 cima-esquerda; ~1.28 / 3.28 neutro
    const s = { up: 0, down: 0, left: 0, right: 0 };
    if (v === undefined || v > 1.05 || v < -1.05) return s;
    const idx = Math.round((v + 1) / (2 / 7)); // 0..7
    const m = [[1, 0, 0, 0], [1, 0, 0, 1], [0, 0, 0, 1], [0, 1, 0, 1], [0, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 0], [1, 0, 1, 0]][idx];
    if (!m) return s;
    s.up = m[0]; s.down = m[1]; s.left = m[2]; s.right = m[3];
    return s;
  }

  // ---- Mapa de botões por modelo de controle ----
  // Cada mapa diz qual índice (do navegador) corresponde a cada botão com o nome impresso no controle.
  const MAP_STANDARD = { A: 0, B: 1, X: 2, Y: 3, L: 4, R: 5, L2: 6, R2: 7, SELECT: 8, START: 9 };
  const MAP_GENERIC = { Y: 0, B: 1, A: 2, X: 3, L: 4, R: 5, L2: 6, R2: 7, SELECT: 8, START: 9 };
  const PROFILES = [
    // Controles 2.4G do Game Stick ("Twin USB Joystick"), conferido com os controles do usuário
    { match: /20bc.*5500|Twin USB/i, map: { A: 0, B: 1, X: 3, Y: 4, L: 6, R: 7, L2: 8, R2: 9, SELECT: 10, START: 11 } },
  ];
  const BTN_NAMES = ['A', 'B', 'X', 'Y', 'L', 'R', 'L2', 'R2', 'SELECT', 'START'];
  let custom = {};
  try { custom = JSON.parse(localStorage.getItem('kabum-pads') || '{}'); } catch (e) {}
  function mapFor(p) {
    if (custom[p.id]) return custom[p.id];
    if (p.mapping === 'standard') return MAP_STANDARD;
    const prof = PROFILES.find(x => x.match.test(p.id));
    return prof ? prof.map : MAP_GENERIC;
  }
  function setMap(padId, map) {
    if (map) custom[padId] = map; else delete custom[padId];
    try { localStorage.setItem('kabum-pads', JSON.stringify(custom)); } catch (e) {}
  }

  const stickState = {};
  // sensibilidade do analógico: zona morta (quanto precisa empurrar para andar)
  const STICK_DZ = [0.42, 0.28, 0.17, 0.1];
  const STICK_NAMES = ['Baixa', 'Média', 'Alta', 'Máxima'];
  let stickLevel = 2;
  try { const v = parseInt(localStorage.getItem('kabum-stick'), 10); if (v >= 0 && v < STICK_DZ.length) stickLevel = v; } catch (e) {}
  function readPad(p) {
    const st = blank();
    const b = i => (i !== undefined && p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4)) ? 1 : 0;
    const M = mapFor(p), n = k => b(M[k]);
    const ax = i => p.axes[i] || 0;
    // Analógico: zona morta circular pequena (responde com pouco movimento),
    // eixo dominante (não "escorrega" para a diagonal sem querer) e histerese
    // (não fica piscando quando o dedo está perto da borda).
    const x = ax(0), y = ax(1), mag = Math.hypot(x, y);
    const was = stickState[p.index] || (stickState[p.index] = { on: false });
    const dz = STICK_DZ[stickLevel];
    const on = was.on ? mag > dz * 0.65 : mag > dz;
    was.on = on;
    st.stick = null;
    if (on) {
      const axN = Math.abs(x), ayN = Math.abs(y);
      // direção principal = eixo mais forte; a outra fica como "segunda opção"
      // (o jogo usa para virar a esquina quando a principal está bloqueada)
      if (axN >= ayN) { if (x < 0) st.left = 1; else st.right = 1; }
      else { if (y < 0) st.up = 1; else st.down = 1; }
      const minor = Math.min(axN, ayN) / mag;
      st.stick = { dx: axN >= ayN ? Math.sign(x) : 0, dy: axN >= ayN ? 0 : Math.sign(y),
        alt: minor > 0.3 ? (axN >= ayN ? { dx: 0, dy: Math.sign(y) } : { dx: Math.sign(x), dy: 0 }) : null };
    }
    const std = p.mapping === 'standard';
    if (std) { if (b(12)) st.up = 1; if (b(13)) st.down = 1; if (b(14)) st.left = 1; if (b(15)) st.right = 1; }
    else {
      for (const hi of [9, 10]) if (p.axes.length > hi) {
        const h = readHat(p.axes[hi]);
        st.up |= h.up; st.down |= h.down; st.left |= h.left; st.right |= h.right;
      }
      // TV (Linux) e Android: o direcional do controle genérico vira dois eixos no fim da lista
      // (esquerda/direita e cima/baixo, valendo -1, 0 ou 1)
      const na = p.axes.length;
      if (na >= 4 && na <= 8) {
        const hx = ax(na - 2), hy = ax(na - 1);
        if (hx === 0) was.z0 = true; if (hy === 0) was.z1 = true; // só depois de ver o eixo parado em 0
        if (was.z0 && Math.abs(hx) > 0.9) { if (hx < 0) st.left = 1; else st.right = 1; }
        if (was.z1 && Math.abs(hy) > 0.9) { if (hy < 0) st.up = 1; else st.down = 1; }
      }
    }
    // A, B, X ou Y = bomba  •  L, R, L2, R2 = especial  •  START = pausa  •  B/SELECT = voltar
    st.bomb = n('A') | n('B') | n('X') | n('Y');
    st.special = n('L') | n('R') | n('L2') | n('R2');
    st.start = n('START');
    st.back = n('B') | n('SELECT');
    st.confirm = n('A') | n('X') | n('Y') | n('START');
    const named = {};
    for (const k of BTN_NAMES) named[k] = n(k);
    st.named = named;
    let any = 0;
    for (let i = 0; i < p.buttons.length; i++) if (b(i)) any = 1;
    st.any = any | st.up | st.down | st.left | st.right;
    return st;
  }

  function readKb() {
    const st = blank();
    for (const k in KB) st[k] = KB[k].some(c => keys.has(c)) ? 1 : 0;
    st.any = Object.values(st).some(v => v) ? 1 : 0;
    return st;
  }

  function poll() {
    const seen = new Set(['kb']);
    const kd = devices.kb || (devices.kb = { id: 'kb', name: 'Teclado', kind: 'kb', cur: blank(), prev: blank() });
    kd.prev = kd.cur; kd.cur = readKb();
    // PC: cliques do mouse (menus, bomba e especial) entram como se fossem do teclado (js/toque.js)
    if (typeof Toque !== 'undefined' && !Toque.active) {
      const m = Toque.state();
      for (const k of ['up', 'down', 'left', 'right', 'bomb', 'special', 'start', 'back', 'confirm', 'any']) kd.cur[k] |= m[k];
    }
    let pads = [];
    try { pads = navigator.getGamepads ? navigator.getGamepads() : (navigator.webkitGetGamepads ? navigator.webkitGetGamepads() : []); } catch (e) {}
    for (let gi = 0; gi < (pads ? pads.length : 0); gi++) { // (TVs antigas: a lista não aceita "for...of")
      const p = pads[gi];
      if (!p || p.connected === false) continue;
      const id = 'gp' + p.index;
      seen.add(id);
      const d = devices[id] || (devices[id] = { id, kind: 'gp', cur: blank(), prev: blank() });
      d.name = 'Controle ' + (p.index + 1);
      d.num = p.index;
      d.raw = p;
      d.prev = d.cur; d.cur = readPad(p);
      if (d.cur.any) Audio2.unlock();
    }
    // celulares do modo festa (js/online.js)
    if (typeof Online !== "undefined") for (const ph of Online.devices()) {
      seen.add(ph.id);
      const d = devices[ph.id] || (devices[ph.id] = { id: ph.id, kind: "phone", cur: blank(), prev: blank() });
      d.name = ph.name; d.prev = d.cur; d.cur = ph.state;
    }
    // botões na tela, quando o jogo roda no próprio celular (js/toque.js)
    if (typeof Toque !== 'undefined' && Toque.active) {
      seen.add('tc');
      const d = devices.tc || (devices.tc = { id: 'tc', kind: 'touch', name: 'Tela do celular', cur: blank(), prev: blank() });
      d.prev = d.cur; d.cur = Toque.state();
    }
    for (const id in devices) if (!seen.has(id)) delete devices[id];
  }

  const held = (id, k) => devices[id] ? devices[id].cur[k] : 0;
  const pressed = (id, k) => devices[id] ? (devices[id].cur[k] && !devices[id].prev[k]) : 0;

  // Repetição automática para navegar em menus
  const rep = {};
  function nav(id) {
    const out = { up: 0, down: 0, left: 0, right: 0 };
    const d = devices[id]; if (!d) return out;
    const now = performance.now();
    for (const k of ['up', 'down', 'left', 'right']) {
      const key = id + k;
      if (d.cur[k]) {
        if (!d.prev[k]) { out[k] = 1; rep[key] = now + 380; }
        else if (now > (rep[key] || 0)) { out[k] = 1; rep[key] = now + 120; }
      }
    }
    return out;
  }

  // índices brutos apertados agora (usado na tela de configurar)
  const rawPressed = p => p.buttons.map((x, i) => (x.pressed || x.value > 0.4) ? i : -1).filter(i => i >= 0);

  return {
    poll, held, pressed, nav, mapFor, setMap, rawPressed, BTN_NAMES,
    hasCustom: id => !!custom[id],
    STICK_NAMES,
    get stickLevel() { return stickLevel; },
    setStickLevel(v) { stickLevel = (v + STICK_DZ.length) % STICK_DZ.length; try { localStorage.setItem('kabum-stick', String(stickLevel)); } catch (e) {} },
    list: () => Object.values(devices),
    pads: () => Object.values(devices).filter(d => d.kind === 'gp'),
    get: id => devices[id],
    anyPressed(k) { for (const id in devices) if (pressed(id, k)) return id; return null; },
  };
})();
