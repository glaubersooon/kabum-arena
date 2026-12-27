// ===== Modo festa: celulares como controle =====
// Quando o jogo é aberto pelo "JOGAR ONLINE" (servidor local), ele cria uma sala com um
// código de 4 letras. Cada celular que entra pela página de controle vira um "controle"
// igual aos de USB: funciona nos menus, na seleção e na partida.

// ---- QR code (versões 1 a 5, correção L, modo byte) ----
const QR = (() => {
  const VER = [null, [26, 19, 0], [44, 34, 18], [70, 55, 22], [100, 80, 26], [134, 108, 30]]; // total, dados, alinhamento
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  function divisor(deg) {
    const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = mul(root, 2); }
    return r;
  }
  function remainder(data, div) {
    const r = new Array(div.length).fill(0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); for (let i = 0; i < div.length; i++) r[i] ^= mul(div[i], f); }
    return r;
  }
  function make(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 1; while (v <= 5 && bytes.length + 2 > VER[v][1]) v++;
    if (v > 5) return null;
    const [total, cap, al] = VER[v], size = v * 4 + 17;
    // bits: modo byte (0100), tamanho (8 bits), dados, terminador, enchimento
    const bits = [];
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, 8); for (const b of bytes) put(b, 8);
    put(0, Math.min(4, cap * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; data.length < cap; p++) data.push(p % 2 ? 0x11 : 0xec);
    const all = data.concat(remainder(data, divisor(total - cap)));
    // matriz
    const M = [], F = [];
    for (let y = 0; y < size; y++) { M.push(new Array(size).fill(false)); F.push(new Array(size).fill(false)); }
    const fn = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for (let i = 0; i < size; i++) { fn(6, i, i % 2 === 0); fn(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]])
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && y >= 0 && x < size && y < size) fn(x, y, d !== 2 && d !== 4);
      }
    if (al) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fn(al + dx, al + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    const format = mask => {
      const d = (1 << 3) | mask; let r = d; // correção L = 01
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) fn(8, i, bit(i));
      fn(8, 7, bit(6)); fn(8, 8, bit(7)); fn(7, 8, bit(8));
      for (let i = 9; i < 15; i++) fn(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) fn(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) fn(8, size - 15 + i, bit(i));
      fn(8, size - 8, true);
    };
    format(0);
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!F[y][x] && i < all.length * 8) { M[y][x] = ((all[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    // máscara 0: (x + y) par
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!F[y][x] && (x + y) % 2 === 0) M[y][x] = !M[y][x];
    format(0);
    return M;
  }
  function draw(ctx, M, x, y, w) {
    const n = M.length, q = w / (n + 8);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, w);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (M[r][c]) ctx.fillRect(Math.floor(x + (c + 4) * q), Math.floor(y + (r + 4) * q), Math.ceil(q), Math.ceil(q));
  }
  return { make, draw };
})();

