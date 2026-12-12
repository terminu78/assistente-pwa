# Prompt do Jogo: MOBA de Armas (Roblox)

> Versão 0.1, rascunho para aprovação (12/12/2026).
> Nome do jogo: **a definir** (ver Pendências).

---

## 1. Minha ideia (palavras originais)

> O jogo será no Roblox, um moba clássico parecido com league of legends, mas com partidas mais curtas.
>
> Lobby , teremos um Lilly onde nós jogadores podem andar, ver as lojas e heróis que serão apenas as armas . Terão que entrar na área de procura de jogo , uma área mais elevada no centro do mapa onde irá abrir uma janela enquanto estiverem dentro , onde podem selecionar o modo de jogo e herói de escolha.
>
> HERÓIS, serão apenas as armas que o jogador irá equipar , não teremos modelos específicos, o jogo vai aceitar todas as skins dos jogadores.
>
> Forma de monetizar, por skin de armas e efeitos de habilidade .
>
> Feitiços o jogo terá 2 slots de feitiço  , teremos flash, barreira, incendiar, cura , teleporte , fortalecer minions , fortalecer torre aliada, invocar minions.
>
> Sistema de moeda é lv, teremos lv de perfil ao jogar partidas ganharemos moedas e xp, cada lv up concede baús
> Onde podemos ganhar moedas ou fragamentos de skins .
>
> Teremos 3 rotas e a selva , na rota superior irão os x1, top laners, no meio e em baixo irão em equipes de 2, a Selva é compartilhada.
>
> Game play, teremos duas opções de controle , no pc  sera por clicks no botão direito para andar e atacar ,botão esquerdo apenas seleciona, copiar os controles do league of legends ou por wasd para mover , 1234 habilidades e mouse . No celular será apenas joystick de um lado e botão de ataque , alterar entre minions ou torre é habilidades.
>
> Quem jogar no mouse estilo moba clássico, irá ganhar bônus de xp e moeda.
>
> (Descrições dos 8 heróis: ver seção 6.4, copiadas sem alteração.)
>
> Estetica a decidir
>
> Minions e monstros da selva ;
> Mimos podem ser pequenos personagens de Roblox do catálogo  do Roblox e conexões dos jogadores. Cada minions tem armas respectivas como guerreiro uma espada , catapulta dirige um mini tanque etc.
>
> Monstros selvagens: a decidir

**Decisões do briefing:** partida de 10 a 15 min · visual cartoon/stylized · público de 9 a 14 anos, casual · baús só ganhos jogando (nunca vendidos por Robux) · modos 5v5 Normal, Contra Bots, Ranqueada e Rápido 3v3 · 4 armas livres e 4 compradas com Moedas · bônus do Modo Clássico só em XP/Moedas (+10%) · selva com tema de brinquedos e objetos vivos.

---

## 2. Papel

No início de cada tarefa, o Claude declara o papel que está assumindo:

- **Game designer:** regras, kits das armas, balanceamento, economia e FTUE.
- **Programador Luau:** sistemas de servidor e cliente, rede, segurança e desempenho (com a skill `roblox-luau-expert`).
- **Designer de ambiente:** Lobby, Arena, rotas e selva, com escala em studs.
- **Artista técnico:** VFX, UI, iluminação, LOD e orçamento de peças para o celular.

---

## 3. Descrição

Um MOBA 5v5 cartoon de 10 a 15 minutos em que o herói é a **arma** que você equipa no seu próprio avatar do Roblox.

---

## 4. Pilares

1. **Seu avatar, sua arma:** você joga com a sua skin do Roblox. A identidade de cada personagem vem da Arma e dos efeitos dela.
2. **Partidas curtas e decisivas:** 10 a 15 min, com virada possível e fim garantido.
3. **Fácil de pegar em qualquer dispositivo:** celular, PC (Modo Clássico ou WASD) e controle, todos competitivos.
4. **Humor caótico:** habilidades exageradas, minions do catálogo e uma selva de objetos vivos.
5. **Justo para quem não paga:** os Robux compram só aparência. Todo poder se ganha jogando.

