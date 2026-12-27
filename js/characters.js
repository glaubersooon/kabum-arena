// ===== Personagens bichinhos (desenhados por código) =====
const CHARACTERS = [
  { id:'faisca', name:'Faísca', kind:'fox',     color:'#ff8a2b', dark:'#c4521a', light:'#ffe2c4', desc:'Raposa veloz',       perk:{ speed:1 },  perkText:'+1 Velocidade' },
  { id:'pingo',  name:'Pingo',  kind:'penguin', color:'#3a7bff', dark:'#1d3f99', light:'#ffffff', desc:'Pinguim chutador',   perk:{ kick:true }, perkText:'Começa com Chute' },
  { id:'brasa',  name:'Brasa',  kind:'dragon',  color:'#ff3b4f', dark:'#a3162a', light:'#ffd56b', desc:'Dragão de fogo',     perk:{ fire:1 },   perkText:'+1 Fogo' },
  { id:'lima',   name:'Lima',   kind:'frog',    color:'#4fd35b', dark:'#23822e', light:'#e6ffb8', desc:'Sapo saltitante',    perk:{ bombs:1 },  perkText:'+1 Bomba' },
  { id:'nuvem',  name:'Nuvem',  kind:'sheep',   color:'#f2f0ff', dark:'#8f8bb0', light:'#3b3550', desc:'Ovelha fofinha',     perk:{ shield:1 }, perkText:'Começa com Escudo' },
  { id:'jabu',   name:'Jabu',   kind:'turtle',  color:'#2fbfa6', dark:'#8a5a2b', light:'#bff5e9', desc:'Jabuti resistente',  perk:{ fire:1, speed:-1, bombs:1 }, perkText:'+1 Bomba +1 Fogo, lento' },
  { id:'pipoca', name:'Pipoca', kind:'cat',     color:'#ff73c6', dark:'#b43d86', light:'#ffe0f3', desc:'Gata travessa',      perk:{ kick:true, speed:-1, fire:1 }, perkText:'Chute +1 Fogo, lenta' },
  { id:'tuim',   name:'Tuim',   kind:'bird',    color:'#ffd23a', dark:'#c48d0a', light:'#ff8a2b', desc:'Passarinho esperto', perk:{ bombs:1 },  perkText:'+1 Bomba' },
  { id:'beethoven', name:'Beethoven', kind:'dog', color:'#2a262e', nameColor:'#e8a050', dark:'#16131a', light:'#d9893a', desc:'Doguinho cansado', perk:{ shield:1, bombs:1, speed:-1 }, perkText:'Escudo +1 Bomba, lento' },
  { id:'silver', name:'Silver', kind:'cat', siam:true, color:'#e6d6bf', nameColor:'#dfe6f2', dark:'#4a3b38', light:'#fffaf2', angry:true, desc:'Gato raivoso', perk:{ bpass:true }, perkText:'Começa com Fantasma' },
  { id:'mulambo', name:'Mulambo', kind:'cat', noir:true, tipsy:true, color:'#2b2832', nameColor:'#ffd83a', dark:'#17151c', light:'#3b3744', collar:'#f7c61e', desc:'Gata cachaceira trans', perk:{ speed:1, shield:1 }, perkText:'+1 Velocidade e Escudo' },
];

const PLAYER_COLORS = ['#4da3ff', '#ff5c6c', '#5fe07a', '#ffd23a', '#b77bff'];
// modo Times: tons de vermelho (J1, J3, J5) e de azul (J2, J4)
const TEAM_COLORS = [['#ff4a5a', '#ff8a6a', '#ff5ab0'], ['#3a8bff', '#4ad0ff']];
const TEAM_NAMES = ['VERMELHO', 'AZUL'];

function shade(hex, amt) {
  if (!hex || hex[0] !== '#' || hex.length !== 7) return hex;
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return `rgb(${r},${g},${b})`;
}

// modo leve (Smart TV / KABUM_LITE): pula só os detalhes de acabamento mais finos
function artLite() { return (typeof TV !== 'undefined' && TV) || !!window.KABUM_LITE; }
// "corpo de borracha": respira parado e estica/achata no passo (pivô nos pés, ~s*0.3 abaixo do centro)
// devolve [escalaX, escalaY, inclinação]
function artSquash(t, moving, side) {
  if (moving) {
    const k = Math.abs(Math.sin(t * 14));        // 0 = pé no chão, 1 = no alto do pulinho
    const st = (k - 0.4) * 0.075;                // achata ao pisar, estica no ar
    return [1 - st * 0.8, 1 + st, side * 0.07];  // de lado: inclina para a frente
  }
  const br = Math.sin(t * 3) * 0.014;      // respiração
  return [1 - br * 0.6, 1 + br, 0];
}

// ---- Proporções de cada bicho (base redondinha da versão inicial, com pequenas variações) ----
// body: [largura, altura] do corpo; head: tamanho da cabeça; eye: [distância, altura] dos olhos
const ANIMAL_SHAPE = {
  fox:     { body: [1.0, 0.92],  head: 1.0,  eye: [0.38, -0.06] },
  penguin: { body: [0.98, 0.95], head: 1.0,  eye: [0.36, -0.06] },
  dragon:  { body: [1.0, 0.92],  head: 1.0,  eye: [0.38, -0.12] },
  frog:    { body: [1.05, 0.88], head: 1.0,  eye: [0.52, -0.62] },
  sheep:   { body: [1.0, 0.92],  head: 1.0,  eye: [0.36, -0.06] },
  turtle:  { body: [1.05, 0.92], head: 1.0,  eye: [0.38, -0.06] },
  cat:     { body: [1.0, 0.92],  head: 1.0,  eye: [0.4, -0.04] },
  bird:    { body: [1.0, 0.92],  head: 1.0,  eye: [0.38, -0.06] },
  dog:     { body: [1.0, 0.92],  head: 1.0,  eye: [0.38, -0.04] },
};

function bodyPath(ctx, kind, R, cy) {
  const sh = ANIMAL_SHAPE[kind];
  ctx.ellipse(0, cy, R * sh.body[0], R * sh.body[1], 0, 0, Math.PI * 2);
  ctx.closePath();
}

function headPath(ctx, kind, HR, hy) {
  if (kind === 'frog') ctx.ellipse(0, hy, HR * 1.15, HR * 0.88, 0, 0, Math.PI * 2);      // um pouco mais larga
  else if (kind === 'cat') ctx.ellipse(0, hy, HR * 1.1, HR * 0.93, 0, 0, Math.PI * 2);
  else ctx.ellipse(0, hy, HR * 1.05, HR * 0.95, 0, 0, Math.PI * 2);
  ctx.closePath();
}

// polígono com cantos arredondados (k = quanto de cada lado vira curva; 0.5 = todo curvo)
function rpoly(ctx, pts, k) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const x1 = p[0] + (a[0] - p[0]) * k, y1 = p[1] + (a[1] - p[1]) * k, x2 = p[0] + (b[0] - p[0]) * k, y2 = p[1] + (b[1] - p[1]) * k;
    if (i) ctx.lineTo(x1, y1); else ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(p[0], p[1], x2, y2);
  }
  ctx.closePath();
}
// patinha: sola reta de cantos redondos, peito do pé em cúpula puxado para o calcanhar (ponta para onde anda)
function pawPath(ctx, cx, cy, w, hh, side) {
  const b = cy + hh * 0.5, tp = cy - hh * 0.5, L = cx - w / 2, R = cx + w / 2, r = hh * 0.36, hx = cx - side * w * 0.14;
  ctx.moveTo(L, b - r); ctx.quadraticCurveTo(L, b, L + r, b); ctx.lineTo(R - r, b); ctx.quadraticCurveTo(R, b, R, b - r);
  ctx.bezierCurveTo(R, b - hh * (side > 0 ? 0.55 : 0.95), hx + w * 0.36, tp, hx, tp);
  ctx.bezierCurveTo(hx - w * 0.36, tp, L, b - hh * (side < 0 ? 0.55 : 0.95), L, b - r); ctx.closePath();
}

