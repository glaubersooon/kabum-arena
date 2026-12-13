# KABUM! Arena — jogar com celulares

## Amigos em qualquer lugar (sem PC) — o jeito mais fácil

1. Abra o jogo pelo site: **https://glaubersooon.github.io/kabum-arena/** (no celular, na TV ou no notebook).
   - Esse aparelho vira a "TV" da partida.
2. Na tela inicial aparecem o **QR code** e o **código da sala** (4 letras).
   - O botão de compartilhar manda o link pronto no WhatsApp: `https://glaubersooon.github.io/kabum-arena/c/?s=CODIGO`.
3. Os amigos abrem o link (ou leem o QR), escrevem o nome e tocam em **ENTRAR**. Na seleção, apertam **A** para pegar uma vaga.
4. Cada amigo vê a partida na tela do próprio celular (botão **📺**).

Bom saber:
- O link do site **não muda nunca** e funciona com o computador desligado.
- As salas passam por uma central gratuita na Cloudflare (`nuvem/worker.js`), que só repassa os botões e a imagem da partida. Nada fica guardado.
- O código da sala vale enquanto o jogo estiver aberto no aparelho da "TV".
- Para publicar uma versão nova da central: na pasta `nuvem`, rode `npx wrangler deploy`.

## Como jogar (modo festa, na mesma casa)

1. No computador, abra **`JOGAR ONLINE.bat`** (dois cliques).
   - Abre uma janela preta (o servidor) e o jogo em tela cheia.
   - **Deixe a janela preta aberta** enquanto jogam.
   - Na primeira vez, o Windows pode perguntar sobre o Firewall: marque **Redes privadas** e clique em **Permitir**. Sem isso os celulares não conseguem entrar.
2. Os celulares precisam estar **no mesmo Wi-Fi** do computador.
3. No celular, aponte a câmera para o **QR code** que aparece na tela inicial (canto de cima) ou nas vagas vazias da seleção de personagens.
   - Também dá para digitar o endereço mostrado embaixo do QR (algo como `192.168.1.10:8766/c`) e o código da sala de 4 letras.
4. Escreva seu nome e toque em **ENTRAR**. O celular vira um controle:

| No celular | Faz |
|---|---|
| Direcional (pode arrastar o dedo) | anda / escolhe nos menus |
| **A** | bomba / confirmar |
| **B** | voltar |
| **L/R** | especial (detonar, luva, habilidade do bichinho) |
| **START** | pausa |

- Na seleção, aperte **A** no celular para pegar uma vaga, como num controle USB.
- Controles USB, teclado e celulares funcionam juntos (até 5 jogadores: 4 nos cantos e o 5º no centro da arena; as vagas que sobrarem viram NPC).
- O celular vibra quando você explode, fica tonto ou perde o bichinho, e mostra a sua cor (J1, J2...) e o que fazer.
- Se a internet do celular piscar, ele reconecta sozinho e volta para a mesma vaga (até 1 minuto).
- Para economizar bateria e não apagar a tela, deixe o brilho médio e a tela sem bloqueio automático durante o jogo.

## Amigos em outras casas (pela internet)

1. No computador, abra **`JOGAR COM AMIGOS LONGE.bat`** (em vez do JOGAR ONLINE).
   - Na primeira vez ele baixa um programinha gratuito da Cloudflare (`cloudflared`, ~60 MB, sem criar conta). Ele fica guardado em `%LOCALAPPDATA%\KabumArena`, fora do OneDrive. Só é usado se vier assinado pela Cloudflare.
2. A janela preta mostra o **LINK PARA OS AMIGOS** (algo como `https://palavras-aleatorias.trycloudflare.com/c`). Ele já fica **copiado**: é só colar no WhatsApp.
   - O QR code do jogo também passa a usar esse link, que funciona em casa e fora.
3. Mande também o **código da sala** (4 letras, aparece na tela do jogo).
4. Os amigos abrem o link, escrevem o nome, o código e tocam em **ENTRAR**. Na seleção, apertam **A** para pegar uma vaga.
5. A partida aparece **na tela do celular** de cada amigo, atrás dos botões, com o placar em cima. Não precisa de chamada de vídeo.
   - O botão **📺** no alto do controle liga ou desliga essa tela. Pelo link da internet ela já vem ligada; na rede de casa vem desligada (todo mundo vê a TV).
   - Dá para jogar com o celular deitado (arena no meio, botões dos lados) ou em pé (arena em cima, botões embaixo).
   - Quem entra pelo link e não pega vaga pode só **assistir**.

Bom saber:
- O link é **novo a cada vez** que você abre e **para de funcionar** quando você fecha a janela preta.
- Quem tiver o link consegue abrir a página de controle, mas só entra na partida com o código da sala. Não mande o link em grupos públicos.
- A partida roda no computador; o celular mostra com um atraso pequeno (um décimo de segundo mais o tempo da internet). Quanto melhor a internet de quem abre a sala, melhor para todos.
- Cada celular com a tela ligada gasta cerca de 30 KB/s da internet do computador (5 amigos ≈ 1,2 Mbit/s de envio).
- Por enquanto o som da partida só sai no computador.

## Como funciona por dentro

- `tools/servidor-online.ps1`: servidor pequeno feito em PowerShell + .NET (já vem no Windows; nada para instalar).
  - Serve os arquivos do jogo na porta **8766** para a rede da casa.
  - Cria a **sala** (código de 4 letras) quando o jogo abre.
  - Repassa os botões dos celulares para o jogo por WebSocket.
  - A pasta `tools` não é servida.
- `controller.html`: a página de controle do celular (endereço curto `/c`).
- `js/online.js`:
  - Liga o jogo à sala.
  - Desenha o QR code (gerado no próprio jogo, sem serviço externo).
  - Transforma cada celular num "controle" igual aos de USB, para o resto do jogo não precisar mudar.
  - Durante a partida, manda ~12 vezes por segundo uma "foto" compacta da arena para os celulares que ligaram a tela.
- `js/espelho.js`: no celular, monta a partida a partir dessas fotos e desenha com o mesmo código do jogo, suavizando o movimento entre uma foto e outra.
- O jogo continua abrindo normalmente pelo `JOGAR KABUM.bat`, só sem os celulares.

## Próximos passos possíveis

- **Som no celular:** tocar explosões e vozes também no celular de quem está vendo de longe.
- **Endereço seguro (https):** permitiria manter a tela do celular acesa sozinha e instalar o controle como app.