---

## 5. Loop

**Partida:** escolher Arma e Feitiços → farmar minions e selva → subir de nível na partida → lutar pelos objetivos → derrubar torres → destruir o Núcleo.

**Meta (fora da partida):** jogar → ganhar XP de Perfil e Moedas → subir de Nível de Perfil → abrir Baú → Moedas e Fragmentos → liberar Armas e Skins de Arma → jogar de novo.

---

## 6. Regras

> Todos os números ficam no `BalanceConfig` (ModuleScript). Os valores abaixo são iniciais e serão ajustados em testes.

### 6.1 Partida

| Item | Valor inicial |
|---|---|
| Duração alvo | 10 a 15 min. Aos 15 min começa a **Morte Súbita**: as tropas ficam mais fortes e o renascimento fica mais longo |
| Torres por rota | 2 por time + 1 Núcleo (no LoL são 3 por rota mais inibidores) |
| Nível máximo na partida | 12 (Ultimate no nível 5; níveis 1 a 4 com Q, W e E) |
| Ondas de minions | a cada 25 s: 3 Guerreiros, 2 Atiradores e 1 Mini-tanque a cada 3 ondas |
| Renascimento | 4 s + 1,5 s por nível |
| Itens na partida | loja simplificada: 3 slots e cerca de 12 itens, com sugestão automática para iniciantes |
| Rendição | votação a partir dos 8 min |
| Abandono | quem sai vira bot. O servidor aplica uma penalidade de fila crescente |

### 6.2 Rotas e posições

- **Topo:** 1 jogador, o "solo".
- **Meio:** 2 jogadores.
- **Baixo:** 2 jogadores.
- **Selva:** compartilhada, sem selvagem dedicado. Os acampamentos dão ouro e XP de partida para quem fizer o último golpe.
- **Modo Rápido 3v3:** 1 rota, sem selva, 1 torre por time, cerca de 6 min.

### 6.3 Controles

| Plataforma | Esquema |
|---|---|
| PC, **Modo Clássico** | Botão direito anda e ataca, botão esquerdo só seleciona. Q, W, E e R são as habilidades, D e F os feitiços. Câmera isométrica fixa, com trava e destrava no espaço |
| PC, **Modo WASD** | WASD anda, 1 2 3 4 são as habilidades, o mouse mira e o clique ataca |
| Celular | Joystick à esquerda. À direita, Ataque, 4 habilidades com mira por arrasto e 2 feitiços. Dois botões pequenos escolhem o alvo: "Minion" ou "Torre" |
| Controle | Analógico esquerdo anda, o direito mira, gatilhos e botões para habilidades |

**Bônus do Modo Clássico:** +10% de XP de Perfil e Moedas, só quando a partida **inteira** foi jogada no Modo Clássico. Não afeta o combate.

### 6.4 Armas (heróis)

Descrições originais do usuário, sem alteração. Os números de dano e recarga ficam no `BalanceConfig`.

| Arma | Função | Liberação |
|---|---|---|
| Barril de Blox Cola | Lutador / tanque | Livre |
| Arco | Atirador | Livre |
| Espadão de Duas Mãos | Lutador | Livre |
| Cajado de Mago | Mago / suporte | Livre |
| Lança e Escudo | Lutador / mergulho | 1.500 Moedas |
| Machado | Lutador | 2.500 Moedas |
| Duas Pistolas | Atirador | 3.500 Moedas |
| Livro Mágico | Mago / assassino | 4.500 Moedas |

**Barril de blox cola**
- Passiva: Usa uma habilidade e recupera vida. É o único guerreiro que transforma apertar botão em sessão de recuperação.
- Q: Joga um barril que explode e deixa os inimigos lentos. Uma encomenda que ninguém pediu.
- W: Se prepara para dar um ataque reforçado e fica mais resistente. A barriga entra em modo de combate.
- E: Avança com a barriga e atropela quem estiver na frente. Um caminhão sem freio e sem carteira.
- R: Lança um barril que explode e espalha os inimigos. O famoso botão de separar briga.

