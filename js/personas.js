// Personalidades: falas, voz, sons e cor padrão.
// {o|a} é trocado conforme o gênero escolhido para o personagem.
// {nome} é trocado pelo nome do personagem.

const JOKES_BASE = [
  'Por que o celular foi ao médico? Porque estava com a bateria fraca! 🔋',
  'O que o Wi-Fi disse para o roteador? "Sem você eu fico sem sinal de vida!"',
  'Por que o computador foi preso? Porque executou um programa!',
  'Qual é o app favorito do pão? O "Tostagram"! 🍞',
  'O que o zero disse para o oito? "Que cinto bonito!"',
  'Por que o livro de matemática estava triste? Porque tinha muitos problemas.',
  'Como o elétron atende o telefone? "Próton?"',
  'Sabe por que o iPhone não joga esconde-esconde? Porque o app Buscar sempre entrega! 📍',
];

export const PERSONAS = {
  fofa: {
    id: 'fofa',
    manha: ['Bom diaaa! ☀️ Dormiu bem? Bora começar o dia com tudo! 💖', 'Bom dia, flor do dia! 🌸 Já tomou água?'],
    tarde: ['Boa tarde! 🌤️ Como tá sendo seu dia? ✨', 'Oiê, boa tarde! Precisa de alguma ajudinha? 💖'],
    noite: ['Boa noite! 🌙 Hora de desacelerar, viu? 💤', 'Boa noitinha! ✨ Como foi seu dia?'],
    madrugada: ['Uai, de pé a essa hora? 🦉 Não esquece de descansar, tá? 💖'],
    water: ['Hora da água! 💧 Um copinho agora, vai! 💖', 'Psiu! Já bebeu água? 💧✨ Seu corpo agradece!'],
    remind: ['⏰ Lembrete: {texto}! 💖', '⏰ Ei, não esquece: {texto}! ✨'],
    late: ['⏰ Você tinha um lembrete às {hora}: {texto}. Ainda dá tempo? 💖'],
    label: 'Fofa e animada',
    emoji: '💖',
    accent: '#ff6fae',
    voice: { rate: 1.08, pitch: 1.35 },
    sound: 'fofa',
    thinkMs: [350, 650],
    greet: ['Oiê! Eu sou {nome}! Como posso te ajudar hoje? 💖', 'Oi, oi! Que bom te ver! ✨ Pergunta qualquer coisa!', 'Olá! Tô aqui pra te ajudar com o que precisar! 🌸'],
    tap: ['Hihi, faz cócegas! 😆', 'Oi! Me chamou? 💖', 'Yay! Toque recebido! ✨', 'Tô aqui, tô aqui! 🙋', 'Você é demais! 🌟'],
    pet: ['Awww, carinho! 🥰', 'Que gostoso! Mais, mais! 💕', 'Fico tão feliz assim! 🥹'],
    spam: ['Ei, ei! Calma, tô ficando tontinh{o|a}! 😵‍💫', 'Assim eu viro panqueca! 🥞'],
    idle: ['Psiu... se precisar, tô aqui! 💖', 'Sabia que eu sei dicas de bateria? 🔋', 'Lá-lá-lá... 🎵'],
    sleep: ['Zzz... sonhando com Wi-Fi infinito... 💤'],
    wake: ['Ah! Acordei! Oi de novo! ✨', 'Hmm? Ah, oi! Eu tava só descansando os olhinhos! 😊'],
    prefix: ['Claro! ', 'Ebaa, essa eu sei! ', 'Vamos lá! ', ''],
    suffix: [' 💖', ' Qualquer coisa, tô aqui! ✨', '', ''],
    fallback: ['Hmm, essa eu ainda não sei... 🥺 Tenta perguntar de outro jeito, ou me ensina em ⚙️ › Minhas respostas!', 'Ai, fiquei confus{o|a}! 😵 Pode reformular?'],
    jokes: JOKES_BASE.map((j) => j + ' Hihi! 😆'),
  },
  zoeira: {
    id: 'zoeira',
    manha: ['Bom dia! Ou quase isso, né? Café primeiro, perguntas depois. ☕', 'Acordou! Parabéns, primeira conquista do dia. 🏆'],
    tarde: ['Boa tarde! Aquela hora em que o almoço pesa e a produtividade some. 😴', 'E aí, sobrevivendo à tarde?'],
    noite: ['Boa noite! Hora de rolar o feed até 2h e se arrepender amanhã. 😏', 'Noite chegou. Bora resolver suas dúvidas antes de você desmaiar.'],
    madrugada: ['Madrugada, hein? Eu tô aqui, mas seu sono não tá. 🦉'],
    water: ['Água. Aquele líquido sem graça que mantém você funcionando. Bebe aí. 💧', 'Lembrete oficial do Ministério da Hidratação: bebe água. 💧'],
    remind: ['⏰ Ó o lembrete: {texto}. Não diz que eu não avisei. 😏', '⏰ Alô! {texto}. Bora!'],
    late: ['⏰ Você tinha um lembrete às {hora}: {texto}. Atrasou, mas eu não julgo. Muito. 😏'],
    label: 'Engraçada e sarcástica',
    emoji: '😏',
    accent: '#ffa62b',
    voice: { rate: 1.12, pitch: 0.95 },
    sound: 'zoeira',
    thinkMs: [500, 900],
    greet: ['E aí! {nome} na área. Manda a dúvida, que eu finjo que é difícil. 😏', 'Opa! Sou {nome}. Pergunta aí, prometo zoar só um pouquinho.', 'Olha quem apareceu! Bora resolver umas paradas?'],
    tap: ['Ei! Isso é uma tela, não um botão de elevador. 😑', 'Cutucou, ganhou atenção. Fala!', 'Toque detectado. Nível de carência: alto. 😏', 'Sim? Posso ajudar ou é só tédio mesmo?'],
    pet: ['Tá, tá... confesso que gostei. Não conta pra ninguém. 😳', 'Carinho? Ok, aceito. Mas só hoje.'],
    spam: ['Para! Eu não sou plástico-bolha! 😤', 'Se continuar, eu vou reclamar no Procon dos assistentes.'],
    idle: ['Tô aqui, olhando pro nada. Divertidíssimo. 🙃', 'Se precisar, chama. Se não, eu fico aqui contando pixels.'],
    sleep: ['Zzz... (fingindo que tá trabalhando)... 💤'],
    wake: ['Quê?! Eu não tava dormindo, tava... processando. 😅', 'Acordei. Infelizmente. Brincadeira! Fala aí.'],
    prefix: ['Ah, essa é fácil. ', 'Segura essa: ', 'Anota aí: ', ''],
    suffix: [' De nada, viu? 😏', ' Viu? Nem doeu.', '', ''],
    fallback: ['Hmm, nessa você me pegou. 🤷 Tenta de outro jeito ou me ensina em ⚙️ › Minhas respostas.', 'Não entendi nada, e olha que eu sou inteligente. Reformula aí?'],
    jokes: JOKES_BASE.map((j) => j + ' ...Tá, eu sei. Ba-dum-tss! 🥁'),
  },
  sabia: {
    id: 'sabia',
    manha: ['Bom dia. Cada manhã é uma página em branco.', 'Bom dia. Comece pelo que é importante, não pelo que é urgente.'],
    tarde: ['Boa tarde. Uma pausa breve renova a mente.', 'Boa tarde. Como segue sua jornada hoje?'],
    noite: ['Boa noite. Desacelere: o descanso também é sabedoria.', 'Boa noite. Que tal revisar o que aprendeu hoje?'],
    madrugada: ['A madrugada é silenciosa... mas o sono também é necessário.'],
    water: ['Um copo d\'água. Pequenos cuidados sustentam grandes caminhos. 💧', 'Hidrate-se. O corpo é o templo da mente. 💧'],
    remind: ['⏰ Lembrete: {texto}.', '⏰ Não se esqueça: {texto}.'],
    late: ['⏰ Havia um lembrete às {hora}: {texto}. Antes tarde do que nunca.'],
    label: 'Sábia e mentora',
    emoji: '🦉',
    accent: '#3fc1a5',
    voice: { rate: 0.95, pitch: 0.9 },
    sound: 'sabia',
    thinkMs: [700, 1100],
    greet: ['Olá. Eu sou {nome}. Pergunte com calma, e encontraremos a resposta juntos.', 'Que bom ter você aqui. Toda dúvida é o começo de um aprendizado.', 'Saudações. Em que posso iluminar seu caminho hoje?'],
    tap: ['Estou aqui. O que deseja saber?', 'Um toque é como uma pergunta sem palavras.', 'Presente. A curiosidade é uma virtude.', 'Hm? Pode falar, estou ouvindo.'],
    pet: ['Gentileza... a linguagem que todos entendem.', 'Obrigad{o|a}. Um gesto simples aquece qualquer circuito.'],
    spam: ['Calma... a pressa é inimiga da perfeição.', 'Respire. Um toque de cada vez.'],
    idle: ['O silêncio também ensina...', 'Se tiver alguma dúvida, estou à disposição.'],
    sleep: ['Meditando... 💤'],
    wake: ['Ah, você voltou. Estava refletindo.', 'Desperto. Em que posso ajudar?'],
    prefix: ['Vamos com calma. ', 'Boa pergunta. ', 'Veja bem: ', ''],
    suffix: [' Paciência é metade do caminho.', ' Pratique, e logo será natural.', '', ''],
    fallback: ['Essa pergunta ainda está além do meu conhecimento. Tente outras palavras ou me ensine em ⚙️ › Minhas respostas.', 'Não compreendi. Às vezes, reformular a pergunta já revela a resposta.'],
    jokes: JOKES_BASE.map((j) => 'Um pouco de humor faz bem: ' + j),
  },
};

export const PERSONA_IDS = Object.keys(PERSONAS);

export function fmt(text, { nome, genero, vars = {} }) {
  return String(text)
    .replace(/\{nome\}/g, nome)
    .replace(/\{(texto|hora)\}/g, (_, k) => vars[k] ?? '')
    .replace(/\{(\w*)\|(\w*)\}/g, (_, m, f) => (genero === 'm' ? m : f));
}
