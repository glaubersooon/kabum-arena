// ===== Motor do jogo =====
const BASIC_ITEMS = ['bomb', 'bomb', 'bomb', 'fire', 'fire', 'fire', 'speed', 'speed', 'kick', 'maxfire', 'shield', 'skull'];
const SPECIAL_ITEMS = ['remote', 'pierce', 'line', 'glove', 'grab', 'bpass', 'egg'];
// Bichinhos de montaria que nascem dos ovos (cada um com uma habilidade no botão L/R)
const MOUNTS = {
  pulo:    { name: 'Saltita', animal: 'coelhinha', what: 'pula por cima de blocos e bombas', cd: 0.9, color: '#ff8ad8' },
  turbo:   { name: 'Rolinho', animal: 'tatu',      what: 'sai rolando em disparada',          cd: 1.3, color: '#3ec8ff' },
  chute:   { name: 'Quiqui',  animal: 'canguru',   what: 'chuta bombas, até de longe',        cd: 0.45, color: '#ffd23a' },
  empurra: { name: 'Tromba',  animal: 'elefantinho', what: 'empurra blocos para abrir caminho', cd: 0.5, color: '#5fd35f' },
  fileira: { name: 'Zigue',   animal: 'lagartixa', what: 'solta uma fileira de bombas',       cd: 0.8, color: '#b46bff' },
};
const MOUNT_KINDS = Object.keys(MOUNTS);
const CURSES = ['slow', 'fast', 'reverse', 'nobomb', 'diarrhea'];
const BOMB_TIME = 2.6, FLAME_TIME = 0.55, REMOTE_MAX = 12, GHOST_CD = 2, HURRY_WARN = 5;
// Muque (power-up 'grab'): segura uma bomba ou um jogador em cima da cabeça e arremessa
const HOLD_H = 1.2, HOLD_PLAYER = 2.5, HOLD_BOMB = 4, THROW_DIST = 4;
const DIR_V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// Anel por cima da borda, usado pelos carrinhos da Vingança
let RING = buildRing();
function buildRing() {
  // inclui as 4 quinas: a nave faz a curva em "L" pelo trilho, sem cortar na diagonal
  const r = [];
  for (let x = 1; x < COLS - 1; x++) r.push([x, 0, 0, 1]);
  r.push([COLS - 1, 0, -1, 1]);
  for (let y = 1; y < ROWS - 1; y++) r.push([COLS - 1, y, -1, 0]);
  r.push([COLS - 1, ROWS - 1, -1, -1]);
  for (let x = COLS - 2; x >= 1; x--) r.push([x, ROWS - 1, 0, -1]);
  r.push([0, ROWS - 1, 1, -1]);
  for (let y = ROWS - 2; y >= 1; y--) r.push([0, y, 1, 0]);
  r.push([0, 0, 1, 1]);
  return r;
}

class Game {
  constructor(setup) {
    // setup: { arena, players, time, opts:{hurry, fall, items, specials, revenge}, wins, needWins }
    this.setup = setup;
    this.opts = Object.assign({ hurry: 'spiral', fall: 1, items: 1, specials: true, revenge: true, revengeHurry: true }, setup.opts || {});
    this.arena = setup.arena;
    this.map = buildMap(this.arena, setup.players.some(ps => ps.slot === 4) ? 5 : 4);
    this.items = grid(null); this.hidden = grid(null); this.flames = grid(null);
    this.bombs = []; this.particles = []; this.pending = []; this.falling = []; this.popups = []; this.flying = []; this.runaways = []; this.pushes = [];
    this.t = 0; this.shake = 0;
    this.stats = {}; // para os prêmios do fim da partida: k = derrubou, b = blocos, i = itens, d = caiu
    this.eggSeed = (Math.random() * 1000) | 0; // define qual bichinho sai de cada ovo (a cor do ovo já mostra)
    this.timeLeft = setup.time;
    this.phase = 'intro'; this.phaseT = 2.2;
    this.hurry = false; this.hurryList = null; this.hurryT = 0;
    this.result = null;
    const softs = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (this.map[y][x] === 2) softs.push([x, y]);
    shuffle(softs);
    if (this.opts.itemCounts) {
      // quantidades exatas escolhidas no menu de Power-ups (corta se não couber nos blocos)
      const list = [];
      for (const k in this.opts.itemCounts) for (let i = 0; i < (this.opts.itemCounts[k] | 0); i++) list.push(k);
      shuffle(list);
      for (let i = 0; i < Math.min(list.length, softs.length); i++) this.hidden[softs[i][1]][softs[i][0]] = list[i];
    } else {
      const pool = this.opts.specials ? BASIC_ITEMS.concat(SPECIAL_ITEMS) : BASIC_ITEMS;
      const nItems = Math.floor(softs.length * [0.25, 0.38, 0.55][this.opts.items]);
      for (let i = 0; i < nItems; i++) this.hidden[softs[i][1]][softs[i][0]] = pool[(Math.random() * pool.length) | 0];
    }

    // portais mágicos (regra opcional): dois pares de portais; entrou num, sai no outro do mesmo par
    this.portals = [];
    if (this.opts.portals) {
      const C2 = COLS >> 1, R2 = ROWS >> 1;
      const pairs = [[[3, R2], [COLS - 4, R2]], [[C2, 3], [C2, ROWS - 4]]];
      pairs.forEach((pr, k) => {
        if (pr.some(([x, y]) => x < 1 || y < 1 || x > COLS - 2 || y > ROWS - 2 || this.map[y][x] === 1)) return;
        for (const [x, y] of pr) { this.map[y][x] = 0; this.hidden[y][x] = null; }
        this.portals.push({ x: pr[0][0], y: pr[0][1], to: this.portals.length + 1, k }, { x: pr[1][0], y: pr[1][1], to: this.portals.length, k });
      });
    }

    this.players = setup.players.map((ps, i) => {
      const [sx, sy] = SPAWNS[ps.slot];
      const p = { idx: i, slot: ps.slot, ch: ps.ch, device: ps.device, cpu: ps.cpu, level: ps.level || 1, color: PLAYER_COLORS[ps.slot], ai: {} };
      if (this.opts.teams) { p.team = ps.slot % 2; p.color = TEAM_COLORS[p.team][Math.floor(ps.slot / 2)]; }
      this.resetStats(p);
      Object.assign(p, { x: sx, y: sy, dir: 'down', moving: false, alive: true, deathT: 0, ghost: null, squash: 0, active: 0, stunT: 0 });
      return p;
    });
  }

  resetStats(p) {
    const perk = p.ch.perk || {};
    Object.assign(p, {
      maxBombs: 1 + (perk.bombs || 0), fire: 2 + (perk.fire || 0), speedLv: Math.max(0, 1 + (perk.speed || 0)),
      kick: !!perk.kick, shield: perk.shield ? 1 : 0, bombType: perk.remote ? 'remote' : 'normal', line: !!perk.line, glove: !!perk.glove, grab: !!perk.grab, bpass: !!perk.bpass,
      carry: null, heldBy: null, curse: null, curseT: 0, invuln: 0, mount: null, hop: null, dash: null,
    });
  }