// Desenha um personagem. (x,y) = centro do chão sob o personagem; s = tamanho do bloco
function drawCharacter(ctx, ch, x, y, s, o = {}) {
  if (ch.kind === 'human') return drawHuman(ctx, ch, x, y, s, o);
  const dir = o.dir || 'down', t = o.t || 0, moving = o.moving;
  const bob = moving ? Math.abs(Math.sin(t * 14)) * s * 0.07 : Math.sin(t * 3) * s * 0.02;
  const lite = artLite(), TF = (o.premium == null ? true : o.premium) && !lite; // TF: traço fino (fora do modo leve da TV)
  const ol = TF ? 'rgba(34,18,34,0.9)' : 'rgba(30,16,30,0.85)', olIn = TF ? 'rgba(42,18,34,0.8)' : ol;
  const lw = TF ? Math.max(0.5, s * 0.0095) : Math.max(1, s * 0.022), lwo = TF ? Math.max(0.7, s * 0.0135) : Math.max(1.5, lw * 1.35);
  ctx.save();
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const lk = 1 - Math.min(0.5, (o.lift || 0) / s); // lift: pulando (a sombra fica no chão e encolhe)
  // sombra no chão em duas camadas (borda suave + miolo), encolhe no alto do pulinho
  const bk = 1 - (bob / s) * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.32, s * 0.32 * lk * bk, s * 0.105 * lk * bk, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.32, s * 0.22 * lk * bk, s * 0.065 * lk * bk, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(x, y - bob - (o.lift || 0));
  if (o.squash) ctx.scale(1 + o.squash, 1 - o.squash);
  const side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const back = dir === 'up';
  if (!o.dead) { // respira parado; estica e achata andando (pivô nos pés)
    const [qx, qy, lean] = artSquash(t, moving, side);
    ctx.translate(0, s * 0.3); ctx.rotate(lean + (ch.tipsy ? Math.sin(t * 2.1) * 0.07 : 0) /* a gata cachaceira cambaleia */); ctx.scale(qx, qy); ctx.translate(0, -s * 0.3);
  }
  // sombra leve de um tom só (luz do alto à esquerda): pinta o que sobra fora da cópia deslocada do desenho
  const cel = (path, kx, ky, c) => {
    ctx.save(); ctx.beginPath(); path(); ctx.clip();
    ctx.beginPath(); ctx.save(); ctx.translate(-kx, -ky); path(); ctx.restore(); ctx.rect(-s * 2, -s * 2, s * 4, s * 4);
    ctx.fillStyle = c || 'rgba(60,20,80,0.16)'; ctx.fill('evenodd'); ctx.restore();
  };
  const F = (fill, path) => { ctx.fillStyle = fill; ctx.beginPath(); path(); ctx.fill(); ctx.strokeStyle = olIn; ctx.lineWidth = lw; ctx.stroke(); };
  const FO = (fill, path) => { ctx.fillStyle = fill; ctx.beginPath(); path(); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = lwo; ctx.stroke(); }; // contorno externo um pouco mais firme
  F.tf = TF; FO.tf = TF;
  const K = ch.kind, sh = ANIMAL_SHAPE[K];
  const R = s * 0.27, cy = s * 0.02;
  const C = ch.color, D = ch.dark, L = ch.light;
  const step = moving ? Math.sin(t * 14) : 0;
  const bw = R * sh.body[0], bh = R * sh.body[1];

  // ---- rabos e asas (atrás do corpo) ----
  const wag = Math.sin(t * 6) * 0.25;
  if (K === 'fox') { // rabo enorme e fofo com ponta branca
    ctx.save(); ctx.translate(bw * 0.7, cy + bh * 0.45); ctx.rotate(-0.7 + wag);
    F(C, () => { ctx.moveTo(0, 0); ctx.bezierCurveTo(R * 0.3, -R * 0.5, R * 0.9, -R * 0.75, R * 1.25, -R * 0.45); ctx.bezierCurveTo(R * 1.0, -R * 0.1, R * 0.5, R * 0.25, 0, 0); });
    F('#fff', () => { ctx.moveTo(R * 0.95, -R * 0.62); ctx.quadraticCurveTo(R * 1.2, -R * 0.62, R * 1.25, -R * 0.45); ctx.quadraticCurveTo(R * 1.1, -R * 0.3, R * 0.9, -R * 0.3); ctx.closePath(); });
    ctx.restore();
  } else if (K === 'cat') { // rabo fino e comprido em S
    ctx.save(); ctx.translate(bw * 0.6, cy + bh * 0.6);
    ctx.strokeStyle = ol; ctx.lineWidth = R * 0.2 + lw * 2;
    const tail = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(R * 0.7, R * 0.1, R * 0.4, -R * 0.8, R * (0.9 + wag * 0.4), -R * 1.05); ctx.stroke(); };
    tail(); ctx.strokeStyle = C;
    if (ch.siam) { const tg = ctx.createLinearGradient(0, 0, R * 0.9, -R * 1.05); tg.addColorStop(0, C); tg.addColorStop(0.55, D); ctx.strokeStyle = tg; } // rabo escurecendo até a ponta
    ctx.lineWidth = R * 0.2; tail();
    if (ch.angry) { // rabo eriçado de raiva
      ctx.strokeStyle = D; ctx.lineWidth = R * 0.07;
      for (let i = 0; i < 6; i++) { const k = i / 5, tx = R * (0.5 + (0.4 + wag * 0.4) * k), ty = -R * (0.35 + 0.7 * k); for (const e of [-1, 1]) { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + e * R * 0.21, ty - R * 0.07); ctx.stroke(); } }
    }
    ctx.fillStyle = D; ctx.beginPath(); ctx.arc(R * (0.9 + wag * 0.4), -R * 1.05, R * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (K === 'dragon') { // rabo com ponta de seta
    ctx.save(); ctx.translate(bw * 0.7, cy + bh * 0.55); ctx.rotate(-0.3 + wag * 0.5);
    F(C, () => { ctx.moveTo(0, -R * 0.15); ctx.quadraticCurveTo(R * 0.6, -R * 0.1, R * 0.85, -R * 0.45); ctx.lineTo(R * 0.95, -R * 0.35); ctx.quadraticCurveTo(R * 0.6, R * 0.15, 0, R * 0.15); ctx.closePath(); });
    if (TF) F(L, () => rpoly(ctx, [[R * 0.8, -R * 0.4], [R * 0.95, -R * 0.78], [R * 1.18, -R * 0.34], [R * 0.95, -R * 0.28]], 0.22));
    else F(L, () => { ctx.moveTo(R * 0.8, -R * 0.4); ctx.lineTo(R * 0.95, -R * 0.75); ctx.lineTo(R * 1.15, -R * 0.35); ctx.lineTo(R * 0.95, -R * 0.28); ctx.closePath(); });
    ctx.restore();
  } else if (K === 'bird') { // leque de penas no rabinho
    for (const k of [-1, 0, 1]) { ctx.save(); ctx.translate(0, cy + bh * 0.5); ctx.rotate(Math.PI + k * 0.45 + (side ? side * 0.6 : 0)); F(D, () => ctx.ellipse(0, -R * 0.55, R * 0.13, R * 0.38, 0, 0, Math.PI * 2)); ctx.restore(); }
  } else if (K === 'dog') { // rabinho fino, meio caído (cansado), balançando devagar
    ctx.save(); ctx.translate(bw * 0.65, cy + bh * 0.55);
    const tw2 = Math.sin(t * 3) * 0.15;
    ctx.strokeStyle = ol; ctx.lineWidth = R * 0.16 + lw * 2;
    const tail = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(R * 0.55, -R * 0.05, R * (0.75 + tw2), R * (0.2 - tw2)); ctx.stroke(); };
    tail(); ctx.strokeStyle = C; ctx.lineWidth = R * 0.16; tail();
    ctx.restore();
  } else if (K === 'sheep') {
    F("#fff", () => ctx.arc(bw * 0.85, cy + bh * 0.3, R * 0.2, 0, Math.PI * 2));
  }
  if (K === 'dragon' || K === 'bird') {
    const fl = Math.sin(t * (K === 'bird' ? 18 : 10)) * 0.3;
    for (const sx of [-1, 1]) {
      ctx.save(); ctx.scale(sx, 1); ctx.translate(bw * 0.7, cy - bh * 0.25); ctx.rotate(-0.45 + fl);
      if (K === 'dragon') { // asa de morcego com nervuras
        F(L, () => { ctx.moveTo(0, 0); if (TF) { ctx.quadraticCurveTo(R * 0.18, -R * 0.52, R * 0.55, -R * 0.75); ctx.quadraticCurveTo(R * 0.86, -R * 0.78, R * 1.05, -R * 0.55); } else { ctx.lineTo(R * 0.55, -R * 0.75); ctx.lineTo(R * 1.05, -R * 0.55); } ctx.quadraticCurveTo(R * 0.85, -R * 0.35, R * 0.95, -R * 0.1); ctx.quadraticCurveTo(R * 0.7, -R * 0.05, R * 0.7, R * 0.15); ctx.quadraticCurveTo(R * 0.4, R * 0.05, 0, R * 0.2); ctx.closePath(); });
        ctx.strokeStyle = shade(L, -60); ctx.lineWidth = lw * (TF ? 0.9 : 0.6); ctx.beginPath(); ctx.moveTo(R * 0.55, -R * 0.75); ctx.quadraticCurveTo(R * 0.3, -R * 0.3, R * 0.15, R * 0.05); ctx.moveTo(R * 0.55, -R * 0.75); ctx.quadraticCurveTo(R * 0.75, -R * 0.45, R * 0.85, -R * 0.15); ctx.stroke();
      } else F(D, () => { ctx.moveTo(0, -R * 0.1); ctx.quadraticCurveTo(R * 0.5, -R * 0.45, R * 0.85, -R * 0.1); ctx.quadraticCurveTo(R * 0.6, -R * 0.05, R * 0.75, R * 0.1); ctx.quadraticCurveTo(R * 0.4, R * 0.2, 0, R * 0.15); ctx.closePath(); });
      ctx.restore();
    }
  }

  // ---- pés ----
  const fy = cy + bh * (K === 'frog' ? 0.8 : 0.9) + R * 0.08;
  for (const sx of [-1, 1]) {
    const fx = sx * bw * (K === 'frog' ? 0.7 : 0.5) + side * R * 0.15, fyy = fy + sx * step * s * 0.02;
    const toes = (cx, w, b, hh) => { // risquinhos dos dedos na frente da patinha
      ctx.strokeStyle = olIn; ctx.lineWidth = lw; ctx.beginPath();
      for (const k of side ? [0.1, 0.28] : [-0.14, 0.14]) { const tx = cx + (side || 1) * w * k; ctx.moveTo(tx, b - hh * 0.04); ctx.lineTo(tx, b - hh * 0.38); }
      ctx.stroke();
    };
    if (TF && K === 'frog') { // pés de pato com três dedos redondinhos
      F(D, () => rpoly(ctx, [[fx - sx * R * 0.12, fyy - R * 0.17], [fx + sx * R * 0.5, fyy - R * 0.07], [fx + sx * R * 0.4, fyy + R * 0.1], [fx + sx * R * 0.27, fyy + R * 0.04], [fx + sx * R * 0.17, fyy + R * 0.18], [fx + sx * R * 0.05, fyy + R * 0.06], [fx - sx * R * 0.14, fyy + R * 0.14]], 0.42));
    } else if (TF && K === 'penguin') { // pés de pinguim: palmas laranja com dedinhos
      const w = R * 0.66, hh = R * 0.26; F('#ffb02e', () => pawPath(ctx, fx, fyy, w, hh, side)); toes(fx, w, fyy + hh * 0.5, hh);
    } else if (TF && K === 'sheep') { // casco: mais largo embaixo, sola escura e fenda no meio
      const cx = fx * 0.8, w = R * 0.34, top = fyy - R * 0.17, bot = fyy + R * 0.17;
      const hoof = () => rpoly(ctx, [[cx - w * 0.36, top], [cx + w * 0.36, top], [cx + w * 0.52, bot], [cx - w * 0.52, bot]], 0.3);
      ctx.fillStyle = D; ctx.beginPath(); hoof(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = shade(D, -35); ctx.fillRect(cx - w, bot - R * 0.07, w * 2, R * 0.1); ctx.restore();
      ctx.strokeStyle = olIn; ctx.lineWidth = lw; ctx.beginPath(); hoof(); ctx.moveTo(cx + side * w * 0.2, bot); ctx.lineTo(cx + side * w * 0.2, bot - R * 0.15); ctx.stroke();
    } else if (TF && K !== 'bird') { // patinha arredondada com dedinhos
      const w = R * 0.58, hh = R * 0.34, pc = K === 'turtle' ? C : K === 'dog' ? L : D;
      F(pc, () => pawPath(ctx, fx, fyy, w, hh, side)); toes(fx, w, fyy + hh * 0.5, hh);
    } else if (K === 'frog') { // pés de pato com três dedos
      F(D, () => { ctx.moveTo(fx - sx * R * 0.1, fyy - R * 0.15); ctx.lineTo(fx + sx * R * 0.45, fyy - R * 0.05); ctx.lineTo(fx + sx * R * 0.38, fyy + R * 0.08); ctx.lineTo(fx + sx * R * 0.25, fyy + R * 0.02); ctx.lineTo(fx + sx * R * 0.15, fyy + R * 0.14); ctx.lineTo(fx + sx * R * 0.05, fyy + R * 0.04); ctx.lineTo(fx - sx * R * 0.1, fyy + R * 0.12); ctx.closePath(); });
    } else if (K === 'bird') { // perninhas finas
      ctx.strokeStyle = L; ctx.lineWidth = Math.max(1.5, R * 0.08);
      ctx.beginPath(); ctx.moveTo(fx * 0.6, cy + bh * 0.7); ctx.lineTo(fx * 0.6, fyy); ctx.moveTo(fx * 0.6 - R * 0.14, fyy + R * 0.05); ctx.lineTo(fx * 0.6, fyy); ctx.lineTo(fx * 0.6 + R * 0.14, fyy + R * 0.05); ctx.stroke();
    } else if (K === 'penguin') {
      F('#ffb02e', () => ctx.ellipse(fx, fyy, R * 0.34, R * 0.15, sx * 0.15, 0, Math.PI * 2));
    } else if (K === 'sheep') { // cascos
      F(D, () => ctx.ellipse(fx * 0.8, fyy, R * 0.18, R * 0.2, 0, 0, Math.PI * 2));
    } else {
      F(K === 'turtle' ? C : K === 'dog' ? L : D, () => ctx.ellipse(fx, fyy, R * 0.3, R * 0.18, 0, 0, Math.PI * 2));
    }
  }

  // ---- corpo ----
  const bodyC = K === 'turtle' ? D : C;
  const grad = ctx.createRadialGradient(-R * 0.4, cy - R * 0.5, R * 0.1, 0, cy, R * 1.3);
  grad.addColorStop(0, shade(bodyC, TF ? 22 : 55)); grad.addColorStop(1, shade(bodyC, TF ? -20 : -40));
  FO(grad, () => bodyPath(ctx, K, R, cy));
  if (!lite && !TF && K !== 'sheep') { // luz de borda (contraluz) embaixo/à direita do corpo
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = Math.max(0.8, s * 0.013);
    ctx.beginPath(); ctx.ellipse(0, cy, bw * 0.86, bh * 0.86, 0, -0.1, Math.PI * 0.45); ctx.stroke();
  }
  if (K === 'turtle') { // desenho do casco (hexágonos)
    ctx.save(); ctx.beginPath(); bodyPath(ctx, K, R, cy); ctx.clip();
    ctx.strokeStyle = shade(D, -55); ctx.lineWidth = lw;
    const hex = (hx, hyy, r) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; ctx[i ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * r, hyy + Math.sin(a) * r * 0.85); } ctx.closePath(); ctx.stroke(); };
    hex(0, cy - bh * 0.25, R * 0.3);
    for (const sx of [-1, 1]) { hex(sx * R * 0.58, cy - bh * 0.05, R * 0.27); hex(sx * R * 0.35, cy - bh * 0.72, R * 0.24); }
    ctx.restore();
  }
  // barriguinha
  if (!back && ['fox', 'cat', 'dragon', 'frog', 'bird', 'penguin', 'turtle', 'dog'].includes(K)) {
    ctx.fillStyle = K === 'penguin' ? '#ffffff' : K === 'bird' ? shade(C, 70) : K === 'turtle' ? '#f0dc9a' : L;
    const bx = side * R * 0.18;
    ctx.beginPath();
    if (K === 'penguin') ctx.ellipse(bx, cy + bh * 0.15, bw * 0.68, bh * 0.78, 0, 0, Math.PI * 2);
    else if (K === 'frog') ctx.ellipse(bx, cy + bh * 0.2, bw * 0.65, bh * 0.6, 0, 0, Math.PI * 2);
    else if (K === 'dog') { for (const k of [-1, 1]) { ctx.moveTo(bx + k * bw * 0.28 + bw * 0.19, cy + bh * 0.12); ctx.ellipse(bx + k * bw * 0.28, cy + bh * 0.12, bw * 0.19, bh * 0.16, k * 0.6, 0, Math.PI * 2); } }
    else ctx.ellipse(bx, cy + bh * 0.25, bw * 0.62, bh * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    if (K === 'dog') { ctx.fillStyle = '#f4efe8'; ctx.beginPath(); ctx.ellipse(bx, cy + bh * 0.3, bw * 0.07, bh * 0.13, 0, 0, Math.PI * 2); ctx.fill(); }
    if (K === 'turtle') { ctx.strokeStyle = shade(L, -45); ctx.lineWidth = lw * (TF ? 1 : 0.8); ctx.beginPath(); ctx.moveTo(bx, cy - bh * 0.3); ctx.lineTo(bx, cy + bh * 0.8); for (let i = 0; i < 3; i++) { const yy = cy + bh * (0.0 + i * 0.27); ctx.moveTo(bx - R * 0.5, yy); ctx.quadraticCurveTo(bx, yy + (TF ? R * 0.08 : 0), bx + R * 0.5, yy); } ctx.stroke(); }
    if (K === 'dragon') { ctx.strokeStyle = shade(L, -40); ctx.lineWidth = lw * (TF ? 1 : 0.7); for (let i = 0; i < 3; i++) { const yy = cy + bh * (0.0 + i * 0.25); ctx.beginPath(); ctx.moveTo(bx - R * 0.42, yy); ctx.quadraticCurveTo(bx, yy + (TF ? R * 0.08 : 0), bx + R * 0.42, yy); ctx.stroke(); } }
    if (K === 'frog') { ctx.fillStyle = shade(C, -25); for (const [px, py] of [[-0.75, -0.3], [0.8, -0.1], [-0.55, 0.45]]) { ctx.beginPath(); ctx.arc(px * bw, cy + py * bh, R * 0.07, 0, Math.PI * 2); ctx.fill(); } }
  }
  if (TF && K !== 'sheep') cel(() => bodyPath(ctx, K, R, cy), R * 0.3, R * 0.16);
  if (K === 'sheep') { // lã em nuvem
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; F('#ffffff', () => ctx.arc(Math.cos(a) * bw * 0.88, cy + Math.sin(a) * bh * 0.82, R * 0.3, 0, Math.PI * 2)); }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, cy, bw * 0.95, bh * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8d4ee'; ctx.lineWidth = lw * 0.8;
    for (const [px, py] of [[-0.4, -0.1], [0.3, 0.25], [0.1, -0.45], [-0.2, 0.5]]) { ctx.beginPath(); ctx.arc(px * bw, cy + py * bh, R * 0.13, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke(); }
  }

  // sombra de contato da cabeça sobre o corpo (logo abaixo do queixo)
  { // tingida com a cor escura do bicho (fica natural na barriga clarinha)
    const hb = cy - R * 0.95 + R * 0.88 * sh.head * (K === 'frog' ? 0.88 : K === 'cat' ? 0.93 : 0.95), a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * (K === 'sheep' ? 0.22 : 0.32); ctx.fillStyle = K === 'sheep' ? D : shade(D, -30);
    ctx.beginPath(); ctx.ellipse(side * R * 0.1, hb, bw * 0.6, R * 0.17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a0;
  }

  if (ch.collar) { // coleira amarela estampada com lacinho escuro
    const cyy = cy - R * 0.24, rx = bw * 0.72, band = () => { ctx.moveTo(-rx, cyy); ctx.quadraticCurveTo(0, cyy + R * 0.42, rx, cyy); ctx.lineTo(rx * 0.97, cyy + R * 0.17); ctx.quadraticCurveTo(0, cyy + R * 0.62, -rx * 0.97, cyy + R * 0.17); ctx.closePath(); };
    F(ch.collar, band);
    ctx.fillStyle = '#b5532a'; for (const k of [-0.7, -0.42, 0.42, 0.7]) { ctx.beginPath(); ctx.arc(k * rx, cyy + R * (0.085 + 0.21 * (1 - k * k)), R * 0.032, 0, Math.PI * 2); ctx.fill(); }
    if (!back) { // lacinho
      const lx0 = side * R * 0.14, ly0 = cyy + R * 0.36;
      for (const sx of [-1, 1]) F('#8a2438', () => rpoly(ctx, [[lx0, ly0], [lx0 + sx * R * 0.27, ly0 - R * 0.15], [lx0 + sx * R * 0.25, ly0 + R * 0.17]], 0.2));
      F('#b23a52', () => ctx.arc(lx0, ly0, R * 0.065, 0, Math.PI * 2));
    }
  }

  // ---- bracinhos ----
  if (!o.carry) for (const sx of [-1, 1]) {
    const holds = ch.tipsy && sx > 0 && !o.dead, ang = holds ? -0.8 + step * 0.12 : sx * (0.5 + step * 0.4);
    ctx.save(); ctx.translate(sx * bw * 0.9, cy - bh * 0.15); ctx.rotate(ang);
    if (holds) { // garrafinha de pinga (rótulo com patinha)
      ctx.save(); ctx.translate(0, R * 0.4); ctx.rotate(-ang + 0.22);
      const w = R * 0.17, bot = R * 0.24, sh0 = -R * 0.2, nk = -R * 0.36, tp = -R * 0.58;
      F('#7fc46a', () => { ctx.moveTo(-w, bot - R * 0.05); ctx.quadraticCurveTo(-w, bot, -w + R * 0.05, bot); ctx.lineTo(w - R * 0.05, bot); ctx.quadraticCurveTo(w, bot, w, bot - R * 0.05); ctx.lineTo(w, sh0); ctx.quadraticCurveTo(w, nk, w * 0.4, nk - R * 0.03); ctx.lineTo(w * 0.4, tp); ctx.lineTo(-w * 0.4, tp); ctx.lineTo(-w * 0.4, nk - R * 0.03); ctx.quadraticCurveTo(-w, nk, -w, sh0); ctx.closePath(); });
      F('#b98a55', () => ctx.rect(-w * 0.42, tp - R * 0.07, w * 0.84, R * 0.09)); // rolha
      ctx.fillStyle = '#fff6dc'; ctx.fillRect(-w * 0.94, sh0 + R * 0.03, w * 1.88, R * 0.2);
      ctx.fillStyle = D; ctx.beginPath(); ctx.arc(0, sh0 + R * 0.155, R * 0.045, 0, Math.PI * 2); ctx.fill(); for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(k * R * 0.05, sh0 + R * (k ? 0.095 : 0.075), R * 0.022, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(0.6, R * 0.035); ctx.beginPath(); ctx.moveTo(-w * 0.6, bot - R * 0.05); ctx.lineTo(-w * 0.6, sh0 + R * 0.27); ctx.moveTo(-w * 0.6, sh0 - R * 0.01); ctx.quadraticCurveTo(-w * 0.55, nk + R * 0.03, -w * 0.15, nk); ctx.stroke();
      ctx.restore();
    }
    if (TF && K !== 'penguin' && K !== 'bird') {
      const n = K === 'frog' ? 0.8 : 1, w0 = R * 0.15 * n, w1 = R * 0.1 * n, aL = R * 0.33, pr = R * 0.13 * n, pcy = aL + pr * 0.5;
      const arm = () => {
        ctx.moveTo(-w0, 0); ctx.bezierCurveTo(-w0, -w0 * 0.95, w0, -w0 * 0.95, w0, 0);
        ctx.bezierCurveTo(w0 * 1.04, aL * 0.5, w1 * 1.05, aL * 0.8, w1, aL);
        ctx.arc(0, pcy, pr, -0.4, Math.PI + 0.4);
        ctx.bezierCurveTo(-w1 * 1.05, aL * 0.8, -w0 * 1.04, aL * 0.5, -w0, 0); ctx.closePath();
      };
      ctx.fillStyle = K === 'turtle' ? C : K === 'sheep' ? D : ch.siam ? shade(C, 6) : ch.noir ? shade(C, 16) : K === 'dog' ? shade(C, 22) : K === 'frog' ? shade(C, -10) : shade(C, -15);
      ctx.beginPath(); arm(); ctx.fill();
      if (K === 'dog' || ch.siam) { ctx.save(); ctx.clip(); ctx.fillStyle = ch.siam ? D : L; ctx.fillRect(-R, pcy - pr * 0.3, R * 2, R); ctx.restore(); } // patinha caramelo
      ctx.strokeStyle = olIn; ctx.lineWidth = lw; ctx.beginPath(); arm(); ctx.stroke();
    } else if (K === 'penguin') F(D, () => ctx.ellipse(R * 0.05 * sx, R * 0.38, R * 0.14, R * 0.46, -sx * 0.15, 0, Math.PI * 2)); // nadadeira
    else if (K === 'turtle') F(C, () => ctx.ellipse(0, R * 0.25, R * 0.2, R * 0.3, 0, 0, Math.PI * 2));
    else if (K === 'frog') F(shade(C, -10), () => ctx.ellipse(0, R * 0.22, R * 0.12, R * 0.3, 0, 0, Math.PI * 2));
    else if (K === 'sheep') F(D, () => ctx.ellipse(0, R * 0.25, R * 0.14, R * 0.26, 0, 0, Math.PI * 2));
    else if (K === 'dog') { F(shade(C, -10), () => ctx.ellipse(0, R * 0.25, R * 0.16, R * 0.3, 0, 0, Math.PI * 2)); ctx.fillStyle = L; ctx.beginPath(); ctx.ellipse(0, R * 0.44, R * 0.13, R * 0.12, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (K !== 'bird') F(ch.siam ? C : shade(C, -15), () => ctx.ellipse(0, R * 0.25, R * 0.16, R * 0.3, 0, 0, Math.PI * 2));
    ctx.restore();
  }

  // ---- cabeça ----
  const HR = R * 0.88 * sh.head, hy = cy - R * 0.95;
  // a cabeça balança de leve sobre o pescoço (atrasada em relação ao passo; parada, inclina devagar)
  if (!o.dead) { const nk = hy + HR * 0.9, tilt = moving ? -Math.sin(t * 14 - 0.6) * 0.035 : Math.sin(t * 1.3) * 0.025; ctx.translate(0, nk); ctx.rotate(tilt); ctx.translate(0, -nk); }
  if (back) { drawTop(ctx, ch, hy, HR, t, F); drawHeadBack(ctx, ch, hy, HR, FO); headShine(ctx, K, HR, hy, s, lite, TF); ctx.restore(); return; }
  const lookX = side * HR * 0.22;
  if (K === 'cat' && TF) for (const sx of [-1, 1]) F(C, () => rpoly(ctx, [[sx * HR * 0.95, hy + HR * 0.05], [sx * HR * 1.34, hy + HR * 0.3], [sx * HR * 1.08, hy + HR * 0.37], [sx * HR * 1.26, hy + HR * 0.56], [sx * HR * 0.85, hy + HR * 0.6]], 0.3)); // tufos da bochecha
  else if (K === 'cat') for (const sx of [-1, 1]) F(C, () => { ctx.moveTo(sx * HR * 0.95, hy + HR * 0.05); ctx.lineTo(sx * HR * 1.32, hy + HR * 0.3); ctx.lineTo(sx * HR * 1.05, hy + HR * 0.36); ctx.lineTo(sx * HR * 1.25, hy + HR * 0.55); ctx.lineTo(sx * HR * 0.85, hy + HR * 0.6); ctx.closePath(); }); // tufos da bochecha
  if (K === 'frog') for (const sx of [-1, 1]) F(shade(C, 15), () => ctx.arc(sx * HR * 0.52, hy - HR * 0.62, HR * 0.38, 0, Math.PI * 2)); // calombos dos olhos
  drawTop(ctx, ch, hy, HR, t, F);
  const hg = ctx.createRadialGradient(-HR * 0.4, hy - HR * 0.5, HR * 0.1, 0, hy, HR * 1.3);
  const headC = K === 'sheep' ? L : C;
  hg.addColorStop(0, shade(headC, TF ? 22 : 60)); hg.addColorStop(1, shade(headC, TF ? -16 : -35));
  FO(hg, () => headPath(ctx, K, HR, hy));
  if (K === 'penguin') { // touquinha de lã por cima da cabeça
    F('#ff5a6a', () => { ctx.moveTo(-HR * 0.8, hy - HR * 0.45); ctx.quadraticCurveTo(0, hy - HR * 1.5, HR * 0.8, hy - HR * 0.45); ctx.quadraticCurveTo(0, hy - HR * 0.62, -HR * 0.8, hy - HR * 0.45); ctx.closePath(); });
    ctx.strokeStyle = '#d23a4a'; ctx.lineWidth = lw; for (const k of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.moveTo(k * HR, hy - HR * 0.58); ctx.lineTo(k * HR * 0.8, hy - HR * 0.95); ctx.stroke(); }
    F('#ffffff', () => ctx.arc(0, hy - HR * 1.05, HR * 0.17, 0, Math.PI * 2));
  }
  if (K === 'frog') for (const sx of [-1, 1]) { ctx.fillStyle = shade(C, 15); ctx.beginPath(); ctx.arc(sx * HR * 0.52, hy - HR * 0.62, HR * 0.36, 0, Math.PI * 2); ctx.fill(); }

  // máscaras do rosto (recortadas dentro da cabeça)
  ctx.save(); ctx.beginPath(); headPath(ctx, K, HR, hy); ctx.clip(); ctx.translate(lookX, 0);
  if (K === 'fox') { ctx.fillStyle = L; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * HR * 0.55, hy + HR * 0.45, HR * 0.65, HR * 0.38, -sx * 0.35, 0, Math.PI * 2); ctx.fill(); } }
  if (K === 'penguin') { ctx.fillStyle = '#fff'; ctx.beginPath(); for (const sx of [-1, 1]) { ctx.moveTo(sx * HR * 0.32 + HR * 0.4, hy - HR * 0.05); ctx.arc(sx * HR * 0.32, hy - HR * 0.05, HR * 0.4, 0, Math.PI * 2); } ctx.fill(); ctx.beginPath(); ctx.moveTo(-HR * 0.7, hy + HR * 0.05); ctx.quadraticCurveTo(0, hy + HR * 0.95, HR * 0.7, hy + HR * 0.05); ctx.closePath(); ctx.fill(); }
  if (ch.siam) { // máscara escura do siamês
    const blob = (x, y, rx, ry, c0, c1) => { ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry); const g = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
    blob(0, hy + HR * 0.12, HR * 0.95, HR * 0.72, 'rgba(140,108,84,0.85)', 'rgba(140,108,84,0)');
    blob(0, hy - HR * 0.12, HR * 0.27, HR * 0.72, 'rgba(66,50,46,0.95)', 'rgba(66,50,46,0)');
    blob(0, hy + HR * 0.26, HR * 0.42, HR * 0.34, 'rgba(60,46,43,1)', 'rgba(60,46,43,0)');
  } else if (K === 'cat' && !ch.noir) { ctx.fillStyle = shade(C, -35); for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.ellipse(k * HR * 0.2, hy - HR * 0.7, HR * 0.06, HR * 0.2, k * 0.25, 0, Math.PI * 2); ctx.fill(); } }
  if (K === 'dog') { // bochechas caramelo que descem até o focinho e as "pintinhas" caramelo em cima dos olhos
    ctx.fillStyle = L;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * HR * 0.42, hy + HR * 0.46, HR * 0.27, HR * 0.21, sx * 0.6, 0, Math.PI * 2); ctx.fill(); }
    // pintinhas acima dos olhos, levantadas no meio: carinha de "pidão cansado"
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * HR * 0.3, hy - HR * 0.4, HR * 0.15, HR * 0.1, -sx * 0.45, 0, Math.PI * 2); ctx.fill(); }
  }
  if (K === 'turtle') { ctx.fillStyle = shade(C, -25); for (const [px, py] of [[-0.6, -0.5], [0.55, -0.6], [0.7, 0.3]]) { ctx.beginPath(); ctx.arc(px * HR, hy + py * HR, HR * 0.09, 0, Math.PI * 2); ctx.fill(); } }
  if (TF) { // sombra leve do rosto (por cima das máscaras, como uma luz só)
    ctx.translate(-lookX, 0); ctx.beginPath(); ctx.save(); ctx.translate(-HR * 0.22, -HR * 0.15); headPath(ctx, K, HR, hy); ctx.restore();
    ctx.rect(-s * 2, -s * 2, s * 4, s * 4); ctx.fillStyle = 'rgba(150,40,70,0.14)'; ctx.fill('evenodd');
  }
  ctx.restore();

  ctx.save(); ctx.translate(lookX, 0);
  // olhos grandes e brilhantes
  // piscada em 3 quadros: meio fechado -> fechado -> meio fechado
  const bp = Math.floor(t * 14 + 20) % 52, blink = bp === 0, half = bp === 1 || bp === 51;
  const ex = HR * sh.eye[0], ey = hy + HR * sh.eye[1];
  const er = K === 'sheep' ? 0.85 : K === 'frog' ? 1.0 : 1.0;
  for (const sx of [-1, 1]) {
    const exx = sx * ex;
    if (o.dead) {
      ctx.strokeStyle = '#222'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.moveTo(exx - HR * 0.13, ey - HR * 0.13); ctx.lineTo(exx + HR * 0.13, ey + HR * 0.13);
      ctx.moveTo(exx + HR * 0.13, ey - HR * 0.13); ctx.lineTo(exx - HR * 0.13, ey + HR * 0.13); ctx.stroke();
    } else if (blink) {
      ctx.strokeStyle = '#222'; ctx.lineWidth = s * 0.025;
      ctx.beginPath(); ctx.arc(exx, ey, HR * 0.15, 0.2, Math.PI - 0.2); ctx.stroke();
    } else {
      if (half) { const pv = ey + HR * 0.18; ctx.save(); ctx.translate(exx, pv); ctx.scale(1, 0.42); ctx.translate(-exx, -pv); } // meio da piscada: olho achatado
      ctx.fillStyle = ch.noir ? '#fff3b0' : '#fff'; ctx.beginPath(); ctx.ellipse(exx, ey, HR * 0.24 * er, HR * 0.29 * er, 0, 0, Math.PI * 2); ctx.fill();
      const px = exx + lookX * 0.3;
      if (ch.noir) { // olhão amarelo com pupila grande e redonda
        const yg = ctx.createRadialGradient(px, ey + HR * 0.04, HR * 0.05, px, ey + HR * 0.04, HR * 0.24);
        yg.addColorStop(0, '#c99a12'); yg.addColorStop(0.6, '#f2c91e'); yg.addColorStop(1, '#ffe566');
        ctx.fillStyle = yg; ctx.beginPath(); ctx.ellipse(px, ey + HR * 0.03, HR * 0.21, HR * 0.25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#100c14'; ctx.beginPath(); ctx.ellipse(px, ey + HR * 0.04, HR * 0.115, HR * 0.155, 0, 0, Math.PI * 2); ctx.fill();
      } else if (K === 'cat') { // olho de gato verde com pupila fininha
        ctx.fillStyle = ch.siam ? '#9fc0d8' : '#7ad04a'; ctx.beginPath(); ctx.ellipse(px, ey + HR * 0.04, HR * 0.18, HR * 0.22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#14101e'; ctx.beginPath(); ctx.ellipse(px, ey + HR * 0.04, HR * 0.06, HR * 0.19, 0, 0, Math.PI * 2); ctx.fill();
      } else if (K === 'dog') { // olhão castanho bem redondo, como na foto
        const eg = ctx.createRadialGradient(px, ey + HR * 0.06, 0, px, ey + HR * 0.06, HR * 0.21);
        eg.addColorStop(0, '#2a1408'); eg.addColorStop(0.45, '#5a2e10'); eg.addColorStop(0.8, '#9a5a24'); eg.addColorStop(1, '#4a2510');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(px, ey + HR * 0.05, HR * 0.2, HR * 0.23, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#120a06'; ctx.beginPath(); ctx.arc(px, ey + HR * 0.07, HR * 0.09, 0, Math.PI * 2); ctx.fill();
      } else {
        const eg = ctx.createRadialGradient(px, ey, 0, px, ey + HR * 0.05, HR * 0.2);
        eg.addColorStop(0, K === 'fox' ? '#7a4a20' : K === 'dragon' ? '#b0401a' : K === 'dog' ? '#9a5a24' : '#4a3a5a'); eg.addColorStop(1, '#14101e');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(px, ey + HR * 0.05, HR * 0.16 * er, HR * 0.2 * er, 0, 0, Math.PI * 2); ctx.fill();
      }
      // reflexo principal grande + um secundário pequeno
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px - HR * 0.065, ey - HR * 0.045, HR * 0.08, HR * 0.09, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + HR * 0.065, ey + HR * 0.12, HR * 0.04, 0, Math.PI * 2); ctx.fill();
      if (ch.angry) { // olhar de bravo: pálpebra descendo para o nariz e sobrancelha grossa
        const li = ey - HR * 0.02, lo = ey - HR * 0.25;
        ctx.save(); ctx.beginPath(); ctx.ellipse(exx, ey, HR * 0.25, HR * 0.3, 0, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#8a6c58'; ctx.beginPath(); ctx.moveTo(exx - sx * HR * 0.3, li); ctx.lineTo(exx + sx * HR * 0.3, lo); ctx.lineTo(exx + sx * HR * 0.3, ey - HR * 0.4); ctx.lineTo(exx - sx * HR * 0.3, ey - HR * 0.4); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.strokeStyle = '#2a1b22'; ctx.lineWidth = Math.max(1.2, s * 0.028); ctx.beginPath(); ctx.moveTo(exx - sx * HR * 0.25, li - HR * 0.02); ctx.lineTo(exx + sx * HR * 0.27, lo - HR * 0.03); ctx.stroke();
      }
      if (ch.tipsy) { // pálpebras pesadas e tortas (uma mais caída que a outra)
        const ly = ey - HR * (sx < 0 ? 0.02 : 0.1) + Math.sin(t * 1.1) * HR * 0.03;
        ctx.save(); ctx.beginPath(); ctx.ellipse(exx, ey, HR * 0.25, HR * 0.3, 0, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = shade(C, 26); ctx.fillRect(exx - HR * 0.3, ey - HR * 0.35, HR * 0.6, ly - ey + HR * 0.35); ctx.restore();
        ctx.strokeStyle = '#2a1b22'; ctx.lineWidth = Math.max(0.8, s * 0.013); ctx.beginPath(); ctx.moveTo(exx - HR * 0.24, ly); ctx.lineTo(exx + HR * 0.24, ly); ctx.stroke();
      }
      if (K === 'dog') { // pálpebra caída só no cantinho de fora (cansadinho) e olheira
        const lid = 0.1 + Math.sin(t * 0.8) * 0.03; // só um pouquinho cansado
        ctx.save(); ctx.beginPath(); ctx.ellipse(exx, ey, HR * 0.24 * er, HR * 0.29 * er, 0, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = shade(C, 12); ctx.beginPath();
        ctx.moveTo(exx - HR * 0.3, ey - HR * 0.32); ctx.lineTo(exx + HR * 0.3, ey - HR * 0.32);
        ctx.lineTo(exx + HR * 0.3, ey - HR * 0.3 + HR * 0.58 * lid + sx * HR * 0.06); ctx.quadraticCurveTo(exx, ey - HR * 0.27 + HR * 0.58 * lid, exx - HR * 0.3, ey - HR * 0.3 + HR * 0.58 * lid - sx * HR * 0.06); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(232,150,70,0.8)'; ctx.lineWidth = s * 0.009; // olheira
        ctx.beginPath(); ctx.arc(exx, ey + HR * 0.1, HR * 0.24, 0.55, Math.PI - 0.55); ctx.stroke();
      }
      // linha da pálpebra de cima: olho bem definido mesmo pequeno
      ctx.strokeStyle = '#2a1b22'; ctx.lineWidth = TF ? Math.max(0.8, s * 0.013) : Math.max(1, s * 0.016);
      ctx.beginPath(); ctx.ellipse(exx, ey, HR * 0.24 * er, HR * 0.29 * er, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      if ((K === 'cat' && !ch.angry) || K === 'fox') { ctx.strokeStyle = '#2a1b22'; ctx.lineWidth = s * 0.012; ctx.beginPath(); ctx.moveTo(exx + sx * HR * 0.2, ey - HR * 0.12); ctx.lineTo(exx + sx * HR * 0.32, ey - HR * 0.2); ctx.stroke(); } // cílio de lado
      if (half) ctx.restore();
    }
  }
  ctx.fillStyle = ch.angry ? 'rgba(0,0,0,0)' : ch.tipsy ? 'rgba(255,80,110,0.55)' : 'rgba(255,110,140,0.45)'; // (cachaceira: bochecha bem corada; raivoso: sem blush)
  const bkX = K === 'frog' ? 0.8 : K === 'sheep' ? 0.5 : 0.64, bkY = K === 'frog' ? 0.05 : 0.32;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * HR * bkX, hy + HR * bkY, HR * 0.16, HR * 0.1, 0, 0, Math.PI * 2); ctx.fill(); }
  // focinho / bico / boca
  if (K === 'penguin') {
    F('#ffb02e', () => { ctx.moveTo(-HR * 0.18, hy + HR * 0.22); ctx.quadraticCurveTo(0, hy + HR * 0.1, HR * 0.18, hy + HR * 0.22); if (TF) { ctx.quadraticCurveTo(HR * 0.12, hy + HR * 0.36, 0, hy + HR * 0.45); ctx.quadraticCurveTo(-HR * 0.12, hy + HR * 0.36, -HR * 0.18, hy + HR * 0.22); } else ctx.lineTo(0, hy + HR * 0.45); ctx.closePath(); });
  } else if (K === 'bird') { // bico grande de dois pedaços
    F(L, () => { ctx.moveTo(-HR * 0.24, hy + HR * 0.15); ctx.quadraticCurveTo(0, hy + HR * 0.0, HR * 0.24, hy + HR * 0.15); if (TF) { ctx.quadraticCurveTo(HR * 0.14, hy + HR * 0.32, 0, hy + HR * 0.42); ctx.quadraticCurveTo(-HR * 0.14, hy + HR * 0.32, -HR * 0.24, hy + HR * 0.15); } else ctx.lineTo(0, hy + HR * 0.42); ctx.closePath(); });
    if (TF) F(shade(L, -30), () => rpoly(ctx, [[-HR * 0.15, hy + HR * 0.33], [HR * 0.15, hy + HR * 0.33], [0, hy + HR * 0.52]], 0.25));
    else F(shade(L, -30), () => { ctx.moveTo(-HR * 0.14, hy + HR * 0.33); ctx.lineTo(HR * 0.14, hy + HR * 0.33); ctx.lineTo(0, hy + HR * 0.5); ctx.closePath(); });
  } else if (K === 'fox') {
    ctx.fillStyle = '#2a1b22'; ctx.beginPath(); ctx.ellipse(0, hy + HR * 0.36, HR * 0.13, HR * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a1b22'; ctx.lineWidth = s * (TF ? 0.011 : 0.014);
    ctx.beginPath(); ctx.moveTo(0, hy + HR * 0.44); ctx.lineTo(0, hy + HR * 0.52); ctx.arc(-HR * 0.1, hy + HR * 0.52, HR * 0.1, 0, Math.PI * 0.8); ctx.moveTo(0, hy + HR * 0.52); ctx.arc(HR * 0.1, hy + HR * 0.52, HR * 0.1, Math.PI, Math.PI * 0.2, true); ctx.stroke();
  } else if (ch.siam) {
    ctx.fillStyle = '#cdb49c'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * HR * 0.15, hy + HR * 0.42, HR * 0.19, HR * 0.13, 0, 0, Math.PI * 2); ctx.fill(); }
    // rosnando: boca aberta para baixo, dentinhos e caninos
    F('#5a1f2a', () => { ctx.moveTo(-HR * 0.27, hy + HR * 0.7); ctx.quadraticCurveTo(-HR * 0.22, hy + HR * 0.47, 0, hy + HR * 0.48); ctx.quadraticCurveTo(HR * 0.22, hy + HR * 0.47, HR * 0.27, hy + HR * 0.7); ctx.quadraticCurveTo(0, hy + HR * 0.6, -HR * 0.27, hy + HR * 0.7); ctx.closePath(); });
    ctx.fillStyle = '#fff'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * HR * 0.09, hy + HR * 0.49); ctx.lineTo(sx * HR * 0.2, hy + HR * 0.52); ctx.lineTo(sx * HR * 0.16, hy + HR * 0.66); ctx.closePath(); ctx.fill(); }
    ctx.fillRect(-HR * 0.08, hy + HR * 0.49, HR * 0.16, HR * 0.05);
    F('#2e2422', () => rpoly(ctx, [[-HR * 0.13, hy + HR * 0.24], [HR * 0.13, hy + HR * 0.24], [0, hy + HR * 0.4]], 0.28));
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-HR * 0.04, hy + HR * 0.275, HR * 0.04, HR * 0.02, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a1b22'; ctx.lineWidth = s * 0.011; ctx.beginPath(); ctx.moveTo(0, hy + HR * 0.4); ctx.lineTo(0, hy + HR * 0.51); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(0.6, s * 0.007); // bigodões brancos
    for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(sx * HR * 0.3, hy + HR * (0.42 + k * 0.04)); ctx.quadraticCurveTo(sx * HR * 0.8, hy + HR * (0.34 + k * 0.12), sx * HR * 1.22, hy + HR * (0.44 + k * 0.2)); ctx.stroke(); }
  } else if (K === 'cat') {
    ctx.fillStyle = ch.noir ? '#454050' : '#fff'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * HR * 0.13, hy + HR * 0.34, HR * 0.16, HR * 0.12, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = ch.noir ? '#8d8296' : '#ff6fa8'; ctx.beginPath(); ctx.moveTo(-HR * 0.09, hy + HR * 0.2); ctx.lineTo(HR * 0.09, hy + HR * 0.2); ctx.lineTo(0, hy + HR * 0.3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ch.noir ? '#100c14' : '#2a1b22'; ctx.lineWidth = s * 0.012;
    ctx.beginPath(); ctx.moveTo(0, hy + HR * 0.3); ctx.lineTo(0, hy + HR * 0.36);
    if (ch.noir) { ctx.arc(-HR * 0.08, hy + HR * 0.37, HR * 0.08, 0, Math.PI * 0.85); ctx.moveTo(0, hy + HR * 0.37); ctx.arc(HR * 0.08, hy + HR * 0.37, HR * 0.08, Math.PI, Math.PI * 0.15, true); }
    ctx.stroke();
    if (ch.tipsy) { // linguinha de fora, balançando
      const tl = HR * (0.24 + Math.sin(t * 2.1) * 0.03);
      F('#ff8fa3', () => { ctx.moveTo(-HR * 0.02, hy + HR * 0.45); ctx.lineTo(HR * 0.16, hy + HR * 0.44); ctx.bezierCurveTo(HR * 0.21, hy + HR * 0.46 + tl, -HR * 0.03, hy + HR * 0.5 + tl, -HR * 0.02, hy + HR * 0.45); ctx.closePath(); });
    }
    if (ch.noir) ctx.strokeStyle = 'rgba(255,255,255,0.8)'; // bigodes claros
    ctx.lineWidth = s * 0.007; for (const sx of [-1, 1]) for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * HR * 0.3, hy + HR * 0.34 + k * HR * 0.04); ctx.lineTo(sx * HR * 0.85, hy + HR * 0.28 + k * HR * 0.12); ctx.stroke(); }
  } else if (K === 'dog') { // focinho curtinho de filhote: almofadinha caramelo, narizinho de botão e boquinha com língua
    const my = hy + HR * 0.42;
    // almofadinha caramelo em dois "gominhos" (bochechinhas do focinho), dentro da cabeça
    F(L, () => { ctx.ellipse(-HR * 0.15, my, HR * 0.24, HR * 0.19, 0.15, 0, Math.PI * 2); ctx.moveTo(HR * 0.39, my); ctx.ellipse(HR * 0.15, my, HR * 0.24, HR * 0.19, -0.15, 0, Math.PI * 2); });
    ctx.fillStyle = L; ctx.beginPath(); ctx.ellipse(0, my + HR * 0.02, HR * 0.2, HR * 0.15, 0, 0, Math.PI * 2); ctx.fill(); // tapa a emenda do meio
    ctx.fillStyle = shade(L, 40); ctx.beginPath(); ctx.ellipse(-HR * 0.16, my - HR * 0.06, HR * 0.1, HR * 0.05, 0.2, 0, Math.PI * 2); ctx.fill(); // brilho
    // pintinhas de bigode
    ctx.fillStyle = shade(L, -45); for (const sx of [-1, 1]) for (const [px, py] of [[0.22, 0.02], [0.3, 0.08], [0.24, 0.12]]) { ctx.beginPath(); ctx.arc(sx * HR * px, my + HR * py, HR * 0.022, 0, Math.PI * 2); ctx.fill(); }
    // narizinho de botão (triângulo arredondado) com brilho
    F('#1a1418', () => { ctx.moveTo(-HR * 0.12, my - HR * 0.12); ctx.quadraticCurveTo(0, my - HR * 0.17, HR * 0.12, my - HR * 0.12); ctx.quadraticCurveTo(HR * 0.12, my - HR * 0.02, 0, my + HR * 0.01); ctx.quadraticCurveTo(-HR * 0.12, my - HR * 0.02, -HR * 0.12, my - HR * 0.12); ctx.closePath(); });
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-HR * 0.04, my - HR * 0.11, HR * 0.04, HR * 0.022, -0.2, 0, Math.PI * 2); ctx.fill();
    // boquinha em "w" com a pontinha da língua
    F('#ff7a9a', () => ctx.ellipse(0, my + HR * 0.13, HR * 0.055, HR * 0.07, 0, 0, Math.PI));
    ctx.strokeStyle = '#2a1b22'; ctx.lineWidth = s * 0.011;
    ctx.beginPath(); ctx.moveTo(0, my + HR * 0.01); ctx.lineTo(0, my + HR * 0.07); ctx.arc(-HR * 0.07, my + HR * 0.07, HR * 0.07, 0, Math.PI * 0.85); ctx.moveTo(0, my + HR * 0.07); ctx.arc(HR * 0.07, my + HR * 0.07, HR * 0.07, Math.PI, Math.PI * 0.15, true); ctx.stroke();
  } else if (K === 'dragon') {
    F(shade(C, 35), () => ctx.ellipse(0, hy + HR * 0.38, HR * 0.5, HR * 0.3, 0, 0, Math.PI * 2));
    ctx.fillStyle = '#5a0f1a'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * HR * 0.16, hy + HR * 0.3, HR * 0.06, HR * 0.04, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#5a0f1a'; ctx.lineWidth = s * (TF ? 0.011 : 0.014); ctx.beginPath(); ctx.arc(0, hy + HR * 0.4, HR * 0.18, 0.4, Math.PI - 0.4); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(HR * 0.06, hy + HR * 0.56); ctx.lineTo(HR * 0.13, hy + HR * 0.56); ctx.lineTo(HR * 0.095, hy + HR * 0.63); ctx.closePath(); ctx.fill();
  } else if (K === 'frog') { // sorrisão de orelha a orelha
    ctx.strokeStyle = '#1a4a1e'; ctx.lineWidth = s * (TF ? 0.014 : 0.02);
    ctx.beginPath(); ctx.moveTo(-HR * 0.75, hy + HR * 0.05); ctx.quadraticCurveTo(0, hy + HR * 0.55, HR * 0.75, hy + HR * 0.05); ctx.stroke();
    ctx.fillStyle = '#1a4a1e'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * HR * 0.12, hy - HR * 0.12, HR * 0.035, 0, Math.PI * 2); ctx.fill(); }
  } else if (K === 'sheep') {
    ctx.strokeStyle = '#1a1626'; ctx.lineWidth = s * (TF ? 0.011 : 0.014);
    ctx.beginPath(); ctx.moveTo(-HR * 0.12, hy + HR * 0.45); ctx.lineTo(0, hy + HR * 0.52); ctx.lineTo(HR * 0.12, hy + HR * 0.45); ctx.moveTo(0, hy + HR * 0.52); ctx.lineTo(0, hy + HR * 0.6); ctx.stroke();
    ctx.fillStyle = '#ff9ab8'; ctx.beginPath(); ctx.ellipse(0, hy + HR * 0.4, HR * 0.1, HR * 0.06, 0, 0, Math.PI * 2); ctx.fill();
  } else { // tartaruga
    ctx.strokeStyle = '#1a4a40'; ctx.lineWidth = s * (TF ? 0.013 : 0.018);
    ctx.beginPath(); ctx.arc(0, hy + HR * 0.25, HR * 0.2, 0.3, Math.PI - 0.3); ctx.stroke();
  }
  ctx.restore();
  headShine(ctx, K, HR, hy, s, lite, TF);
  if (ch.angry && !o.dead) { // veia saltada e fumacinha de raiva
    const pz = 1 + Math.sin(t * 9) * 0.12, vx = HR * 0.62, vy = hy - HR * 0.62, q = HR * 0.13 * pz;
    ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = Math.max(1, s * 0.02);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(vx + a * q * 1.35, vy + b * q * 0.35); ctx.quadraticCurveTo(vx + a * q * 0.35, vy + b * q * 0.35, vx + a * q * 0.35, vy + b * q * 1.35); ctx.stroke(); }
    for (const e of [-1, 1]) { const k = (t * 0.9 + (e > 0 ? 0.5 : 0)) % 1, a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * Math.sin(k * Math.PI) * 0.75; ctx.fillStyle = '#f4f4ff'; ctx.beginPath(); ctx.arc(e * HR * (1.12 + k * 0.4), hy - HR * (0.45 + k * 0.45), HR * (0.09 + k * 0.1), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = a0; }
  }
  if (ch.tipsy && !o.dead) { // bolhinhas de soluço subindo
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.45 + i / 3) % 1, a0 = ctx.globalAlpha;
      ctx.globalAlpha = a0 * Math.sin(k * Math.PI) * 0.9; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = 'rgba(190,235,255,0.45)'; ctx.lineWidth = Math.max(0.7, s * 0.009);
      ctx.beginPath(); ctx.arc(HR * (0.95 + Math.sin(k * 7 + i * 2) * 0.12 + i * 0.08), hy + HR * (0.1 - k * 1.35), HR * (0.07 + i * 0.025 + k * 0.03), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = a0;
    }
  }
  ctx.restore();
}

