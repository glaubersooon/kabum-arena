// ===== Atalho do jogo na tela inicial do celular =====
// Botão pequeno no canto da tela de título. No Android (Chrome/Samsung Internet) abre a janela
// "Instalar app"; no iPhone mostra como fazer pelo botão Compartilhar do Safari.
const Instalar = (() => {
  let ask = null, done = false, tipT = -1e9;
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installedNow = () => navigator.standalone === true ||
    !!(window.matchMedia && (matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches ||
      (matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement && !document.webkitFullscreenElement))); // (tela cheia do próprio jogo não conta)
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  window.addEventListener('appinstalled', () => { done = true; ask = null; });
  if (!TV && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});

  const touch = () => typeof Toque !== 'undefined' && Toque.active;
  const can = () => !TV && touch() && !done && !installedNow();

  function go() {
    Audio2.sfx.select();
    if (ask) {
      const e = ask;
      e.prompt();
      if (e.userChoice) e.userChoice.then(r => { if (r && r.outcome === 'accepted') done = true; }).catch(() => {});
      ask = null; // o navegador só deixa perguntar uma vez; ele avisa de novo se puder
    } else tipT = performance.now();
  }

  function draw(ctx, W, H) {
    if (!can()) return;
    const s = Math.min(W, H), h = Math.max(26, s * 0.06), w = h * 3.9, x = s * 0.025, y = s * 0.025;
    ctx.save();
    ctx.fillStyle = 'rgba(10,8,30,0.55)'; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2; roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
    UI.fit(ctx, '📲 Instalar', x + w / 2, y + h * 0.66, w - h * 0.5, h * 0.46, 'rgba(255,255,255,0.88)', 'bold', 'center');
    ctx.restore();
    Toque.zone(x - 6, y - 6, w + 12, h + 12, go);
    // iPhone: explica o caminho (o Safari não tem botão de instalar para o site chamar)
    if (performance.now() - tipT < 7000) {
      const bw = Math.min(W * 0.9, s * 1.1), bh = s * 0.3, bx = (W - bw) / 2, by = y + h + s * 0.03;
      UI.glass(ctx, bx, by, bw, bh, 16, '#21d4fd', true);
      const L = ios ? ['Para pôr o jogo na tela inicial do iPhone:', '1. Toque em Compartilhar (quadrado com a seta ⬆) no Safari', '2. Escolha "Adicionar à Tela de Início"']
        : ['Para pôr o jogo na tela inicial:', '1. Toque no menu ⋮ do navegador', '2. Escolha "Instalar app" ou "Adicionar à tela inicial"'];
      UI.fit(ctx, L[0], W / 2, by + bh * 0.3, bw * 0.9, s * 0.04, '#ffd23a', 'bold', 'center');
      UI.fit(ctx, L[1], W / 2, by + bh * 0.58, bw * 0.9, s * 0.034, '#fff', 'normal', 'center');
      UI.fit(ctx, L[2], W / 2, by + bh * 0.82, bw * 0.9, s * 0.034, '#fff', 'normal', 'center');
      Toque.zone(bx, by, bw, bh, () => { tipT = -1e9; });
    }
  }
  return { draw, get available() { return can(); } };
})();
