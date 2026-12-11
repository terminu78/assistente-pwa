# Meu Assistente (PWA para iPhone e Android)

Assistente virtual com personagem personalizável que funciona **100% offline** e se instala no **iPhone** (Safari) e no **Android** (Chrome ou Samsung Internet).

## Instalar no iPhone
1. Abra o link do app no **Safari**.
2. Toque em **Compartilhar** (quadrado com seta ↑) › **Adicionar à Tela de Início**.
3. Abra pelo ícone: ele roda em tela cheia e funciona sem internet.

Requer iOS 16.4 ou mais novo.

## Instalar no Android
1. Abra o link no **Chrome**.
2. Toque no botão **📲 Instalar app** que aparece na tela (ou ⋮ › **Adicionar à tela inicial** › Instalar). No Samsung Internet: ☰ › Adicionar página a › Tela inicial.
3. Abra pelo ícone. O app **detecta sozinho** se o aparelho é iPhone, Samsung Galaxy ou outro Android e ensina os menus certos; dá para trocar em ⚙️ › Meu aparelho.

## O que ele faz
- **Personagem** com 3 modos: mascote padrão, **1 imagem** (animação simplificada: respira, pula, balança, dorme) ou **várias poses** (normal, falando, feliz, pensando, surpreso, dormindo). Ao falar, a pose "Falando" alterna com a "Normal", como uma boca mexendo.
- **Imagens:** remove fundo de cor sólida, recorta e usa a cor principal da imagem no tema.
- **Interação:** toque no personagem (reage), segure (carinho com corações), muitos toques seguidos (ele reclama). Após 45 s ocioso ele comenta algo; após 2 min, dorme.
- **3 personalidades:** Fofa e animada, Engraçada e sarcástica, Sábia e mentora. Cada uma tem falas, tom de voz e sons próprios.
- **Respostas offline** sobre o iPhone, WhatsApp, Instagram, YouTube, TikTok, Gmail, Spotify, Telegram, Netflix, Facebook, segurança (golpes, senhas, duas etapas, celular perdido) e bate-papo. O assistente entende erros de digitação ("bateira", "instagran") e lembra o app do assunto ("e como ativo duas etapas?").
- **Bancos e Pix** (Nubank, Itaú, Caixa, BB, Bradesco, Mercado Pago, PicPay), **Uber/99/iFood**, **gov.br, CNH digital, Meu INSS** e **Roblox, Free Fire, Disney+, Prime Video, Twitch**.
- **Lembretes:** beber água (de 30 min a 2 h, das 8h às 22h), saudação conforme o horário e lembretes diários seus. Aparecem com o app aberto; um lembrete que venceu com o app fechado é avisado ao abrir.
- **Animações:** o personagem se inclina na direção do dedo (o mascote também olha), olha para os lados e dá pulinhos quando está parado, e à noite dorme mais cedo.
- **Status** em ⚙️: mostra se está instalado, se o offline está pronto e se a voz e o som estão liberados.
- **Minhas respostas:** você ensina perguntas e respostas novas.
- **Voz** do próprio iOS (pt-BR, offline) e **sons sintetizados**, sem nenhum arquivo de áudio. No iOS 17+, o som toca mesmo com o modo silencioso ligado (sessão de mídia), seguindo o volume.
- **Backup:** exporta e importa ajustes e respostas em JSON.

## Segurança e privacidade
- Sem servidor, sem analytics e sem bibliotecas ou fontes externas. Nada sai do aparelho.
- CSP restrita (`default-src 'self'`): o app só carrega os próprios arquivos.
- Imagens: só bitmaps (SVG recusado), limite de 20 MB, redesenhadas num canvas e salvas como PNG novo. Isso descarta EXIF/GPS e qualquer conteúdo do arquivo original.
- Texto do usuário sempre inserido com `textContent` (sem risco de XSS), com tamanho limitado e caracteres de controle removidos.
- Backup importado é validado campo a campo (lista branca), com limite de tamanho.
- O histórico da conversa fica só na memória e some ao fechar o app.

## Desempenho
- Animações só com `transform`/`opacity` (GPU); `prefers-reduced-motion` respeitado.
- Em segundo plano, a voz e o áudio param e os timers ficam pausados (economia de bateria).
- Imagens reduzidas para no máximo 640 px e guardadas como Blob no IndexedDB (sem base64).
- Palavras-chave pré-processadas uma vez; a distância de edição para cedo quando passa do limite.
- App inteiro com cerca de 150 KB, em cache pelo service worker (abre instantaneamente).

## Estrutura
```
index.html            interface
css/app.css           visual e animações
js/app.js             controle geral
js/kb.js              BASE DE CONHECIMENTO (edite aqui para adicionar respostas)
js/personas.js        personalidades (falas, voz, cores)
js/engine.js          motor de respostas
js/character.js       personagem e poses
js/imageproc.js       tratamento de imagens
js/audio.js           sons
js/speech.js          voz
js/storage.js         IndexedDB
sw.js                 offline (aumente CACHE a cada nova versão)
manifest.webmanifest  instalação
```

## Publicar (GitHub Pages)
Settings › Pages › Deploy from a branch › `main` / root. O link fica `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Rodar localmente
```
python3 -m http.server 8000
```
Depois abra http://localhost:8000.

## Próximo passo: app nativo (iOS)
O PWA não pode ter widget. A versão nativa (SwiftUI + WidgetKit) reaproveita as falas, as personalidades e a base de conhecimento, e acrescenta:
- widget interativo na Tela de Início e na Tela Bloqueada (iOS 17+);
- Siri/Atalhos via App Intents;
- respostas opcionais com o modelo on-device da Apple.

Para isso é preciso um Mac com Xcode e um Apple ID.