**Lança e escudo**
- Passiva: Depois de algumas ações, fortalece a próxima habilidade. Bate tanto que desbloqueia o modo turbo.
- Q: Arremessa uma lança ou dá uma estocada poderosa. Não gostou? Toma uma lança.
- W: Pula no inimigo e dá uma pancada com o escudo. Chega sem educação.
- E: Levanta o escudo e bloqueia ataques pela frente enquanto golpeia com a lança. Uma tartaruga com raiva.
- R: Salta para o céu e cai em uma área distante como um meteoro humano. O entregador de problemas chegou.

**Arco**
- Passiva: Seus ataques deixam os inimigos lentos. Ninguém escapa andando em câmera lenta.
- Q: Acumula energia e dispara uma sequência de flechas mais fortes. Modo metralhadora medieval.
- W: Dispara várias flechas em cone. Uma chuva de espetinhos congelados.
- E: Envia um falcão para revelar uma região do mapa. Seu drone com penas.
- R: Dispara uma flecha gigante que atordoa o primeiro inimigo atingido. Um míssil de gelo com GPS.

**Duas pistolas**
- Passiva: Após usar uma habilidade, seu próximo ataque dispara duas vezes. Porque uma bala nunca é suficiente.
- Q: Dispara um tiro de luz que atravessa inimigos. Laser de limpeza.
- W: Lança um projétil que explode em formato de estrela e marca inimigos. Uma estrela que veio cobrar aluguel.
- E: Dá uma deslizada rápida pelo campo. Esquiva com estilo.
- R: Dispara uma chuva de balas enquanto se movimenta. Um liquidificador de projéteis.

**Machado**
- Passiva: Seus ataques acumulam marcas que aumentam o perigo. Quanto mais apanha, mais problema você arruma.
- Q: Gira o machado e atinge os inimigos ao redor. Um ventilador de lâmina.
- W: Fortalece o próximo ataque e deixa o inimigo lento. Uma paulada com multa.
- E: Puxa os inimigos com seu machado. Vem cá que o papai quer conversar.
- R: Salta e dá um golpe devastador. O famoso argumento final.

**Livro mágico**
- Passiva: Recupera vida ao conseguir abates ou atingir vários inimigos com habilidades. Uma raposa que se alimenta de confusão.
- Q: Lança uma esfera que vai e volta, causando dano nos dois trajetos. Boomerang mágico.
- W: Invoca chamas que perseguem inimigos próximos. Três mini mísseis apaixonados.
- E: Manda um beijo mágico que faz o inimigo andar em sua direção. Sedução com consequências.
- R: Dá várias investidas rápidas disparando energia. Uma raposa com motor de foguete.

**Espadão de duas mãos**
- Passiva: Fica um tempo sem apanhar e começa a recuperar vida. Um guerreiro com regeneração de sofá.
- Q: Corre, dá uma pancada e silencia o inimigo. Cala a boca com estilo.
- W: Ganha resistência e um escudo temporário. Ativa o modo tanque.
- E: Gira com a espada causando dano ao redor. O ventilador humano.
- R: Invoca uma espada gigante do céu para destruir o inimigo. A reclamação chegou diretamente ao departamento divino.

**Cajado de mago**
- Passiva: Suas habilidades marcam os inimigos e o próximo ataque causa dano extra. Uma lâmpada que dá pancada.
- Q: Dispara uma esfera que prende até dois inimigos. Casal algemado por magia.
- W: Lança seu cajado e cria um escudo para ela e aliados no caminho de ida e volta. Um guarda-chuva mágico.
- E: Cria uma esfera que revela, deixa inimigos lentos e pode explodir. Uma lâmpada com botão de detonação.
- R: Dispara um laser gigantesco em linha reta. O sol pediu licença e ela não deixou.

### 6.5 Feitiços (2 slots)

