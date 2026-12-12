# Prompt inicial: colar no Claude Code no PC

Copie o bloco abaixo e cole no Claude Code aberto na pasta do projeto Roblox (com o Rojo ou o Studio configurado).

```
Vamos construir o MOBA de Armas no Roblox. O arquivo moba/PROMPT_MOBA.md é o Arquivo de Design e a fonte de verdade: leia ele inteiro antes de qualquer pergunta ou código e não pergunte de novo o que já foi decidido.

Regras:
- Use as skills roblox-arte-balanceamento-retencao (o que o jogo é) e roblox-luau-expert (como programar).
- Declare o papel no início de cada tarefa (game designer, programador Luau, designer de ambiente ou artista técnico).
- Use exatamente os nomes do glossário (seção 7) no código, na UI e nos textos.
- Todos os números ficam em BalanceConfig, todas as cores em ArtConfig.
- O servidor é autoritativo: o cliente só envia intenção, com validação e limite de taxa em todo RemoteEvent.
- Desempenho primeiro: Tropas sem Humanoid, object pooling, StreamingEnabled, meta de 30 FPS no celular.
- Antes de começar, resolva comigo as Pendências do documento, uma por vez. Comece pedindo as imagens de referência.
- Ao final de cada etapa, confira os critérios da seção 12 ("Pronto significa") e pergunte se deve atualizar o PROMPT_MOBA.md, registrando no Histórico.

Ordem de construção sugerida:
1. Estrutura do projeto, ArtConfig e BalanceConfig.
2. Lobby com a Plataforma de Fila e a Janela de Partida.
3. Arena 5v5 em greybox com a paleta e a escala do Art Bible.
4. Movimento e controles (Modo Clássico, WASD, celular, controle).
5. Tropas e torres no servidor, com a renderização no cliente.
6. Primeira Arma completa (Espadão de Duas Mãos) e os Feitiços.
7. Tutorial Contra Bots (FTUE).
8. As outras 7 Armas, a progressão de Perfil, os Baús e a loja.
```