  speedOf(p) {
    let s = 3.1 + p.speedLv * 0.45;
    if (p.curse === 'slow') s = 2.2;
    if (p.curse === 'fast') s = 7.5;
    if (p.carry && p.carry.q) s *= 0.8; // carregando alguém: um pouco mais devagar
    return Math.min(s, 7.5);
  }

  inside(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
  bombAt(x, y) { return this.bombs.find(b => b.x === x && b.y === y && !b.air); }

  walkable(x, y, p) {
    if (!this.inside(x, y) || this.map[y][x] !== 0) return false;
    const b = this.bombAt(x, y);
    // bomba é parede: só quem tem o power-up Fantasma passa por cima; quem acabou de soltar a bomba
    // (ou estava em cima dela) só pode SAIR dela, nunca voltar nem atravessar de um lado para o outro
    if (b && !(p && (p.bpass || (b.passers.has(p) && Math.round(p.x) === x && Math.round(p.y) === y)))) return false;
    return true;
  }

  // ---------- Movimento com "deslize" nas quinas ----------
  move(p, dx, dy, dist) {
    if (dx) this.moveAxis(p, 'x', 'y', dx, dist);
    else if (dy) this.moveAxis(p, 'y', 'x', dy, dist);
  }
  moveAxis(p, A, B, d, dist) {
    const W = (a, b) => A === 'x' ? this.walkable(a, b, p) : this.walkable(b, a, p);
    const ca = Math.round(p[A]);
    let cb = Math.round(p[B]);
    const off = p[B] - cb;
    if (Math.abs(off) > 0.001) {
      let target = cb;
      if (!W(ca + d, cb)) {
        const rb = cb + Math.sign(off);
        if (W(ca + d, rb) && W(ca, rb)) target = rb;
        else return; // parede dos dois lados: não puxa o personagem para trás
      }
      const diff = target - p[B];
      const mv = Math.min(Math.abs(diff), dist);
      p[B] += Math.sign(diff) * mv;
      dist -= mv;
      if (Math.abs(target - p[B]) > 0.001) return;
      p[B] = target; cb = target; // alinhou: usa o resto do passo para seguir (sem engasgar na curva)
      if (dist <= 0) return;
    }
    let na = p[A] + d * dist;
    if (!W(ca + d, cb)) {
      na = d > 0 ? Math.min(na, Math.max(p[A], ca)) : Math.max(na, Math.min(p[A], ca));
      const bx = A === 'x' ? ca + d : cb, by = A === 'x' ? cb : ca + d;
      const bomb = this.bombAt(bx, by);
      if (bomb && (p.kick || (p.mount && p.mount.kind === "chute")) && !bomb.slide && Math.abs(na - ca) < 0.05) {
        bomb.slide = A === 'x' ? { dx: d, dy: 0 } : { dx: 0, dy: d };
        Audio2.sfx.kick();
      }
    }
    p[A] = na;
  }

  newBomb(p, x, y, extra) {
    const type = p.bombType;
    const b = Object.assign({ x, y, fx: x, fy: y, owner: p, timer: type === 'remote' ? REMOTE_MAX : BOMB_TIME, fire: p.fire, type,
      passers: new Set(), slide: null, air: null, born: this.t }, extra || {});
    for (const q of this.players) if (q.alive && Math.abs(q.x - x) < 0.99 && Math.abs(q.y - y) < 0.99) b.passers.add(q);
    this.bombs.push(b); p.active++;
    return b;
  }

  placeBomb(p) {
    if (!p.alive || p.curse === 'nobomb') return false;
    const x = Math.round(p.x), y = Math.round(p.y);
    if (this.map[y][x] !== 0) return false;
    if (this.bombAt(x, y)) {
      // Bomba em fileira: com uma bomba embaixo, solta as restantes à frente
      if (!p.line || p.active >= p.maxBombs) return false;
      const [dx, dy] = DIR_V[p.dir];
      let cx = x, cy = y, n = 0;
      while (p.active < p.maxBombs) {
        cx += dx; cy += dy;
        if (!this.walkable(cx, cy, null) || this.players.some(q => q.alive && Math.round(q.x) === cx && Math.round(q.y) === cy)) break;
        this.newBomb(p, cx, cy); n++;
      }
      if (n) Audio2.sfx.place();
      return n > 0;
    }
    if (p.active >= p.maxBombs) return false;
    this.newBomb(p, x, y);
    Audio2.sfx.place();
    return true;
  }

  // Botão especial (L/R): segura/arremessa com o Muque, detona remotas, arremessa com a luva ou para bomba chutada
  special(p) {
    if (p.carry) { this.throwCarried(p); return; }
    if (p.grab && this.grabNear(p)) return;
    const remotes = this.bombs.filter(b => b.owner === p && b.type === 'remote' && !b.air);
    if (remotes.length) { remotes.sort((a, b) => a.born - b.born); remotes[0].timer = 0; return; }
    if (p.mount && p.mount.cd <= 0 && this.mountAbility(p)) { p.mount.cd = MOUNTS[p.mount.kind].cd; return; }
    if (p.glove) {
      const x = Math.round(p.x), y = Math.round(p.y), [dx, dy] = DIR_V[p.dir];
      const b = this.bombAt(x, y) || this.bombAt(x + dx, y + dy);
      if (b) { this.throwBomb(b, dx, dy, 3); Audio2.sfx.kick(); Audio2.voice(p.ch, 'hup'); return; }
    }
    for (const b of this.bombs) if (b.owner === p && b.slide) b.slide = null;
  }

  // ---------- Muque: segurar e arremessar ----------
  // quem (ou o quê) dá para segurar agora: jogador na frente ou colado; senão, a bomba de baixo ou a da frente
  grabTarget(p) {
    const [dx, dy] = DIR_V[p.dir];
    let best = null, bd = 1.3;
    for (const q of this.players) {
      if (q === p || !q.alive || q.mount || q.hop || q.dash || q.heldBy || q.invuln > 0 || (q.noGrab || 0) > this.t) continue;
      const rx = q.x - p.x, ry = q.y - p.y, f = rx * dx + ry * dy, side = Math.abs(rx * dy) + Math.abs(ry * dx);
      if (f > -0.35 && f < bd && side < 0.55) { best = q; bd = f; }
    }
    if (best) return { q: best };
    const x = Math.round(p.x), y = Math.round(p.y), b = this.bombAt(x, y) || this.bombAt(x + dx, y + dy);
    return b ? { b } : null;
  }
  grabNear(p) {
    if (p.carry || p.heldBy) return false;
    const c = this.grabTarget(p);
    if (!c) return false;
    if (c.q) { this.release(c.q); c.left = HOLD_PLAYER; c.q.heldBy = p; c.q.stunT = 0; c.q.moving = false; if (typeof Online !== 'undefined') Online.buzz(c.q.device, 200); Audio2.voice(c.q.ch, 'ouch', true); }
    else { c.left = HOLD_BOMB; c.b.slide = null; c.b.passers.clear(); c.b.air = { held: p }; }
    c.t = this.t; p.carry = c; p.squash = 0.25;
    this.syncCarry(p);
    Audio2.sfx.boing(); Audio2.voice(p.ch, 'hup');
    return true;
  }
  // o que está na cabeça acompanha quem carrega
  syncCarry(p) {
    const c = p.carry; if (!c) return;
    const h = HOLD_H + (p.mount ? 0.48 : 0);
    if (c.q) { c.q.x = p.x; c.q.y = p.y; c.q.hopH = h; }
    else { c.b.x = Math.round(p.x); c.b.y = Math.round(p.y); c.b.fx = p.x; c.b.fy = p.y; c.b.h = h * 0.75; }
  }
  throwCarried(p, dist = THROW_DIST) {
    const c = p.carry; if (!c) return;
    const [dx, dy] = DIR_V[p.dir], x = Math.round(p.x), y = Math.round(p.y);
    p.carry = null; p.squash = 0.2;
    if (c.b) this.throwBomb(c.b, dx, dy, dist, c.b.h);
    else {
      const q = c.q, spot = this.landingSpot(x, y, dx, dy, dist) || [x, y];
      q.heldBy = null; q.noGrab = this.t + 3.5; q.dir = p.dir;
      q.hop = { x0: p.x, y0: p.y, x1: spot[0], y1: spot[1], t: 0, dur: 0.5, h0: q.hopH, thrown: true };
    }
    Audio2.sfx.kick(); Audio2.voice(p.ch, 'hup');
  }
  // solta tudo sem arremessar (quem carregava caiu ou ficou tonto; quem estava preso escapou)
  release(p) {
    const c = p.carry, h = p.heldBy;
    if (c) {
      p.carry = null;
      const x = Math.round(p.x), y = Math.round(p.y);
      if (c.q) { const q = c.q; q.heldBy = null; q.hopH = 0; q.x = x; q.y = y; q.noGrab = this.t + 1.5; q.invuln = Math.max(q.invuln, 0.8); q.squash = 0.25; }
      else {
        const b = c.b; b.x = x; b.y = y;
        if (this.map[y][x] === 0 && !this.bombs.some(o => o !== b && !o.air && o.x === x && o.y === y)) {
          b.air = null; b.fx = x; b.fy = y; b.h = 0; b.slide = null; if (b.type !== 'remote') b.timer = Math.max(b.timer, 1.2);
          for (const q of this.players) if (q.alive && Math.abs(q.x - x) < 0.99 && Math.abs(q.y - y) < 0.99) b.passers.add(q);
        } else { const [dx, dy] = DIR_V[p.dir]; this.throwBomb(b, dx, dy, 1, b.h); }
      }
    }
    if (h) this.release(h);
  }

  landingSpot(x, y, dx, dy, dist) {
    // voa por cima de tudo; se chegar na borda, quica de volta
    let tx = x, ty = y;
    for (let i = 0; i < 40; i++) {
      if (tx + dx < 1 || tx + dx > COLS - 2) dx = -dx;
      if (ty + dy < 1 || ty + dy > ROWS - 2) dy = -dy;
      tx += dx; ty += dy;
      if (i + 1 >= dist && this.map[ty][tx] === 0 && !this.bombAt(tx, ty)) return [tx, ty, dx, dy];
    }
    return null;
  }

  throwBomb(b, dx, dy, dist, h0) {
    const spot = this.landingSpot(b.x, b.y, dx, dy, dist);
    if (!spot) { // sem lugar para cair: a que estava na mão some; a do chão fica onde está
      if (b.air) { const i = this.bombs.indexOf(b); if (i >= 0) this.bombs.splice(i, 1); b.owner.active = Math.max(0, b.owner.active - 1); }
      return;
    }
    b.slide = null;
    b.air = { x0: b.fx, y0: b.fy, x1: spot[0], y1: spot[1], dx: spot[2], dy: spot[3], t: 0, dur: 0.45, h0: h0 || 0 };
    b.x = spot[0]; b.y = spot[1];
    if (b.type !== 'remote') b.timer = Math.max(b.timer, 1.2);
  }

  explode(b) {
    const i = this.bombs.indexOf(b); if (i < 0) return;
    this.bombs.splice(i, 1);
    b.owner.active = Math.max(0, b.owner.active - 1);
    Audio2.sfx.boom((b.x / (COLS - 1)) * 2 - 1);
    this.shake = Math.min(this.shake + 0.35, 0.8);
    const src = { owner: b.owner, revenge: !!b.revenge };
    this.addFlame(b.x, b.y, 'c', false, src);
    for (let k = 0; k < 14; k++) this.particles.push({ x: b.x, y: b.y, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6, life: 0.6 + Math.random() * .5, max: 1.1, color: Math.random() < .5 ? '#ffb347' : '#666', size: 0.15 + Math.random() * .2, kind: 'smoke' });
    // onda de choque, clarão e brasinhas subindo (só visual)
    this.particles.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: .38, max: .38, size: Math.min(4, b.fire), kind: 'ring', color: b.revenge ? '#d9a8ff' : '#ffe6a0' });
    this.particles.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: .22, max: .22, size: Math.min(4, b.fire), kind: 'flash', color: '#fff' });
    for (let k = 0; k < 7; k++) this.particles.push({ x: b.x + (Math.random() - .5) * .8, y: b.y + (Math.random() - .5) * .6, vx: (Math.random() - .5) * 1.2, vy: -1.2 - Math.random() * 1.8, life: .9 + Math.random() * .6, max: 1.5, color: Math.random() < .5 ? '#ffd23a' : '#ff7a2a', size: .035 + Math.random() * .03, kind: 'ember' });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let r = 1; r <= b.fire; r++) {
        const x = b.x + dx * r, y = b.y + dy * r;
        if (!this.inside(x, y) || this.map[y][x] === 1) break;
        const part = dx ? 'h' : 'v';
        if (this.map[y][x] === 2) {
          this.map[y][x] = 0;
          this.addFlame(x, y, part, b.type !== 'pierce' || r === b.fire, src);
          this.breakBlock(x, y); this.stat(b.owner).b++;
          if (b.type === 'pierce') continue;
          break;
        }
        const ob = this.bombAt(x, y);
        if (ob) { this.addFlame(x, y, part, false, src); ob.timer = Math.min(ob.timer, 0.06); if (b.type === 'pierce') continue; break; }
        if (this.items[y][x]) {
          const hit = this.items[y][x]; this.items[y][x] = null; this.addFlame(x, y, part, true, src);
          if (hit === 'skull') this.flingItem(hit, x, y); else this.burst(x, y, '#fff', 8);
          if (b.type === 'pierce') continue; break;
        }
        this.addFlame(x, y, part, r === b.fire, src);
      }
    }
  }

  addFlame(x, y, part, end, src) {
    const f = this.flames[y][x] || (this.flames[y][x] = { t: FLAME_TIME, h: false, v: false, c: false, end: false });
    f.t = FLAME_TIME; f.src = src;
    if (part === 'c') f.c = true; else f[part] = true;
    if (end) f.end = true;
  }

  breakBlock(x, y) {
    for (let k = 0; k < 10; k++) this.particles.push({ x, y, vx: (Math.random() - .5) * 7, vy: -Math.random() * 6, g: 14, life: .7, max: .7, color: Math.random() < .5 ? this.arena.softA : this.arena.softB, size: .12 + Math.random() * .12, kind: 'chunk' });
    if (this.hidden[y][x]) { this.pending.push({ x, y, type: this.hidden[y][x], t: FLAME_TIME + 0.05 }); this.hidden[y][x] = null; }
  }

  burst(x, y, color, n) {
    for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 3; this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5, max: .5, color, size: .08 + Math.random() * .08, kind: 'spark' }); }
  }

  // bichinho que nasce do ovo nesta casa (o desenho do ovo usa a mesma conta para pintar a casca)
  eggKind(x, y) { const h = ((x * 73 + y * 151 + (this.eggSeed || 0) * 31) * 2654435761) >>> 0; return MOUNT_KINDS[(h >>> 7) % MOUNT_KINDS.length]; }

  stat(p) { return this.stats[p.slot] || (this.stats[p.slot] = { k: 0, b: 0, i: 0, d: 0 }); }
  pickup(p, type, tx, ty) {
    this.stat(p).i++;
    // com a caveira, pegar qualquer outro item cura: a caveira sai pulando dele para outro lugar
    if (p.curse && type !== 'skull') {
      p.curse = null; p.curseT = 0;
      this.popup('LIVRE!', p.x, p.y, '#c98bff');
      this.flingItem('skull', Math.round(p.x), Math.round(p.y));
    }
    switch (type) {
      case 'bomb': p.maxBombs = Math.min(8, p.maxBombs + 1); break;
      case 'fire': p.fire = Math.min(10, p.fire + 1); break;
      case 'maxfire': p.fire = 10; break;
      case 'speed': p.speedLv = Math.min(8, p.speedLv + 1); break;
      case 'kick': p.kick = true; break;
      case 'remote': p.bombType = 'remote'; break;
      case 'pierce': p.bombType = 'pierce'; break;
      case 'line': p.line = true; break;
      case 'glove': p.glove = true; break;
      case 'grab': p.grab = true; if (!p.cpu) this.popup('MUQUE!', p.x, p.y, '#ff8fc4'); break;
      case 'bpass': p.bpass = true; break;
      case 'shield': p.shield = 1; Audio2.sfx.shield(); break;
      case "egg": this.hatch(p, tx === undefined ? null : this.eggKind(tx, ty)); return;
      case 'skull': p.curse = CURSES[(Math.random() * CURSES.length) | 0]; p.curseT = 10; Audio2.sfx.curse(); Audio2.voice(p.ch, 'ugh', true); this.burst(p.x, p.y, '#b04bff', 14); return;
    }
    Audio2.sfx.powerup(); Audio2.voice(p.ch, 'yay');
    this.burst(p.x, p.y, '#fff27a', 12);
  }

  // ---------- Ovos e montarias ----------
  hatch(p, want) {
    let kind = want || MOUNT_KINDS[(Math.random() * MOUNT_KINDS.length) | 0];
    if (!want) while (p.mount && kind === p.mount.kind) kind = MOUNT_KINDS[(Math.random() * MOUNT_KINDS.length) | 0];
    p.mount = { kind, cd: 0.3, born: this.t };
    const M = MOUNTS[kind];
    Audio2.sfx.hatch ? Audio2.sfx.hatch(kind) : Audio2.sfx.powerup(); Audio2.voice(p.ch, 'yay');
    this.popup(M.name.toUpperCase() + '!', p.x, p.y, M.color);
    this.burst(p.x, p.y, '#fff8e0', 16); this.burst(p.x, p.y, M.color, 12);
    for (let k = 0; k < 8; k++) this.particles.push({ x: p.x, y: p.y, vx: (Math.random() - .5) * 6, vy: -2 - Math.random() * 4, g: 14, life: .6, max: .6, color: k % 2 ? '#fff8e0' : M.color, size: .1 + Math.random() * .08, kind: 'chunk' });
  }
  // levou explosão montado: o bichinho foge assustado e o jogador fica piscando
  loseMount(p) {
    const [dx, dy] = DIR_V[p.dir];
    // o bichinho desmaia no lugar (olhos de x, cai de lado e some numa fumacinha) e o jogador pula para o chão
    this.runaways.push({ kind: p.mount.kind, x: p.x, y: p.y, dx: 0, dy: 0, t: 0, ko: true, dir: p.dir, color: p.color });
    p.offT = this.t;
    p.mount = null; p.hop = null; p.dash = null; p.invuln = 1.6;
    if (typeof Online !== "undefined") Online.buzz(p.device, 160);
    Audio2.sfx.bonk(); Audio2.voice(p.ch, 'ouch', true);
    this.burst(p.x, p.y, '#ffffff', 16); this.popup('UFA!', p.x, p.y, p.color);
  }
  mountAbility(p) {
    const x = Math.round(p.x), y = Math.round(p.y), [dx, dy] = DIR_V[p.dir];
    const free = (tx, ty) => this.inside(tx, ty) && this.map[ty][tx] === 0 && !this.bombAt(tx, ty);
    switch (p.mount.kind) {
      case 'pulo': { // pulo de 2 casas por cima do que estiver na frente
        for (const d of [2, 1]) {
          const tx = x + dx * d, ty = y + dy * d;
          if (free(tx, ty)) { p.hop = { x0: p.x, y0: p.y, x1: tx, y1: ty, t: 0, dur: 0.22 + d * 0.12 }; Audio2.sfx.boing(); Audio2.voice(p.ch, 'hup'); return true; }
        }
        return false;
      }
      case 'turbo': // rola em linha reta até bater
        if (!this.walkable(x + dx, y + dy, p)) return false;
        p.x = x; p.y = y; p.dash = { dx, dy, t: 0 }; Audio2.sfx.kick(); Audio2.voice(p.ch, 'hup'); return true;
      case 'chute': { // chuta a bomba de baixo ou a da frente (até 2 casas)
        for (const d of [0, 1, 2]) {
          const b = this.bombAt(x + dx * d, y + dy * d);
          if (b && !b.slide) { b.slide = { dx, dy }; Audio2.sfx.kick(); this.burst(b.x, b.y, '#ffd23a', 6); return true; }
          if (d > 0 && !free(x + dx * d, y + dy * d)) break;
        }
        return false;
      }
      case 'empurra': { // empurra o bloco quebrável da frente uma casa
        const fx = x + dx, fy = y + dy, tx = fx + dx, ty = fy + dy;
        if (!this.inside(fx, fy) || this.map[fy][fx] !== 2) return false;
        if (!free(tx, ty) || this.items[ty][tx] || this.flames[ty][tx] || this.players.some(q => q.alive && Math.round(q.x) === tx && Math.round(q.y) === ty)) return false;
        this.map[fy][fx] = 0; this.map[ty][tx] = 2;
        this.hidden[ty][tx] = this.hidden[fy][fx]; this.hidden[fy][fx] = null;
        this.pushes.push({ x: tx, y: ty, dx, dy, t: 0 });
        Audio2.sfx.thud(); this.burst(fx, fy, '#d8c8a8', 8); return true;
      }
      case 'fileira': { // bomba embaixo + o resto em fila à frente
        if (p.curse === 'nobomb' || p.active >= p.maxBombs) return false;
        let n = 0, cx = x, cy = y;
        if (!this.bombAt(x, y) && this.map[y][x] === 0) { this.newBomb(p, x, y); n++; }
        while (p.active < p.maxBombs) {
          cx += dx; cy += dy;
          if (!this.walkable(cx, cy, null) || this.players.some(q => q.alive && Math.round(q.x) === cx && Math.round(q.y) === cy)) break;
          this.newBomb(p, cx, cy); n++;
        }
        if (n) Audio2.sfx.place();
        return n > 0;
      }
    }
    return false;
  }

  kill(p, src) {
    if (!p.alive || p.invuln > 0 || p.heldBy) return; // nos braços de alguém: quem leva a explosão é quem carrega
    if (p.mount) { this.loseMount(p); return; }
    if (p.shield && typeof Online !== "undefined") Online.buzz(p.device, 160);
    if (p.shield) { p.shield = 0; p.invuln = 1.6; Audio2.sfx.shield(); Audio2.voice(p.ch, 'ouch', true); this.burst(p.x, p.y, '#7ef9ff', 18); return; }
    const drops = this.dropList(p);
    this.release(p);
    p.alive = false; p.deathT = 0; p.curse = null; p.ghost = null; p.stunT = 0;
    this.stat(p).d++; if (src && src.owner && src.owner !== p) this.stat(src.owner).k++;
    // os itens que ele tinha pegado se espalham pela arena
    const px = Math.round(p.x), py = Math.round(p.y);
    drops.forEach((type, i) => this.flingItem(type, px, py, i > 0));
    this.resetStats(p);
    if (typeof Online !== "undefined") Online.buzz(p.device, 450);
    Audio2.sfx.die(); Audio2.voice(p.ch, 'die', true);
    this.burst(p.x, p.y, p.ch.color, 24);
    this.shake = Math.min(this.shake + 0.3, 0.8);
    // Vingança: quem acertou de dentro do carrinho volta para a arena no lugar
    const k = src && src.owner;
    if (src && src.revenge && k && k !== p && !k.alive && k.ghost) this.revive(k, Math.round(p.x), Math.round(p.y));
  }

  revive(k, x, y) {
    k.ghost = null; k.alive = true; k.deathT = 0;
    this.resetStats(k);
    k.shield = 0; k.x = x; k.y = y; k.invuln = 2.5; k.active = this.bombs.filter(b => b.owner === k).length;
    Audio2.sfx.win(); Audio2.voice(k.ch, 'yay', true); this.burst(x, y, '#ffffff', 30); this.burst(x, y, k.color, 20);
    this.popup('VOLTOU!', x, y, k.color);
  }

  startHurry() {
    this.hurry = true; this.hurryStart = this.t; Audio2.sfx.hurry(); Audio2.music(true, true);
    if (!this.opts.revengeHurry) for (const p of this.players) if (p.ghost) { // Vingança desligada na Pressa: os carrinhos vão embora
      const [rx, ry] = RING[Math.round(p.ghost.pos) % RING.length]; this.popup('TCHAU!', rx, ry, p.color); this.burst(rx, ry, p.color, 14); p.ghost = null;
    }
    let list = [];
    if (this.opts.hurry === 'spiral') {
      let x0 = 1, y0 = 1, x1 = COLS - 2, y1 = ROWS - 2;
      while (x0 <= x1 && y0 <= y1) {
        for (let x = x0; x <= x1; x++) list.push([x, y0]);
        for (let y = y0 + 1; y <= y1; y++) list.push([x1, y]);
        for (let x = x1 - 1; x >= x0; x--) list.push([x, y1]);
        for (let y = y1 - 1; y > y0; y--) list.push([x0, y]);
        x0++; y0++; x1--; y1--;
      }
    } else {
      for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) list.push([x, y]);
      shuffle(list);
    }
    this.hurryList = list.filter(([x, y]) => this.map[y][x] !== 1);
    this.hurryT = 0;
  }

  // portal: quem chega no centro de um portal aparece no outro (se o outro lado estiver livre)
  portalCheck(p) {
    if (!this.portals.length || p.hop || p.dash) return;
    const cx = Math.round(p.x), cy = Math.round(p.y), here = this.portals.find(o => o.x === cx && o.y === cy);
    if (!here) { p.onPortal = null; return; }
    if (p.onPortal === here || Math.abs(p.x - cx) > 0.18 || Math.abs(p.y - cy) > 0.18) return;
    const to = this.portals[here.to];
    if (this.map[to.y][to.x] !== 0 || this.bombs.some(b => b.x === to.x && b.y === to.y && !b.air)) return;
    for (const o of [here, to]) {
      this.particles.push({ x: o.x, y: o.y, vx: 0, vy: 0, life: 0.45, max: 0.45, color: o.k ? '#ff6ad5' : '#5ae0ff', size: 0.9, kind: 'ring' });
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; this.particles.push({ x: o.x, y: o.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, life: 0.4, max: 0.4, color: o.k ? '#ffb0ee' : '#b0f4ff', size: 0.08, kind: 'spark' }); }
    }
    p.x = to.x; p.y = to.y; p.onPortal = to; p.squash = 0.3;
    try { (Audio2.sfx.warp || Audio2.sfx.select)(); } catch (e) {}
  }

  update(dt, intents) {
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.updateParticles(dt);
    for (const p of this.players) { if (!p.alive) p.deathT += dt; p.squash *= 0.85; }

    if (this.phase === 'intro') { this.phaseT -= dt; if (this.phaseT <= 0) this.phase = 'play'; return; }
    if (this.phase === 'end') { this.phaseT -= dt; this.updateWorld(dt); return; }

    if (this.setup.time > 0) this.timeLeft -= dt;
    // aviso: nos últimos segundos antes da Pressa, um bipe por segundo
    if (this.hurryWarning()) {
      const sec = Math.ceil(this.timeLeft);
      if (sec !== this.warnSec) { this.warnSec = sec; Audio2.sfx.warn(sec); }
    }
    if (this.setup.time > 0 && this.timeLeft <= 0 && !this.hurry && this.opts.hurry !== 'off') this.startHurry();
    if (this.hurry && this.hurryList.length) {
      this.hurryT -= dt;
      if (this.hurryT <= 0) {
        this.hurryT = [0.5, 0.3, 0.16][this.opts.fall];
        const [x, y] = this.hurryList.shift();
        if (this.map[y][x] !== 1) this.falling.push({ x, y, h: 9, vy: 0 });
      }
    }

    for (const p of this.players) {
      const it = intents[p.idx] || {};
      if (!p.alive) { if (p.ghost) this.updateGhost(p, it, dt); continue; }
      if (p.heldBy) { // nos braços de alguém: não anda; apertar botões ajuda a escapar
        const c = p.heldBy.carry;
        if (!c || c.q !== p || !p.heldBy.alive) { p.heldBy = null; p.hopH = 0; }
        else {
          p.moving = false; p.dir = ['left', 'down', 'right', 'down'][Math.floor(this.t * 8) % 4]; // esperneando
          if (it.bomb || it.special) c.left -= 0.35;
          if (p.curse) { p.curseT -= dt; if (p.curseT <= 0) p.curse = null; }
          continue;
        }
      }
      let dx = it.dx || 0, dy = it.dy || 0, canAct = true;
      if (p.mount && p.mount.cd > 0) p.mount.cd -= dt;
      if (p.hop) { // pulando com a Saltita: no ar, ignora comandos até cair
        const h = p.hop; h.t += dt; const k = Math.min(1, h.t / h.dur);
        p.x = h.x0 + (h.x1 - h.x0) * k; p.y = h.y0 + (h.y1 - h.y0) * k; p.hopH = Math.sin(k * Math.PI) + (h.h0 || 0) * (1 - k);
        if (k >= 1) {
          p.x = h.x1; p.y = h.y1; p.hop = null; p.hopH = 0; p.squash = 0.25; Audio2.sfx.thud();
          if (h.thrown) { // arremessado: cai tonto; se cair em cima de alguém, os dois ficam tontos
            for (const q of this.players) if (q !== p && q.alive && !q.heldBy && !q.hop && Math.round(q.x) === h.x1 && Math.round(q.y) === h.y1) this.stun(q);
            this.stun(p);
          }
        }
        dx = dy = 0; canAct = false;
      } else if (p.dash) { // rolando com o Rolinho: vai reto até bater
        const D = p.dash, ox = p.x, oy = p.y; D.t += dt;
        this.move(p, D.dx, D.dy, 10 * dt);
        if (Math.random() < 0.7) this.particles.push({ x: p.x - D.dx * 0.3, y: p.y + 0.3 - D.dy * 0.3, vx: (Math.random() - .5) * 2, vy: -Math.random() * 1.5, life: .4, max: .4, color: '#e8dcc0', size: .1 + Math.random() * .1, kind: 'smoke' });
        if (D.t > 1.4 || Math.abs(p.x - ox) + Math.abs(p.y - oy) < 1e-4) p.dash = null;
        dx = dy = 0; canAct = false;
      }
      if (p.curse === 'reverse') { dx = -dx; dy = -dy; }
      if (p.stunT > 0) { // tonto: gira no lugar e não faz nada
        p.stunT -= dt; dx = dy = 0; canAct = false;
        p.dir = ['down', 'left', 'up', 'right'][Math.floor(p.stunT * 14) % 4];
        if (p.stunT <= 0) p.dir = 'down';
      }
      p.moving = !!(dx || dy);
      if (p.dash || p.hop) p.moving = true;
      if (dx) p.dir = dx > 0 ? 'right' : 'left'; else if (dy) p.dir = dy > 0 ? 'down' : 'up';
      if (p.moving) {
        const ox = p.x, oy = p.y;
        // NPC: não passa do centro do bloco de destino (evita ir e voltar tremendo)
        this.move(p, dx, dy, it.cap !== undefined ? Math.min(this.speedOf(p) * dt, Math.max(it.cap, 0.002)) : this.speedOf(p) * dt);
        // analógico na diagonal: se a direção principal está bloqueada, tenta a outra
        if (it.alt && canAct && Math.abs(p.x - ox) + Math.abs(p.y - oy) < 1e-4) {
          let ax = it.alt.dx, ay = it.alt.dy;
          if (p.curse === 'reverse') { ax = -ax; ay = -ay; }
          this.move(p, ax, ay, this.speedOf(p) * dt);
          if (ax) p.dir = ax > 0 ? 'right' : 'left'; else if (ay) p.dir = ay > 0 ? 'down' : 'up';
        }
      }
      this.portalCheck(p);
      if (p.carry) { // carregando: A ou L/R arremessa; se demorar demais, escapa (jogador) ou vai sozinha (bomba)
        this.syncCarry(p); p.carry.left -= dt;
        if (canAct && this.t - p.carry.t > 0.15 && (it.bomb || it.special)) this.throwCarried(p);
        else if (p.carry.left <= 0) { if (p.carry.q) { const q = p.carry.q; this.release(p); q.noGrab = this.t + 3; this.popup('ESCAPOU!', q.x, q.y, q.color); this.stun(p); } else this.throwCarried(p); }
        canAct = false;
      }
      if (canAct && (it.bomb || p.curse === 'diarrhea')) { if (this.placeBomb(p)) { p.squash = 0.2; if (Math.random() < 0.3) Audio2.voice(p.ch, 'giggle'); } }
      if (canAct && it.special) this.special(p);
      if (p.invuln > 0) p.invuln -= dt;
      if (p.curse) { p.curseT -= dt; if (p.curseT <= 0) p.curse = null; }
      const tx = Math.round(p.x), ty = Math.round(p.y);
      const item = this.items[ty][tx];
      if (item && !p.hop) { this.items[ty][tx] = null; this.pickup(p, item, tx, ty); }
    }
    for (const a of this.players) for (const b of this.players) {
      if (a !== b && a.alive && b.alive && !a.hop && !b.hop && a.curse && !b.curse && Math.hypot(a.x - b.x, a.y - b.y) < 0.6) { b.curse = a.curse; b.curseT = a.curseT; a.curse = null; Audio2.sfx.curse(); }
    }
    // entra no carrinho da Vingança depois da animação de derrota
    if (this.opts.revenge && !(this.hurry && !this.opts.revengeHurry)) for (const p of this.players) if (!p.alive && !p.ghost && p.deathT > 1.3) {
      p.ghost = { pos: Math.floor(RING.length * (p.slot / 5) + 3) % RING.length, cd: 1.2, throwT: 0 };
      const [rx, ry] = RING[Math.round(p.ghost.pos) % RING.length];
      this.popup('VINGANÇA!', rx, ry, p.color); Audio2.sfx.shield();
    }

    this.updateWorld(dt);

    const alive = this.players.filter(p => p.alive);
    const teamsLeft = this.opts.teams ? new Set(alive.map(p => p.team)).size : alive.length;
    if (teamsLeft <= 1) {
      this.phase = 'end'; this.phaseT = 3.2;
      this.result = alive.length ? { winner: alive[0], team: this.opts.teams ? alive[0].team : undefined } : { draw: true };
      for (const p of this.players) { p.ghost = null; this.release(p); if (p.hop) { p.x = p.hop.x1; p.y = p.hop.y1; p.hop = null; p.hopH = 0; } } // ninguém fica parado no ar
      if (alive.length) { Audio2.sfx.win(); Audio2.voice(alive[0].ch, 'win', true); }
    }
  }

  // onde cai a bomba arremessada do carrinho (sempre 3 blocos para dentro)
  ghostTarget(p, pos) {
    const n = RING.length, k = Math.round(pos === undefined ? p.ghost.pos : pos) % n;
    const [rx, ry, ix, iy] = RING[k];
    if (ix && iy) { // na quina: joga na diagonal, pertinho; se não tiver lugar, mira como o lado vizinho
      for (let d = 2; d <= 4; d++) { const tx = rx + ix * d, ty = ry + iy * d; if (this.inside(tx, ty) && this.map[ty][tx] === 0 && !this.bombAt(tx, ty)) return [tx, ty, ix, iy]; }
      const [ax, ay, aix, aiy] = RING[(k + 1) % n];
      return this.landingSpot(ax, ay, aix, aiy, 3);
    }
    return this.landingSpot(rx, ry, ix, iy, 3);
  }

  // itens que o jogador ganhou na partida (acima do que o personagem já tem de nascença)
  dropList(p) {
    const perk = p.ch.perk || {}, out = [];
    const add = (t, n) => { for (let i = 0; i < n; i++) out.push(t); };
    add('bomb', p.maxBombs - 1 - (perk.bombs || 0));
    const fire = p.fire - 2 - (perk.fire || 0);
    if (fire >= 5) add('maxfire', 1); else add('fire', fire);
    add('speed', p.speedLv - Math.max(0, 1 + (perk.speed || 0)));
    if (p.kick && !perk.kick) out.push('kick');
    if (p.glove && !perk.glove) out.push('glove');
    if (p.line && !perk.line) out.push('line');
    if (p.grab && !perk.grab) out.push('grab');
    if (p.bpass && !perk.bpass) out.push('bpass');
    if (p.bombType === 'pierce') out.push('pierce');
    else if (p.bombType === 'remote' && !perk.remote) out.push('remote');
    if (p.curse) out.push('skull');
    return out.slice(0, 12);
  }

  // item que pula girando para um lugar livre longe dali (caveira que levou explosão, caveira curada, itens de quem morreu)
  flingItem(type, x, y, quiet) {
    let free = [];
    const any = [];
    for (let yy = 1; yy < ROWS - 1; yy++) for (let xx = 1; xx < COLS - 1; xx++) {
      if (this.map[yy][xx] !== 0 || this.items[yy][xx] || this.flames[yy][xx] || this.bombAt(xx, yy)) continue;
      if (this.flying.some(f => f.x1 === xx && f.y1 === yy) || this.pending.some(p => p.x === xx && p.y === yy)) continue;
      const d = Math.abs(xx - x) + Math.abs(yy - y);
      if (d >= 3 && d <= 8) free.push([xx, yy]);
      if (d >= 1) any.push([xx, yy]);
    }
    if (!free.length) free = any;
    if (!free.length) return;
    const [x1, y1] = free[(Math.random() * free.length) | 0];
    this.flying.push({ type, x0: x, y0: y, x1, y1, t: 0, dur: 0.6 + Math.hypot(x1 - x, y1 - y) * 0.05 });
    if (!quiet) Audio2.sfx.boing();
    this.burst(x, y, type === 'skull' ? '#c98bff' : '#fff27a', quiet ? 4 : 10);
  }

  // true nos últimos segundos antes dos blocos começarem a cair
  hurryWarning() {
    return this.phase === 'play' && this.setup.time > 0 && !this.hurry && this.opts.hurry !== 'off' && this.timeLeft > 0 && this.timeLeft <= HURRY_WARN;
  }

  stun(p) {
    this.release(p);
    p.stunT = 1.1; p.squash = 0.45; p.dash = null;
    if (typeof Online !== "undefined") Online.buzz(p.device, 220);
    Audio2.sfx.bonk(); Audio2.voice(p.ch, 'bonk', true);
    this.burst(p.x, p.y - 0.4, '#fff27a', 10);
  }

  popup(text, x, y, color) { this.popups.push({ text, x, y, color, t: 0 }); }

  // Nave no trilho em volta da arena, guiada como um carrinho de trem:
  // anda para onde o trilho aponta na direção apertada; nas quinas para e espera
  // a nova direção; apertando a direção do próximo lado perto da quina, ela faz a curva sozinha.
  rideRing(g, ix, iy, dist) {
    if (!ix && !iy) return false;
    const n = RING.length, P = k => RING[((k % n) + n) % n];
    const seg = (k, s) => { const a = P(k), b = P(k + s); return [b[0] - a[0], b[1] - a[1]]; }; // de k para o vizinho
    const fits = v => v[0] * ix + v[1] * iy > 0;
    const near = v => Math.abs(v - Math.round(v)) < 1e-6;
    let pos = g.pos;
    if (near(pos)) pos = Math.round(pos);
    // para que lado ir?
    let s = 0;
    const back = Math.floor(pos), ahead = near(pos) ? pos : Math.ceil(pos);
    // trecho em que estou: indo para + sai de "back" (ou de pos, se parado num ponto); indo para − sai de "ahead"
    if (fits(seg(near(pos) ? pos : back, 1))) s = 1;
    else if (fits(seg(ahead, -1))) s = -1;
    else {
      // direção perpendicular: só vale se a quina mais próxima (até 1 bloco) virar para lá
      const nxt = near(pos) ? pos + 1 : ahead, prv = near(pos) ? pos - 1 : back;
      if (fits(seg(nxt, 1)) && nxt - pos <= 1) s = 1;
      else if (fits(seg(prv, -1)) && pos - prv <= 1) s = -1;
    }
    if (!s) return false;
    let assist = !fits(seg(s > 0 ? Math.floor(pos + 1e-9) : Math.ceil(pos - 1e-9), s));
    // anda ponto a ponto; em cada ponto só continua se o próximo trecho combina com o comando
    let moved = false;
    for (let guard = 0; guard < 4 && dist > 1e-9; guard++) {
      const target = s > 0 ? Math.floor(pos + 1e-9) + 1 : Math.ceil(pos - 1e-9) - 1;
      const gap = Math.abs(target - pos);
      if (gap > dist) { pos += s * dist; moved = true; break; }
      pos = target; dist -= gap; moved = true;
      if (assist) { assist = false; if (!fits(seg(pos, s))) break; continue; }
      if (!fits(seg(pos, s))) break; // quina: espera o comando da nova direção
    }
    g.pos = ((pos % n) + n) % n;
    return moved;
  }

  updateGhost(p, it, dt) {
    const g = p.ghost;
    g.cd -= dt; g.throwT = Math.max(0, g.throwT - dt);
    const n = RING.length, step = 5.5 * dt;
    if (it.ring !== undefined) { // NPC: já diz para que lado do trilho ir
      g.moving = !!it.ring;
      g.pos = (g.pos + it.ring * step + n) % n;
    } else {
      g.moving = this.rideRing(g, it.dx || 0, it.dy || 0, step);
    }
    if (it.bomb && g.cd <= 0) {
      const [rx, ry] = RING[Math.round(g.pos) % RING.length];
      const spot = this.ghostTarget(p);
      if (spot) {
        const b = { x: spot[0], y: spot[1], fx: rx, fy: ry, owner: p, timer: BOMB_TIME, fire: 2, type: 'normal', passers: new Set(), slide: null, revenge: true, born: this.t,
          air: { x0: rx, y0: ry, x1: spot[0], y1: spot[1], dx: spot[2], dy: spot[3], t: 0, dur: 0.5 } };
        this.bombs.push(b); p.active++;
        g.cd = GHOST_CD; g.throwT = 0.3; Audio2.sfx.kick();
      }
    }
  }

  updateWorld(dt) {
    for (const r of [...this.runaways]) { r.t += dt; r.x += r.dx * 5 * dt; r.y += r.dy * 5 * dt; if (r.t > (r.ko ? 1.25 : 1.1)) this.runaways.splice(this.runaways.indexOf(r), 1); }
    for (const q of [...this.pushes]) { q.t += dt; if (q.t > 0.16) this.pushes.splice(this.pushes.indexOf(q), 1); }
    for (const b of [...this.bombs]) {
      if (b.air && b.air.held) { // na mão de alguém: o pavio espera
        const c = b.air.held;
        if (!c.alive || !c.carry || c.carry.b !== b) { b.air = null; b.h = 0; b.fx = b.x; b.fy = b.y; }
        continue;
      }
      if (b.air) {
        const a = b.air; a.t += dt;
        const k = Math.min(1, a.t / a.dur);
        b.fx = a.x0 + (a.x1 - a.x0) * k; b.fy = a.y0 + (a.y1 - a.y0) * k; b.h = Math.sin(k * Math.PI) * 1.6 + (a.h0 || 0) * (1 - k);
        if (k >= 1) {
          b.air = null; b.fx = b.x; b.fy = b.y; b.h = 0; Audio2.sfx.thud();
          const other = this.bombs.find(o => o !== b && !o.air && o.x === b.x && o.y === b.y);
          if (other || this.map[b.y][b.x] !== 0) { this.throwBomb(b, a.dx, a.dy, 1); continue; }
          // caiu na cabeça de alguém: quica para a frente e a pessoa fica tonta
          const head = this.players.find(q => q.alive && Math.round(q.x) === b.x && Math.round(q.y) === b.y);
          if (head) { this.stun(head); this.throwBomb(b, a.dx, a.dy, 1); continue; }
          for (const q of this.players) if (q.alive && Math.abs(q.x - b.x) < 0.99 && Math.abs(q.y - b.y) < 0.99) b.passers.add(q);
        }
        continue;
      }
      for (const q of [...b.passers]) if (Math.abs(q.x - b.x) >= 0.99 || Math.abs(q.y - b.y) >= 0.99 || !q.alive) b.passers.delete(q);
      if (b.slide) this.slideBomb(b, dt);
      if (this.flames[b.y][b.x]) b.timer = Math.min(b.timer, 0.06);
      b.timer -= dt;
      if (b.timer <= 0) this.explode(b);
    }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const f = this.flames[y][x]; if (!f) continue;
      f.t -= dt; if (f.t <= 0) { this.flames[y][x] = null; continue; }
      for (const p of this.players) if (p.alive && !p.hop && Math.round(p.x) === x && Math.round(p.y) === y && f.t > 0.08) this.kill(p, f.src);
    }
    for (const it of [...this.pending]) { it.t -= dt; if (it.t <= 0) { this.items[it.y][it.x] = it.type; this.pending.splice(this.pending.indexOf(it), 1); } }
    // itens voando (caveira que levou explosão): cai em outro lugar
    for (const f of [...this.flying]) {
      f.t += dt;
      if (f.t >= f.dur) {
        this.flying.splice(this.flying.indexOf(f), 1);
        if (this.map[f.y1][f.x1] === 0 && !this.items[f.y1][f.x1] && !this.bombAt(f.x1, f.y1)) { this.items[f.y1][f.x1] = f.type; Audio2.sfx.thud(); this.burst(f.x1, f.y1, f.type === 'skull' ? '#b04bff' : '#fff27a', 10); }
        else this.flingItem(f.type, f.x1, f.y1);
      }
    }
    for (const f of [...this.falling]) {
      f.vy += 40 * dt; f.h -= f.vy * dt;
      if (f.h <= 0) {
        this.falling.splice(this.falling.indexOf(f), 1);
        this.map[f.y][f.x] = 1; this.items[f.y][f.x] = null; this.hidden[f.y][f.x] = null;
        const b = this.bombAt(f.x, f.y); if (b) { this.bombs.splice(this.bombs.indexOf(b), 1); b.owner.active = Math.max(0, b.owner.active - 1); }
        for (const p of this.players) if (p.alive && Math.round(p.x) === f.x && Math.round(p.y) === f.y) { this.release(p); p.shield = 0; p.invuln = 0; p.mount = null; p.hop = null; p.dash = null; this.kill(p); }
        Audio2.sfx.thud(); this.shake = Math.min(this.shake + 0.15, 0.8);
        this.burst(f.x, f.y, '#ccc', 6);
      }
    }
  }

  slideBomb(b, dt) {
    const blockedAt = (x, y) => !this.inside(x, y) || this.map[y][x] !== 0 || this.bombAt(x, y) || this.items[y][x] ||
      this.players.some(q => q.alive && Math.round(q.x) === x && Math.round(q.y) === y);
    const centered = Math.abs(b.fx - b.x) < 0.001 && Math.abs(b.fy - b.y) < 0.001;
    if (centered && blockedAt(b.x + b.slide.dx, b.y + b.slide.dy)) { b.slide = null; Audio2.sfx.thud(); return; }
    b.fx += b.slide.dx * 9 * dt; b.fy += b.slide.dy * 9 * dt;
    if (Math.abs(b.fx - b.x) >= 0.5 || Math.abs(b.fy - b.y) >= 0.5) { b.x += b.slide.dx; b.y += b.slide.dy; }
    if ((b.slide.dx && Math.sign(b.fx - b.x) === b.slide.dx) || (b.slide.dy && Math.sign(b.fy - b.y) === b.slide.dy)) {
      if (blockedAt(b.x + b.slide.dx, b.y + b.slide.dy)) { b.fx = b.x; b.fy = b.y; b.slide = null; Audio2.sfx.thud(); }
    }
  }

  updateParticles(dt) {
    for (const q of this.popups) q.t += dt;
    this.popups = this.popups.filter(q => q.t < 1.8);
    for (const q of this.particles) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.g) q.vy += q.g * dt; else { q.vx *= 0.92; q.vy *= 0.92; } }
    this.particles = this.particles.filter(q => q.life > 0);
  }
}

function grid(v) { const g = []; for (let y = 0; y < ROWS; y++) { g[y] = []; for (let x = 0; x < COLS; x++) g[y][x] = v; } return g; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
