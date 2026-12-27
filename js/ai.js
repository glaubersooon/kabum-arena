// ===== Inteligência dos jogadores da CPU =====
const AI = (() => {
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // tempo (s) até cada bloco pegar fogo; Infinity = seguro
  function dangerMap(g, extra) {
    const d = grid(Infinity);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.flames[y][x]) d[y][x] = 0;
    for (const f of g.falling) d[f.y][f.x] = 0;
    const bombs = g.bombs.filter(b => !(b.air && b.air.held)).map(b => ({ x: b.x, y: b.y, fire: b.fire, type: b.type, t: b.type === 'remote' ? Math.min(b.timer, 0.8) : b.timer }));
    if (extra) bombs.push(extra);
    // propagação de reação em cadeia (simples)
    for (let it = 0; it < 3; it++) for (const b of bombs) for (const o of bombs) {
      if (o === b) continue;
      if (inBlast(g, b, o.x, o.y)) o.t = Math.min(o.t, b.t);
    }
    for (const b of bombs) {
      mark(d, b.x, b.y, b.t);
      for (const [dx, dy] of DIRS) for (let r = 1; r <= b.fire; r++) {
        const x = b.x + dx * r, y = b.y + dy * r;
        if (!g.inside(x, y) || g.map[y][x] === 1) break;
        mark(d, x, y, b.t);
        if (g.map[y][x] === 2 && b.type !== 'pierce') break;
      }
    }
    if (g.hurry && g.hurryList) for (const [x, y] of g.hurryList.slice(0, 4)) d[y][x] = Math.min(d[y][x], 1.5);
    return d;
  }
  function mark(d, x, y, t) { if (t < d[y][x]) d[y][x] = t; }
  function inBlast(g, b, tx, ty) {
    if (b.x === tx && b.y === ty) return true;
    if (b.x !== tx && b.y !== ty) return false;
    const dx = Math.sign(tx - b.x), dy = Math.sign(ty - b.y), n = Math.abs(tx - b.x) + Math.abs(ty - b.y);
    if (n > b.fire) return false;
    for (let r = 1; r < n; r++) { const x = b.x + dx * r, y = b.y + dy * r; if (g.map[y][x] === 1 || (g.map[y][x] === 2 && b.type !== 'pierce')) return false; }
    return true;
  }

  function bfs(g, p, sx, sy, danger, speed, allowDanger) {
    const dist = grid(-1), prev = grid(null), order = [];
    dist[sy][sx] = 0; const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift(); order.push([x, y]);
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (!g.inside(nx, ny) || dist[ny][nx] >= 0) continue;
        if (g.map[ny][nx] !== 0 || g.bombAt(nx, ny)) continue;
        const arrive = (dist[y][x] + 1) / speed;
        const dt = danger[ny][nx];
        if (dt !== Infinity) {
          if (!allowDanger) continue;
          if (dt - arrive < 0.25 && dt + FLAME_TIME + 0.1 > arrive) continue;
        }
        dist[ny][nx] = dist[y][x] + 1; prev[ny][nx] = [x, y]; q.push([nx, ny]);
      }
    }
    return { dist, prev, order };
  }
  function firstStep(prev, sx, sy, tx, ty) {
    let cur = [tx, ty], last = null;
    while (cur && !(cur[0] === sx && cur[1] === sy)) { last = cur; cur = prev[cur[1]][cur[0]]; }
    return last;
  }
  function canEscape(g, p, x, y, speed) {
    const d = dangerMap(g, { x, y, fire: p.fire, t: BOMB_TIME });
    const r = bfs(g, p, x, y, d, speed, true);
    return r.order.some(([ax, ay]) => d[ay][ax] === Infinity && r.dist[ay][ax] / speed < BOMB_TIME - 0.5);
  }

  // CPU no carrinho da Vingança: vai até ficar alinhada com alguém e arremessa.
  // Guarda o alvo escolhido e só troca se aparecer um bem melhor (antes ficava indo e voltando).
  function thinkGhost(g, p) {
    const gh = p.ghost, n = RING.length, enemies = g.players.filter(q => q.alive && !(g.opts.teams && q.team === p.team)), lv = p.level;
    if (!enemies.length) return {};
    const scoreAt = i => {
      const spot = g.ghostTarget(p, i); if (!spot) return null;
      let d = 99;
      for (const e of enemies) d = Math.min(d, Math.abs(spot[0] - e.x) + Math.abs(spot[1] - e.y));
      let along = Math.abs(i - gh.pos); along = Math.min(along, n - along);
      return { s: d * 3 + along * 0.15, d };
    };
    let best = Math.round(gh.pos) % n, bestScore = 1e9, bestD = 99;
    for (let i = 0; i < n; i++) { const r = scoreAt(i); if (r && r.s < bestScore) { bestScore = r.s; best = i; bestD = r.d; } }
    if (gh.aim !== undefined) {
      const cur = scoreAt(gh.aim);
      if (cur && cur.s <= bestScore + 2.5) { best = gh.aim; bestD = cur.d; }
    }
    gh.aim = best;
    let diff = best - gh.pos;
    if (diff > n / 2) diff -= n; if (diff < -n / 2) diff += n;
    const aligned = Math.abs(diff) < 0.3;
    const chance = [0, 0.005, 0.03, 0.12][lv], reach = [0, 1, 1.2, 1.5][lv];
    return { ring: aligned ? 0 : Math.sign(diff), bomb: aligned && gh.cd <= 0 && bestD <= reach && Math.random() < chance };
  }

  // níveis: 1 fácil, 2 normal, 3 difícil
  const LV = {
    // fácil: distraído (para às vezes), demora a fugir, não caça ninguém, erra a fuga e às vezes se encurrala
    1: { replan: 1.5, react: 0.6, noise: 9, hit: 0, chase: 0, bombChance: 0.35, itemLove: 3, mistake: 0.2, idle: 0.35 },
    2: { replan: 0.8, react: 0.28, noise: 3.5, hit: 3.5, chase: 0.06, bombChance: 0.65, itemLove: 9, mistake: 0.06, idle: 0.1 },
    3: { replan: 0.25, react: 0, noise: 0.8, hit: 16, chase: 0.3, bombChance: 1, itemLove: 14, mistake: 0 },
  };

  function think(g, p, dt) {
    if (!p.alive) return p.ghost ? thinkGhost(g, p) : {};
    const a = p.ai, lv = p.level, C = LV[lv] || LV[2];
    const out = { dx: 0, dy: 0, bomb: false };
    const cx = Math.round(p.x), cy = Math.round(p.y), atCenter = near(p, cx, cy);
    const speed = g.speedOf(p);
    a.cool = (a.cool || 0) - dt;
    // detona bombas remotas quando é seguro (fácil esquece às vezes)
    const mine = g.bombs.filter(b => b.owner === p && b.type === 'remote' && !b.air);
    if (mine.length && !mine.some(b => inBlast(g, b, cx, cy)) && (lv > 1 || Math.random() < 0.02)) {
      const foes = g.players.filter(q => q.alive && q !== p && !(g.opts.teams && q.team === p.team));
      if (mine.some(b => g.t - b.born > 2.2 || foes.some(e => inBlast(g, b, Math.round(e.x), Math.round(e.y))))) out.special = true;
    }
    // Muque: normal e difícil às vezes agarram quem está na frente; quem carrega arremessa logo
    if (p.carry) { if (g.t - p.carry.t > 0.6) out.special = true; }
    else if (p.grab && lv > 1 && !out.special && Math.random() < dt * (lv === 3 ? 1.6 : 0.5)) {
      const c = g.grabTarget(p); if (c && c.q && !(g.opts.teams && c.q.team === p.team)) out.special = true;
    }
    const danger = dangerMap(g);
    // perigo: percebe com um atraso que depende do nível
    if (danger[cy][cx] !== Infinity && !a.fleeing) {
      a.seen = (a.seen || 0) + dt;
      if (a.seen >= C.react) { plan(g, p, a, cx, cy, speed, lv); a.seen = 0; }
    } else a.seen = 0;
    // fácil/normal: de vez em quando fica parado um pouquinho, "distraído" (só quando está seguro)
    if (C.idle && danger[cy][cx] === Infinity && !a.fleeing) {
      a.idle = (a.idle || 0) - dt;
      if (a.idle > 0) return out;
      if (a.idle < -1.5 && Math.random() < dt * C.idle) { a.idle = 0.4 + Math.random() * 0.7; return out; }
    }
    // só muda de ideia quando está no centro de um bloco (não dá meia-volta no meio do caminho)
    const arrived = a.target && a.target[0] === cx && a.target[1] === cy;
    if (atCenter && (!a.target || arrived || a.cool <= 0)) {
      a.cool = C.replan;
      plan(g, p, a, cx, cy, speed, lv);
    }
    if (a.dropNow && atCenter) {
      a.dropNow = false;
      if (Math.random() < C.bombChance && (canEscape(g, p, cx, cy, speed) || Math.random() < C.mistake * 0.3)) { out.bomb = true; plan(g, p, a, cx, cy, speed, lv, true); }
    }
    if (a.next) {
      const [nx, ny] = a.next;
      if (cx === nx && cy === ny && atCenter) a.next = a.prev && a.target ? firstStep(a.prev, nx, ny, a.target[0], a.target[1]) : null;
    }
    if (a.next) {
      const [nx, ny] = a.next;
      // não entra em fogo iminente se estiver seguro
      if (danger[cy][cx] === Infinity && danger[ny][nx] < 1.2 && !(nx === cx && ny === cy)) return out;
      // primeiro centraliza no bloco atual, depois anda reto até o próximo
      if (nx !== cx && Math.abs(p.y - cy) > 0.01) { out.dy = Math.sign(cy - p.y); out.cap = Math.abs(cy - p.y); }
      else if (ny !== cy && Math.abs(p.x - cx) > 0.01) { out.dx = Math.sign(cx - p.x); out.cap = Math.abs(cx - p.x); }
      else if (Math.abs(nx - p.x) > 0.01) { out.dx = Math.sign(nx - p.x); out.cap = Math.abs(nx - p.x); }
      else if (Math.abs(ny - p.y) > 0.01) { out.dy = Math.sign(ny - p.y); out.cap = Math.abs(ny - p.y); }
    } else if (!atCenter) {
      if (Math.abs(cx - p.x) > 0.01) { out.dx = Math.sign(cx - p.x); out.cap = Math.abs(cx - p.x); }
      else { out.dy = Math.sign(cy - p.y); out.cap = Math.abs(cy - p.y); }
    }
    return out;
  }

  function near(p, x, y) { return Math.abs(p.x - x) < 0.03 && Math.abs(p.y - y) < 0.03; }

  function plan(g, p, a, cx, cy, speed, lv, justDropped) {
    const danger = dangerMap(g);
    a.fleeing = false; a.dropNow = false;
    if (danger[cy][cx] !== Infinity || justDropped) {
      // fugir para o bloco seguro mais próximo
      const r = bfs(g, p, cx, cy, danger, speed, true);
      let best = null; const safe = [];
      for (const [x, y] of r.order) if (danger[y][x] === Infinity && !(justDropped && x === cx && y === cy)) {
        if (justDropped && inBlast(g, { x: cx, y: cy, fire: p.fire }, x, y)) continue;
        safe.push([x, y]); if (safe.length >= 4) break;
      }
      // erro de quem é mais fraco: foge para um lugar seguro mais longe (e às vezes não dá tempo)
      const Cl = LV[lv] || LV[2];
      if (safe.length) best = Math.random() < Cl.mistake ? safe[Math.min(safe.length - 1, 1 + ((Math.random() * 3) | 0))] : safe[0];
      if (best) { a.fleeing = true; setTarget(a, r, cx, cy, best); return; }
    }
    const r = bfs(g, p, cx, cy, danger, speed, false);
    const enemies = g.players.filter(q => q.alive && q !== p && !(g.opts.teams && q.team === p.team));
    let best = null, bestScore = -1e9;
    for (const [x, y] of r.order) {
      const dist = r.dist[y][x];
      const C = LV[lv] || LV[2];
      let score = -dist * 1.0 + Math.random() * C.noise;
      const item = g.items[y][x];
      if (item) score += item === 'skull' ? -20 : C.itemLove;
      let soft = 0;
      for (const [dx, dy] of DIRS) for (let k = 1; k <= p.fire; k++) {
        const tx = x + dx * k, ty = y + dy * k;
        if (!g.inside(tx, ty) || g.map[ty][tx] === 1) break;
        if (g.map[ty][tx] === 2) { soft++; break; }
      }
      let hit = 0;
      for (const e of enemies) if (inBlast(g, { x, y, fire: p.fire }, Math.round(e.x), Math.round(e.y))) hit++;
      let friend = 0; // modo Times: não bota bomba pegando alguém do próprio time
      if (g.opts.teams) for (const q of g.players) if (q.alive && q !== p && q.team === p.team && inBlast(g, { x, y, fire: p.fire }, Math.round(q.x), Math.round(q.y))) friend++;
      const canBomb = p.active < p.maxBombs && p.curse !== 'nobomb';
      if (canBomb) score += soft * 4 + hit * C.hit;
      // perseguir inimigo quando não há mais blocos
      if (enemies.length) { const e = enemies[0]; score -= (Math.abs(e.x - x) + Math.abs(e.y - y)) * C.chase; }
      if (score > bestScore) { bestScore = score; best = { x, y, bomb: canBomb && (soft > 0 || hit > 0) && !item && !friend }; }
    }
    if (!best) { a.next = null; a.target = null; return; }
    setTarget(a, r, cx, cy, [best.x, best.y]);
    if (best.bomb) a.dropTarget = [best.x, best.y];
    if (best.bomb && best.x === cx && best.y === cy) a.dropNow = true;
  }

  function setTarget(a, r, cx, cy, t) {
    a.target = t; a.prev = r.prev;
    a.next = (t[0] === cx && t[1] === cy) ? null : firstStep(r.prev, cx, cy, t[0], t[1]);
  }

  return { think };
})();
