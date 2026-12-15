// Guarda o jogo no aparelho para abrir até sem internet (e sem o computador ligado).
// - Com internet, abre sempre a versão mais nova do site (ou do computador, no JOGAR ONLINE);
//   a cópia guardada só entra sem internet ou se a resposta demorar mais de 3 segundos.
// - Com o jogo aberto, o botão "Atualizar o jogo" aparece na tela inicial quando sai versão nova
//   (js/instalar.js compara com o arquivo versao.txt do site).
const CACHE = 'kabum-v11';
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'icones/icone-192.png', 'icones/icone-512.png', 'icones/icone-512-mask.png', 'icones/icone-180.png',
  'js/input.js', 'js/audio.js', 'js/characters.js', 'js/humans.js', 'js/arenas.js', 'js/game.js', 'js/ai.js',
  'js/scenery.js', 'js/mounts.js', 'js/render.js', 'js/ui.js', 'js/menus.js', 'js/menus2.js', 'js/menus3.js',
  'js/toque.js', 'js/online.js', 'js/instalar.js', 'js/personalizar.js', 'js/main.js',
];
const FIXO = /\.github\.io$/i.test(self.location.hostname);
const ROOT = new URL('./', self.location).pathname;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f =>
    fetch(f, { cache: 'no-cache' }).then(r => r.ok && c.put(f, r)).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// a página inicial é guardada sempre com o mesmo nome ('./'), com ou sem "index.html" no endereço
function keyOf(req) {
  const u = new URL(req.url);
  if (req.mode === 'navigate' && (u.pathname === ROOT || u.pathname === ROOT + 'index.html')) return './';
  return u.pathname.startsWith(ROOT) ? u.pathname.slice(ROOT.length) : null;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  const key = keyOf(req);
  if (!key || !FILES.includes(key)) { // controle do celular, /info, /ws etc.: direto pela rede
    if (req.mode === 'navigate') e.respondWith(fetch(req).catch(() => offline()));
    return;
  }
  // Com internet: sempre a versão nova do site (espera até 3 s). Sem internet ou muito lenta:
  // a cópia guardada (e a nova continua baixando por trás para a próxima vez).
  e.respondWith(caches.open(CACHE).then(async c => {
    const saved = await c.match(key);
    const fresh = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    if (!saved) { try { return await fresh; } catch (err) { return req.mode === 'navigate' ? offline() : Response.error(); } }
    e.waitUntil(fresh.catch(() => {}));
    const late = new Promise(ok => setTimeout(() => ok(null), 3000));
    const r = await Promise.race([fresh.then(x => x.ok ? x : null, () => null), late]);
    if (r) return r;
    if (FIXO) fresh.then(x => { if (x.ok && changed(saved, x)) tell(); }).catch(() => {}); // chegou depois: avisa o botão "Atualizar"
    return saved;
  }));
});

// ---- aviso de versão nova ----
// Quando um arquivo baixado por trás é diferente do guardado, avisa o jogo aberto, que mostra o
// botão "Atualizar" na tela inicial. O jogo também pede uma conferência de vez em quando ('conferir'),
// para quem deixa o app aberto muito tempo.
function changed(a, b) {
  const ea = a.headers.get('etag'), eb = b.headers.get('etag');
  if (ea && eb) return ea !== eb;
  const la = a.headers.get('last-modified'), lb = b.headers.get('last-modified');
  return !!(la && lb && la !== lb);
}
function tell() {
  return self.clients.matchAll({ includeUncontrolled: true, type: 'window' })
    .then(cs => cs.forEach(cl => cl.postMessage({ kabum: 'nova-versao' })));
}
self.addEventListener('message', e => {
  if (!FIXO || !e.data || e.data.kabum !== 'conferir') return;
  e.waitUntil(caches.open(CACHE).then(async c => {
    let novo = false;
    await Promise.all(FILES.map(async f => {
      try {
        const saved = await c.match(f), r = await fetch(f, { cache: 'no-cache' });
        if (!r.ok) return;
        if (!saved || changed(saved, r)) { await c.put(f, r.clone()); if (saved) novo = true; }
      } catch (err) {}
    }));
    if (novo) await tell();
  }));
});

function offline() {
  return new Response(
    '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0e1a;color:#fff;font-family:sans-serif;text-align:center;padding:24px;box-sizing:border-box">' +
    '<div><h1 style="color:#ffd23a">KABUM! Arena</h1><p>Não deu para abrir o jogo agora.</p>' +
    '<p>Abra uma vez com internet para o jogo ficar guardado no aparelho.</p>' +
    '<p><a style="color:#21d4fd" href="./">Tentar de novo</a></p></div>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
