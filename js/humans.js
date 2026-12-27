// ===== Personagens humanos (bonequinhos fofos estilo chibi) =====
// Cada um é descrito por cores e estilos; drawHuman desenha a partir disso.
const HUMANS = [
  { id: 'joao', name: 'João', desc: 'Gen Z Menino', perk: { speed: 1 }, perkText: '+1 Velocidade',
    skin: '#e9b48f', hair: '#3a2418', hairStyle: 'curlyFringe', brows: 'thick', eye: '#3b2516',
    top: 'tee', topC: '#1b1b22', topC2: '#e8e8ef', pants: '#6d8fbf', shoes: '#f4f4f4', chain: true, earring: true },
  { id: 'bianca', name: 'Bianca', desc: 'Gen Z Menina', perk: { fire: 1 }, perkText: '+1 Fogo',
    skin: '#f2c4ac', hair: '#6e1420', hairStyle: 'bangsLong', eye: '#4a2a1a', liner: true, lips: '#c2456a',
    top: 'sparkle', topC: '#17141c', topC2: '#d8c27a', pants: '#26222e', shoes: '#151515', hoops: true },
  { id: 'giovanna', name: 'Giovanna', desc: 'Gen Z Velha', perk: { bombs: 1 }, perkText: '+1 Bomba',
    skin: '#f3c9b0', hair: '#1c1412', hairStyle: 'longMiddle', eye: '#5a3a22', lashes: true, lips: '#d4587a',
    top: 'halter', topC: '#2c2c30', topC2: '#3e3e44', pants: '#3b4a6a', shoes: '#e8e0d8' },
  { id: 'bruno', name: 'Bruno', desc: 'Carnavalesco competitivo', perk: { kick: true }, perkText: 'Começa com Chute',
    skin: '#f0c6a6', hair: '#9a7440', hairStyle: 'sidePart', eye: '#5d8a4a', beard: '#7a5a32', beardStyle: 'full', brows: 'thick',
    top: 'mesh', topC: '#101014', topC2: '#2a2a33', pants: '#20202a', shoes: '#111', chain: true, earring: true },
  { id: 'regina', name: 'Regina', desc: 'Ciganinha da Lua', perk: { shield: 1 }, perkText: 'Começa com Escudo',
    skin: '#f3c8aa', hair: '#e0b45a', hairStyle: 'straightBob', eye: '#4a6a7a', glasses: '#8a3a50', glassesShape: 'cateye', glassesCord: '#e8c860', lips: '#d23a4a',
    top: 'gypsy', topC: '#c8102e', topC2: '#ffd23a', pants: '#a00d24', shoes: '#7a0a1a', rose: true, hoops: true },
  { id: 'glauber', name: 'Glauber', desc: 'Cacheado e Glaumouroso', perk: { bombs: 1 }, perkText: 'Começa com +1 Bomba',
    noBlush: true, noLash: true, skin: '#c98d62', hair: '#151010', hairStyle: 'curlyShort', eye: '#2c190d', glasses: '#1e1a1a', glassesShape: 'square', beard: '#2a1a12', beardStyle: 'light',
    top: 'plain', topC: '#d9c4a0', topC2: '#b8a07a', pants: '#2a3550', shoes: '#6b4226', earring: true },
  { id: 'hingrid', name: 'Hingrid', desc: 'Bruxinha da lua', perk: { remote: true }, perkText: 'Começa com Bomba Remota',
    skin: '#f4cdb4', hair: '#e8742a', hairStyle: 'longWavy', eye: '#4fa35a', lips: '#d2486a', hat: 'witch',
    top: 'witch', topC: '#3a1d5c', topC2: '#7a4ab8', pants: '#2a1440', shoes: '#1a0f26', moon: true },
  { id: 'camila', name: 'Camila', desc: 'Luiza Mel pretinha', perk: { line: true }, perkText: 'Começa com Fileira',
    skin: '#c99068', hair: '#2e1c14', hair2: '#7a4a2e', hairStyle: 'longSide', eye: '#3a2414', lips: '#b84a5a',
    top: 'vet', topC: '#7cc9c0', topC2: '#2a5a56', pants: '#3a2a22', shoes: '#c08040' },
  { id: 'rhavi', name: 'Rhavi', desc: 'Boné vermelho e orgulho trans', perk: { bombs: 1, fire: 1, speed: -1 }, perkText: '+1 Bomba +1 Fogo, lento',
    skin: '#b97a52', hair: '#1a1210', hairStyle: 'cap', cap: '#e0302a', capText: 'MST', face: 'round', eye: '#2a1a10', beard: '#1a1210', beardStyle: 'light', brows: 'thick', nose: 'wide',
    top: 'pride', topC: '#f6f6f8', topC2: '#5bcefa', pants: '#2a3a7a', shoes: '#f4f4f4', smile: 'big' },
  { id: 'natasha', name: 'Natasha', desc: 'Gatinha siamesa blasé', perk: { speed: 1, kick: true }, perkText: '+1 Velocidade e Chute',
    cat: true, skin: '#f1e7da', hair: '#5a4a46', hairStyle: 'catEars', eye: '#7cc4f0', brows: 'none', point: '#5a4a46', mood: 'bored', lid: '#6a5854',
    top: 'fur', topC: '#e4d6c4', topC2: '#faf4ec', pants: '#d8c8b4', shoes: '#5e4e4a', hands: '#5e4e4a', tail: '#5e4e4a' },
  { id: 'gustavo', name: 'Gustavo', desc: 'Apreciador do espaço e das estrelas', perk: { bombs: 1, kick: true }, perkText: '+1 Bomba e Chute',
    skin: '#9a6442', noBlush: true, hair: '#120d0c', hairStyle: 'buzz', brows: 'thick', eye: '#2a1a10', nose: 'wide', beard: '#120d0c', beardStyle: 'goatee', lips: '#4a2420',
    top: 'puffer', topC: '#1f1f2a', topC2: '#f0b429', pants: '#b3cdea', baggy: true, sag: '#d4d7dd', shoes: '#f6f6f8', sole: '#e9e4da', shoeAccent: '#c6ccd6', chunky: true, chain: true, pendant: true, earring: true },
  { id: 'hemelly', name: 'Hemelly', desc: 'Toda de preto e de All Star', perk: { speed: 1, glove: true }, perkText: '+1 Velocidade e Luva',
    skin: '#f9dfcf', hair: '#151216', hairStyle: 'midBangs', eye: '#6a3c1c', lashes: true, lips: '#d9788a',
    top: 'plain', topC: '#1a181e', topC2: '#2c2a32', shortSleeve: true, bracelet: '#0c0a0e', pants: '#1e1c22', shoes: '#f7f6f2', allstar: true },
  { id: 'gustavinho', name: 'Gustavo', desc: 'Criança do energético', perk: { speed: 2 }, perkText: '+2 Velocidade',
    kid: true, skin: '#eab590', hair: '#1d1412', hairStyle: 'curlyBig', brows: 'thick', eye: '#3a2114', mole: true, smile: 'big', wired: true, earring: true,
    top: 'polo', topC: '#1a1a20', topC2: '#d5d9e2', pants: '#4a5f8a', shoes: '#f4f4f4', holds: 'can' },
].map(h => Object.assign(h, { kind: 'human', dark: shade(h.topC, -40), light: h.skin }));
// cor de destaque de cada um (nome, brilho nas telas)
const HUMAN_COLORS = { joao: '#8fb3ff', bianca: '#e0466a', giovanna: '#c58aff', bruno: '#5fd08a', regina: '#ff4a5a', glauber: '#3fc9c0', hingrid: '#ff8a3a', camila: '#e8d24a', rhavi: '#f5a9b8', natasha: '#a8d4f0', gustavo: '#f0b429', hemelly: '#d9d9e6', gustavinho: '#a6f03a' };
for (const h of HUMANS) h.color = HUMAN_COLORS[h.id];
// acabamento premium (traço fino, braços/mãos/sapatos desenhados, sombra leve) em todos os humanos
const PREMIUM_IDS = new Set(HUMANS.map(h => h.id));
const CEL_CLOTH = 'rgba(60,20,80,0.2)', CEL_SKIN = 'rgba(150,40,70,0.16)';
// humanos aparecem primeiro na lista de personagens
CHARACTERS.unshift(...HUMANS);
// ordem na escolha de personagem (quem não está na lista vem depois, na ordem de antes)
const CHAR_ORDER = ['glauber', 'bruno', 'regina', 'natasha', 'hingrid', 'bianca', 'joao', 'giovanna', 'camila', 'rhavi', 'beethoven', 'gustavo', 'hemelly', 'gustavinho', 'silver', 'mulambo'];
CHARACTERS.sort((a, b) => {
  const ia = CHAR_ORDER.indexOf(a.id), ib = CHAR_ORDER.indexOf(b.id);
  return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
});