// acabamento de luz da cabeça dos bichinhos: brilho especular no alto (mancha suave + pontinho forte)
// e luz de borda (contraluz) no lado de baixo/direita
function headShine(ctx, K, HR, hy, s, lite, tf) {
  const rx = HR * (K === 'frog' ? 1.15 : K === 'cat' ? 1.1 : 1.05), ry = HR * (K === 'frog' ? 0.88 : K === 'cat' ? 0.93 : 0.95);
  // (no sapo os olhos ficam no alto da cabeça: o brilho desce para a lateral)
  const fx = K === 'frog' ? -0.78 : -0.45, fy = K === 'frog' ? -0.24 : -0.5, fr = K === 'frog' ? -1.1 : -0.6;
  ctx.fillStyle = tf ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.38)';
  ctx.beginPath(); ctx.ellipse(HR * fx, hy + HR * fy, HR * 0.27, HR * 0.13, fr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tf ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(HR * (fx - 0.06), hy + HR * (fy + 0.04), HR * 0.08, HR * 0.045, fr, 0, Math.PI * 2); ctx.fill();
  if (lite || tf) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = Math.max(0.8, s * 0.013);
  ctx.beginPath(); ctx.ellipse(0, hy, rx * 0.87, ry * 0.87, 0, -0.05, Math.PI * 0.42); ctx.stroke();
}