| Feitiço | Efeito | Recarga inicial |
|---|---|---|
| Flash | Teleporte curto, de 8 studs | 180 s |
| Barreira | Escudo de 2 s | 150 s |
| Incendiar | Dano contínuo e menos cura no alvo | 150 s |
| Cura | Cura você e o aliado mais próximo | 150 s |
| Teleporte | Vai até uma torre ou minion aliado (canaliza 3 s) | 240 s |
| Fortalecer Minions | Minions próximos ganham velocidade e dano por 8 s | 120 s |
| Fortalecer Torre | Torre aliada ganha resistência e alcance por 6 s | 150 s |
| Invocar Minions | Invoca 2 Guerreiros na rota | 150 s |

Os dois feitiços não podem ser iguais. A recarga é contada só no servidor.

### 6.6 Progressão de Perfil

Calculada por simulação: uma partida média dura 13 min, com 50% de vitórias.

| Resultado | XP de Perfil | Moedas |
|---|---|---|
| Vitória | 130 | 110 |
| Derrota | 90 | 70 |
| Primeira vitória do dia | ×2 | ×2 |
| Modo Clássico (partida inteira) | +10% | +10% |
| Contra Bots | 50% | 50% (com limite diário) |

XP para subir de nível: níveis 1 a 5 pedem 100 XP. Do 6 em diante, `200 × 1,10^(nível−6)`, com teto no nível 25 (1.223 XP).

| Nível | Partidas para subir | Horas acumuladas |
|---|---|---|
| 5 | 1 | 1 h |
| 10 | 2,7 | 3,4 h |
| 15 | 4,3 | 7,3 h |
| 20 | 6,9 | 13,5 h |
| 25+ | 11 | 23,5 h (depois 1 Baú a cada ~2,4 h) |

**Baú de Nível:** a cada nível. Mostra as chances antes de abrir (ex.: 70% Moedas, 30% Fragmentos de Skin). **Nunca é vendido por Robux.**
**Ganho médio:** cerca de 415 Moedas por hora. As 4 armas pagas custam juntas cerca de 133 partidas, ou 29 h.

---

## 7. Palavras (glossário: um nome por coisa)

| Termo | Significado | Não usar |
|---|---|---|
| **Lobby** | área social onde se anda, vê as lojas e as armas | hub, saguão |
| **Plataforma de Fila** | área elevada no centro do Lobby que abre a Janela de Partida | — |
| **Arena** | o mapa da partida | campo, mapa MOBA |
| **Arma** | o "herói" do jogador | campeão, personagem |
| **Feitiço** | slot D/F | spell, magia |
| **Habilidade** | Q, W, E, R / 1 a 4 | skill, poder |
| **Moedas** | moeda grátis | gold, lv |
| **Ouro** | moeda dentro da partida, para itens | Moedas |
| **Nível de Perfil** | progresso da conta | lv |
| **Nível** | progresso dentro da partida | — |
| **Baú de Nível** | recompensa ao subir o Nível de Perfil | caixa |
| **Fragmento** | parte de uma skin, juntando vários você troca | — |
| **Skin de Arma** / **Efeito de Habilidade** | cosméticos | — |
| **Modo Clássico** | controle por clique | estilo LoL |
| **Núcleo** | estrutura final da base | nexus |
| **Tropa** | minion | — |
| **Selvagem** | monstro da selva | — |

*(Se preferir "Minion" em vez de "Tropa", troque aqui e em todo o resto.)*

---

## 8. Mapa

**Lobby** (cerca de 300×300 studs)
- Centro: **Plataforma de Fila**, elevada 8 studs, com área de toque de 40 studs. Quem entra abre a Janela de Partida (modo + Arma + Feitiços). Quem sai fecha a janela e sai da fila.
- Ao redor: Loja de Skins, Vitrine de Armas (expositores que você pode testar num boneco de treino) e Altar de Baús.
- Spawn a menos de 30 studs da Plataforma, com uma seta no chão.