function drawHuman(ctx, h, x, y, s, o = {}) {
  const dir = o.dir || 'down', t = o.t || 0, moving = o.moving;
  const lite = artLite(), PR = (o.premium == null ? PREMIUM_IDS.has(h.id) : o.premium) && !lite;
  // premium: traço bem mais fino (inclusive no tamanho da partida) e silhueta só um pouco mais firme que o traço de dentro
  const ol = PR ? 'rgba(34,18,34,0.9)' : 'rgba(30,16,30,0.85)', lw = PR ? Math.max(0.5, s * 0.0095) : Math.max(1, s * 0.022);
  const lwo = PR ? Math.max(0.7, s * 0.0135) : Math.max(1.4, lw * 1.25);
  const bob = moving ? Math.abs(Math.sin(t * 14)) * s * 0.06 : Math.sin(t * 3) * s * 0.012;
  const step = moving ? Math.sin(t * 14) : 0;
  ctx.save();
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  const lk = 1 - Math.min(0.5, (o.lift || 0) / s); // lift: pulando (a sombra fica no chão e encolhe)
  // sombra no chão em duas camadas (borda suave + miolo mais escuro), encolhe quando ele sobe no passo
  const bk = 1 - (bob / s) * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.32, s * 0.3 * lk * bk, s * 0.1 * lk * bk, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.32, s * 0.2 * lk * bk, s * 0.06 * lk * bk, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(x, y - bob - (o.lift || 0));
  if (o.squash) ctx.scale(1 + o.squash, 1 - o.squash);
  if (h.kid) { ctx.translate(0, s * 0.3); ctx.scale(0.93, 0.92); ctx.translate(0, -s * 0.3); } // criança: menorzinha (pés no mesmo chão)
  if (h.wired && !o.dead) ctx.translate(Math.sin(t * 46) * s * 0.0035, 0); // ligado no 220: tremidinha
  const side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const back = dir === 'up';
  if (!o.dead) { // respira parado; estica e achata andando (pivô nos pés)
    const [qx, qy, lean] = artSquash(t, moving, side);
    ctx.translate(0, s * 0.3); ctx.rotate(lean); ctx.scale(qx, qy); ctx.translate(0, -s * 0.3);
  }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // premium: traço interno um pouco mais fino e sombra em dois tons no lado oposto à luz (luz de cima/esquerda)
  const olIn = 'rgba(42,18,34,0.8)';
  const cel = (path, sh) => {
    ctx.save(); ctx.beginPath(); path(); ctx.clip();
    ctx.beginPath(); ctx.save(); ctx.translate(-sh[0], -sh[1]); path(); ctx.restore(); ctx.rect(-s * 2, -s * 2, s * 4, s * 4);
    ctx.fillStyle = sh[2] || CEL_CLOTH; ctx.fill('evenodd'); ctx.restore();
  };
  const paint = (fill, path, sh, stroke, w) => {
    ctx.fillStyle = fill; ctx.beginPath(); path(); ctx.fill();
    if (sh && PR) { cel(path, sh); ctx.beginPath(); path(); }
    ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke();
  };
  const F = (fill, path, sh) => paint(fill, path, sh, PR ? olIn : ol, lw);
  const FO = (fill, path, sh) => paint(fill, path, sh, ol, lwo); // contorno externo (silhueta) mais firme
  FO.pr = PR;
  const HR = s * 0.25, hy = -s * 0.2;          // cabeça

  // cabelo comprido atrás do corpo
  if (['bangsLong', 'longMiddle', 'longWavy', 'longSide', 'straightBob', 'midBangs'].includes(h.hairStyle)) {
    // compridos até a canela (os pés ficam em ~0.3; a canela em ~0.2 abaixo do centro)
    const len = h.hairStyle === 'longWavy' ? 0.41 : h.hairStyle === 'straightBob' ? 0.36 : h.hairStyle === 'midBangs' ? 0.33 : 0.39;
    const g = ctx.createLinearGradient(0, hy, 0, hy + s * len);
    g.addColorStop(0, h.hair); g.addColorStop(1, h.hair2 || shade(h.hair, -15));
    ctx.save();
    if (PR) { // premium: o cabelo comprido balança, atrasado em relação ao passo
      const sw = moving ? Math.sin(t * 14 - 1.2) * 0.06 - side * 0.08 : Math.sin(t * 2.2) * 0.025;
      ctx.translate(0, hy); ctx.transform(1, 0, sw, 1, 0, 0); ctx.translate(0, -hy);
    }
    FO(g, () => {
      ctx.moveTo(-HR * 1.05, hy);
      if (PR) { // premium: laterais em curva, pontas onduladas/arredondadas
        const yb = hy + s * len;
        ctx.bezierCurveTo(-HR * 1.22, hy + s * len * 0.35, -HR * 1.14, hy + s * len * 0.8, -HR * 1.02, yb);
        if (h.hairStyle === 'longWavy') for (let i = 1; i <= 5; i++) { const x0 = -HR * 1.02 + (i - 0.5) * HR * 0.408; ctx.quadraticCurveTo(x0, yb + s * 0.045, -HR * 1.02 + i * HR * 0.408, yb); }
        else ctx.quadraticCurveTo(0, yb + s * 0.07, HR * 1.02, yb);
        ctx.bezierCurveTo(HR * 1.14, hy + s * len * 0.8, HR * 1.22, hy + s * len * 0.35, HR * 1.05, hy); ctx.closePath(); return;
      }
      if (h.hairStyle === 'longWavy') { for (let i = 0; i <= 6; i++) ctx.lineTo(-HR * 1.1 + i * HR * 0.367, hy + s * len + (i % 2 ? -s * 0.04 : 0)); }
      else { ctx.lineTo(-HR * 1.0, hy + s * len); ctx.quadraticCurveTo(0, hy + s * (len + 0.06), HR * 1.0, hy + s * len); }
      ctx.lineTo(HR * 1.05, hy); ctx.closePath();
    }, [s * 0.05, -s * 0.01]);
    ctx.restore();
  }
  if (h.tail) { // rabo de gato (claro na base, escurecendo até a ponta)
    const wag = Math.sin(t * 5) * 0.2;
    ctx.save(); ctx.translate(s * 0.12, s * 0.16);
    const tail = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(s * 0.2, s * 0.04, s * 0.14, -s * 0.2, s * (0.26 + wag * 0.1), -s * 0.3); ctx.stroke(); };
    ctx.strokeStyle = ol; ctx.lineWidth = s * 0.07 + lw * 2; tail();
    const tg = ctx.createLinearGradient(0, 0, s * 0.26, -s * 0.3);
    tg.addColorStop(0, h.topC); tg.addColorStop(0.55, h.tail); tg.addColorStop(1, shade(h.tail, -15));
    ctx.strokeStyle = tg; ctx.lineWidth = s * 0.07; tail();
    ctx.restore();
  }
  if (h.top === 'witch') { // capa
    if (PR) FO(h.topC2, () => { ctx.moveTo(-s * 0.15, -s * 0.03); ctx.bezierCurveTo(-s * 0.22, s * 0.06, -s * 0.27, s * 0.18, -s * 0.25, s * 0.27); ctx.quadraticCurveTo(0, s * 0.3, s * 0.25, s * 0.27); ctx.bezierCurveTo(s * 0.27, s * 0.18, s * 0.22, s * 0.06, s * 0.15, -s * 0.03); ctx.closePath(); }, [s * 0.06, 0]);
    else FO(h.topC2, () => { ctx.moveTo(-s * 0.16, -s * 0.02); ctx.lineTo(-s * 0.26, s * 0.27); ctx.lineTo(s * 0.26, s * 0.27); ctx.lineTo(s * 0.16, -s * 0.02); ctx.closePath(); }, [s * 0.06, 0]);
  }

  const RR = (x, y, w, hh, r) => ctx.roundRect ? ctx.roundRect(x, y, w, hh, r) : ctx.rect(x, y, w, hh);
  // calça caída: só um fiozinho do elástico da cueca aparece entre o casaco e o cós do jeans
  const py0 = s * (h.sag ? 0.153 : 0.12);  // onde a calça começa
  if (h.sag) F(h.sag, () => RR(-s * 0.145, s * 0.1, s * 0.29, py0 - s * 0.1 + s * 0.004, s * 0.006));
  for (const sx of [-1, 1]) {
    const ly = s * 0.2 + (sx * step) * s * 0.03;
    const pw = s * (h.baggy ? 0.14 : 0.11), px = sx * s * 0.075 - pw / 2;  // calça folgada: perna mais larga
    const plen = ly + s * 0.025 - py0;
    const leg = PR ? () => { // premium: perna com curva, afinando no tornozelo
      const b = py0 + plen, k = pw * 0.12;
      ctx.moveTo(px, py0); ctx.lineTo(px + pw, py0);
      ctx.bezierCurveTo(px + pw + k, py0 + plen * 0.4, px + pw - k * 0.3, b - plen * 0.2, px + pw - k, b);
      ctx.quadraticCurveTo(px + pw / 2, b + k, px + k, b);
      ctx.bezierCurveTo(px + k * 0.3, b - plen * 0.2, px - k, py0 + plen * 0.4, px, py0); ctx.closePath();
    } : () => RR(px, py0, pw, plen, s * 0.03);
    F(h.pants, leg, [pw * 0.3, 0]);
    if (h.baggy) {
      // jeans claro: parte da frente desbotada e dobras caindo sobre o tênis
      ctx.save(); ctx.beginPath(); leg(); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.ellipse(px + pw * 0.5, py0 + plen * 0.45, pw * 0.24, plen * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = shade(h.pants, -28); ctx.lineWidth = Math.max(0.8, s * 0.008);
      for (const k of [0.6, 0.85]) { ctx.beginPath(); ctx.moveTo(px + pw * 0.15, py0 + plen * k); ctx.quadraticCurveTo(px + pw * 0.5, py0 + plen * k + s * 0.012, px + pw * 0.85, py0 + plen * k); ctx.stroke(); }
    }
  }
  if (h.sag) { // cós do jeans caído no quadril, com passadores
    F(h.pants, () => RR(-s * 0.16, py0, s * 0.32, s * 0.026, s * 0.01));
    ctx.strokeStyle = shade(h.pants, -30); ctx.lineWidth = Math.max(0.8, s * 0.007);
    for (const k of [-0.1, 0, 0.1]) { ctx.beginPath(); ctx.moveTo(s * k, py0 + s * 0.003); ctx.lineTo(s * k, py0 + s * 0.024); ctx.stroke(); }
  }
  // premium: formato de sapato (sola reta, bico para onde anda, calcanhar mais alto)
  const shoeP = (cx, cy, w, hh) => () => {
    const b = cy + hh * 0.5, tp = cy - hh * 0.5, L = cx - w / 2, R = cx + w / 2, r = hh * 0.32, hx = cx - side * w * 0.16;
    ctx.moveTo(L, b - r); ctx.quadraticCurveTo(L, b, L + r, b); ctx.lineTo(R - r, b); ctx.quadraticCurveTo(R, b, R, b - r);
    ctx.bezierCurveTo(R, b - hh * (side > 0 ? 0.6 : 0.95), hx + w * 0.34, tp, hx, tp);
    ctx.bezierCurveTo(hx - w * 0.34, tp, L, b - hh * (side < 0 ? 0.6 : 0.95), L, b - r); ctx.closePath();
  };
  const darkC = c => { const n = parseInt((c || '#888888').slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 110; };
  for (const sx of [-1, 1]) {
    const ly = s * 0.2 + (sx * step) * s * 0.03;
    if (PR && !h.chunky && !h.allstar && !h.cat) {
      const cx = sx * s * 0.08 + side * s * 0.022, cy = ly + s * 0.058, w = s * (side ? 0.165 : 0.15), hh = s * 0.085, sp = shoeP(cx, cy, w, hh);
      const dk = darkC(h.shoes);
      ctx.fillStyle = h.shoes; ctx.beginPath(); sp(); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = dk ? shade(h.shoes, 55) : shade(h.shoes, -40); ctx.fillRect(cx - w, cy + hh * 0.5 - hh * 0.26, w * 2, hh); // sola
      cel(sp, [s * 0.02, s * 0.01]);
      ctx.strokeStyle = dk ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)'; ctx.lineWidth = Math.max(0.5, s * 0.007); // lingueta/cadarço
      const tx = cx - side * w * 0.1; ctx.beginPath(); ctx.moveTo(tx - w * 0.14, cy - hh * 0.12); ctx.quadraticCurveTo(tx, cy + hh * 0.02, tx + w * 0.14, cy - hh * 0.12); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); sp(); ctx.strokeStyle = ol; ctx.lineWidth = lwo; ctx.stroke();
      if (!lite) { ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.ellipse(cx + side * w * 0.22 - w * 0.12, cy - hh * 0.22, w * 0.15, hh * 0.13, -0.15, 0, Math.PI * 2); ctx.fill(); }
      continue;
    }
    if (h.chunky) { // tênis claro e bem volumoso: cabedal fofo, solado grosso, detalhe lateral e cadarço
      const cx = sx * s * 0.085 + side * s * 0.025, cy = ly + s * 0.055;
      F(h.shoes, PR ? shoeP(cx, cy - s * 0.008, s * 0.175, s * 0.1) : () => ctx.ellipse(cx, cy, s * 0.085, s * 0.05, 0, 0, Math.PI * 2));
      F(h.sole, () => RR(cx - s * 0.095, cy + s * 0.012, s * 0.19, s * 0.036, s * 0.016));
      ctx.strokeStyle = h.shoeAccent; ctx.lineWidth = Math.max(1, s * 0.012);
      ctx.beginPath(); ctx.moveTo(cx - s * 0.06, cy + s * 0.004); ctx.quadraticCurveTo(cx, cy + s * 0.008, cx + s * 0.055, cy - s * 0.022); ctx.stroke();
      ctx.strokeStyle = shade(h.shoes, -25); ctx.lineWidth = Math.max(0.8, s * 0.007);
      for (const k of [-0.022, -0.008]) { ctx.beginPath(); ctx.moveTo(cx - s * 0.02, cy + s * k - s * 0.012); ctx.lineTo(cx + s * 0.02, cy + s * k - s * 0.012); ctx.stroke(); }
    } else if (h.allstar) { // tênis de lona branco de cano baixo: solado de borracha com listra preta, biqueira e cadarço
      const cx = sx * s * 0.08 + side * s * 0.022, cy = ly + s * 0.055;
      F(h.shoes, PR ? shoeP(cx, cy - s * 0.004, s * 0.158, s * 0.088) : () => ctx.ellipse(cx, cy, s * 0.077, s * 0.046, 0, 0, Math.PI * 2));
      F('#fbfaf6', () => RR(cx - s * 0.085, cy + s * 0.016, s * 0.17, s * 0.028, s * 0.012));
      ctx.strokeStyle = '#22202a'; ctx.lineWidth = Math.max(0.8, s * 0.006);
      ctx.beginPath(); ctx.moveTo(cx - s * 0.078, cy + s * 0.027); ctx.lineTo(cx + s * 0.078, cy + s * 0.027); ctx.stroke();
      ctx.fillStyle = '#ece9e1'; ctx.beginPath(); ctx.ellipse(cx + side * s * 0.03, cy + s * 0.01, s * 0.032, s * 0.016, 0, 0, Math.PI * 2); ctx.fill(); // biqueira
      ctx.strokeStyle = '#c9c5bb'; ctx.lineWidth = Math.max(0.8, s * 0.007);
      for (const k of [-0.026, -0.012]) { ctx.beginPath(); ctx.moveTo(cx - s * 0.018, cy + s * k); ctx.lineTo(cx + s * 0.018, cy + s * k); ctx.stroke(); }
    } else F(h.shoes, () => ctx.ellipse(sx * s * 0.08 + side * s * 0.02, ly + s * 0.06, s * 0.075, s * 0.045, 0, 0, Math.PI * 2), [s * 0.02, s * 0.014]);
    if (!lite && !h.allstar) { // brilhinho no bico do sapato
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath(); ctx.ellipse(sx * s * 0.08 + side * s * 0.03 - s * 0.022, ly + s * (h.chunky ? 0.04 : 0.045), s * 0.026, s * 0.012, -0.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // tronco
  const ty = -s * 0.02, tw = s * (h.top === 'puffer' ? 0.265 : 0.2), th = s * (h.top === 'puffer' ? 0.14 : 0.2); // bobojaco: mais fofo e curtinho (aparece a calça caída)
  const torso = PR && h.top !== 'puffer' ? () => { // premium: ombros e barra em curva
    const b = ty + th, r = s * 0.03;
    ctx.moveTo(-tw * 0.78, ty); ctx.bezierCurveTo(-tw * 1.02, ty + th * 0.2, -tw * 1.04, ty + th * 0.6, -tw * 0.98, b - r);
    ctx.quadraticCurveTo(-tw * 0.97, b, -tw * 0.84, b + s * 0.004); ctx.quadraticCurveTo(0, b + s * 0.02, tw * 0.84, b + s * 0.004);
    ctx.quadraticCurveTo(tw * 0.97, b, tw * 0.98, b - r); ctx.bezierCurveTo(tw * 1.04, ty + th * 0.6, tw * 1.02, ty + th * 0.2, tw * 0.78, ty); ctx.closePath();
  } : () => { ctx.moveTo(-tw * 0.8, ty); ctx.quadraticCurveTo(-tw * 1.05, ty + th * 0.5, -tw * 0.95, ty + th); ctx.lineTo(tw * 0.95, ty + th); ctx.quadraticCurveTo(tw * 1.05, ty + th * 0.5, tw * 0.8, ty); ctx.closePath(); };
  if (h.top === 'gypsy' || h.top === 'witch') { // vestido rodado
    const g = ctx.createLinearGradient(0, ty, 0, ty + th * 1.35);
    g.addColorStop(0, shade(h.topC, 30)); g.addColorStop(1, shade(h.topC, -30));
    if (PR) FO(g, () => { const yb = ty + th * 1.3; ctx.moveTo(-tw * 0.75, ty); ctx.bezierCurveTo(-tw * 0.95, ty + th * 0.3, -tw * 1.3, ty + th * 0.9, -tw * 1.35, yb); for (let i = 1; i <= 6; i++) ctx.quadraticCurveTo(-tw * 1.35 + (i - 0.5) * tw * 0.45, yb + s * 0.04, -tw * 1.35 + i * tw * 0.45, yb); ctx.bezierCurveTo(tw * 1.3, ty + th * 0.9, tw * 0.95, ty + th * 0.3, tw * 0.75, ty); ctx.closePath(); }, [tw * 0.35, 0]);
    else FO(g, () => { ctx.moveTo(-tw * 0.75, ty); ctx.lineTo(-tw * 1.35, ty + th * 1.3); for (let i = 0; i <= 6; i++) ctx.lineTo(-tw * 1.35 + i * tw * 0.45, ty + th * 1.3 + (i % 2 ? s * 0.03 : 0)); ctx.lineTo(tw * 0.75, ty); ctx.closePath(); }, [tw * 0.35, 0]);
    if (h.top === 'gypsy') { // babado e moedinhas
      ctx.fillStyle = h.topC2;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-tw * 0.7 + i * tw * 0.35, ty + th * 0.55, s * 0.017, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#ffffff88'; ctx.lineWidth = lw * 0.8;
      ctx.beginPath(); ctx.moveTo(-tw * 1.2, ty + th * 1.1); ctx.quadraticCurveTo(0, ty + th * 1.25, tw * 1.2, ty + th * 1.1); ctx.stroke();
    } else { // estrelinhas no vestido
      if (PR) { // premium: pregas da saia
        ctx.strokeStyle = 'rgba(20,5,40,0.32)'; ctx.lineWidth = Math.max(0.8, s * 0.009);
        for (const k of [-0.6, 0.02, 0.62]) { ctx.beginPath(); ctx.moveTo(tw * k * 0.55, ty + th * 0.4); ctx.quadraticCurveTo(tw * k * 0.85, ty + th * 0.85, tw * k * 1.15, ty + th * 1.28); ctx.stroke(); }
      }
      ctx.fillStyle = '#ffe9a0';
      for (const [sx2, sy2] of [[-0.6, 0.6], [0.5, 0.9], [-0.1, 1.1]]) { ctx.beginPath(); ctx.arc(tw * sx2, ty + th * sy2, s * 0.011, 0, Math.PI * 2); ctx.fill(); }
    }
  } else {
    const g = ctx.createLinearGradient(0, ty, 0, ty + th);
    g.addColorStop(0, shade(h.topC, 25)); g.addColorStop(1, shade(h.topC, -20));
    if (h.top === 'puffer') { // bobojaco: 3 gomos bem estufados (tubos com brilho em cima), passando da silhueta
      const n = 3, bh = th / n;
      for (let k = n - 1; k >= 0; k--) {
        const y0 = ty + k * bh - s * 0.008, hh = bh + s * 0.024, w = tw * (1.06 + 0.08 * Math.sin((k + 0.5) / n * Math.PI));
        const gg = ctx.createLinearGradient(0, y0, 0, y0 + hh);
        gg.addColorStop(0, shade(h.topC, 70)); gg.addColorStop(0.3, shade(h.topC, 22)); gg.addColorStop(1, shade(h.topC, -30));
        F(gg, () => RR(-w, y0, w * 2, hh, hh / 2));
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1, s * 0.013);
        ctx.beginPath(); ctx.moveTo(-w * 0.86, y0 + hh * 0.36); ctx.quadraticCurveTo(0, y0 + hh * 0.08, w * 0.86, y0 + hh * 0.36); ctx.stroke();
      }
    } else FO(g, torso, [tw * 0.32, th * 0.12]);
    ctx.save(); ctx.beginPath(); torso(); ctx.clip();
    if (h.top === 'mesh') { // redinha mostrando a pele
      const a0 = ctx.globalAlpha; ctx.fillStyle = h.skin; ctx.globalAlpha = a0 * 0.45; ctx.fillRect(-tw, ty, tw * 2, th); ctx.globalAlpha = a0;
      ctx.strokeStyle = '#0a0a0e'; ctx.lineWidth = Math.max(1, s * 0.008);
      for (let i = -6; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.035, ty); ctx.lineTo(i * s * 0.035 + th, ty + th); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i * s * 0.035, ty); ctx.lineTo(i * s * 0.035 - th, ty + th); ctx.stroke(); }
    } else if (h.top === 'fur') { // pelagem: peito bem clarinho
      if (!back) { ctx.fillStyle = h.topC2; ctx.beginPath(); ctx.ellipse(0, ty + th * 0.35, tw * 0.55, th * 0.75, 0, 0, Math.PI * 2); ctx.fill(); }
    } else if (h.top === 'animal') { // estampa de onça
      ctx.fillStyle = h.topC2;
      for (let i = 0; i < 9; i++) { const ax = -tw + ((i * 37) % 10) / 10 * tw * 2, ay = ty + ((i * 53) % 10) / 10 * th; ctx.beginPath(); ctx.ellipse(ax, ay, s * 0.02, s * 0.014, i, 0, Math.PI * 2); ctx.fill(); }
    } else if (h.top === 'leaf') { // camisa de folhas
      ctx.fillStyle = h.topC2;
      for (let i = 0; i < 7; i++) { const ax = -tw + ((i * 29) % 10) / 10 * tw * 2, ay = ty + ((i * 41) % 10) / 10 * th; ctx.beginPath(); ctx.ellipse(ax, ay, s * 0.025, s * 0.01, i * 0.9, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = h.topC2; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(0, ty + th); ctx.stroke();
    } else if (h.top === 'pride') { // camiseta branca com a bandeira trans no meio
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(0, ty - s * 0.005, s * 0.05, 0.3, Math.PI - 0.3); ctx.stroke(); // gola
      if (!back) {
        const fw = s * 0.12, fh = s * 0.075, fx = -fw / 2, fy = ty + th * 0.42;
        ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(fx, fy + i * fh / 5, fw, fh / 5 + 0.5); });
        ctx.strokeStyle = 'rgba(30,16,30,0.6)'; ctx.lineWidth = lw * 0.6; ctx.strokeRect(fx, fy, fw, fh);
      }
    } else if (h.top === 'vet') { // blusa com carinhas de cachorro e gato (veterinária)
      if (!back) {
        const r = s * 0.042, py = ty + th * 0.52, lw2 = Math.max(0.8, s * 0.008);
        // cachorro
        const dx = -tw * 0.45;
        ctx.fillStyle = '#8a5a32'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(dx + sx * r * 0.85, py + r * 0.1, r * 0.32, r * 0.62, sx * 0.35, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#d9a46a'; ctx.beginPath(); ctx.arc(dx, py, r * 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f4dcc0'; ctx.beginPath(); ctx.ellipse(dx, py + r * 0.32, r * 0.42, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1a1010'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(dx + sx * r * 0.3, py - r * 0.12, r * 0.11, 0, Math.PI * 2); ctx.fill(); }
        ctx.beginPath(); ctx.ellipse(dx, py + r * 0.18, r * 0.16, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff7a8a'; ctx.beginPath(); ctx.ellipse(dx, py + r * 0.52, r * 0.1, r * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        // gato
        const cx2 = tw * 0.45;
        ctx.fillStyle = '#f0a040';
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx2 + sx * r * 0.75, py - r * 0.2); ctx.lineTo(cx2 + sx * r * 0.62, py - r * 1.0); ctx.lineTo(cx2 + sx * r * 0.15, py - r * 0.65); ctx.closePath(); ctx.fill(); }
        ctx.beginPath(); ctx.arc(cx2, py, r * 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c86a20'; ctx.fillRect(cx2 - r * 0.08, py - r * 0.78, r * 0.16, r * 0.3);
        ctx.fillStyle = '#1a1010'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx2 + sx * r * 0.3, py - r * 0.08, r * 0.09, r * 0.15, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#ff7a8a'; ctx.beginPath(); ctx.moveTo(cx2 - r * 0.1, py + r * 0.15); ctx.lineTo(cx2 + r * 0.1, py + r * 0.15); ctx.lineTo(cx2, py + r * 0.27); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = lw2;
        for (const sx of [-1, 1]) for (const k of [-0.08, 0.1]) { ctx.beginPath(); ctx.moveTo(cx2 + sx * r * 0.25, py + r * 0.25); ctx.lineTo(cx2 + sx * r * 0.95, py + r * (0.18 + k * 2)); ctx.stroke(); }
        // patinha entre os dois
        ctx.fillStyle = h.topC2; ctx.beginPath(); ctx.arc(0, ty + th * 0.85, s * 0.013, 0, Math.PI * 2); ctx.fill();
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(k * s * 0.012, ty + th * 0.85 - s * 0.017 - (k ? 0 : s * 0.004), s * 0.006, 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (h.top === 'tee') { // camiseta larga com estampa
      if (!back) { ctx.fillStyle = h.topC2; ctx.beginPath(); ctx.arc(0, ty + th * 0.45, s * 0.04, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = h.topC; ctx.beginPath(); ctx.arc(s * 0.012, ty + th * 0.42, s * 0.03, 0, Math.PI * 2); ctx.fill(); }
    } else if (h.top === 'polo') { // polo com zíper prateado e gola aberta
      if (!back) {
        const zx = side * s * 0.025, y0 = ty + s * 0.04, vy = ty + s * 0.105, zb = ty + s * 0.17;
        ctx.fillStyle = h.skin; ctx.beginPath(); ctx.moveTo(zx - s * 0.05, y0); ctx.lineTo(zx + s * 0.05, y0); ctx.lineTo(zx, vy); ctx.closePath(); ctx.fill();
        for (const sx of [-1, 1]) F(shade(h.topC, 42), () => rpoly(ctx, [[zx + sx * s * 0.04, y0 - s * 0.01], [zx + sx * s * 0.115, y0 + s * 0.005], [zx + sx * s * 0.09, y0 + s * 0.06], [zx + sx * s * 0.02, y0 + s * 0.045]], 0.18)); // golinha
        ctx.strokeStyle = h.topC2; ctx.lineWidth = Math.max(1, s * 0.012);
        ctx.beginPath(); ctx.moveTo(zx - s * 0.04, y0); ctx.lineTo(zx, vy); ctx.lineTo(zx + s * 0.04, y0); ctx.moveTo(zx, vy); ctx.lineTo(zx, zb); ctx.stroke();
        ctx.fillStyle = h.topC2; ctx.fillRect(zx - s * 0.009, vy, s * 0.018, s * 0.03); // puxador
      }
    } else if (h.top === 'halter') { // tricô
      ctx.strokeStyle = h.topC2; ctx.lineWidth = lw;
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.05, ty); for (let k = 0; k < 6; k++) ctx.lineTo(i * s * 0.05 + (k % 2 ? s * 0.012 : -s * 0.012), ty + k * th / 5); ctx.stroke(); }
    } else if (h.top === 'sparkle') { // gola brilhante
      ctx.fillStyle = h.topC2; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.arc(i * s * 0.022, ty + s * 0.02 + Math.abs(i) * s * 0.004, s * 0.008, 0, Math.PI * 2); ctx.fill(); }
    } else if (h.top === 'puffer') { // zíper dourado
      if (!back) { ctx.strokeStyle = h.topC2; ctx.lineWidth = Math.max(1, s * 0.01); ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(0, ty + th + s * 0.01); ctx.stroke(); }
    }
    ctx.restore();
    if (PR && h.top !== 'puffer') { // premium: dobrinhas da roupa nas axilas e na cintura + gola
      ctx.strokeStyle = 'rgba(40,15,50,0.3)'; ctx.lineWidth = Math.max(0.8, s * 0.008);
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sx * tw * 0.84, ty + th * 0.2); ctx.quadraticCurveTo(sx * tw * 0.68, ty + th * 0.3, sx * tw * 0.55, ty + th * 0.27); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx * tw * 0.9, ty + th * 0.8); ctx.quadraticCurveTo(sx * tw * 0.72, ty + th * 0.74, sx * tw * 0.6, ty + th * 0.86); ctx.stroke();
      }
      if (!back && h.top === 'plain') { ctx.strokeStyle = shade(h.topC, -45); ctx.lineWidth = Math.max(1, s * 0.011); ctx.beginPath(); ctx.arc(0, ty - s * 0.012, s * 0.055, 0.35, Math.PI - 0.35); ctx.stroke(); }
    }
    if (!lite && h.top !== 'puffer') { // luz de borda (contraluz) no lado direito do tronco
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(0.8, s * 0.011);
      ctx.beginPath(); ctx.moveTo(tw * 0.74, ty + th * 0.18); ctx.quadraticCurveTo(tw * 0.93, ty + th * 0.5, tw * 0.85, ty + th * 0.9); ctx.stroke();
    }
    if (h.top === 'puffer') { // gola alta e fofinha
      const cg = ctx.createLinearGradient(0, ty - s * 0.035, 0, ty + s * 0.045);
      cg.addColorStop(0, shade(h.topC, 50)); cg.addColorStop(1, shade(h.topC, -10));
      F(cg, () => ctx.ellipse(0, ty + s * 0.006, tw * 0.52, s * 0.042, 0, 0, Math.PI * 2));
    }
  }
  // colares
  if (!back && h.chain && !h.pendant) { ctx.strokeStyle = '#e8d27a'; ctx.lineWidth = Math.max(1, s * 0.012); ctx.beginPath(); ctx.arc(0, ty - s * 0.01, s * 0.07, 0.4, Math.PI - 0.4); ctx.stroke(); }
  if (!back && h.pendant) { // corrente grossa descendo até o peito, com pingente dourado
    ctx.strokeStyle = '#e8c040'; ctx.lineWidth = Math.max(1.2, s * 0.017);
    ctx.beginPath(); ctx.moveTo(-s * 0.085, ty + s * 0.005); ctx.quadraticCurveTo(0, ty + s * 0.17, s * 0.085, ty + s * 0.005); ctx.stroke();
    F('#ffd54a', () => ctx.arc(0, ty + s * 0.1, s * 0.028, 0, Math.PI * 2));
    ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(-s * 0.008, ty + s * 0.092, s * 0.009, 0, Math.PI * 2); ctx.fill();
  }
  if (!back && h.moon) {
    ctx.strokeStyle = '#d8d8e8'; ctx.lineWidth = Math.max(1, s * 0.008); ctx.beginPath(); ctx.arc(0, ty - s * 0.01, s * 0.06, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.fillStyle = '#fff2a8'; ctx.beginPath(); ctx.arc(0, ty + s * 0.06, s * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = h.topC; ctx.beginPath(); ctx.arc(s * 0.014, ty + s * 0.052, s * 0.026, 0, Math.PI * 2); ctx.fill();
  }

  // sombra de contato da cabeça sobre o peito (logo abaixo do queixo)
  { // tingida com a cor da roupa (fica natural em roupa clara)
    const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.34; ctx.fillStyle = shade(h.topC, -70);
    ctx.beginPath(); ctx.ellipse(side * s * 0.02, s * 0.045, tw * 0.72, s * 0.032, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a0;
  }

  // braços (balançam andando; carregando alguém, o render.js desenha os braços para cima)
  if (!o.carry) for (const sx of [-1, 1]) {
    const sw = step * sx * 0.35;
    ctx.save(); ctx.translate(sx * tw * 0.95, ty + s * 0.03); const holds = h.holds && sx > 0 && !o.dead, ang = holds ? -0.95 + sw * 0.3 : sx * 0.25 + sw;
    ctx.rotate(ang);
    const can = () => { // latinha de energético (sem marca: só um raio)
      ctx.save(); ctx.translate(0, s * 0.122); ctx.rotate(-ang + 0.12);
      const cw = s * 0.036, y0 = -s * 0.085, y1 = s * 0.04;
      F('#cfd4de', () => RR(-cw * 0.82, y0 - s * 0.01, cw * 1.64, y1 - y0 + s * 0.02, s * 0.008));
      const cg = ctx.createLinearGradient(-cw, 0, cw, 0); cg.addColorStop(0, '#c8ff6a'); cg.addColorStop(0.35, '#a6f03a'); cg.addColorStop(1, '#5fae12');
      F(cg, () => RR(-cw, y0, cw * 2, y1 - y0, s * 0.01));
      ctx.fillStyle = '#1b1d2a'; ctx.beginPath(); const u = s * 0.028, by = y0 + s * 0.045; ctx.moveTo(u * 0.35, by - u * 1.1); ctx.lineTo(-u * 0.75, by + u * 0.2); ctx.lineTo(-u * 0.05, by + u * 0.2); ctx.lineTo(-u * 0.35, by + u * 1.1); ctx.lineTo(u * 0.75, by - u * 0.25); ctx.lineTo(u * 0.05, by - u * 0.25); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    const sleeve = ['tee', 'plain', 'leaf', 'pride', 'vet', 'witch', 'sparkle', 'fur', 'puffer', 'polo'].includes(h.top) ? h.topC : h.skin;
    const L = s * 0.1, w0 = s * 0.041, w1 = s * 0.028;
    const arm = () => { // ombro arredondado, braço afinando até o pulso
      ctx.moveTo(-w0, s * 0.012); ctx.bezierCurveTo(-w0, -w0 * 0.85, w0, -w0 * 0.85, w0, s * 0.012);
      ctx.bezierCurveTo(w0 * 1.06, L * 0.45, w1 * 1.12, L * 0.78, w1, L); ctx.quadraticCurveTo(0, L + w1 * 0.45, -w1, L);
      ctx.bezierCurveTo(-w1 * 1.12, L * 0.78, -w0 * 1.06, L * 0.45, -w0, s * 0.012); ctx.closePath();
    };
    if (PR && h.top !== 'puffer') {
      if (h.cat) { const ag = ctx.createLinearGradient(0, 0, 0, s * 0.13); ag.addColorStop(0, h.topC); ag.addColorStop(1, h.hands); F(ag, arm, [s * 0.014, s * 0.01]); }
      else if (h.shortSleeve) { // braço de pele + manguinha curta
        F(h.skin, arm, [s * 0.014, s * 0.01, CEL_SKIN]);
        ctx.save(); ctx.beginPath(); arm(); ctx.clip(); ctx.fillStyle = sleeve; ctx.fillRect(-w0 * 2, -w0 * 2, w0 * 4, w0 * 2 + s * 0.038);
        ctx.strokeStyle = olIn; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-w0 * 1.2, s * 0.036); ctx.quadraticCurveTo(0, s * 0.044, w0 * 1.2, s * 0.036); ctx.stroke(); ctx.restore();
        ctx.beginPath(); arm(); ctx.strokeStyle = olIn; ctx.lineWidth = lw; ctx.stroke();
      } else {
        F(sleeve, arm, [s * 0.014, s * 0.01, sleeve === h.skin ? CEL_SKIN : CEL_CLOTH]);
        if (sleeve !== h.skin) { ctx.strokeStyle = 'rgba(30,10,40,0.35)'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-w1 * 1.05, L - s * 0.016); ctx.quadraticCurveTo(0, L - s * 0.01, w1 * 1.05, L - s * 0.016); ctx.stroke(); } // punho
      }
      if (h.bracelet && sx < 0) F(h.bracelet, () => RR(-w1 * 1.15, L - s * 0.024, w1 * 2.3, s * 0.02, s * 0.009));
      const hc = h.hands || h.skin, hy2 = L + s * 0.022;
      if (holds) can();
      if (h.cat) F(hc, () => ctx.arc(0, hy2, s * 0.03, 0, Math.PI * 2));
      else { // mãozinha arredondada com polegar
        F(hc, () => ctx.ellipse(-sx * s * 0.024, hy2 - s * 0.008, s * 0.013, s * 0.016, -sx * 0.5, 0, Math.PI * 2));
        F(hc, () => ctx.ellipse(0, hy2, s * 0.028, s * 0.031, 0, 0, Math.PI * 2), [s * 0.008, s * 0.01, CEL_SKIN]);
      }
      ctx.restore(); continue;
    }
    if (h.top === 'puffer') { // manga acolchoada em dois gomos estufados
      for (const [yy, rx, ry] of [[0.088, 0.054, 0.042], [0.03, 0.062, 0.05]]) {
        const sg = ctx.createLinearGradient(0, s * (yy - ry), 0, s * (yy + ry));
        sg.addColorStop(0, shade(sleeve, 70)); sg.addColorStop(0.35, shade(sleeve, 20)); sg.addColorStop(1, shade(sleeve, -25));
        F(sg, () => ctx.ellipse(0, s * yy, s * rx, s * ry, 0, 0, Math.PI * 2));
      }
    } else if (h.cat) { // braço de pelo escurecendo até a patinha
      const ag = ctx.createLinearGradient(0, 0, 0, s * 0.15); ag.addColorStop(0, h.topC); ag.addColorStop(1, h.hands);
      F(ag, () => ctx.ellipse(0, s * 0.06, s * 0.038, s * 0.085, 0, 0, Math.PI * 2));
    } else if (h.shortSleeve) { // manga curta: braço de pele e a manguinha só no ombro
      F(h.skin, () => ctx.ellipse(0, s * 0.06, s * 0.034, s * 0.07, 0, 0, Math.PI * 2));
      F(sleeve, () => ctx.ellipse(0, s * 0.012, s * 0.046, s * 0.034, 0, 0, Math.PI * 2));
    } else F(sleeve, () => ctx.ellipse(0, s * 0.05, s * 0.04, s * 0.075, 0, 0, Math.PI * 2), [s * 0.016, s * 0.012]);
    if (h.bracelet && sx < 0) F(h.bracelet, () => RR(-s * 0.037, s * 0.07, s * 0.074, s * 0.02, s * 0.009)); // pulseira no pulso
    if (holds) can();
    F(h.hands || h.skin, () => ctx.arc(0, s * 0.12, s * 0.032, 0, Math.PI * 2), [s * 0.01, s * 0.012, CEL_SKIN]);
    ctx.restore();
  }

  // ---- cabeça ----
  ctx.save(); ctx.translate(side * s * 0.015, 0);
  // a cabeça balança de leve sobre o pescoço (atrasada em relação ao passo; parada, inclina devagar)
  if (!o.dead) { const nk = hy + HR * 0.9, tilt = moving ? -Math.sin(t * 14 - 0.6) * 0.035 : Math.sin(t * 1.3) * 0.025; ctx.translate(0, nk); ctx.rotate(tilt); ctx.translate(0, -nk); }
  if (h.face === 'round') { ctx.translate(0, hy); ctx.scale(1.08, 1); ctx.translate(0, -hy); } // rosto mais redondinho
  const hg = ctx.createRadialGradient(-HR * 0.4, hy - HR * 0.4, HR * 0.1, 0, hy, HR * 1.25);
  hg.addColorStop(0, shade(h.skin, PR ? 12 : 25)); hg.addColorStop(1, shade(h.skin, PR ? -8 : -25));
  // orelhas (com a conchinha de dentro)
  if (!back && !h.cat) for (const sx of [-1, 1]) {
    if (side === -sx) continue;
    F(h.skin, () => ctx.ellipse(sx * HR * 0.98, hy + HR * 0.08, HR * 0.17, HR * 0.22, 0, 0, Math.PI * 2));
    if (!lite) { ctx.fillStyle = 'rgba(150,60,60,0.22)'; ctx.beginPath(); ctx.ellipse(sx * HR * 1.0, hy + HR * 0.09, HR * 0.08, HR * 0.12, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  const fcy = hy + (h.face === 'round' ? HR * 0.04 : 0), fry = HR * (h.face === 'round' ? 1.0 : 0.95);
  // rosto com contorno externo um pouco mais grosso (silhueta mais legível no tamanho da partida)
  const faceP = () => ctx.ellipse(0, fcy, HR * 1.0, fry, 0, 0, Math.PI * 2);
  ctx.fillStyle = hg; ctx.beginPath(); faceP(); ctx.fill();
  if (PR) { // premium: sombra em dois tons no rosto + sombra que o cabelo/chapéu faz na testa
    cel(faceP, [HR * 0.2, HR * 0.14, CEL_SKIN]);
    if (!back && !h.cat) {
      ctx.save(); ctx.beginPath(); faceP(); ctx.clip(); ctx.translate(HR * 0.04, HR * 0.13);
      const sc = shade(h.skin, -34), SF = (fill, path) => { ctx.fillStyle = sc; ctx.beginPath(); path(); ctx.fill(); };
      SF.shadow = true; drawHairFront(ctx, h, hy, HR, s, back, side, SF, t);
      ctx.restore();
    }
  }
  ctx.beginPath(); faceP(); ctx.strokeStyle = ol; ctx.lineWidth = PR ? lwo : Math.max(1.5, lw * 1.35); ctx.stroke();
  if (!back) {
    if (h.earring) { ctx.fillStyle = '#d8d8e0'; ctx.beginPath(); ctx.arc(HR * 0.98, hy + HR * 0.32, s * 0.012, 0, Math.PI * 2); ctx.fill(); }
    drawFace(ctx, h, hy, HR, s, side, t, o, ol, lw, PR);
    // luz de borda (contraluz) no lado de baixo/direita do rosto (por cima da barba também)
    if (!lite) { ctx.strokeStyle = h.beard && h.beardStyle !== 'goatee' ? 'rgba(255,240,225,0.22)' : 'rgba(255,240,225,0.35)'; ctx.lineWidth = Math.max(0.8, s * 0.012); ctx.beginPath(); ctx.ellipse(0, fcy, HR * 0.86, fry * 0.86, 0, -0.05, Math.PI * 0.42); ctx.stroke(); }
  }
  drawHairFront(ctx, h, hy, HR, s, back, side, FO, t);
  if (back && !lite) { ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = Math.max(0.8, s * 0.012); ctx.beginPath(); ctx.ellipse(0, fcy, HR * 0.86, fry * 0.86, 0, -0.05, Math.PI * 0.42); ctx.stroke(); } // contraluz na nuca
  // argolas por cima do cabelo (ficam penduradas na orelha)
  if (!back && h.hoops) { ctx.strokeStyle = '#e8c860'; ctx.lineWidth = Math.max(1, s * 0.012); for (const sx of [-1, 1]) { if (side === -sx) continue; ctx.beginPath(); ctx.arc(sx * HR * 0.98, hy + HR * 0.55, s * 0.035, 0, Math.PI * 2); ctx.stroke(); } }
  ctx.restore();
  ctx.restore();
}

function drawFace(ctx, h, hy, HR, s, side, t, o, ol, lw, PR) {
  const lx = side * HR * 0.22;
  const ey = hy + HR * 0.08, ex = HR * 0.36;
  // piscada em 3 quadros: meio fechado -> fechado -> meio fechado (mais suave que abrir/fechar seco)
  const bp = Math.floor(t * 14 + 20) % 58, blink = bp === 0, half = bp === 1 || bp === 57, lite = artLite();
  if (h.cat) { // máscara escura do siamês: em volta dos olhos, nariz e focinho
    const mg = ctx.createRadialGradient(lx, hy + HR * 0.28, HR * 0.05, lx, hy + HR * 0.2, HR * 0.78);
    mg.addColorStop(0, h.point); mg.addColorStop(0.6, shade(h.point, 25)); mg.addColorStop(1, 'rgba(90,74,70,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(lx, hy + HR * 0.22, HR * 0.8, HR * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  }
  // sobrancelhas
  ctx.strokeStyle = shade(h.hair === '#e0b45a' ? '#9a7030' : h.hair, -10); ctx.lineCap = 'round';
  ctx.lineWidth = h.brows === 'thick' ? s * 0.03 : s * 0.016;
  if (h.brows !== 'none') for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(lx + sx * ex - HR * 0.16, ey - HR * 0.3 + (sx < 0 ? 0 : 0)); ctx.lineTo(lx + sx * ex + HR * 0.16, ey - HR * 0.33); ctx.stroke(); }
  for (const sx of [-1, 1]) {
    const cx = lx + sx * ex;
    if (o.dead) {
      ctx.strokeStyle = '#222'; ctx.lineWidth = s * 0.022;
      ctx.beginPath(); ctx.moveTo(cx - HR * 0.12, ey - HR * 0.12); ctx.lineTo(cx + HR * 0.12, ey + HR * 0.12); ctx.moveTo(cx + HR * 0.12, ey - HR * 0.12); ctx.lineTo(cx - HR * 0.12, ey + HR * 0.12); ctx.stroke();
    } else if (blink) {
      ctx.strokeStyle = '#222'; ctx.lineWidth = s * 0.018; ctx.beginPath(); ctx.arc(cx, ey, HR * 0.13, 0.2, Math.PI - 0.2); ctx.stroke();
    } else {
      if (half) { const pv = ey + HR * 0.14; ctx.save(); ctx.translate(cx, pv); ctx.scale(1, 0.42); ctx.translate(-cx, -pv); } // meio da piscada: olho achatado
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx, ey, HR * 0.18, HR * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      const ix = cx + side * HR * 0.04;
      if (PR) { // premium: sombra da pálpebra no branco do olho e íris em degradê com aro escuro
        ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(90,60,120,0.2)'; ctx.beginPath(); ctx.ellipse(cx, ey - HR * 0.2, HR * 0.24, HR * 0.13, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        const ig = ctx.createLinearGradient(0, ey - HR * 0.14, 0, ey + HR * 0.2);
        ig.addColorStop(0, shade(h.eye, -50)); ig.addColorStop(0.55, h.eye); ig.addColorStop(1, shade(h.eye, 45));
        ctx.fillStyle = ig;
      } else ctx.fillStyle = h.eye;
      ctx.beginPath(); ctx.ellipse(ix, ey + HR * 0.03, HR * 0.13, HR * 0.17, 0, 0, Math.PI * 2); ctx.fill();
      if (PR) { ctx.strokeStyle = shade(h.eye, -60); ctx.lineWidth = Math.max(0.7, s * 0.006); ctx.stroke(); }
      if (!lite) { ctx.fillStyle = shade(h.eye, 55); ctx.beginPath(); ctx.ellipse(ix, ey + HR * 0.13, HR * 0.085, HR * 0.05, 0, 0, Math.PI * 2); ctx.fill(); } // luz no fundo da íris
      ctx.fillStyle = '#120a10'; ctx.beginPath(); ctx.arc(ix, ey + HR * 0.04, HR * 0.07, 0, Math.PI * 2); ctx.fill();
      // reflexo principal grande + um secundário pequeno
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx - HR * 0.045, ey - HR * 0.05, HR * 0.065, HR * 0.075, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + HR * 0.065, ey + HR * 0.09, HR * 0.03, 0, Math.PI * 2); ctx.fill();
      // linha da pálpebra de cima (dá definição ao olho no tamanho pequeno)
      if (h.mood !== 'bored') { ctx.strokeStyle = '#2a1620'; ctx.lineWidth = Math.max(1, s * 0.013); ctx.beginPath(); ctx.ellipse(cx, ey, HR * 0.18, HR * 0.22, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
      if (PR && h.mood !== 'bored' && !h.noLash) { // premium: cílio de cima mais marcado com pontinha para fora + traço fino embaixo
        ctx.strokeStyle = '#2a1620'; ctx.lineWidth = Math.max(1.2, s * 0.02); ctx.beginPath();
        if (sx > 0) ctx.ellipse(cx, ey, HR * 0.185, HR * 0.225, 0, Math.PI * 1.32, Math.PI * 1.93);
        else ctx.ellipse(cx, ey, HR * 0.185, HR * 0.225, 0, Math.PI * 1.68, Math.PI * 1.07, true);
        ctx.lineTo(cx + sx * HR * 0.26, ey - HR * 0.12); ctx.stroke();
        ctx.strokeStyle = 'rgba(42,22,32,0.55)'; ctx.lineWidth = Math.max(0.7, s * 0.007); ctx.beginPath();
        ctx.ellipse(cx, ey, HR * 0.18, HR * 0.22, 0, sx > 0 ? Math.PI * 0.08 : Math.PI * 0.62, sx > 0 ? Math.PI * 0.38 : Math.PI * 0.92); ctx.stroke();
      }
      if (h.liner) { ctx.strokeStyle = '#120a10'; ctx.lineWidth = s * 0.016; ctx.beginPath(); ctx.moveTo(cx - sx * HR * 0.18, ey - HR * 0.1); ctx.quadraticCurveTo(cx, ey - HR * 0.26, cx + sx * HR * 0.2, ey - HR * 0.12); ctx.lineTo(cx + sx * HR * 0.34, ey - HR * 0.24); ctx.stroke(); }
      if (h.mood === 'bored') { // pálpebra caída pela metade: cara de tédio
        ctx.save(); ctx.beginPath(); ctx.ellipse(cx, ey, HR * 0.19, HR * 0.23, 0, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = h.lid; ctx.fillRect(cx - HR * 0.3, ey - HR * 0.3, HR * 0.6, HR * 0.31 + sx * HR * 0.02); ctx.restore();
        ctx.strokeStyle = '#2e2224'; ctx.lineWidth = s * 0.015; ctx.beginPath(); ctx.moveTo(cx - HR * 0.2, ey + HR * 0.01 - sx * HR * 0.01); ctx.lineTo(cx + HR * 0.2, ey + HR * 0.01 + sx * HR * 0.01); ctx.stroke();
      }
      if (h.lashes) { ctx.strokeStyle = '#120a10'; ctx.lineWidth = s * 0.01; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(cx + sx * HR * (0.05 + k * 0.06), ey - HR * 0.2); ctx.lineTo(cx + sx * HR * (0.1 + k * 0.08), ey - HR * 0.3); ctx.stroke(); } }
      if (half) ctx.restore();
    }
  }
  if (h.glasses) {
    ctx.strokeStyle = h.glasses; ctx.lineWidth = PR ? Math.max(0.6, s * 0.011) : Math.max(1.2, s * 0.016);
    const sq = h.glassesShape === 'square', cat = h.glassesShape === 'cateye', gw = HR * 0.29, gh = HR * 0.24;
    // gatinho: armação de senhora com a ponta de fora levantada
    const catLens = (cx, sx) => {
      ctx.moveTo(cx - sx * gw * 0.95, ey - gh * 0.55);
      ctx.quadraticCurveTo(cx, ey - gh * 1.0, cx + sx * gw * 1.25, ey - gh * 1.25);
      ctx.quadraticCurveTo(cx + sx * gw * 1.15, ey + gh * 0.9, cx + sx * gw * 0.1, ey + gh * 0.95);
      ctx.quadraticCurveTo(cx - sx * gw * 1.0, ey + gh * 0.9, cx - sx * gw * 0.95, ey - gh * 0.55);
      ctx.closePath();
    };
    const lens = (cx, sx) => cat ? catLens(cx, sx) : sq ? (ctx.roundRect ? ctx.roundRect(cx - gw, ey - gh, gw * 2, gh * 2, HR * 0.06) : ctx.rect(cx - gw, ey - gh, gw * 2, gh * 2)) : ctx.arc(cx, ey, HR * 0.27, 0, Math.PI * 2);
    if (sq || cat) ctx.lineWidth = PR ? Math.max(0.7, s * 0.014) : Math.max(1.5, s * 0.02);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (const sx of [-1, 1]) { ctx.beginPath(); lens(lx + sx * ex, sx); ctx.fill(); ctx.stroke(); }
    if (PR) { // premium: reflexo de luz nas lentes
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = Math.max(0.8, s * 0.008);
      for (const sx of [-1, 1]) { const gx = lx + sx * ex; ctx.beginPath(); ctx.moveTo(gx - gw * 0.6, ey - gh * 0.05); ctx.lineTo(gx - gw * 0.15, ey - gh * 0.65); ctx.moveTo(gx - gw * 0.35, ey + gh * 0.3); ctx.lineTo(gx + gw * 0.05, ey - gh * 0.2); ctx.stroke(); }
      ctx.restore();
    }
    if (cat) { ctx.fillStyle = '#ffe9a0'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(lx + sx * (ex + gw * 1.1), ey - gh * 1.05, HR * 0.045, 0, Math.PI * 2); ctx.fill(); } }
    if (h.glassesCord) { // cordinha dos óculos
      ctx.save(); ctx.strokeStyle = h.glassesCord; ctx.lineWidth = Math.max(0.8, s * 0.006);
      for (const sx of [-1, 1]) { if (side === -sx) continue; ctx.beginPath(); ctx.moveTo(lx + sx * (ex + gw * 1.1), ey); ctx.quadraticCurveTo(sx * HR * 1.15, hy + HR * 0.9, sx * HR * 0.55, hy + HR * 1.25); ctx.stroke(); }
      ctx.restore();
    }
    const half = sq ? gw : cat ? gw * 0.95 : HR * 0.27;
    ctx.beginPath(); ctx.moveTo(lx - ex + half, ey - (sq ? gh * 0.3 : 0)); ctx.lineTo(lx + ex - half, ey - (sq ? gh * 0.3 : 0)); ctx.stroke();
    // hastes até as orelhas
    for (const sx of [-1, 1]) { if (side === -sx) continue; ctx.beginPath(); ctx.moveTo(lx + sx * (ex + half), ey - (sq ? gh * 0.4 : 0)); ctx.lineTo(sx * HR * 0.93, ey - HR * 0.05); ctx.stroke(); }
  }
  // bochechas
  ctx.fillStyle = h.cat ? 'rgba(255,140,160,0.25)' : 'rgba(255,100,120,0.35)';
  if (!h.noBlush) for (const sx of [-1, 1]) {
    const bx = lx + sx * HR * (h.cat ? 0.72 : 0.58), by = hy + HR * 0.4, br = HR * (h.face === 'round' ? 0.19 : 0.15);
    if (PR) { // premium: blush esfumado
      const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br * 1.4);
      bg.addColorStop(0, 'rgba(255,90,115,0.5)'); bg.addColorStop(1, 'rgba(255,90,115,0)');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(bx, by, br * 1.4, br * 0.95, 0, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    ctx.beginPath(); ctx.ellipse(bx, by, br, HR * (h.face === 'round' ? 0.12 : 0.09), 0, 0, Math.PI * 2); ctx.fill();
  }
  if (h.cat) { // narizinho, boquinha em "w" e bigodes de gato
    ctx.fillStyle = '#2e2224'; ctx.beginPath(); ctx.moveTo(lx - HR * 0.1, hy + HR * 0.3); ctx.lineTo(lx + HR * 0.1, hy + HR * 0.3); ctx.lineTo(lx, hy + HR * 0.41); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(lx - HR * 0.03, hy + HR * 0.32, HR * 0.025, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e2224'; ctx.lineWidth = s * 0.012;
    ctx.beginPath(); ctx.moveTo(lx, hy + HR * 0.41); ctx.lineTo(lx, hy + HR * 0.47);
    if (h.mood === 'bored') { ctx.moveTo(lx - HR * 0.12, hy + HR * 0.53); ctx.quadraticCurveTo(lx, hy + HR * 0.49, lx + HR * 0.12, hy + HR * 0.53); } // boquinha reta, sem sorriso
    else { ctx.arc(lx - HR * 0.08, hy + HR * 0.47, HR * 0.08, 0, Math.PI * 0.85); ctx.moveTo(lx, hy + HR * 0.47); ctx.arc(lx + HR * 0.08, hy + HR * 0.47, HR * 0.08, Math.PI, Math.PI * 0.15, true); }
    ctx.stroke();
    if (o.dead) return;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(0.8, s * 0.006);
    for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(lx + sx * HR * 0.3, hy + HR * (0.42 + k * 0.04)); ctx.lineTo(lx + sx * HR * 0.95, hy + HR * (0.36 + k * 0.12)); ctx.stroke(); }
    return;
  }
  if (h.mole) { ctx.fillStyle = '#4a2418'; ctx.beginPath(); ctx.arc(lx + HR * 0.36, hy + HR * 0.55, HR * 0.03, 0, Math.PI * 2); ctx.fill(); } // pintinha
  // nariz
  ctx.fillStyle = shade(h.skin, -30);
  ctx.beginPath(); ctx.ellipse(lx, hy + HR * 0.33, HR * (h.nose === 'wide' ? 0.12 : 0.06), HR * 0.05, 0, 0, Math.PI * 2); ctx.fill();
  // barba
  if (h.beard) drawBeard(ctx, h, hy, HR, s, lx, ol, lw);
  // boca
  if (o.dead) { ctx.fillStyle = '#5a1a20'; ctx.beginPath(); ctx.ellipse(lx, hy + HR * 0.62, HR * 0.1, HR * 0.08, 0, 0, Math.PI * 2); ctx.fill(); }
  else if (h.smile === 'big') {
    ctx.fillStyle = '#5a1a20'; ctx.beginPath(); ctx.arc(lx, hy + HR * 0.56, HR * 0.2, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(lx - HR * 0.15, hy + HR * 0.56, HR * 0.3, HR * 0.06);
  } else {
    ctx.strokeStyle = h.lips || '#8a3a3a'; ctx.lineWidth = s * (h.lips ? 0.02 : 0.014);
    ctx.beginPath(); ctx.arc(lx, hy + HR * 0.5, HR * 0.13, 0.35, Math.PI - 0.35); ctx.stroke();
  }
}

// Barba no estilo das referências: forma sólida recortada no contorno do rosto (nunca vaza),
// sobe pelas costeletas, bigode ligado à barba e a boca aparecendo numa janelinha.
// beardStyle: 'full' (cheia), 'short' (aparada), 'light' (fininha, só no maxilar)
function drawBeard(ctx, h, hy, HR, s, lx, ol, lw) {
  const st = h.beardStyle || 'full';
  const round = h.face === 'round';
  const hcy = hy + (round ? HR * 0.04 : 0), hry = HR * (round ? 1.0 : 0.95);
  const head = () => ctx.ellipse(0, hcy, HR * 1.0, hry, 0, 0, Math.PI * 2);
  const Y = v => hy + HR * v;
  const cheek = st === 'full' ? 0.18 : st === 'short' ? 0.3 : 0.72;   // até onde sobe na bochecha
  const sbY = st === 'light' ? 0.22 : -0.3, sbX = st === 'light' ? 0.93 : 0.84; // costeleta (início e largura)
  const mT = st === 'light' ? 0.45 : 0.4;                                     // topo do bigode
  const big = h.smile === 'big';
  if (st === 'goatee') { // bigodinho fino + tufinho só no queixo
    ctx.save(); ctx.beginPath(); head(); ctx.clip();
    ctx.fillStyle = h.beard; ctx.globalAlpha *= 0.92;
    ctx.beginPath();
    ctx.moveTo(lx - HR * 0.24, Y(0.49));
    ctx.quadraticCurveTo(lx - HR * 0.12, Y(0.38), lx, Y(0.42));
    ctx.quadraticCurveTo(lx + HR * 0.12, Y(0.38), lx + HR * 0.24, Y(0.49));
    ctx.quadraticCurveTo(lx, Y(0.45), lx - HR * 0.24, Y(0.49));
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(lx - HR * 0.17, Y(0.98)); ctx.quadraticCurveTo(lx - HR * 0.2, Y(0.74), lx, Y(0.71));
    ctx.quadraticCurveTo(lx + HR * 0.2, Y(0.74), lx + HR * 0.17, Y(0.98)); ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = ol; ctx.lineWidth = lw; ctx.beginPath(); head(); ctx.stroke();
    return;
  }
  const shape = () => {
    ctx.moveTo(-HR * 1.2, Y(sbY)); ctx.lineTo(-HR * sbX, Y(sbY));                      // costeleta
    ctx.quadraticCurveTo(-HR * 0.8, Y(cheek + 0.15), lx - HR * 0.42, Y(0.52));          // linha da bochecha
    ctx.quadraticCurveTo(lx - HR * 0.3, Y(mT - 0.02), lx, Y(mT));                       // bigode
    ctx.quadraticCurveTo(lx + HR * 0.3, Y(mT - 0.02), lx + HR * 0.42, Y(0.52));
    ctx.quadraticCurveTo(HR * 0.8, Y(cheek + 0.15), HR * sbX, Y(sbY));
    ctx.lineTo(HR * 1.2, Y(sbY)); ctx.lineTo(HR * 1.2, Y(1.4)); ctx.lineTo(-HR * 1.2, Y(1.4)); ctx.closePath();
    // janelinha da boca
    if (big) ctx.ellipse(lx, Y(0.63), HR * 0.24, HR * 0.16, 0, 0, Math.PI * 2);
    else ctx.ellipse(lx, Y(0.57), HR * 0.18, HR * 0.075, 0, 0, Math.PI * 2);
  };
  ctx.save();
  ctx.beginPath(); head(); ctx.clip();                    // tudo fica dentro do rosto
  ctx.globalAlpha *= st === 'light' ? 0.85 : 1;
  const g = ctx.createLinearGradient(0, Y(-0.3), 0, Y(1.0));
  g.addColorStop(0, shade(h.beard, 12)); g.addColorStop(1, shade(h.beard, -10));
  ctx.fillStyle = g; ctx.beginPath(); shape(); ctx.fill('evenodd');
  if (st !== 'light') { // brilho suave e alguns fiozinhos
    ctx.save(); ctx.beginPath(); shape(); ctx.clip('evenodd');
    ctx.strokeStyle = shade(h.beard, 45); ctx.globalAlpha *= 0.35; ctx.lineWidth = Math.max(0.7, s * 0.006);
    for (let i = 0; i < 10; i++) { const fx = -0.7 + (i * 0.53 % 1.4), fy = 0.6 + ((i * 0.37) % 1) * 0.25; ctx.beginPath(); ctx.moveTo(fx * HR, Y(fy)); ctx.lineTo((fx + 0.02) * HR, Y(fy + 0.09)); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
  // contorno do rosto por cima, para a borda ficar limpa
  ctx.strokeStyle = ol; ctx.lineWidth = lw; ctx.beginPath(); head(); ctx.stroke();
}

function drawHairFront(ctx, h, hy, HR, s, back, side, F, t) {
  const c = h.hair, hl = shade(c, 45), lite = artLite(), SH = !!F.shadow, PR = !!F.pr && !SH; // SH: só a silhueta (sombra na testa)
  // cada cacho ganha um brilhinho em meia-lua no alto (luz vindo de cima/esquerda)
  const curls = (pts, r) => {
    for (const [px, py] of pts) {
      let cf = c;
      if (PR) { cf = ctx.createRadialGradient((px - r * 0.35) * HR, hy + (py - r * 0.4) * HR, 0, px * HR, hy + py * HR, r * HR); cf.addColorStop(0, shade(c, 38)); cf.addColorStop(1, c); } // cacho com volume
      F(cf, () => ctx.arc(px * HR, hy + py * HR, r * HR, 0, Math.PI * 2));
      if (PR) { // premium: cada cacho com volume (sombra embaixo/direita e um fio de luz na borda)
        const a0 = ctx.globalAlpha, cx0 = px * HR, cy0 = hy + py * HR;
        ctx.strokeStyle = 'rgba(15,0,20,0.35)'; ctx.lineWidth = r * HR * 0.3; ctx.beginPath(); ctx.arc(cx0, cy0, r * HR * 0.78, Math.PI * 0.05, Math.PI * 0.75); ctx.stroke();
        ctx.strokeStyle = shade(c, 80); ctx.globalAlpha = a0 * 0.4; ctx.lineWidth = Math.max(0.7, s * 0.006); ctx.beginPath(); ctx.arc(cx0, cy0, r * HR * 0.86, Math.PI * 0.1, Math.PI * 0.55); ctx.stroke();
        ctx.globalAlpha = a0;
      }
      if (!lite && !SH && py < 0.2) { const a0 = ctx.globalAlpha; ctx.strokeStyle = hl; ctx.globalAlpha = a0 * 0.55; ctx.lineWidth = Math.max(0.8, s * 0.011); ctx.beginPath(); ctx.arc(px * HR, hy + py * HR, r * HR * 0.62, Math.PI * 1.12, Math.PI * 1.5); ctx.stroke(); ctx.globalAlpha = a0; }
    }
  };
  switch (h.hairStyle) {
    case 'curlyFringe': // cachos caindo na testa, laterais curtas
      F(c, () => ctx.ellipse(0, hy - HR * 0.45, HR * 1.0, HR * 0.6, 0, Math.PI, 0));
      curls([[-0.75, -0.55], [-0.4, -0.85], [0, -0.95], [0.4, -0.85], [0.75, -0.55], [-0.5, -0.4], [-0.15, -0.35], [0.2, -0.38], [0.5, -0.3]], 0.26);
      if (back) curls([[-0.6, -0.1], [0, -0.05], [0.6, -0.1], [-0.3, 0.25], [0.3, 0.25]], 0.3);
      break;
    case 'buzz': { // quase raspado: sombra escura colada na cabeça (não aumenta o tamanho)
      if (SH) break;
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, hy, HR, HR * 0.95, 0, 0, Math.PI * 2); ctx.clip();
      const a0 = ctx.globalAlpha; ctx.fillStyle = c; ctx.globalAlpha = a0 * 0.82; ctx.beginPath();
      if (back) ctx.rect(-HR * 1.2, hy - HR * 1.2, HR * 2.4, HR * 2.2);
      else {
        const sx0 = side * HR * 0.12; // linha do cabelo acompanha o lado para onde olha
        ctx.moveTo(-HR * 1.2, hy + HR * 0.05); ctx.lineTo(-HR * 0.9, hy + HR * 0.05);
        ctx.quadraticCurveTo(-HR * 0.86, hy - HR * 0.42, sx0 - HR * 0.55, hy - HR * 0.5);
        ctx.quadraticCurveTo(sx0, hy - HR * 0.56, sx0 + HR * 0.55, hy - HR * 0.5);
        ctx.quadraticCurveTo(HR * 0.86, hy - HR * 0.42, HR * 0.9, hy + HR * 0.05);
        ctx.lineTo(HR * 1.2, hy + HR * 0.05); ctx.lineTo(HR * 1.2, hy - HR * 1.2); ctx.lineTo(-HR * 1.2, hy - HR * 1.2); ctx.closePath();
      }
      ctx.fill();
      ctx.globalAlpha = a0 * 0.18; ctx.fillStyle = '#ffffff'; // textura de fio curtinho
      for (let i = 0; i < 18; i++) { const px = -0.8 + ((i * 0.37) % 1.6), py = -0.9 + ((i * 0.61) % 0.45); ctx.beginPath(); ctx.arc(px * HR, hy + py * HR, HR * 0.025, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = a0 * 0.3; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.016; // brilho suave no alto
      ctx.beginPath(); ctx.arc(-HR * 0.15, hy - HR * 0.2, HR * 0.62, Math.PI * 1.2, Math.PI * 1.45); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(30,16,30,0.85)'; ctx.lineWidth = Math.max(1, s * 0.022); ctx.beginPath(); ctx.ellipse(0, hy, HR, HR * 0.95, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'curlyBig': // cabelão cacheado, alto e volumoso, com a franja de cachinhos na testa
      {
        const M = [[-1.05, -0.12, 0.25], [1.05, -0.12, 0.25], [-1.17, -0.5, 0.27], [1.17, -0.5, 0.27], [-1.05, -0.88, 0.29], [1.05, -0.9, 0.27], [-0.76, -1.17, 0.29], [0.72, -1.2, 0.3], [-0.36, -1.33, 0.27], [0.34, -1.36, 0.27], [0, -1.38, 0.29],
          [-0.78, -0.5, 0.21], [0.8, -0.5, 0.21], [-0.52, -0.6, 0.18], [-0.24, -0.65, 0.17], [0.04, -0.63, 0.19], [0.32, -0.66, 0.17], [0.56, -0.6, 0.18]];
        if (back) M.push([-0.8, -0.02, 0.3], [0.8, -0.02, 0.3], [-0.45, -0.25, 0.42], [0.45, -0.25, 0.42], [0, -0.3, 0.4], [-0.5, 0.35, 0.3], [0.5, 0.35, 0.3], [0, 0.45, 0.3], [-0.25, 0.05, 0.4], [0.25, 0.05, 0.4]);
        const mass = () => { for (const [px, py, r] of M) { ctx.moveTo((px + r) * HR, hy + py * HR); ctx.arc(px * HR, hy + py * HR, r * HR, 0, Math.PI * 2); } ctx.moveTo(HR * 1.0, hy - HR * 0.9); ctx.ellipse(0, hy - HR * 0.9, HR * 1.0, HR * 0.4, 0, 0, Math.PI * 2); };
        if (SH) { F(c, mass); break; }
        // contorno só em volta do cabelo inteiro (sem risco entre os cachos)
        ctx.strokeStyle = 'rgba(34,18,34,0.95)'; ctx.lineWidth = PR ? Math.max(1.4, s * 0.027) : Math.max(2, s * 0.05); ctx.beginPath(); mass(); ctx.stroke();
        const mg = ctx.createRadialGradient(-HR * 0.4, hy - HR * 1.2, HR * 0.1, 0, hy - HR * 0.7, HR * 1.5); mg.addColorStop(0, shade(c, 30)); mg.addColorStop(1, c);
        ctx.fillStyle = mg; ctx.beginPath(); mass(); ctx.fill();
        // cachinhos soltos: voltinhas claras e escuras espalhadas
        const curl = (px, py, r, rot, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(px * HR, hy + py * HR, r * HR, rot, rot + Math.PI * 1.15); ctx.arc((px + Math.cos(rot + Math.PI * 1.15) * r * 0.45) * HR, hy + (py + Math.sin(rot + Math.PI * 1.15) * r * 0.45) * HR, r * 0.55 * HR, rot + Math.PI * 1.15, rot + Math.PI * 1.9); ctx.stroke(); };
        M.forEach(([px, py, r], i) => { curl(px, py + 0.02, r * 0.66, i * 1.7 + 2.4, shade(c, 62), Math.max(0.7, s * 0.0095)); });
        [[-0.55, -0.86, 0.17], [-0.2, -1.0, 0.18], [0.18, -0.98, 0.17], [0.54, -0.86, 0.18], [0.0, -0.84, 0.13]].forEach(([px, py, r], i) => curl(px, py, r, i * 2.1 + 3, shade(c, i % 2 ? 48 : 70), Math.max(0.7, s * 0.0095)));
      }
      break;
    case 'curlyShort': // cachos curtos e volumosos
      curls([[-0.85, -0.35], [-0.6, -0.75], [-0.2, -0.95], [0.2, -0.95], [0.6, -0.75], [0.85, -0.35], [-0.35, -0.55], [0.1, -0.6], [0.45, -0.5]], 0.28);
      if (back) curls([[-0.6, 0], [0, 0.05], [0.6, 0], [-0.3, 0.3], [0.3, 0.3]], 0.32);
      break;
    case 'shortSide':
      F(c, () => { ctx.ellipse(0, hy - HR * 0.3, HR * 1.02, HR * 0.72, 0, Math.PI * 1.02, -0.02); ctx.quadraticCurveTo(HR * 0.4, hy - HR * 0.75, -HR * 0.5, hy - HR * 0.4); ctx.closePath(); });
      if (back) F(c, () => ctx.ellipse(0, hy, HR * 1.0, HR * 0.95, 0, 0, Math.PI * 2));
      break;
    case 'catEars': // orelhas de gato escuras (pontas do siamês)
      if (SH) break;
      for (const sx of [-1, 1]) {
        const eg = ctx.createLinearGradient(0, hy - HR * 0.4, 0, hy - HR * 1.4); eg.addColorStop(0, shade(c, 40)); eg.addColorStop(1, c);
        F(eg, () => { ctx.moveTo(sx * HR * 0.22, hy - HR * 0.82); ctx.quadraticCurveTo(sx * HR * 0.55, hy - HR * 1.2, sx * HR * 0.88, hy - HR * 1.42); ctx.quadraticCurveTo(sx * HR * 1.05, hy - HR * 0.9, sx * HR * 0.97, hy - HR * 0.32); ctx.quadraticCurveTo(sx * HR * 0.6, hy - HR * 0.75, sx * HR * 0.22, hy - HR * 0.82); ctx.closePath(); });
        if (!back) { ctx.fillStyle = '#c99a9a'; ctx.beginPath(); ctx.moveTo(sx * HR * 0.42, hy - HR * 0.82); ctx.quadraticCurveTo(sx * HR * 0.62, hy - HR * 1.08, sx * HR * 0.84, hy - HR * 1.22); ctx.quadraticCurveTo(sx * HR * 0.92, hy - HR * 0.9, sx * HR * 0.88, hy - HR * 0.55); ctx.closePath(); ctx.fill(); }
      }
      break;
    case 'sidePart': // curto, repartido de lado, topete penteado para o outro lado
      if (back) { F(c, () => ctx.ellipse(0, hy - HR * 0.05, HR * 1.02, HR * 0.92, 0, 0, Math.PI * 2)); break; }
      F(c, () => {
        ctx.moveTo(-HR * 0.98, hy - HR * 0.05);
        ctx.bezierCurveTo(-HR * 1.1, hy - HR * 1.3, HR * 1.12, hy - HR * 1.4, HR * 1.0, hy - HR * 0.1);
        ctx.quadraticCurveTo(HR * 0.88, hy - HR * 0.45, HR * 0.5, hy - HR * 0.52);
        ctx.quadraticCurveTo(-HR * 0.1, hy - HR * 0.6, -HR * 0.42, hy - HR * 0.72);   // franja indo para a direita
        ctx.quadraticCurveTo(-HR * 0.72, hy - HR * 0.58, -HR * 0.82, hy - HR * 0.3);
        ctx.lineTo(-HR * 0.84, hy - HR * 0.05);
        ctx.closePath();
      });
      if (SH) break;
      // risca lateral e mechas penteadas
      ctx.strokeStyle = shade(c, -45); ctx.lineWidth = Math.max(1, s * 0.012);
      ctx.beginPath(); ctx.moveTo(-HR * 0.42, hy - HR * 0.74); ctx.quadraticCurveTo(-HR * 0.48, hy - HR * 0.86, -HR * 0.4, hy - HR * 0.94); ctx.stroke();
      ctx.strokeStyle = shade(c, 35); ctx.lineWidth = Math.max(1, s * 0.009);
      for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.moveTo(-HR * (0.25 - k * 0.05), hy - HR * (0.92 - k * 0.12)); ctx.quadraticCurveTo(HR * (0.35 + k * 0.1), hy - HR * (0.95 - k * 0.1), HR * (0.8 - k * 0.05), hy - HR * (0.45 - k * 0.02)); ctx.stroke(); }
      break;
    case 'bangsLong': // franja reta
      F(c, () => { ctx.ellipse(0, hy - HR * 0.2, HR * 1.08, HR * 0.85, 0, Math.PI, 0); ctx.lineTo(HR * 1.08, hy + HR * 0.3); ctx.lineTo(HR * 0.85, hy - HR * 0.25); ctx.lineTo(-HR * 0.85, hy - HR * 0.25); ctx.lineTo(-HR * 1.08, hy + HR * 0.3); ctx.closePath(); });
      if (back) F(c, () => ctx.ellipse(0, hy, HR * 1.08, HR * 1.0, 0, 0, Math.PI * 2));
      break;
    case 'midBangs': // liso, com franja reta cortada na metade da testa
      F(c, () => {
        ctx.ellipse(0, hy - HR * 0.2, HR * 1.08, HR * 0.85, 0, Math.PI, 0);
        ctx.lineTo(HR * 1.08, hy + HR * 0.45); ctx.lineTo(HR * 0.88, hy - HR * 0.3); ctx.lineTo(HR * 0.8, hy - HR * 0.47);
        for (let i = 1; i <= 8; i++) ctx.lineTo(HR * (0.8 - i * 0.2), hy - HR * (i % 2 ? 0.43 : 0.48)); // pontinhas da franja
        ctx.lineTo(-HR * 0.88, hy - HR * 0.3); ctx.lineTo(-HR * 1.08, hy + HR * 0.45);
        ctx.closePath();
      });
      if (back) F(c, () => ctx.ellipse(0, hy, HR * 1.08, HR * 1.0, 0, 0, Math.PI * 2));
      else if (!SH) { // fios da franja
        ctx.strokeStyle = shade(c, 40); ctx.lineWidth = Math.max(0.8, s * 0.008);
        for (const k of [-0.45, -0.1, 0.25, 0.55]) { ctx.beginPath(); ctx.moveTo(HR * (k - 0.05), hy - HR * 0.82); ctx.quadraticCurveTo(HR * k, hy - HR * 0.65, HR * (k + 0.02), hy - HR * 0.5); ctx.stroke(); }
      }
      break;
    case 'longMiddle': case 'longSide': case 'longWavy':
      F(c, () => {
        ctx.ellipse(0, hy - HR * 0.15, HR * 1.08, HR * 0.9, 0, Math.PI, 0);
        ctx.lineTo(HR * 1.08, hy + HR * 0.4);
        if (h.hairStyle === 'longSide') { ctx.quadraticCurveTo(HR * 0.7, hy - HR * 0.6, -HR * 0.3, hy - HR * 0.55); ctx.quadraticCurveTo(-HR * 0.8, hy - HR * 0.4, -HR * 1.08, hy + HR * 0.4); }
        else { ctx.quadraticCurveTo(HR * 0.6, hy - HR * 0.5, 0, hy - HR * 0.75); ctx.quadraticCurveTo(-HR * 0.6, hy - HR * 0.5, -HR * 1.08, hy + HR * 0.4); }
        ctx.closePath();
      }, [HR * 0.14, HR * 0.08, 'rgba(30,0,40,0.22)']);
      if (back) F(c, () => ctx.ellipse(0, hy, HR * 1.08, HR * 1.0, 0, 0, Math.PI * 2));
      else if (PR) { // premium: mechas desenhadas
        ctx.strokeStyle = shade(c, -38); ctx.lineWidth = Math.max(0.8, s * 0.009);
        for (const sx of [-1, 1]) for (const k of [0, 1]) { ctx.beginPath(); ctx.moveTo(sx * HR * (0.12 + k * 0.3), hy - HR * (0.8 - k * 0.1)); ctx.quadraticCurveTo(sx * HR * (0.72 + k * 0.1), hy - HR * (0.55 - k * 0.12), sx * HR * (0.97 + k * 0.03), hy + HR * (0.05 + k * 0.15)); ctx.stroke(); }
      }
      break;
    case 'wavyBob': // loiro ondulado na altura do ombro
      F(c, () => ctx.ellipse(0, hy - HR * 0.25, HR * 1.1, HR * 0.8, 0, Math.PI, 0));
      for (const sx of [-1, 1]) curls([[sx * 1.0, 0.05], [sx * 1.05, 0.45], [sx * 0.85, 0.8]], 0.3);
      curls([[-0.5, -0.65], [0, -0.78], [0.5, -0.65]], 0.3);
      if (back) F(c, () => ctx.ellipse(0, hy + HR * 0.1, HR * 1.1, HR * 1.0, 0, 0, Math.PI * 2));
      break;
    case 'cap': { // boné de aba (copa justa na cabeça + aba para frente)
      if (SH) break;
      // cabelo curtinho aparecendo dos lados / atrás
      if (back) F(c, () => ctx.ellipse(0, hy + HR * 0.05, HR * 0.97, HR * 0.85, 0, 0, Math.PI * 2));
      else for (const sx of [-1, 1]) F(c, () => ctx.ellipse(sx * HR * 0.86, hy - HR * 0.22, HR * 0.17, HR * 0.3, 0, 0, Math.PI * 2));
      const cy = hy - HR * 0.36;                     // borda de baixo da copa
      const cg = ctx.createLinearGradient(0, hy - HR * 1.2, 0, cy);
      cg.addColorStop(0, shade(h.cap, 30)); cg.addColorStop(1, shade(h.cap, -10));
      const crown = () => { ctx.moveTo(-HR * 1.0, cy); ctx.bezierCurveTo(-HR * 1.05, hy - HR * 1.25, HR * 1.05, hy - HR * 1.25, HR * 1.0, cy); ctx.quadraticCurveTo(0, cy + HR * 0.12, -HR * 1.0, cy); ctx.closePath(); };
      F(cg, crown);
      // costuras dos gomos
      ctx.save(); ctx.beginPath(); crown(); ctx.clip();
      ctx.strokeStyle = shade(h.cap, -40); ctx.lineWidth = Math.max(1, s * 0.008);
      for (const k of [-0.45, 0.45]) { ctx.beginPath(); ctx.moveTo(0, hy - HR * 1.08); ctx.quadraticCurveTo(k * HR * 1.1, hy - HR * 0.85, k * HR * 1.25, cy + HR * 0.05); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = shade(h.cap, -20); ctx.beginPath(); ctx.arc(0, hy - HR * 1.08, HR * 0.09, 0, Math.PI * 2); ctx.fill(); // botão
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.ellipse(-HR * 0.42, hy - HR * 0.86, HR * 0.26, HR * 0.1, -0.45, 0, Math.PI * 2); ctx.fill(); // brilho na copa
      if (!back) {
        if (side === 0) { // aba vista de frente: faixa curva por cima da testa
          F(shade(h.cap, -35), () => { ctx.moveTo(-HR * 1.08, cy - HR * 0.02); ctx.quadraticCurveTo(0, cy + HR * 0.12, HR * 1.08, cy - HR * 0.02); ctx.quadraticCurveTo(HR * 0.9, cy + HR * 0.32, 0, cy + HR * 0.34); ctx.quadraticCurveTo(-HR * 0.9, cy + HR * 0.32, -HR * 1.08, cy - HR * 0.02); ctx.closePath(); });
          ctx.strokeStyle = shade(h.cap, 15); ctx.lineWidth = Math.max(1, s * 0.01);
          ctx.beginPath(); ctx.moveTo(-HR * 0.9, cy + HR * 0.08); ctx.quadraticCurveTo(0, cy + HR * 0.26, HR * 0.9, cy + HR * 0.08); ctx.stroke();
        } else { // aba de lado apontando para onde anda
          F(shade(h.cap, -25), () => { ctx.moveTo(side * HR * 0.6, cy - HR * 0.05); ctx.quadraticCurveTo(side * HR * 1.55, cy - HR * 0.02, side * HR * 1.5, cy + HR * 0.12); ctx.quadraticCurveTo(side * HR * 1.1, cy + HR * 0.18, side * HR * 0.6, cy + HR * 0.1); ctx.closePath(); });
        }
        // sigla bordada na frente
        if (h.capText) {
          ctx.save(); ctx.translate(side * HR * 0.32, hy - HR * 0.66); if (side) ctx.scale(0.75, 1);
          ctx.font = `900 ${HR * 0.36}px "Segoe UI", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineJoin = 'round'; ctx.strokeStyle = shade(h.cap, -50); ctx.lineWidth = Math.max(1, HR * 0.07); ctx.strokeText(h.capText, 0, 0);
          ctx.fillStyle = '#fff'; ctx.fillText(h.capText, 0, 0);
          ctx.restore();
        }
      } else { // aba aparecendo atrás? não: fecho do boné
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, cy - HR * 0.08, HR * 0.25, HR * 0.1, 0, Math.PI, 0); ctx.fill();
      }
      break;
    }
    case 'straightBob': // liso, passando dos ombros, com franja de lado
      F(c, () => {
        ctx.ellipse(0, hy - HR * 0.15, HR * 1.1, HR * 0.92, 0, Math.PI, 0);
        ctx.lineTo(HR * 1.2, hy + HR * 1.2); ctx.quadraticCurveTo(HR * 1.02, hy + HR * 1.32, HR * 0.84, hy + HR * 1.2);
        ctx.lineTo(HR * 0.86, hy - HR * 0.05);
        ctx.quadraticCurveTo(HR * 0.8, hy - HR * 0.45, HR * 0.15, hy - HR * 0.55);
        ctx.quadraticCurveTo(-HR * 0.55, hy - HR * 0.5, -HR * 0.86, hy - HR * 0.05);
        ctx.lineTo(-HR * 0.84, hy + HR * 1.2); ctx.quadraticCurveTo(-HR * 1.02, hy + HR * 1.32, -HR * 1.2, hy + HR * 1.2);
        ctx.closePath();
      });
      if (!SH) ctx.strokeStyle = shade(c, -25), ctx.lineWidth = Math.max(1, s * 0.008);
      if (!SH) for (const sx of [-1, 1]) for (const k of [0.95, 1.05]) { ctx.beginPath(); ctx.moveTo(sx * HR * k, hy - HR * 0.1); ctx.lineTo(sx * HR * (k + 0.06), hy + HR * 1.15); ctx.stroke(); }
      if (back) F(c, () => ctx.ellipse(0, hy + HR * 0.05, HR * 1.1, HR * 1.0, 0, 0, Math.PI * 2));
      break;
  }
  // brilho do cabelo
  if (!SH && h.hairStyle !== 'cap' && h.hairStyle !== 'catEars' && h.hairStyle !== 'buzz') {
    // faixa de brilho (halo): uma luz larga e suave + um fio de luz forte por cima
    const a0 = ctx.globalAlpha, curly = h.hairStyle === 'curlyShort' || h.hairStyle === 'curlyFringe' || h.hairStyle === 'curlyBig';
    const bx = -HR * 0.2, by = hy - HR * 0.3;
    ctx.strokeStyle = hl;
    if (!lite && !curly) { ctx.globalAlpha = a0 * 0.22; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(bx, by, HR * 0.62, Math.PI * 1.1, Math.PI * 1.52); ctx.stroke(); }
    if (!curly || lite) { // (nos cacheados o brilho fica em cada cacho; no modo leve, uma faixa só)
      ctx.globalAlpha = a0 * 0.6; ctx.lineWidth = s * 0.016;
      ctx.beginPath(); ctx.arc(bx, by, HR * 0.64, Math.PI * 1.17, Math.PI * 1.43); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = a0 * 0.7; ctx.beginPath(); ctx.arc(bx + Math.cos(Math.PI * 1.46) * HR * 0.64, by + Math.sin(Math.PI * 1.46) * HR * 0.64, s * 0.008, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = a0;
  }
  if (h.rose && !back && !SH) { // rosa no cabelo
    const rx = HR * 0.75, ry = hy - HR * 0.65;
    F('#3a8a3a', () => ctx.ellipse(rx - HR * 0.2, ry + HR * 0.1, HR * 0.15, HR * 0.07, -0.5, 0, Math.PI * 2));
    F('#d4102a', () => ctx.arc(rx, ry, HR * 0.22, 0, Math.PI * 2));
    ctx.strokeStyle = '#8a0010'; ctx.lineWidth = s * 0.01; ctx.beginPath(); ctx.arc(rx, ry, HR * 0.12, 0, Math.PI * 1.6); ctx.stroke();
  }
  if (h.hat === 'witch') { // chapéu de bruxa
    F('#2a1440', () => ctx.ellipse(0, hy - HR * 0.55, HR * 1.45, HR * 0.3, -0.05, 0, Math.PI * 2), [0, HR * 0.12, 'rgba(0,0,0,0.3)']);
    F('#3a1d5c', () => { ctx.moveTo(-HR * 0.75, hy - HR * 0.6); ctx.quadraticCurveTo(-HR * 0.2, hy - HR * 1.6, HR * 0.5 + Math.sin(t * 2) * HR * 0.1, hy - HR * 2.1); ctx.quadraticCurveTo(HR * 0.3, hy - HR * 1.3, HR * 0.75, hy - HR * 0.6); ctx.closePath(); }, [HR * 0.3, 0, 'rgba(10,0,25,0.3)']);
    if (SH) return;
    ctx.fillStyle = '#e8742a'; ctx.fillRect(-HR * 0.72, hy - HR * 0.78, HR * 1.44, HR * 0.16);
    ctx.fillStyle = '#fff2a8'; ctx.beginPath(); ctx.arc(HR * 0.2, hy - HR * 1.1, HR * 0.1, 0, Math.PI * 2); ctx.fill();
    // brilho na aba e no cone do chapéu
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(1, s * 0.014);
    ctx.beginPath(); ctx.moveTo(-HR * 0.5, hy - HR * 0.82); ctx.quadraticCurveTo(-HR * 0.15, hy - HR * 1.5, HR * 0.3, hy - HR * 1.82); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, hy - HR * 0.55, HR * 1.3, HR * 0.22, -0.05, Math.PI * 1.08, Math.PI * 1.4); ctx.stroke();
  }
}