function drawTop(ctx, ch, hy, HR, t, F) {
  const C = ch.color, D = ch.dark, L = ch.light, K = ch.kind;
  if (K === 'fox') { // orelhas compridas e pontudas com ponta escura
    for (const sx of [-1, 1]) {
      F(C, () => { ctx.moveTo(sx * HR * 0.2, hy - HR * 0.7); ctx.quadraticCurveTo(sx * HR * 0.6, hy - HR * 1.4, sx * HR * 0.92, hy - HR * 1.62); ctx.quadraticCurveTo(sx * HR * 1.05, hy - HR * 0.9, sx * HR * 0.95, hy - HR * 0.35); ctx.closePath(); });
      ctx.fillStyle = '#3b1d10'; ctx.beginPath(); ctx.moveTo(sx * HR * 0.72, hy - HR * 1.38); ctx.lineTo(sx * HR * 0.92, hy - HR * 1.62); ctx.lineTo(sx * HR * 0.98, hy - HR * 1.3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = ch.light; ctx.beginPath(); ctx.moveTo(sx * HR * 0.4, hy - HR * 0.75); ctx.quadraticCurveTo(sx * HR * 0.65, hy - HR * 1.2, sx * HR * 0.85, hy - HR * 1.3); ctx.lineTo(sx * HR * 0.85, hy - HR * 0.55); ctx.closePath(); ctx.fill();
    }
  } else if (K === 'cat') { // orelhas largas e baixas
    const C = ch.siam ? D : ch.color; // siamesa: orelhas escuras
    for (const sx of [-1, 1]) {
      if (F.tf) F(C, () => { ctx.moveTo(sx * HR * 0.2, hy - HR * 0.68); ctx.quadraticCurveTo(sx * HR * 0.5, hy - HR * 1.02, sx * HR * 0.8, hy - HR * 1.2); ctx.quadraticCurveTo(sx * HR * 0.9, hy - HR * 1.26, sx * HR * 0.92, hy - HR * 1.12); ctx.quadraticCurveTo(sx * HR * 1.05, hy - HR * 0.7, sx * HR * 1.08, hy - HR * 0.3); ctx.closePath(); });
      else F(C, () => { ctx.moveTo(sx * HR * 0.2, hy - HR * 0.68); ctx.lineTo(sx * HR * 0.85, hy - HR * 1.2); ctx.lineTo(sx * HR * 1.08, hy - HR * 0.3); ctx.closePath(); });
      ctx.fillStyle = ch.siam ? '#c99a9a' : ch.noir ? '#6b4a58' : '#ffb3d9'; ctx.beginPath(); ctx.moveTo(sx * HR * 0.42, hy - HR * 0.66); ctx.lineTo(sx * HR * 0.82, hy - HR * 1.0); ctx.lineTo(sx * HR * 0.95, hy - HR * 0.45); ctx.closePath(); ctx.fill();
    }
  } else if (K === 'dragon') { // chifres curvos e cristas
    for (const sx of [-1, 1]) F(L, () => { ctx.moveTo(sx * HR * 0.3, hy - HR * 0.75); ctx.quadraticCurveTo(sx * HR * 0.45, hy - HR * 1.3, sx * HR * 0.85, hy - HR * 1.45); ctx.quadraticCurveTo(sx * HR * 0.7, hy - HR * 1.0, sx * HR * 0.72, hy - HR * 0.6); ctx.closePath(); });
    if (F.tf) for (const k of [-1, 0, 1]) F(shade(C, -30), () => rpoly(ctx, [[k * HR * 0.18 - HR * 0.1, hy - HR * 0.84], [k * HR * 0.18, hy - HR * (1.14 - Math.abs(k) * 0.08)], [k * HR * 0.18 + HR * 0.1, hy - HR * 0.84]], 0.2));
    else for (const k of [-1, 0, 1]) F(shade(C, -30), () => { ctx.moveTo(k * HR * 0.18 - HR * 0.09, hy - HR * 0.85); ctx.lineTo(k * HR * 0.18, hy - HR * (1.12 - Math.abs(k) * 0.08)); ctx.lineTo(k * HR * 0.18 + HR * 0.09, hy - HR * 0.85); ctx.closePath(); });
  } else if (K === 'dog') { // orelhonas em pé, compridas e pontudas (como na foto), mexendo de leve
    for (const sx of [-1, 1]) {
      const tw = Math.sin(t * 2.4 + sx) * 0.035;
      ctx.save(); ctx.translate(sx * HR * 0.55, hy - HR * 0.72); ctx.rotate(sx * (0.22 + tw));
      // orelha preta, larga na base e bem pontuda em cima
      F(C, () => { ctx.moveTo(-HR * 0.36, HR * 0.12); ctx.quadraticCurveTo(-HR * 0.34, -HR * 0.6, -HR * 0.04, -HR * 1.12); ctx.quadraticCurveTo(HR * 0.3, -HR * 0.55, HR * 0.38, HR * 0.14); ctx.closePath(); });
      // dentro: caramelo com pelinho claro e borda preta
      ctx.fillStyle = '#c9803a'; ctx.beginPath(); ctx.moveTo(-HR * 0.2, HR * 0.02); ctx.quadraticCurveTo(-HR * 0.2, -HR * 0.5, -HR * 0.04, -HR * 0.88); ctx.quadraticCurveTo(HR * 0.16, -HR * 0.45, HR * 0.22, HR * 0.04); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8b070'; ctx.lineWidth = HR * 0.028;
      for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(k * HR * 0.1, -HR * 0.02); ctx.lineTo(k * HR * 0.06 - HR * 0.02, -HR * 0.38); ctx.stroke(); }
      ctx.restore();
    }
  } else if (K === 'sheep') {
    for (const sx of [-1, 1]) F(D, () => ctx.ellipse(sx * HR * 0.85, hy - HR * 0.1, HR * 0.38, HR * 0.17, sx * 0.45, 0, Math.PI * 2));
    for (const sx of [-1, 1]) F('#e8c890', () => { ctx.arc(sx * HR * 0.55, hy - HR * 0.6, HR * 0.24, 0, Math.PI * 2); }); // chifrinhos enrolados
    for (let i = -2; i <= 2; i++) F('#ffffff', () => ctx.arc(i * HR * 0.27, hy - HR * 0.8 + Math.abs(i) * HR * 0.13, HR * 0.27, 0, Math.PI * 2));
  } else if (K === 'bird') {
    for (let i = -1; i <= 1; i++) { ctx.save(); ctx.translate(i * HR * 0.2, hy - HR * 0.85); ctx.rotate(i * 0.4 + Math.sin(t * 5) * 0.1); F(L, () => ctx.ellipse(0, -HR * 0.25, HR * 0.1, HR * 0.3, 0, 0, Math.PI * 2)); ctx.restore(); }
  } else if (K === 'turtle') {
    if (F.tf) { // faixa curvada acompanhando a cabeça, pontas esvoaçando
      const fl = Math.sin(t * 8) * HR * 0.1;
      F('#ff5050', () => rpoly(ctx, [[HR * 0.85, hy - HR * 0.38], [HR * 1.38, hy - HR * 0.62 + fl], [HR * 1.32, hy - HR * 0.18]], 0.25));
      F('#ff5050', () => { ctx.moveTo(-HR * 0.98, hy - HR * 0.47); ctx.quadraticCurveTo(0, hy - HR * 0.6, HR * 0.98, hy - HR * 0.47); ctx.lineTo(HR * 0.98, hy - HR * 0.25); ctx.quadraticCurveTo(0, hy - HR * 0.38, -HR * 0.98, hy - HR * 0.25); ctx.closePath(); });
    } else {
    F('#ff5050', () => ctx.rect(-HR * 0.98, hy - HR * 0.45, HR * 1.96, HR * 0.22));
    F('#ff5050', () => { ctx.moveTo(HR * 0.85, hy - HR * 0.4); ctx.lineTo(HR * 1.35, hy - HR * 0.6 + Math.sin(t * 8) * HR * 0.1); ctx.lineTo(HR * 1.3, hy - HR * 0.2); ctx.closePath(); });
    }
  }
}

function drawHeadBack(ctx, ch, hy, HR, F) {
  const hg = ctx.createRadialGradient(-HR * 0.4, hy - HR * 0.5, HR * 0.1, 0, hy, HR * 1.3);
  const headC = ch.kind === 'sheep' ? ch.light : ch.color;
  hg.addColorStop(0, shade(headC, F.tf ? 20 : 50)); hg.addColorStop(1, shade(headC, F.tf ? -22 : -45));
  F(hg, () => headPath(ctx, ch.kind, HR, hy));
  if (ch.kind === 'sheep') F('#fff', () => ctx.ellipse(0, hy - HR * 0.1, HR * 0.8, HR * 0.85, 0, 0, Math.PI * 2));
  if (ch.kind === 'frog') for (const sx of [-1, 1]) F(shade(ch.color, 5), () => ctx.arc(sx * HR * 0.52, hy - HR * 0.62, HR * 0.36, 0, Math.PI * 2));
  if (ch.kind === 'penguin') F('#ff5a6a', () => { ctx.moveTo(-HR * 0.75, hy - HR * 0.5); ctx.quadraticCurveTo(0, hy - HR * 1.45, HR * 0.75, hy - HR * 0.5); ctx.closePath(); });
}