**Arena 5v5** (cerca de 500×500 studs, diagonal de base a base de aproximadamente 650 studs)
- 3 rotas com 2 torres por time em cada, Núcleo na base, selva nos dois lados do rio.
- Velocidade de corrida de cerca de 18 studs/s: atravessar o mapa leva cerca de 35 s, o que ajuda a manter a partida curta.
- Objetivos: **Geladeira Rabugenta** (buff de time) e **Robô de Corda Gigante** (empurra rotas). Nascem aos 4 e aos 8 min.
- Selvagens (brinquedos e objetos vivos, todos originais): Latas Saltitantes, Ursinho de Pelúcia Bravo, Bloco de Montar Gigante, Pato de Borracha Chefe.

**Arena 3v3:** uma rota de cerca de 250 studs, sem selva.

---

## 9. Primeiros minutos (FTUE)

| Tempo | O que acontece |
|---|---|
| 0–10 s | Nasce no Lobby, de frente para a Plataforma de Fila iluminada. Já recebe 1 Arma livre equipada |
| 10–30 s | O boneco de treino ao lado pede "Use Q!". Números de dano e o primeiro +10 Moedas |
| 30 s–2 min | A primeira fila é sempre o **Tutorial Contra Bots** (partida curta de 6 min). Ensina mover, atacar, habilidade e torre |
| 2–8 min | Primeira torre destruída: VFX e som grandes |
| Fim da 1ª partida | Nível de Perfil 2 e primeiro **Baú** aberto com animação. A barra mostra "faltam X Moedas para a Lança e Escudo" |
| Motivo para voltar | Primeira vitória do dia ×2, missões diárias e streak de 7 dias |

Os níveis 1 a 5 sobem a cada partida, então o jogador ganha um Baú por partida no início.

---

## 10. Dinheiro

| Produto | Tipo | Preço inicial |
|---|---|---|
| Skin de Arma comum / épica / lendária | Developer Product (posse salva no DataStore) | 99 / 249 / 499 R$ |
| Efeito de Habilidade | Developer Product | 149 R$ |
| Pacote Arma + Efeito | Developer Product | 399 R$ |
| Passe de Temporada (cosmético + missões) | Game Pass por temporada | 399 R$ |
| VIP Lobby (emotes e títulos) | Game Pass | 199 R$ |

Regras:
- Os Robux **nunca** compram Armas, Baús, XP, poder ou boost de Moedas.
- Fragmentos permitem conseguir skins de graça.
- Nada de contagem regressiva falsa, preço "de/por" falso ou textos que culpam o jogador.
- Verificar `PolicyService` antes de mostrar qualquer loja que tenha aleatoriedade.
- Compras feitas por `ProcessReceipt` idempotente no servidor.

---

## 11. Dispositivos + Segurança

**Servidor autoritativo (o cliente só envia intenção)**
- O cliente envia apenas `Mover(ponto)`, `Atacar(alvoId)`, `Habilidade(slot, direção/ponto)` e `Feitiço(slot, ponto)`.
- O servidor valida recarga, alcance, linha de visão, mana, estado (atordoado, silenciado) e calcula todo o dano.
- Há limite de taxa por remote (ex.: 20 comandos/s). Tipos e tamanhos são checados, e NaN e infinitos são rejeitados.
- Moedas, XP, Baús e compras só no servidor. DataStore com `UpdateAsync`, sessão travada e repetição com backoff.
- O bônus do Modo Clássico é medido pelo servidor pelo **tipo de comando recebido** durante a partida inteira (só `Mover(ponto)` por clique), não por uma flag que o cliente informa.
- A fila e o matchmaking usam `MemoryStoreService` + `TeleportService` com `ReservedServer` para cada partida.

**Desempenho (meta: 60 FPS no PC e 30 FPS estáveis num celular médio)**
- **Tropas sem `Humanoid`:** o servidor simula posição e vida como dados e envia em lotes (cerca de 10 Hz, com buffer compactado). O cliente desenha com `CFrame` e interpolação.
- **Avatares das Tropas** (catálogo e conexões): `HumanoidDescription` carregada uma vez por partida, com cache, rig R6 simplificado, sem acessórios de camada e no máximo cerca de 8 aparências diferentes. O avatar de amigos só aparece se for **opt-in** nas configurações.
- Object pooling para projéteis, Tropas e VFX. Nada de `Instance.new` em loop de combate.
- `StreamingEnabled` ligado. LOD e partículas reduzidas automaticamente no celular. Máximo de cerca de 60 Tropas vivas.
- Hitbox com `Spatial queries` (`GetPartBoundsInRadius`/raycast) no servidor. Nada de `.Touched` para combate.
- Orçamento por Arma: VFX de até 200 partículas simultâneas e skins com no máximo cerca de 3k triângulos.

