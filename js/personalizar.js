// ===== Personagens personalizados (cores, penteado, óculos, barba) =====
// Qualquer jogador pode montar um visual novo e ENVIAR UM PEDIDO. O pedido vai para a central
// (nuvem/worker.js) e só vale depois que o DONO do jogo aprovar na tela PEDIDOS.
// Dono: o primeiro aparelho que abrir o jogo com ?dono=1 (a chave fica guardada só nele).
// Os visuais aprovados valem para todo mundo: o jogo busca a lista ao abrir e de tempos em tempos.
const Personalizar = (() => {
  const web = location.protocol === 'http:' || location.protocol === 'https:';
  const pN = new URLSearchParams(location.search).get('nuvem') || '';
  // caminhos até a central (iguais aos de js/online.js): se um não responder, usa o outro
  const BASES = /^wss?:\/\//.test(pN) ? pN.split(',').map(u => u.replace(/^ws/, 'http')) : ['https://kabum-arena.pages.dev', 'https://kabum-arena.kabumjogo.workers.dev'];
  let viaApi = 0;
  function pedir(p, opt, resta = BASES.length - 1) {
    const c = typeof AbortController !== 'undefined' ? new AbortController() : null, t = c && setTimeout(() => c.abort(), 8000);
    return fetch(BASES[viaApi] + '/api/' + p, Object.assign({}, opt, c ? { signal: c.signal } : {})).then(r => { clearTimeout(t); return r.json(); }, e => {
      clearTimeout(t);
      if (resta <= 0) throw e;
      viaApi = (viaApi + 1) % BASES.length;
      return pedir(p, opt, resta - 1);
    });
  }

  // ---- o que dá para mudar ----
  const SKIN = ['#fbe3d3', '#f4cdb4', '#f0c6a6', '#e9b48f', '#d9a079', '#c99068', '#b97a52', '#9a6442', '#7a4a30', '#5a3424'];
  const HAIR = ['#151010', '#3a2418', '#6a4028', '#9a7440', '#e0b45a', '#f4e2a0', '#e8742a', '#a01828', '#c0c0c8', '#ff73c6', '#7a4ab8', '#3a7bff', '#2fbfa6', '#5fe07a'];
  const EYE = ['#3b2516', '#6a3c1c', '#5d8a4a', '#4fa35a', '#4a6a7a', '#7cc4f0', '#3a7bff', '#7a4ab8', '#8a8a96'];
  const CLOTH = ['#1b1b22', '#4a4a55', '#9a9aa8', '#f6f6f8', '#c8102e', '#ff5c6c', '#ff8a2b', '#ffd23a', '#d9c4a0', '#8a5a2b', '#5fe07a', '#23822e', '#2fbfa6', '#6d8fbf', '#3a7bff', '#1d3f99', '#7a4ab8', '#ff73c6'];
  const GLASSES = [null, '#1e1a1a', '#8a3a50', '#c8a040', '#c0c0c8', '#3a7bff', '#ff73c6'];
  const STYLES = { curlyShort: 'Cacheado curto', curlyFringe: 'Cacheado c/ franja', sidePart: 'Repartido', buzz: 'Raspadinho', curlyBig: 'Cacheado cheio', straightBob: 'Chanel', midBangs: 'Médio c/ franja', bangsLong: 'Longo c/ franja', longMiddle: 'Longo liso', longWavy: 'Longo ondulado', longSide: 'Longo de lado' };
  const BEARDS = { none: 'Sem barba', light: 'Rala', short: 'Aparada', full: 'Cheia', goatee: 'Cavanhaque' };
  const HUMAN_FIELDS = [
    ['skin', 'Pele', SKIN], ['hair', 'Cabelo', HAIR], ['hairStyle', 'Penteado', Object.keys(STYLES)], ['eye', 'Olhos', EYE],
    ['topC', 'Roupa', CLOTH], ['topC2', 'Detalhe', CLOTH], ['pants', 'Calça / saia', CLOTH], ['shoes', 'Sapatos', CLOTH],
    ['glasses', 'Óculos', GLASSES], ['beardStyle', 'Barba', Object.keys(BEARDS)],
  ];
  const ANIMAL_FIELDS = [['color', 'Cor', CLOTH.concat(HAIR)], ['dark', 'Sombra', CLOTH.concat(HAIR)], ['light', 'Detalhe', CLOTH.concat(SKIN)]];
  const fieldsOf = ch => ch.kind !== 'human' ? ANIMAL_FIELDS
    : HUMAN_FIELDS.filter(([k]) => !(k === 'hairStyle' && (ch.cat || ch.hairStyle === 'cap' || ORIG[ch.id].hairStyle === 'cap' || ORIG[ch.id].hairStyle === 'catEars')) && !(ch.cat && (k === 'beardStyle' || k === 'glasses')));
  const KEYS = ['skin', 'hair', 'hairStyle', 'eye', 'topC', 'topC2', 'pants', 'shoes', 'glasses', 'glassesShape', 'beardStyle', 'beard', 'color', 'dark', 'light'];
  const ORIG = {};
  for (const ch of CHARACTERS) { ORIG[ch.id] = {}; for (const k of KEYS) ORIG[ch.id][k] = ch[k] === undefined ? undefined : ch[k]; }

  // aplica um visual num objeto de personagem (o original ou uma cópia para a prévia)
  function vestir(ch, mud) {
    for (const k in mud) {
      if (!KEYS.includes(k)) continue;
      let v = mud[k];
      if (k === 'beardStyle') {
        if (v === 'none' || !v) { ch.beard = null; ch.beardStyle = undefined; continue; }
        if (!ch.beard) ch.beard = shade(ch.hair || '#3a2418', -10);
      }
      if (k === 'glasses' && v && !ch.glassesShape) ch.glassesShape = 'square';
      ch[k] = v;
    }
    if (ch.kind === 'human' && mud.topC) ch.dark = shade(ch.topC, -40);
    if (ch.kind === 'human' && mud.hair && ch.beard && !mud.beard && ORIG[ch.id] && !ORIG[ch.id].beard) ch.beard = shade(ch.hair, -10);
    return ch;
  }
  function restaura(ch) { const o = ORIG[ch.id]; for (const k of KEYS) { if (o[k] === undefined) delete ch[k]; else ch[k] = o[k]; } if (ch.kind === 'human') ch.dark = shade(ch.topC, -40); }
  let mods = {};
  function aplicar(m) {
    mods = m || {};
    for (const ch of CHARACTERS) { restaura(ch); if (mods[ch.id]) vestir(ch, mods[ch.id]); }
  }
  try { aplicar(JSON.parse(localStorage.getItem('kabum-mods') || '{}')); } catch (e) {}

  // ---- conversa com a central ----
  const post = (p, body) => pedir(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  function baixar() {
    if (!web) return Promise.resolve();
    return pedir('personagens', { cache: 'no-store' }).then(j => {
      if (!j || !j.mods) return;
      const s = JSON.stringify(j.mods);
      if (s !== JSON.stringify(mods)) { aplicar(j.mods); try { localStorage.setItem('kabum-mods', s); } catch (e) {} }
    }).catch(() => {});
  }
  let chave = ''; try { chave = localStorage.getItem('kabum-dono') || ''; } catch (e) {}
  const st = { pedidos: [], aviso: '', avisoT: -99, avisoCor: '#5fe07a' };
  const avisar = (txt, cor = '#5fe07a') => { st.aviso = txt; st.avisoT = typeof App !== 'undefined' ? App.t : 0; st.avisoCor = cor; };
  function lerPedidos() {
    if (!chave || !web) return Promise.resolve();
    return post('pedidos', { key: chave }).then(j => {
      if (!j.ok) { if (/dono/i.test(j.msg || '')) chave = ''; return; } // chave recusada pela central: para de perguntar
      const antes = st.pedidos.length; st.pedidos = j.lista || [];
      if (st.pedidos.length > antes && typeof App !== 'undefined' && App.scene !== 'game') { avisar('📩 Novo pedido de personagem! Veja em PEDIDOS', '#ffd23a'); try { Audio2.sfx.select(); } catch (e) {} }
    }).catch(() => {});
  }
  // registrar este aparelho como dono: abrir o jogo com ?dono=1
  if (web && new URLSearchParams(location.search).get('dono') === '1') {
    if (!chave) {
      const b = new Uint8Array(24); crypto.getRandomValues(b);
      const nova = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
      post('dono', { key: nova }).then(j => {
        if (j.ok) { chave = nova; try { localStorage.setItem('kabum-dono', nova); } catch (e) {} avisar('👑 Este aparelho agora é o DONO do jogo: os pedidos chegam aqui'); lerPedidos(); }
        else avisar('Este jogo já tem dono (outro aparelho).', '#ff8a8a');
      }).catch(() => avisar('Sem internet: não deu para registrar o dono.', '#ff8a8a'));
    }
  }
  if (web) {
    baixar(); setInterval(() => { if (typeof App === 'undefined' || App.scene !== 'game') baixar(); }, 5 * 60 * 1000);
    if (chave) { lerPedidos(); setInterval(() => { if (typeof App === 'undefined' || App.scene !== 'game') lerPedidos(); }, 25 * 1000); }
  }

  // ===================== telas (só no jogo, não no controle) =====================
  if (typeof App === 'undefined') return { aplicar, baixar, vestir };
  const touch = () => typeof Toque !== 'undefined' && Toque.active;
  const ed = { ci: 0, row: 0, mud: {}, env: false };
  const chAt = i => CHARACTERS[(i + CHARACTERS.length) % CHARACTERS.length];
  function abrirEditor(ci) {
    ed.ci = ci == null ? 0 : ci; ed.row = 0; ed.mud = {}; ed.env = false; goto('editar');
  }
  // linhas: 0 = personagem, depois os campos, e por fim as ações
  const rowsOf = ch => {
    const f = fieldsOf(ch);
    return [{ t: 'ch' }].concat(f.map(x => ({ t: 'f', f: x })), [{ t: 'a', a: 'enviar' }, { t: 'a', a: 'original' }, { t: 'a', a: 'sair' }]);
  };
  const valOf = (ch, k) => k in ed.mud ? ed.mud[k] : k === 'beardStyle' ? (ch.beard ? (ch.beardStyle || 'full') : 'none') : ch[k] === undefined ? null : ch[k];
  function mudar(ch, f, d) {
    const [k, , opts] = f, cur = valOf(ch, k);
    let i = opts.indexOf(cur); if (i < 0) i = d > 0 ? -1 : 0;
    const v = opts[(i + d + opts.length) % opts.length];
    ed.mud[k] = v;
    // sem mudança em relação ao atual: tira da lista
    const atual = k === 'beardStyle' ? (ch.beard ? (ch.beardStyle || 'full') : 'none') : ch[k] === undefined ? null : ch[k];
    if (v === atual) delete ed.mud[k];
    Audio2.sfx.move();
  }
  function enviar(ch, restaurar) {
    if (ed.env) return;
    const mud = restaurar ? { restaurar: true } : ed.mud;
    if (!restaurar && !Object.keys(mud).length) { avisar('Mude alguma coisa antes de enviar 🙂', '#ffd23a'); return; }
    if (!web) { avisar('Precisa de internet para enviar o pedido.', '#ff8a8a'); return; }
    ed.env = true; Audio2.sfx.select();
    const quem = TV ? 'TV' : touch() ? 'Celular' : 'Computador';
    post('pedido', { ch: ch.id, mud, quem, key: chave || undefined }).then(j => {
      ed.env = false;
      if (j.ok && j.aplicado) { avisar('✔ Salvo! Já vale para todo mundo.'); ed.mud = {}; baixar(); }
      else if (j.ok) { avisar('✔ Pedido enviado! Agora é só esperar o dono do jogo aprovar.'); ed.mud = {}; }
      else avisar(j.msg || 'Não deu para enviar.', '#ff8a8a');
    }).catch(() => { ed.env = false; avisar('Sem conexão com a central. Tente de novo.', '#ff8a8a'); });
  }
  function editUpdate() {
    const ch = chAt(ed.ci), rows = rowsOf(ch);
    if (ed.row >= rows.length) ed.row = rows.length - 1;
    for (const d of Input.list()) {
      const n = Input.nav(d.id);
      if (n.up) { ed.row = (ed.row + rows.length - 1) % rows.length; Audio2.sfx.move(); }
      if (n.down) { ed.row = (ed.row + 1) % rows.length; Audio2.sfx.move(); }
      const r = rows[ed.row], dx = n.left ? -1 : n.right ? 1 : 0;
      if (dx && r.t === 'ch') { ed.ci += dx; ed.mud = {}; Audio2.sfx.move(); }
      if (dx && r.t === 'f') mudar(ch, r.f, dx);
      if (Input.pressed(d.id, 'confirm')) {
        if (r.t === 'f') mudar(ch, r.f, 1);
        else if (r.t === 'ch') { ed.ci++; ed.mud = {}; Audio2.sfx.move(); }
        else if (r.a === 'enviar') enviar(ch);
        else if (r.a === 'original') {
          if (!mods[ch.id]) { ed.mud = {}; avisar('Este personagem já está no visual original.', '#ffd23a'); }
          else enviar(ch, true);
        } else { Audio2.sfx.back(); goto('title'); return; }
      }
      if (Input.pressed(d.id, 'back')) { Audio2.sfx.back(); goto('title'); return; }
    }
  }
  function sw(ctx, x, y, r, v) { // amostra de cor
    ctx.fillStyle = '#120a24'; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fill();
    if (v) { ctx.fillStyle = v; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.strokeStyle = '#ff6a6a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + r * 0.6); ctx.lineTo(x + r * 0.6, y - r * 0.6); ctx.stroke(); }
  }
  function textoVal(k, v) {
    if (k === 'hairStyle') return STYLES[v] || v;
    if (k === 'beardStyle') return BEARDS[v] || v;
    if (k === 'glasses' && !v) return 'Sem óculos';
    return null;
  }
  // pedestal com o personagem grande girando
  function vitrine(ctx, ch, x, y, sz, t, cor) {
    const pg = ctx.createRadialGradient(x, y + sz * 0.33, 0, x, y + sz * 0.33, sz * 0.6);
    pg.addColorStop(0, (cor || '#ffd23a') + '88'); pg.addColorStop(1, (cor || '#ffd23a') + '00');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(x, y + sz * 0.33, sz * 0.6, sz * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    const dirs = ['down', 'down', 'right', 'down', 'down', 'left'], dir = dirs[Math.floor(t / 1.3) % dirs.length];
    drawCharacter(ctx, ch, x, y, sz, { t, dir, moving: false });
  }
  function editDraw(ctx, W, H) {
    const s = Math.min(W, H), t = App.t, ch = chAt(ed.ci), rows = rowsOf(ch);
    UI.bg(ctx, W, H, t);
    const por = W < H * 0.9;
    UI.title(ctx, 'PERSONALIZAR', W / 2, s * 0.09, s * 0.07, '#ffd23a');
    const prev = vestir(Object.assign({}, ch), ed.mud);
    // vitrine
    const vx = por ? W / 2 : W * 0.27, vy = por ? H * 0.2 : H * 0.5, vs = por ? Math.min(s * 0.36, H * 0.15) : s * 0.46;
    UI.glass(ctx, vx - vs * 0.62, vy - vs * 0.7, vs * 1.24, vs * 1.32, s * 0.03, ch.color);
    vitrine(ctx, prev, vx, vy, vs, t, ch.color);
    UI.fit(ctx, ch.name.toUpperCase(), vx, vy + vs * 0.55, vs * 1.1, s * 0.045, ch.nameColor || ch.color, '900', 'center', '#120a24');
    if (mods[ch.id]) UI.fit(ctx, '✨ visual personalizado', vx, vy - vs * 0.56, vs * 1.1, s * 0.022, '#ffe9a0', 'bold', 'center', '#120a24');
    // lista
    const lx = por ? W * 0.04 : W * 0.5, lw = por ? W * 0.92 : W * 0.45, ly0 = por ? H * 0.32 : H * 0.17;
    const avail = (por ? H * 0.94 : H * 0.86) - ly0, rh = Math.min(s * (por ? 0.13 : 0.062), avail / rows.length);
    rows.forEach((r, i) => {
      const y = ly0 + i * rh, on = ed.row === i, h = rh * 0.86;
      if (r.t === 'a') {
        const lab = r.a === 'enviar' ? (ed.env ? 'ENVIANDO…' : chave ? 'SALVAR (você é o dono)' : 'ENVIAR PEDIDO') : r.a === 'original' ? 'VOLTAR AO ORIGINAL' : 'SAIR';
        UI.button(ctx, lx + lw * 0.1, y, lw * 0.8, h, lab, on, t, r.a === 'enviar' ? { c1: '#9cff8a', c2: '#28b04a', glow: '#5fe07a' } : {});
        Toque.zone(lx, y, lw, rh, () => { ed.row = i; Toque.press('confirm'); });
        return;
      }
      ctx.fillStyle = on ? 'rgba(255,210,58,0.2)' : 'rgba(10,12,34,0.55)'; roundRect(ctx, lx, y, lw, h, h * 0.3); ctx.fill();
      if (on) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2; roundRect(ctx, lx, y, lw, h, h * 0.3); ctx.stroke(); }
      const label = r.t === 'ch' ? 'Personagem' : r.f[1], fs = h * 0.42;
      UI.fit(ctx, label, lx + h * 0.4, y + h * 0.64, lw * 0.36, fs, on ? '#ffe9a0' : '#cfd3ff', 'bold', 'left');
      const cx = lx + lw * 0.68;
      // setas
      ctx.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,0.35)';
      for (const sgn of [-1, 1]) { const ax = cx + sgn * lw * 0.25; ctx.beginPath(); ctx.moveTo(ax + sgn * h * 0.16, y + h / 2); ctx.lineTo(ax - sgn * h * 0.1, y + h * 0.3); ctx.lineTo(ax - sgn * h * 0.1, y + h * 0.7); ctx.closePath(); ctx.fill(); }
      if (r.t === 'ch') UI.fit(ctx, ch.name, cx, y + h * 0.66, lw * 0.4, fs * 1.1, '#fff', '900', 'center');
      else {
        const k = r.f[0], v = valOf(ch, k), tx = textoVal(k, v);
        if (tx) UI.fit(ctx, tx, cx, y + h * 0.66, lw * 0.4, fs, k in ed.mud ? '#9cff8a' : '#fff', 'bold', 'center');
        else { sw(ctx, cx, y + h / 2, h * 0.3, v); if (k in ed.mud) UI.fit(ctx, '•', cx + h * 0.55, y + h * 0.66, h, fs, '#9cff8a', '900', 'center'); }
      }
      // toque: metade esquerda volta, metade direita avança
      Toque.zone(lx, y, lw * 0.68, rh, () => { ed.row = i; if (r.t === 'ch') { ed.ci--; ed.mud = {}; } else mudar(ch, r.f, -1); });
      Toque.zone(lx + lw * 0.68, y, lw * 0.32, rh, () => { ed.row = i; if (r.t === 'ch') { ed.ci++; ed.mud = {}; } else mudar(ch, r.f, 1); });
    });
    const n = Object.keys(ed.mud).length;
    UI.fit(ctx, n ? `${n} mudança${n > 1 ? 's' : ''} • ${chave ? 'você é o dono: salva na hora' : 'o dono do jogo precisa aprovar'}` : 'Escolha as cores e o estilo, depois envie o pedido', W / 2, H * 0.975, W * 0.9, s * 0.022, '#cfd3ff', 'bold', 'center', '#120a24');
    if (!touch()) UI.hints(ctx, [['DPAD', 'escolher / mudar'], ['A', 'confirmar'], ['B', 'sair']], W / 2, H * 0.915, s * 0.02, W * 0.6);
  }

  // ---- tela do dono: pedidos para aprovar ----
  const pd = { i: 0, row: 0, busy: false };
  function decidir(ok) {
    const q = st.pedidos[pd.i]; if (!q || pd.busy) return;
    pd.busy = true; Audio2.sfx.select();
    post('decidir', { key: chave, id: q.id, ok }).then(j => {
      pd.busy = false;
      if (j.ok) { st.pedidos.splice(pd.i, 1); if (pd.i >= st.pedidos.length) pd.i = Math.max(0, st.pedidos.length - 1); avisar(ok ? '✔ Aprovado! O visual novo já vale.' : 'Pedido recusado.', ok ? '#5fe07a' : '#ffb0b0'); if (ok) baixar(); }
      else avisar(j.msg || 'Não deu.', '#ff8a8a');
    }).catch(() => { pd.busy = false; avisar('Sem conexão com a central.', '#ff8a8a'); });
  }
  function pedUpdate() {
    for (const d of Input.list()) {
      const n = Input.nav(d.id), N = st.pedidos.length;
      if (n.left && N) { pd.i = (pd.i + N - 1) % N; Audio2.sfx.move(); }
      if (n.right && N) { pd.i = (pd.i + 1) % N; Audio2.sfx.move(); }
      if (n.up) { pd.row = (pd.row + 2) % 3; Audio2.sfx.move(); }
      if (n.down) { pd.row = (pd.row + 1) % 3; Audio2.sfx.move(); }
      if (Input.pressed(d.id, 'confirm')) { if (pd.row === 2 || !N) { Audio2.sfx.back(); goto('title'); return; } decidir(pd.row === 0); }
      if (Input.pressed(d.id, 'back')) { Audio2.sfx.back(); goto('title'); return; }
    }
  }
  function pedDraw(ctx, W, H) {
    const s = Math.min(W, H), t = App.t, N = st.pedidos.length;
    UI.bg(ctx, W, H, t);
    UI.title(ctx, 'PEDIDOS DE PERSONAGEM', W / 2, s * 0.09, s * 0.06, '#ffd23a');
    const btn = (lab, i, y, opts) => { const bw = Math.min(W * 0.6, s * 0.5), bh = s * 0.07; UI.button(ctx, W / 2 - bw / 2, y, bw, bh, lab, pd.row === i, t, opts); Toque.zone(W / 2 - bw / 2, y, bw, bh, () => { pd.row = i; Toque.press('confirm'); }); };
    if (!N) {
      UI.fit(ctx, 'Nenhum pedido esperando 🎉', W / 2, H * 0.45, W * 0.9, s * 0.045, '#fff', 'bold', 'center', '#120a24');
      pd.row = 2; btn('VOLTAR', 2, H * 0.6); return;
    }
    const q = st.pedidos[Math.min(pd.i, N - 1)], ch = CHARACTERS.find(c => c.id === q.ch);
    UI.fit(ctx, `Pedido ${pd.i + 1} de ${N} • enviado de: ${q.quem || '?'} • ${new Date(q.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`, W / 2, s * 0.155, W * 0.9, s * 0.026, '#cfd3ff', 'bold', 'center');
    if (!ch) { UI.fit(ctx, 'Personagem desconhecido: ' + q.ch, W / 2, H * 0.4, W * 0.9, s * 0.03, '#ff8a8a'); }
    else {
      const depois = q.mud.restaurar ? (() => { const c = Object.assign({}, ch); restaura(c); return c; })() : vestir(Object.assign({}, ch), q.mud);
      const vs = s * 0.3, y = H * 0.42;
      for (const [x, c, lab] of [[W / 2 - vs * 0.85, ch, 'AGORA'], [W / 2 + vs * 0.85, depois, q.mud.restaurar ? 'ORIGINAL' : 'PEDIDO']]) {
        UI.glass(ctx, x - vs * 0.6, y - vs * 0.68, vs * 1.2, vs * 1.3, s * 0.03, lab === 'AGORA' ? null : '#ffd23a');
        vitrine(ctx, c, x, y, vs, t, ch.color);
        UI.fit(ctx, lab, x, y - vs * 0.52, vs, s * 0.03, lab === 'AGORA' ? '#cfd3ff' : '#ffd23a', '900', 'center', '#120a24');
      }
      ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.moveTo(W / 2 + s * 0.03, y); ctx.lineTo(W / 2 - s * 0.02, y - s * 0.035); ctx.lineTo(W / 2 - s * 0.02, y + s * 0.035); ctx.closePath(); ctx.fill();
      UI.fit(ctx, ch.name, W / 2, y + vs * 0.72, W * 0.8, s * 0.04, ch.color, '900', 'center', '#120a24');
    }
    const by = H * 0.74;
    btn('✔ APROVAR', 0, by, { c1: '#9cff8a', c2: '#28b04a', glow: '#5fe07a' });
    btn('✖ RECUSAR', 1, by + s * 0.085, { c1: '#ffb0a0', c2: '#e0403a', glow: '#ff6a5a' });
    btn('VOLTAR', 2, by + s * 0.17);
    if (N > 1) {
      for (const sg of [-1, 1]) { const ax = W / 2 + sg * W * 0.45; ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.moveTo(ax + sg * s * 0.03, H * 0.42); ctx.lineTo(ax - sg * s * 0.02, H * 0.38); ctx.lineTo(ax - sg * s * 0.02, H * 0.46); ctx.closePath(); ctx.fill(); Toque.zone(ax - s * 0.06, H * 0.34, s * 0.12, s * 0.16, () => { pd.i = (pd.i + sg + N) % N; }); }
    }
  }
  // aviso no alto da tela (todas as telas, menos a partida)
  function overlay(ctx, W, H) {
    if (App.scene === 'game' || !st.aviso) return;
    const e = App.t - st.avisoT; if (e > 4.5) return;
    const s = Math.min(W, H), a = Math.min(1, e * 5, (4.5 - e) * 2), y = s * 0.05 + (1 - Math.min(1, e * 5)) * -s * 0.05;
    ctx.save(); ctx.globalAlpha = a; ctx.font = `bold ${Math.round(s * 0.028)}px Segoe UI`;
    const w = Math.min(W * 0.92, ctx.measureText(st.aviso).width + s * 0.06);
    ctx.fillStyle = 'rgba(10,8,30,0.92)'; roundRect(ctx, W / 2 - w / 2, y - s * 0.03, w, s * 0.06, s * 0.03); ctx.fill();
    ctx.strokeStyle = st.avisoCor; ctx.lineWidth = 2.5; roundRect(ctx, W / 2 - w / 2, y - s * 0.03, w, s * 0.06, s * 0.03); ctx.stroke();
    UI.fit(ctx, st.aviso, W / 2, y + s * 0.01, w - s * 0.04, s * 0.028, '#fff', 'bold', 'center');
    ctx.restore();
  }
  return {
    aplicar, baixar, vestir, abrirEditor, editUpdate, editDraw, pedUpdate, pedDraw, overlay,
    get dono() { return !!chave; }, get pendentes() { return st.pedidos.length; },
    abrirPedidos() { pd.i = 0; pd.row = 0; lerPedidos(); goto('pedidos'); },
  };
})();