const Online = (() => {
  const web = location.protocol === 'http:' || location.protocol === 'https:';
  // A sala fica:
  // - no servidor do computador, quando o jogo vem dele (JOGAR ONLINE / JOGAR COM AMIGOS LONGE);
  // - na central da Cloudflare (nuvem/worker.js), quando o jogo abre do site fixo (GitHub Pages).
  //   Assim dá para jogar com amigos sem computador ligado.
  //   Para testar de outro endereço: ?nuvem=1 (central de verdade) ou ?nuvem=ws://127.0.0.1:8787 (central de teste).
  // Sem internet, o jogo roda sozinho no aparelho: contra NPCs, sem QR code.
  const pNuvem = new URLSearchParams(location.search).get('nuvem') || '';
  // Caminhos até a central: se um não abrir (tem operadora que não chega a todos os endereços), tenta o próximo.
  // (teste: ?nuvem=ws://a,ws://b)
  const NUVENS = /^wss?:\/\//.test(pNuvem) ? pNuvem.split(',') : ['wss://kabum-arena.pages.dev', 'wss://kabum-arena.kabumjogo.workers.dev'];
  let via = 0;
  try { via = Math.max(0, NUVENS.indexOf(localStorage.getItem('kabum-via'))); } catch (e) {}
  const naNuvem = web && (/\.github\.io$/i.test(location.hostname) || !!pNuvem);
  const pasta = location.origin + location.pathname.replace(/[^/]*$/, ''); // endereço da pasta do jogo
  const teste = pNuvem ? '&nuvem=' + encodeURIComponent(pNuvem) : '';
  let server = false;
  let ws = null, code = null, info = null, status = web ? 'connecting' : 'off', joinUrl = '', qr = null, lastTick = 0;
  const phones = {};  // chave do celular -> { key, id, name, bits, alt, connected, lost, sent, sentT }
  const byId = {};    // id da conexão -> chave

  function start() {
    if (!web) return;
    if (naNuvem) { server = true; connect(); return; }
    let timer = 0;
    const readInfo = () => fetch('/info', { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => {
      if (!j || !j.port) throw 0;
      const changed = !info || info.public !== j.public; info = j; if (changed) buildUrl();
      if (!server) { server = true; connect(); timer = setInterval(readInfo, 8000); } // o link da internet pode chegar (ou cair) depois
    }).catch(() => { if (!server) status = 'off'; });
    readInfo();
  }
  // ---- a sala não abriu? descobre o motivo (aparece na TV no lugar do QR) ----
  // identidade desta TV: se a conexão piscar (ou a página recarregar), ela retoma a MESMA sala e os celulares voltam sozinhos
  let tvKey = '', tvCode = '';
  try { const v = JSON.parse(sessionStorage.getItem('kabum-tv') || 'null'); if (v && v.k) { tvKey = v.k; tvCode = v.c || ''; } } catch (e) {}
  if (!tvKey) for (let i = 0; i < 20; i++) tvKey += 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)];
  let falhas = 0, motivo = '', testando = false, inicioT = performance.now();
  function diagnosticar(cod) {
    if (!naNuvem || testando) return;
    testando = true;
    const http = NUVENS[via].replace(/^ws/, 'http') + '/?t=' + Date.now(), fim = m => { motivo = m; testando = false; };
    if (navigator.onLine === false) { fim('SEM INTERNET'); return; }
    const alcanca = (u, o) => new Promise(ok => { const t = setTimeout(() => ok(false), 8000); fetch(u, o).then(() => { clearTimeout(t); ok(true); }, () => { clearTimeout(t); ok(false); }); });
    alcanca(http, { mode: 'no-cors', cache: 'no-store' }).then(central => {
      if (central) { fim('S2-' + cod); return; }                    // chega na central, mas a conexão ao vivo não abre
      alcanca(pasta + 'versao.txt?t=' + Date.now(), { cache: 'no-store' }).then(site => fim(site ? 'S1-' + cod : 'SEM INTERNET')); // site abre, central não
    });
  }
  function connect() {
    status = 'connecting';
    const proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
    const base = naNuvem ? NUVENS[via] : proto + location.host;
    try { ws = new WebSocket(base + '/ws?host=1&k=' + tvKey + (code || tvCode ? '&code=' + (code || tvCode) : '')); } catch (e) { status = 'off'; return; }
    // conexão presa (sem abrir nem dar erro): com outro caminho disponível, troca em 5 s; com um só, espera bastante
    // (o navegador passa sozinho para o outro endereço da central, mas pode levar 2 minutos) e vai avisando na tela
    const eu = ws; let abriu = false, encerrada = false;
    const aviso = setTimeout(() => { if (!abriu && !encerrada) diagnosticar(0); }, 12000);
    const guarda = setTimeout(() => { if (!abriu) { try { eu.close(); } catch (e) {} caiu(0); } }, naNuvem && NUVENS.length > 1 ? 5000 : 150000);
    // pulsação: se a TV mandar 3 sinais sem nenhuma resposta, a conexão morreu calada; abre outra
    let semResposta = 0, temPulso = false;
    const pulso = setInterval(() => {
      if (!abriu || eu.readyState !== 1) return;
      if (temPulso && semResposta >= 3) { try { eu.close(); } catch (e) {} caiu(0); return; }
      semResposta++; try { eu.send('ping'); } catch (e) {}
    }, 4000);
    ws.onmessage = e => {
      if (encerrada) return;
      if (!abriu && naNuvem) try { localStorage.setItem('kabum-via', NUVENS[via]); } catch (_) {}
      abriu = true; clearTimeout(guarda); clearTimeout(aviso); falhas = 0; motivo = ''; semResposta = 0;
      if (e.data === 'pong') { temPulso = true; return; }
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (m.t === 'room') { code = m.code; status = 'on'; buildUrl(); try { sessionStorage.setItem('kabum-tv', JSON.stringify({ k: tvKey, c: code })); } catch (e) {} }
      else if (m.t === 'leave') {
        const k = byId[m.id]; delete byId[m.id];
        const p = k && phones[k];
        if (p && p.id === m.id) { p.connected = false; p.bits = 0; p.lost = performance.now(); }
      } else if (m.t === 'm' && m.d) {
        const d = m.d;
        if (d.hello) {
          const k = String(d.k || ('id' + m.id)).replace(/[^a-z0-9]/gi, '').slice(0, 12) || ('id' + m.id);
          const p = phones[k] || (phones[k] = { key: k });
          Object.assign(p, { id: m.id, name: String(d.n || 'Celular').slice(0, 12), bits: 0, alt: [0, 0], connected: true, sent: '', sentT: 0 });
          byId[m.id] = k;
          Audio2.sfx.select();
        } else if (d.s !== undefined) {
          const p = phones[byId[m.id]];
          if (p) { p.bits = d.s | 0; p.alt = [Math.sign(d.ax | 0), Math.sign(d.ay | 0)]; }
        } else if (d.v !== undefined) { // celular quer (ou não) ver a partida na própria tela
          const p = phones[byId[m.id]];
          if (p) p.view = !!d.v;
        }
      }
    };
    function caiu(cod) {
      if (encerrada) return; encerrada = true; clearTimeout(guarda); clearTimeout(aviso); clearInterval(pulso);
      status = 'connecting';
      if (!abriu) { falhas++; if (falhas === NUVENS.length || falhas % 5 === 0) diagnosticar(cod); if (naNuvem) via = (via + 1) % NUVENS.length; }
      for (const k in phones) { phones[k].connected = false; phones[k].bits = 0; phones[k].lost = performance.now(); }
      setTimeout(connect, abriu || falhas < NUVENS.length ? 400 : Math.min(10000, 2000 + falhas * 500));
    }
    ws.onclose = e => caiu(e && e.code || 0);
  }
  function buildUrl() {
    if (!code) return;
    if (naNuvem) { joinUrl = pasta + 'c/?s=' + code + teste; qr = QR.make(joinUrl); return; } // link fixo do site
    const ip = info && info.ips && info.ips[0];
    const host = ip ? ip + ':' + info.port : location.host;
    // com o link da internet ligado, o QR leva para ele (funciona em casa e fora)
    joinUrl = info && info.public ? info.public + '/c?s=' + code : location.protocol + '//' + host + '/c?s=' + code;
    qr = QR.make(joinUrl);
  }

  // estado dos botões no mesmo formato dos controles USB (lido por Input.poll)
  function devices() {
    const now = performance.now(), out = [];
    for (const k in phones) {
      const p = phones[k];
      if (!p.connected && now - (p.lost || 0) > 60000) continue; // some depois de 1 minuto desconectado
      const b = p.connected ? p.bits : 0, on = m => (b & m) ? 1 : 0;
      const st = { up: on(1), down: on(2), left: on(4), right: on(8), bomb: on(16) | on(32), special: on(64), start: on(128), back: on(32), confirm: on(16) | on(128) };
      const dx = st.right - st.left, dy = st.down - st.up;
      st.stick = (dx || dy) ? { dx, dy, alt: (p.alt[0] || p.alt[1]) ? { dx: p.alt[0], dy: p.alt[1] } : null } : null;
      st.any = b ? 1 : 0;
      out.push({ id: 'ph' + k, name: '📱 ' + p.name + (p.connected ? '' : ' (caiu)'), state: st });
    }
    return out;
  }
  function send(p, obj) { if (ws && ws.readyState === 1 && p.connected) ws.send(p.id + '|' + JSON.stringify(obj)); }
  function phoneOf(dev) { return typeof dev === 'string' && dev.startsWith('ph') ? phones[dev.slice(2)] : null; }
  // vibra o celular do jogador (explosão, tontura...)
  function buzz(dev, ms) { const p = phoneOf(dev); if (p) send(p, { t: 'buzz', ms }); }

  // ---- partida na tela do celular ----
  // O computador continua comandando a partida; ~12 vezes por segundo manda uma "foto" compacta
  // do que está na arena para os celulares que ligaram a tela. O celular desenha com o mesmo
  // código do jogo (js/espelho.js) e suaviza o movimento entre uma foto e outra.
  const bombIds = new WeakMap(); let nextBomb = 1, lastSnap = 0;
  const r2 = v => Math.round((v || 0) * 100) / 100;
  function snapshot(g) {
    const idx = new Map(g.players.map((p, i) => [p, i]));
    const items = [], flames = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (g.items[y][x]) items.push([x, y, g.items[y][x]]);
      const f = g.flames[y][x];
      if (f) flames.push([x, y, r2(f.t), (f.h ? 1 : 0) | (f.v ? 2 : 0) | (f.c ? 4 : 0) | (f.end ? 8 : 0)]);
    }
    const P = g.players.map(p => {
      const o = { c: p.ch.id, co: p.color, s: p.slot, x: r2(p.x), y: r2(p.y), d: p.dir, mb: p.maxBombs, fi: p.fire, sp: p.speedLv, bt: p.bombType };
      if (p.cpu) o.cpu = 1;
      if (p.moving) o.mv = 1;
      if (!p.alive) { o.dead = 1; o.dt = r2(p.deathT); }
      if (p.invuln > 0) o.iv = r2(p.invuln);
      if (p.stunT > 0) o.st = r2(p.stunT);
      if (p.hopH) o.hh = r2(p.hopH);
      if (p.squash) o.sq = r2(p.squash);
      if (p.mount) { o.mt = p.mount.kind; if (p.mount.born !== undefined) o.mb0 = r2(p.mount.born); } // born: pulo para a sela
      if (p.offT !== undefined) o.of = r2(p.offT); // quando perdeu a montaria: pulo de volta ao chão
      if (p.dash) o.da = [p.dash.dx, p.dash.dy];
      if (p.shield) o.sh = p.shield;
      if (p.curse) o.cu = p.curse;
      if (p.kick) o.k = 1; if (p.line) o.l = 1; if (p.glove) o.gl = 1; if (p.grab) o.gr = 1; if (p.carry) o.ca = 1; if (p.bpass) o.bp = 1;
      if (p.ghost) o.gh = [r2(p.ghost.pos), r2(p.ghost.cd), p.ghost.moving ? 1 : 0];
      return o;
    });
    const B = g.bombs.map(b => {
      let id = bombIds.get(b); if (!id) { id = nextBomb++; bombIds.set(b, id); }
      const o = [id, b.x, b.y, r2(b.fx), r2(b.fy), r2(b.h), b.air ? 1 : 0, b.type, r2(b.timer), idx.get(b.owner) | 0];
      if (b.revenge) o.push(1);
      return o;
    });
    const parts = g.particles.slice(-28).map(q => [r2(q.x), r2(q.y), r2(q.life), r2(q.max), q.color, r2(q.size), q.kind]);
    return {
      t: 'v', ps: App.scene === 'pause' ? 1 : 0, a: g.arena.id, C: COLS, R: ROWS,
      m: g.map.map(r => r.join('')).join(''), it: items, f: flames,
      T: r2(g.t), tl: r2(g.timeLeft), ph: g.phase, pT: r2(g.phaseT), hu: g.hurry ? 1 : 0, hs: g.hurryStart === undefined ? null : r2(g.hurryStart),
      sh: r2(g.shake), ho: g.opts.hurry,
      res: g.result ? { d: g.result.draw ? 1 : 0, w: g.result.winner ? idx.get(g.result.winner) : -1 } : null,
      S: { time: g.setup.time, wins: g.setup.wins || null, need: g.setup.needWins || 1 },
      P, B, pa: parts,
      fa: g.falling.map(f => [f.x, f.y, r2(f.h)]),
      po: g.popups.map(q => [q.text, r2(q.x), r2(q.y), q.color, r2(q.t)]),
      fl: (g.flying || []).map(f => [f.type, f.x0, f.y0, f.x1, f.y1, r2(f.t), r2(f.dur)]),
      ru: (g.runaways || []).map(r => [r.kind, r2(r.x), r2(r.y), r.dx, r.dy, r2(r.t), r.ko ? 1 : 0, r.dir || null, r.color || null]),
      es: g.eggSeed || 0, // cor de cada ovo (g.eggKind)
      pu: (g.pushes || []).map(q => [q.x, q.y, q.dx, q.dy, r2(q.t)]),
      pt: (g.portals || []).map(o => [o.x, o.y, o.k]),
    };
  }
  function sendView(now) {
    if (now - lastSnap < 80) return;
    const viewers = Object.values(phones).filter(p => p.connected && p.view);
    if (!viewers.length || !ws || ws.readyState !== 1) return;
    const g = App.game;
    if (!g || (App.scene !== 'game' && App.scene !== 'pause')) { sendPicture(now, viewers); return; }
    lastSnap = now;
    let txt; try { txt = JSON.stringify(snapshot(g)); } catch (e) { return; }
    if (txt.length > 60000) return; // o servidor derruba mensagens acima de 64 KB
    for (const p of viewers) ws.send(p.id + '|' + txt);
  }
  // menus (título, escolha de personagem, regras...): manda uma foto pequena da tela ~3 vezes por segundo,
  // para quem está longe ver onde está e escolher o personagem
  let pic = null, lastPic = 0;
  function sendPicture(now, viewers) {
    if (now - lastPic < (typeof TV !== 'undefined' && TV ? 700 : 350)) return; // TV: fotos mais espaçadas (processador fraco)
    lastPic = now;
    const src = document.getElementById('game'); if (!src || !src.width) return;
    const k = Math.min(1, 560 / Math.max(src.width, src.height)), w = Math.round(src.width * k), h = Math.round(src.height * k);
    if (!pic) pic = document.createElement('canvas');
    if (pic.width !== w || pic.height !== h) { pic.width = w; pic.height = h; }
    let txt;
    try {
      pic.getContext('2d').drawImage(src, 0, 0, w, h);
      for (const q of [0.6, 0.4, 0.25]) { txt = JSON.stringify({ t: 'img', d: pic.toDataURL('image/jpeg', q) }); if (txt.length < 58000) break; }
    } catch (e) { return; }
    if (txt.length >= 58000) return;
    for (const p of viewers) ws.send(p.id + '|' + txt);
  }

  // de tempos em tempos conta para cada celular quem ele é e o que fazer
  function tick() {
    if (status !== 'on') return;
    const now = performance.now();
    sendView(now);
    if (now - lastTick < 250) return; lastTick = now;
    for (const k in phones) {
      const p = phones[k]; if (!p.connected) continue;
      const dev = 'ph' + k, si = App.slots.findIndex(s => s.device === dev), sl = App.slots[si];
      let text = 'Aperte A para entrar na partida', chName = '';
      if (sl) {
        chName = CHARACTERS[sl.ch] ? CHARACTERS[sl.ch].name : '';
        const g = App.game, pl = g && g.players && g.players.find(q => q.device === dev);
        if (App.scene === 'select') text = sl.ready ? 'Pronto! Esperando os outros (START começa)' : '◀ ▶ escolhe o personagem • A confirma';
        else if (App.scene === 'game' && pl) text = pl.heldBy ? 'Te pegaram! Aperte A várias vezes para escapar' : pl.carry ? 'A ou L/R: arremessar!' : pl.alive ? (pl.mount ? 'L/R: habilidade do bichinho!' : pl.grab ? 'A: bomba • L/R: segurar e arremessar' : 'A: bomba • L/R: especial') : (pl.ghost ? 'Vingança! A ou L/R arremessa bomba' : 'Você caiu! Já já tem vingança...');
        else if (App.scene === 'champion') text = 'Fim de campeonato! A para jogar de novo';
        else text = 'Use o direcional e A nos menus';
      } else if (App.scene === 'game') text = 'Partida em andamento — entre na próxima!';
      const msg = { t: 'you', slot: si, color: si >= 0 ? PLAYER_COLORS[si] : '#6b5bd6', ch: chName, text };
      const key = JSON.stringify(msg);
      if (key !== p.sent || now - p.sentT > 3000) { send(p, msg); p.sent = key; p.sentT = now; }
    }
  }

  // compartilhar o link da sala (abre o menu de compartilhar do celular; no PC, copia o link)
  let shareMsg = '', shareT = 0;
  function share() {
    if (!joinUrl) return;
    const text = 'Vem jogar KABUM! Arena comigo! Abra o link e seu celular vira o controle (sala ' + code + '):';
    shareLink(text, joinUrl, m => { shareMsg = m; shareT = performance.now(); });
  }
  function shareLink(text, url, done) {
    Audio2.sfx.select();
    if (navigator.share) { navigator.share({ title: 'KABUM! Arena', text, url }).catch(e => { if (!e || e.name !== 'AbortError') copyLink(text, url, done); }); return; }
    copyLink(text, url, done);
  }
  function copyLink(text, url, done) {
    const all = text + ' ' + url;
    const old = () => {
      const ta = document.createElement('textarea'); ta.value = all; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); return ok;
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(() => done('✓ Link copiado!'), () => done(old() ? '✓ Link copiado!' : 'Não deu para copiar'));
    else done(old() ? '✓ Link copiado!' : 'Não deu para copiar');
  }

  // abre a página do controle com o campo do código vazio, para digitar o código que aparece na outra tela
  function enterCode() {
    Audio2.sfx.select();
    if (naNuvem) { location.href = pasta + 'c/?novo=1' + teste; return; }
    const base = info && info.public ? info.public : location.origin;
    location.href = base + '/c?novo=1';
  }

  // na partida: jogador que caiu vê na TV o código para voltar
  function drawCaidos(ctx, W, H) {
    if (!code) return;
    const now = performance.now(), nomes = [];
    for (const sl of App.slots) { const p = sl.type === 'human' && phoneOf(sl.device); if (p && !p.connected && now - (p.lost || 0) > 1500) nomes.push(p.name); }
    if (!nomes.length) return;
    const s = Math.min(W, H), bw = Math.min(W * 0.9, s * 1.1), bh = s * 0.065, x = W / 2 - bw / 2, y = H - bh - s * 0.02;
    ctx.save(); ctx.fillStyle = 'rgba(10,8,30,0.85)'; roundRect(ctx, x, y, bw, bh, bh / 2); ctx.fill();
    ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2; roundRect(ctx, x, y, bw, bh, bh / 2); ctx.stroke();
    UI.fit(ctx, '📱 ' + nomes.join(' e ') + (nomes.length > 1 ? ' caíram' : ' caiu') + '. Para voltar: SALA ' + code, W / 2, y + bh * 0.68, bw * 0.93, bh * 0.5, '#ffd23a', 'bold', 'center');
    ctx.restore();
  }

  // TV sem sala ainda: diz o que está acontecendo no lugar do QR
  function drawAviso(ctx, x, y, w, h) {
    if (code || !server || performance.now() - inicioT < 1500) return;
    const s = Math.min(w * 0.075, h * 0.12), ruim = !!motivo, cx = x + w / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(10,8,30,0.72)'; roundRect(ctx, x, y, w, h, s * 0.8); ctx.fill();
    ctx.strokeStyle = ruim ? '#ff8a6a' : '#21d4fd'; ctx.lineWidth = 2; roundRect(ctx, x, y, w, h, s * 0.8); ctx.stroke();
    const L = !ruim ? [['Abrindo a sala' + '.'.repeat(1 + Math.floor(performance.now() / 500) % 3), '#ffd23a', 1.1], ['o QR code aparece aqui', '#cfd3ff', 0.8]]
      : [['O QR não abriu nesta TV', '#ffd23a', 1.05],
        [motivo === 'SEM INTERNET' ? 'A TV está sem internet.' : motivo[1] === '1' ? 'A internet não chega à central das salas.' : 'A TV não abriu a conexão ao vivo.', '#fff', 0.8],
        [motivo === 'SEM INTERNET' ? 'Confira o Wi-Fi da TV.' : 'Teste a TV no Wi-Fi do celular.', '#fff', 0.8],
        ['Código do erro: ' + motivo, '#ff9f80', 0.85], ['tentando de novo...', '#9fe8ff', 0.7]];
    const gap = s * 1.45; let ly = y + h / 2 - (L.length - 1) * gap / 2 + s * 0.35;
    for (const [tx, col, k] of L) { UI.fit(ctx, tx, cx, ly, w * 0.9, s * k, col, 'bold', 'center'); ly += gap; }
    ctx.restore();
  }

  // painel com QR code + código da sala (usado na seleção e no título)
  function drawJoin(ctx, x, y, w, h, compact, shareBtn) {
    if (status === "off" || !code || !qr) return 0;
    const s = Math.min(w * 0.11, TV ? 44 : 26), qs = compact ? Math.min(w * 0.42, h) : Math.max(40, Math.min(w * 0.62, h - s * 3.2));
    ctx.save();
    const qx = compact ? x : x + (w - qs) / 2;
    ctx.fillStyle = '#ffffff'; roundRect(ctx, qx - 4, y - 4, qs + 8, qs + 8, 8); ctx.fill();
    QR.draw(ctx, qr, qx, y, qs);
    const tx = compact ? x + qs + 12 : x + w / 2, ty = compact ? y + qs * 0.28 : y + qs + s * 1.2, al = compact ? 'left' : 'center', tw = compact ? w - qs - 12 : w;
    if (shareBtn && compact) {
      // coluna ao lado do QR: título, código e os dois botões, centralizados entre si
      // e cabendo na altura do QR (nada passa da borda de baixo dele)
      const u = Math.min(s, qs / 5.3), bw = Math.min(tw, u * 9), cx = tx + bw / 2, bh = u * 1.2;
      let cy = y + (qs - u * 5.3) / 2;
      UI.fit(ctx, '📱 Jogue pelo celular', cx, cy + u * 0.72, bw, u * 0.75, '#cfd3ff', 'bold', 'center');
      UI.fit(ctx, 'SALA ' + code, cx, cy + u * 2.0, bw, u * 1.15, '#ffd23a', '900', 'center', '#140a2c');
      // botão de compartilhar a sala (WhatsApp etc.); sem compartilhamento no aparelho, copia o link
      const by = cy + u * 2.55, msg = performance.now() - shareT < 2500 ? shareMsg : '';
      ctx.fillStyle = msg ? 'rgba(40,160,80,0.95)' : 'rgba(33,212,253,0.22)'; roundRect(ctx, tx, by, bw, bh, bh / 2); ctx.fill();
      ctx.strokeStyle = msg ? '#b8ffc8' : '#21d4fd'; ctx.lineWidth = 1.5; roundRect(ctx, tx, by, bw, bh, bh / 2); ctx.stroke();
      UI.fit(ctx, msg || '🔗 Compartilhar sala', cx, by + bh * 0.68, bw - bh * 0.5, bh * 0.52, '#fff', 'bold', 'center');
      if (typeof Toque !== 'undefined') Toque.zone(tx - 6, by - 4, bw + 12, bh + 6, share);
      // entrar na partida de OUTRA tela digitando o código dela (além do QR e do link)
      const cy2 = by + bh + u * 0.35;
      ctx.fillStyle = 'rgba(255,210,58,0.2)'; roundRect(ctx, tx, cy2, bw, bh, bh / 2); ctx.fill();
      ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 1.5; roundRect(ctx, tx, cy2, bw, bh, bh / 2); ctx.stroke();
      UI.fit(ctx, '⌨ Entrar com código', cx, cy2 + bh * 0.68, bw - bh * 0.5, bh * 0.52, '#fff', 'bold', 'center');
      if (typeof Toque !== 'undefined') Toque.zone(tx - 6, cy2 - 2, bw + 12, bh + 6, enterCode);
    } else {
      UI.fit(ctx, '📱 Jogue pelo celular', tx, ty, tw, s * 0.75, '#cfd3ff', 'bold', al);
      UI.fit(ctx, 'SALA ' + code, tx, ty + s * 1.15, tw, s * 1.15, '#ffd23a', '900', al, '#140a2c');
      // endereço por escrito só se couber legível (o QR e o código da sala já bastam)
      const addr = joinUrl.replace(/^https?:\/\//, '');
      ctx.font = 'bold 10px Segoe UI';
      if (ctx.measureText(addr).width <= tw) UI.fit(ctx, addr, tx, ty + s * 2.0, tw, s * 0.62, '#9fe8ff', 'bold', al);
    }
    ctx.restore();
    return compact ? qs : qs + s * 3;
  }

  return {
    start, devices, buzz, tick, drawJoin, drawAviso, drawCaidos, share, shareLink,
    get available() { return web && server; }, get code() { return code; }, get status() { return status; }, get url() { return joinUrl; },
    get count() { return Object.values(phones).filter(p => p.connected).length; },
  };
})();

// ícone de celular (usado na faixa do jogador)
function drawPhoneIcon(ctx, x, y, s, color) {
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, s * 0.1);
  roundRect(ctx, x - s * 0.28, y - s * 0.45, s * 0.56, s * 0.9, s * 0.12); ctx.stroke();
  ctx.fillRect(x - s * 0.1, y + s * 0.3, s * 0.2, s * 0.06);
  ctx.restore();
}