---

## 12. "Pronto" significa

- [ ] Entrar na Plataforma de Fila abre a Janela de Partida e sair dela cancela a fila, em menos de 0,5 s.
- [ ] Uma partida 5v5 com bots termina sozinha em no máximo 18 min (a Morte Súbita funciona).
- [ ] Um cliente que envia `Habilidade` durante a recarga é ignorado pelo servidor e registrado no log.
- [ ] Um cliente que envia 100 comandos/s é limitado sem derrubar o servidor.
- [ ] Vencer dá 130 XP e 110 Moedas (143 e 121 no Modo Clássico), salvos após rejoin.
- [ ] Subir de Nível de Perfil entrega exatamente 1 Baú, com chances visíveis antes de abrir.
- [ ] Comprar uma Skin chama `ProcessReceipt` uma única vez, mesmo com reenvio.
- [ ] 60 Tropas + 10 jogadores rodam a 30 FPS ou mais no celular de teste.
- [ ] As 8 Armas têm Q, W, E, R e passiva funcionando nos três esquemas de controle.

---

## Anexos

### Art Bible (rascunho, aprovado por descrição)
- **Estilo:** cartoon/stylized, formas arredondadas, SmoothPlastic + gradientes, contorno leve na UI.
- **Paleta provisória:** Time Azul `#3BA4FF` · Time Vermelho `#FF5A5A` · Grama `#6CCB5F` · Pedra `#B9A88F` · Rio `#4FD6E8` · Destaque `#FFD23F` · Sombra `#2D2A4A`.
- **Raridades:** Comum `#B0BEC5` · Épica `#A66CFF` · Lendária `#FFB020`.
- **Luz:** `ShadowMap`, `ClockTime` 14, `Atmosphere` leve, `Bloom` baixo.
- **UI:** uma fonte só (sugestão: Fredoka/`GothamBold`), `UICorner` 12 e `UIStroke` 2.
- **Escala:** avatar padrão de cerca de 5 studs, torre de 18 studs, largura da rota de 22 studs.
- **O que evitar:** cópia de personagens, ícones, mapa ou nomes de outros jogos.

### Pendências
1. **Imagens de referência:** nenhuma recebida ainda. Faltam Lobby, Arena, as 8 Armas, Tropas, Selvagens, UI e VFX.
2. **Nome do jogo** e da moeda (ficou "Moedas", porque "lv" já é o Nível de Perfil).
3. **Originalidade dos kits:** vários kits lembram campeões do LoL muito de perto (ex.: Barril ≈ Gragas, Livro ≈ Ahri, Cajado ≈ Lux). Recomendo dar a cada Arma uma mecânica-assinatura própria e tirar referências como "raposa".
4. **"Blox Cola":** evitar confusão com o item "Bloxy Cola" do Roblox. Sugestão: "Barril de Refri Turbo".
5. Confirmar "Tropa" ou "Minion" como nome oficial.
6. Lista dos 12 itens da loja da partida.
7. Regras da Ranqueada (elo, temporadas, nível mínimo sugerido: Nível de Perfil 15 e 6 Armas).

---

## Histórico
- 12/12/2026: v0.1 criada. Decisões do briefing: partida de 10 a 15 min, visual cartoon, público de 9 a 14 anos casual, baús sem Robux, modos 5v5/Bots/Ranqueada/3v3, 4 Armas livres e 4 por Moedas, bônus Clássico +10% (só XP/Moedas), selva de brinquedos vivos. Pendências 1 a 7 em aberto.
