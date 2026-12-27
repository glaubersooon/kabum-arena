// ===== Partida na tela do celular =====
// O computador manda ~12 "fotos" por segundo do que está na arena (ver snapshot() em online.js).
// Aqui o celular monta um jogo "de mentira" com essas fotos e desenha com o mesmo Render do jogo,
// suavizando o movimento entre uma foto e outra (fica ~1 foto atrasado para sempre ter as duas pontas).
const Espelho = (() => {
  const DELAY = 110;          // ms de atraso proposital para interpolar
  const buf = [];             // últimas fotos recebidas
  let canvas = null, ctx = null, area = () => ({ x: 0, y: 0, w: 1, h: 1 }), lastDraw = 0, mapKey = '', mapRows = null;
  let onShow = () => {};
  let showing = false;

  function init(cv, getArea, showCb) {
    canvas = cv; ctx = cv.getContext('2d'); area = getArea; onShow = showCb || onShow;
    requestAnimationFrame(frame);
  }
  function receive(s) {
    s.rx = performance.now();
    buf.push(s); if (buf.length > 6) buf.shift();
  }
  // menus: chega uma foto pronta da tela do computador
  let img = null, imgT = -1e9;
  function picture(m) {
    const im = new Image();
    im.onload = () => { img = im; imgT = performance.now(); };
    im.src = m.d;
  }
  function clear() { buf.length = 0; img = null; imgT = -1e9; }
  const live = () => buf.length > 0 && performance.now() - buf[buf.length - 1].rx < 1500;
  function active() { return live() || (!!img && performance.now() - imgT < 2500); }

  const lerp = (a, b, k) => a + (b - a) * k;
  const charById = id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0];

  // monta o objeto que o Render espera a partir de duas fotos vizinhas
  function build(a, b, k) {
    if (b.C !== COLS || b.R !== ROWS) { COLS = b.C; ROWS = b.R; RING = buildRing(); }
    if (b.m !== mapKey) {
      mapKey = b.m; mapRows = [];
      for (let y = 0; y < ROWS; y++) { const row = []; for (let x = 0; x < COLS; x++) row.push(+b.m[y * COLS + x]); mapRows.push(row); }
    }
    const grid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
    const items = grid(), flames = grid();
    for (const [x, y, ty] of b.it) items[y][x] = ty;
    for (const [x, y, t, fl] of b.f) flames[y][x] = { t, h: !!(fl & 1), v: !!(fl & 2), c: !!(fl & 4), end: !!(fl & 8) };
    const n = RING.length;
    const players = b.P.map((q, i) => {
      const o = a.P[i] && a.P[i].c === q.c ? a.P[i] : q;
      const near = Math.abs(o.x - q.x) + Math.abs(o.y - q.y) < 1.6;
      const p = {
        idx: i, slot: q.s, ch: charById(q.c), color: q.co, cpu: !!q.cpu, dir: q.d,
        x: near ? lerp(o.x, q.x, k) : q.x, y: near ? lerp(o.y, q.y, k) : q.y,
        moving: !!q.mv, alive: !q.dead, deathT: q.dead ? lerp(o.dt || 0, q.dt || 0, k) : 0,
        invuln: q.iv || 0, stunT: q.st || 0, hopH: lerp(o.hh || 0, q.hh || 0, k), squash: q.sq || 0,
        mount: q.mt ? { kind: q.mt, born: q.mb0 } : null, offT: q.of, dash: q.da ? { dx: q.da[0], dy: q.da[1] } : null,
        shield: q.sh || 0, curse: q.cu || null, kick: !!q.k, line: !!q.l, glove: !!q.gl, grab: !!q.gr, carry: q.ca ? {} : null, bpass: !!q.bp,
        maxBombs: q.mb, fire: q.fi, speedLv: q.sp, bombType: q.bt, ghost: null,
      };
      if (q.gh) {
        let pa = o.gh ? o.gh[0] : q.gh[0], pb = q.gh[0];
        if (pb - pa > n / 2) pa += n; else if (pa - pb > n / 2) pb += n; // volta completa no trilho
        p.ghost = { pos: ((lerp(pa, pb, k) % n) + n) % n, cd: q.gh[1], moving: !!q.gh[2], throwT: 0 };
      }
      return p;
    });
    const prevB = new Map(a.B.map(x => [x[0], x]));
    const bombs = b.B.map(x => {
      const o = prevB.get(x[0]) || x;
      return { x: x[1], y: x[2], fx: lerp(o[3], x[3], k), fy: lerp(o[4], x[4], k), h: lerp(o[5], x[5], k), air: x[6] ? {} : null,
        type: x[7], timer: x[8], owner: players[x[9]] || players[0], revenge: !!x[10] };
    });
    const g = Object.create(Game.prototype);
    Object.assign(g, {
      arena: ARENAS.find(A => A.id === b.a) || ARENAS[0], map: mapRows, items, flames, bombs, players,
      t: b.T >= a.T ? lerp(a.T, b.T, k) : b.T, timeLeft: b.tl, phase: b.ph, phaseT: b.pT,
      hurry: !!b.hu, hurryStart: b.hs === null ? undefined : b.hs, shake: b.sh, opts: { hurry: b.ho },
      result: b.res ? { draw: !!b.res.d, winner: b.res.w >= 0 ? players[b.res.w] : null } : null,
      setup: { time: b.S.time, wins: b.S.wins, needWins: b.S.need },
      particles: b.pa.map(q => ({ x: q[0], y: q[1], life: q[2], max: q[3], color: q[4], size: q[5], kind: q[6] })),
      falling: b.fa.map(f => ({ x: f[0], y: f[1], h: f[2] })),
      popups: b.po.map(q => ({ text: q[0], x: q[1], y: q[2], color: q[3], t: q[4] })),
      flying: b.fl.map(f => ({ type: f[0], x0: f[1], y0: f[2], x1: f[3], y1: f[4], t: f[5], dur: f[6] })),
      runaways: b.ru.map(r => { const o = { kind: r[0], x: r[1], y: r[2], dx: r[3], dy: r[4], t: r[5] }; if (r[6]) o.ko = true; if (r[7]) o.dir = r[7]; if (r[8]) o.color = r[8]; return o; }),
      eggSeed: b.es || 0,
      pushes: b.pu.map(q => ({ x: q[0], y: q[1], dx: q[2], dy: q[3], t: q[4] })),
      portals: (b.pt || []).map(q => ({ x: q[0], y: q[1], k: q[2] })),
      pending: [], hidden: null,
    });
    return g;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const on = active();
    if (on !== showing) { showing = on; onShow(on); if (!on) ctx && ctx.clearRect(0, 0, canvas.width, canvas.height); }
    if (!on || now - lastDraw < 30) return; // ~30 quadros por segundo poupam bateria
    lastDraw = now;
    if (!live() || imgT > buf[buf.length - 1].rx) { drawPicture(); return; }
    // escolhe as duas fotos em volta do "agora atrasado"
    const rt = now - DELAY;
    let a = buf[0], b = buf[buf.length - 1], k = 1;
    for (let i = buf.length - 1; i > 0; i--) {
      if (buf[i - 1].rx <= rt) { a = buf[i - 1]; b = buf[i]; k = Math.max(0, Math.min(1, (rt - a.rx) / Math.max(1, b.rx - a.rx))); break; }
    }
    if (buf.length === 1) { a = b; k = 1; }
    // tamanho: o canvas cobre a tela; o jogo é desenhado num retângulo (área livre dos botões)
    const dpr = Math.min(2.5, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    const R = area(W, H);
    // desenha numa escala "de TV" (pelo menos 640 px no lado menor) e reduz: placar e textos ficam proporcionais
    const v = Math.max(1, 640 / Math.min(R.w, R.h)), vw = R.w * v, vh = R.h * v;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#120c2c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr / v, 0, 0, dpr / v, R.x * dpr, R.y * dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, vw, vh); ctx.clip();
    try {
      const g = build(a, b, k);
      Render.draw(ctx, g, vw, vh);
      if (b.ps) { // pausa no computador
        ctx.fillStyle = 'rgba(6,4,20,0.6)'; ctx.fillRect(0, 0, vw, vh);
        bigText(ctx, 'PAUSA', vw / 2, vh / 2, Math.min(vw, vh) * 0.14, '#ffd23a');
      }
    } catch (e) { if (!frame.err) { frame.err = 1; console.error('espelho', e); } }
    ctx.restore();
  }

  function drawPicture() {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    const R = area(W, H), k = Math.min(R.w / img.width, R.h / img.height), w = img.width * k, h = img.height * k;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#120c2c'; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, R.x + (R.w - w) / 2, R.y + (R.h - h) / 2, w, h);
  }

  return { init, receive, picture, clear, active };
})();
