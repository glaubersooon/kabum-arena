// ===== Jogar no próprio celular: botões na tela por cima do jogo =====
// Liga sozinho em aparelhos de toque (celular/tablet). Para testar no computador: abra com ?toque=1
// (e ?toque=0 desliga). O celular vira mais um "controle" do jogo (id 'tc'), igual aos de USB.
// O modo antigo, de usar o celular só como controle remoto (página /c), continua igual.
const Toque = (() => {
  const q = new URLSearchParams(location.search);
  const touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const active = q.get('toque') === '1' || (q.get('toque') !== '0' && touch && coarse);
  const BIT = { up: 1, down: 2, left: 4, right: 8, A: 16, B: 32, L: 64, START: 128 };
  let bits = 0, latch = 0, alt = [0, 0]; // latch: toque rapidinho (mais curto que um quadro) não se perde

  const CSS = `
  #toque { position: fixed; inset: 0; pointer-events: none; z-index: 5; font-family: "Segoe UI", system-ui, sans-serif; -webkit-user-select: none; user-select: none; touch-action: none; }
  #toque > * { pointer-events: auto; touch-action: none; -webkit-tap-highlight-color: transparent; }
  /* direcional: quatro teclas separadas, com "altura" (borda de baixo escura) que afundam ao tocar */
  #tq-dpad { position: absolute; border-radius: 50%; background: radial-gradient(circle, rgba(20,14,60,.42) 0 58%, rgba(20,14,60,0) 72%); }
  #tq-dpad .seta { position: absolute; width: 31%; height: 31%; border-radius: 22%; display: flex; align-items: center; justify-content: center; color: #eef0ff;
    background: linear-gradient(180deg, #8a80f0 0%, #5a4fd0 45%, #4136a8 100%);
    box-shadow: 0 7px 0 #221a6a, 0 10px 12px rgba(0,0,0,.35), inset 0 3px 0 rgba(255,255,255,.35), inset 0 -4px 0 rgba(0,0,0,.18);
    text-shadow: 0 2px 0 rgba(0,0,0,.45); transition: transform .05s, box-shadow .05s, background .05s; }
  #tq-dpad .seta.on { background: linear-gradient(180deg, #fff08a, #ffc23a 50%, #f09a10); color: #3a1c00; text-shadow: none; transform: translateY(6px);
    box-shadow: 0 1px 0 #9a5a00, 0 2px 4px rgba(0,0,0,.3), inset 0 3px 6px rgba(0,0,0,.25); }
  #tq-dpad .c { position: absolute; left: 39%; top: 39%; width: 22%; height: 22%; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #4a4290, #241c62); box-shadow: inset 0 2px 4px rgba(0,0,0,.5); }
  #tq-up { left: 34.5%; top: 0; } #tq-down { left: 34.5%; bottom: 0; } #tq-left { left: 0; top: 34.5%; } #tq-right { right: 0; top: 34.5%; }
  /* botões redondos: topo brilhante + borda grossa embaixo; ao tocar, afundam */
  #toque .bt { position: absolute; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-direction: column; font-weight: 900; color: #fff;
    line-height: 1; opacity: .93; text-shadow: 0 2px 0 rgba(0,0,0,.4); transition: transform .05s, box-shadow .05s, filter .05s; }
  #toque .bt small { font-size: .32em; font-weight: 800; margin-top: 2px; }
  #toque .bt.on { transform: translateY(7px); filter: brightness(1.18); }
  #tq-A { background: radial-gradient(circle at 35% 28%, #b4ffbe 0, #52e06a 30%, #1fae3c 70%, #168a2e 100%); box-shadow: 0 8px 0 #0c5a1e, 0 12px 14px rgba(0,0,0,.4), inset 0 4px 0 rgba(255,255,255,.4), inset 0 -5px 0 rgba(0,0,0,.15); }
  #tq-A.on { box-shadow: 0 1px 0 #0c5a1e, 0 2px 4px rgba(0,0,0,.35), inset 0 4px 8px rgba(0,0,0,.25); }
  #tq-B { background: radial-gradient(circle at 35% 28%, #ffc0c8 0, #ff6a80 32%, #d2263f 72%, #a8182e 100%); box-shadow: 0 7px 0 #6a0c1a, 0 10px 12px rgba(0,0,0,.4), inset 0 3px 0 rgba(255,255,255,.4), inset 0 -4px 0 rgba(0,0,0,.15); }
  #tq-B.on { box-shadow: 0 1px 0 #6a0c1a, 0 2px 4px rgba(0,0,0,.35), inset 0 4px 8px rgba(0,0,0,.25); }
  #tq-L { background: radial-gradient(circle at 35% 28%, #c8eeff 0, #6ac4ff 32%, #2a7fd0 72%, #1d62a8 100%); box-shadow: 0 7px 0 #0e3a6a, 0 10px 12px rgba(0,0,0,.4), inset 0 3px 0 rgba(255,255,255,.4), inset 0 -4px 0 rgba(0,0,0,.15); }
  #tq-L.on { box-shadow: 0 1px 0 #0e3a6a, 0 2px 4px rgba(0,0,0,.35), inset 0 4px 8px rgba(0,0,0,.25); }
  #tq-S { border-radius: 99px; background: linear-gradient(180deg, #6a62c8, #3b3480); box-shadow: 0 5px 0 #1c1650, 0 7px 8px rgba(0,0,0,.35), inset 0 2px 0 rgba(255,255,255,.3); }
  #tq-S.on { transform: translateY(5px); box-shadow: 0 0 0 #1c1650, inset 0 3px 6px rgba(0,0,0,.3); }
  #toque svg { pointer-events: none; }
  #toque.menu #tq-L { display: none; }
  #tq-A .bomba { position: relative; width: 66%; aspect-ratio: 1; margin-top: -4%; pointer-events: none; }
  #tq-A .bomba svg { width: 100%; height: 100%; display: block; }
  #tq-A .bomba span { position: absolute; left: 46%; top: 58%; transform: translate(-50%, -50%); font-size: .8em; text-shadow: 0 2px 0 #000; }
  #tq-B .linha { display: flex; align-items: center; gap: .08em; pointer-events: none; } #tq-B .linha svg { width: .7em; height: .7em; }
  /* celular deitado: direcional à esquerda, botões à direita, a arena no meio */
  @media (orientation: landscape) {
    #tq-dpad { left: 2vmin; bottom: 4vmin; width: 44vmin; height: 44vmin; max-width: 300px; max-height: 300px; }
    #tq-dpad .seta { font-size: 6vmin; }
    #tq-A { right: 3vmin; bottom: 8vmin; width: 25vmin; height: 25vmin; font-size: 8vmin; }
    #tq-B { right: 29vmin; bottom: 3vmin; width: 15vmin; height: 15vmin; font-size: 5.5vmin; }
    #tq-L { right: 28vmin; bottom: 21vmin; width: 15vmin; height: 15vmin; font-size: 4.2vmin; }
    #tq-S { left: 9vmin; bottom: 52vmin; width: 22vmin; height: 8vmin; font-size: 3.4vmin; }
  }
  /* celular em pé: arena em cima, controles embaixo (maiores e mais espaçados) */
  @media (orientation: portrait) {
    #tq-dpad { left: 2vw; bottom: 3vh; width: 49vw; height: 49vw; }
    #tq-dpad .seta { font-size: 6.5vw; }
    #tq-A { right: 3vw; bottom: calc(3vh + 10vw); width: 25vw; height: 25vw; font-size: 8.5vw; }
    #tq-B { right: 29vw; bottom: 3vh; width: 16vw; height: 16vw; font-size: 6vw; }
    #tq-L { right: 28.5vw; bottom: calc(3vh + 21vw); width: 16vw; height: 16vw; font-size: 4.4vw; }
    #tq-S { left: 50%; transform: translateX(-50%); bottom: calc(3vh + 50vw); width: 24vw; height: 8vw; font-size: 3.6vw; }
    #tq-S.on { transform: translateX(-50%) translateY(5px); }
  }`;

  const HTML = `
  <div id="tq-dpad"><div class="c"></div><div class="seta" id="tq-up">▲</div><div class="seta" id="tq-down">▼</div><div class="seta" id="tq-left">◀</div><div class="seta" id="tq-right">▶</div></div>
  <div class="bt" id="tq-L">L/R<small>especial</small></div>
  <div class="bt" id="tq-B"><div class="linha"><svg viewBox="0 0 100 100"><path d="M78 84 V52 a20 20 0 0 0 -20 -20 H26" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 12 L20 32 L42 52" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg><span>B</span></div><small>voltar</small></div>
  <div class="bt" id="tq-A"><div class="bomba"><svg viewBox="0 0 100 100">
    <defs><radialGradient id="tq-corpo" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="#5d5878"/><stop offset=".45" stop-color="#2a2640"/><stop offset="1" stop-color="#0d0b18"/></radialGradient></defs>
    <path d="M66 22 q8 -14 20 -10" fill="none" stroke="#8a6a3a" stroke-width="4.5" stroke-linecap="round"/>
    <rect x="56" y="19" width="18" height="14" rx="3" transform="rotate(40 65 26)" fill="#4a4560" stroke="#0d0b18" stroke-width="2"/>
    <circle cx="46" cy="58" r="36" fill="url(#tq-corpo)" stroke="#0d0b18" stroke-width="2.5"/>
    <ellipse cx="32" cy="42" rx="9" ry="6" transform="rotate(-35 32 42)" fill="rgba(255,255,255,.35)"/>
    <path d="M87 6 l3 7 7 -2 -4 6 6 5 -8 0 -1 8 -4 -7 -7 3 3 -7 -6 -5 8 -1z" fill="#ffd23a"/>
  </svg><span>A</span></div><small>bomba</small></div>
  <div class="bt" id="tq-S">START</div>`;

  function build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const root = document.createElement('div'); root.id = 'toque'; root.innerHTML = HTML; document.body.appendChild(root);
    const $ = id => document.getElementById(id);
    // encostar na tela libera o som. Sem tela cheia no celular: a barra do sistema (voltar/início)
    // continua aparecendo, e quem desliza para chamá-la não toca em nada do jogo sem querer
    document.addEventListener('pointerdown', () => {
      if (typeof Audio2 !== 'undefined') Audio2.unlock();
    }, true);
    // toques direto na tela do jogo (menus): guardados para o próximo quadro
    // direcional: arrasta o dedo como um analógico (com "segunda opção" para virar esquinas)
    const dpad = $('tq-dpad'), setas = { up: $('tq-up'), down: $('tq-down'), left: $('tq-left'), right: $('tq-right') };
    let dedo = null;
    const definir = d => {
      const antes = bits & 15; bits = (bits & ~15) | d; latch |= d;
      for (const k in setas) setas[k].classList.toggle('on', !!(d & BIT[k]));
      if (d && d !== antes && navigator.vibrate) navigator.vibrate(8);
    };
    const ler = e => {
      const r = dpad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2), mag = Math.hypot(x, y);
      let d = 0; alt = [0, 0];
      if (mag > 0.22) {
        if (Math.abs(x) >= Math.abs(y)) { d = x < 0 ? BIT.left : BIT.right; if (Math.abs(y) / mag > 0.38) alt = [0, Math.sign(y)]; }
        else { d = y < 0 ? BIT.up : BIT.down; if (Math.abs(x) / mag > 0.38) alt = [Math.sign(x), 0]; }
      }
      definir(d);
    };
    dpad.addEventListener('pointerdown', e => { e.preventDefault(); dedo = e.pointerId; try { dpad.setPointerCapture(e.pointerId); } catch (_) {} ler(e); });
    dpad.addEventListener('pointermove', e => { if (e.pointerId === dedo) ler(e); });
    const solta = e => { if (e.pointerId !== dedo) return; dedo = null; alt = [0, 0]; definir(0); };
    dpad.addEventListener('pointerup', solta); dpad.addEventListener('pointercancel', solta);
    for (const [id, bit] of [['tq-A', BIT.A], ['tq-B', BIT.B], ['tq-L', BIT.L], ['tq-S', BIT.START]]) {
      const el = $(id), dedos = new Set();
      const up = e => { if (!dedos.delete(e.pointerId)) return; if (!dedos.size) { bits &= ~bit; el.classList.remove('on'); } };
      el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} dedos.add(e.pointerId); bits |= bit; latch |= bit; el.classList.add('on'); if (navigator.vibrate) navigator.vibrate(12); });
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    }
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); // sem rolar/zoom a página
  }

  // ---- Menus por toque: cada tela marca onde estão seus botões (zone) e o toque
  // vira o aperto do botão certo do controle 'tc' (press) ou uma ação direta ----
  let tap = null, zones = [];
  function zone(x, y, w, h, fn) { zones.push({ x, y, w, h, fn }); }
  const hit = (x, y) => { for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z; } return null; };
  function clearZones() { zones = []; }
  function dispatch() {
    const t = tap; tap = null;
    if (!t) return;
    const z = hit(t.x, t.y); // a última desenhada fica por cima
    if (z) { if (active && navigator.vibrate) navigator.vibrate(10); z.fn(t); return; }
    // PC com mouse: na partida, botão esquerdo = bomba, direito = especial (L/R)
    if (!active && t.mouse && typeof App !== 'undefined' && App.scene === 'game') press(t.button === 2 ? 'special' : 'confirm');
  }
  // controle que recebe os toques/cliques: a tela de toque ('tc') no celular, o teclado ('kb') no PC
  const dev = active ? 'tc' : 'kb';
  // cliques e toques na tela do jogo (menus e, no PC, bomba/especial com o mouse)
  function hookCanvas() {
    const cv = document.getElementById('game'); if (!cv) return;
    // posição do dedo no desenho do jogo (mesmo se o navegador esticar a tela, ex.: barra de endereço do celular)
    const at = e => { const r = cv.getBoundingClientRect(), sc = window.RENDER_SCALE || 1; return { x: (e.clientX - r.left) * (cv.width / sc) / Math.max(1, r.width), y: (e.clientY - r.top) * (cv.height / sc) / Math.max(1, r.height) }; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); const p = at(e); tap = { x: p.x, y: p.y, button: e.button, mouse: e.pointerType === 'mouse' }; if (typeof Audio2 !== 'undefined') Audio2.unlock(); });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    // mãozinha do mouse em cima do que dá para clicar
    cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const p = at(e); cv.style.cursor = hit(p.x, p.y) ? 'pointer' : 'default'; } });
  }
  if (document.getElementById('game')) hookCanvas(); else window.addEventListener('DOMContentLoaded', hookCanvas);
  const PRESS = { up: BIT.up, down: BIT.down, left: BIT.left, right: BIT.right, confirm: BIT.A, back: BIT.B, start: BIT.START, special: BIT.L };
  function press(k) { latch |= PRESS[k] || 0; }

  // estado no mesmo formato dos controles USB (lido por Input.poll)
  let root = null, shown = null;
  function state() {
    // os botões aparecem na partida, no teste de controles e na escolha de personagem
    // (lá dá para trocar tocando no card ou pelo direcional + A); nos outros menus é só tocar na tela
    if (!root) root = document.getElementById('toque');
    const v = typeof App === 'undefined' || App.scene === 'game' || App.scene === 'pads' || App.scene === 'select';
    if (root && v !== shown) { shown = v; root.style.display = v ? '' : 'none'; if (!v) { bits = 0; for (const el of root.querySelectorAll('.on')) el.classList.remove('on'); } }
    if (root) root.classList.toggle('menu', typeof App !== 'undefined' && App.scene === 'select'); // escolha: sem o L/R (não faz nada lá)
    const b = bits | latch; latch = 0;
    const on = m => (b & m) ? 1 : 0;
    const s = { up: on(1), down: on(2), left: on(4), right: on(8), bomb: on(16) | on(32), special: on(64), start: on(128), back: on(32), confirm: on(16) | on(128) };
    const dx = s.right - s.left, dy = s.down - s.up;
    s.stick = (dx || dy) ? { dx, dy, alt: (alt[0] || alt[1]) ? { dx: alt[0], dy: alt[1] } : null } : null;
    s.any = b ? 1 : 0;
    return s;
  }

  // espaço ocupado pelos botões, para a arena ficar entre eles (deitado) ou acima deles (em pé)
  function margins(W, H) {
    if (!active) return { x: 0, bottom: 0 };
    const vmin = Math.min(W, H) / 100;
    if (W > H) return { x: Math.min(W * 0.3, Math.max(46 * vmin, 41 * vmin + 15)), bottom: 0 };
    return { x: 0, bottom: W * 0.6 + H * 0.03 };
  }

  if (active) {
    if (document.body) build(); else window.addEventListener('DOMContentLoaded', build);
  }
  // botão redondo de voltar no canto (telas de menu)
  function backButton(ctx, W, H, fn) {
    const s = Math.min(W, H), r = active ? Math.max(20, s * 0.055) : Math.max(16, Math.min(28, s * 0.035)), x = r + s * 0.015, y = r + s * 0.015; // no PC, menor
    ctx.save();
    ctx.fillStyle = 'rgba(210,38,63,0.92)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.17; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x + r * 0.38, y + r * 0.4); ctx.lineTo(x + r * 0.38, y + r * 0.05); ctx.quadraticCurveTo(x + r * 0.38, y - r * 0.25, x + r * 0.05, y - r * 0.25); ctx.lineTo(x - r * 0.4, y - r * 0.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - r * 0.15, y - r * 0.5); ctx.lineTo(x - r * 0.42, y - r * 0.25); ctx.lineTo(x - r * 0.15, y); ctx.stroke();
    ctx.restore();
    zone(0, 0, x + r * 1.3, y + r * 1.3, fn || (() => press('back')));
  }

  return { active, dev, state, margins, zone, clearZones, dispatch, press, backButton };
})();
