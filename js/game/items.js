// Catálogo da loja. Todos os desenhos são originais (SVG estático, sem dados do usuário).
// Acessórios: slot = head | eyes | neck
//   w  = largura em fração do tamanho do personagem
//   ay = qual ponto (0 = topo, 1 = base) do desenho fica no "ponto de encaixe" do slot

export const FOODS = [
  { id: 'cenoura', name: 'Cenoura', emoji: '🥕', price: 4, fome: 8 },
  { id: 'maca', name: 'Maçã', emoji: '🍎', price: 5, fome: 10 },
  { id: 'banana', name: 'Banana', emoji: '🍌', price: 6, fome: 12 },
  { id: 'suco', name: 'Suco', emoji: '🧃', price: 8, fome: 8, energia: 6 },
  { id: 'sanduiche', name: 'Sanduíche', emoji: '🥪', price: 12, fome: 25 },
  { id: 'sorvete', name: 'Sorvete', emoji: '🍦', price: 14, fome: 15, diversao: 15 },
  { id: 'sopa', name: 'Sopa', emoji: '🥣', price: 15, fome: 30, energia: 5 },
  { id: 'pizza', name: 'Pizza', emoji: '🍕', price: 20, fome: 40 },
  { id: 'bolo', name: 'Bolo', emoji: '🍰', price: 25, fome: 30, diversao: 12 },
];

const S = (vb, body) => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;

export const WEAR = [
  // ── cabeça ──
  { id: 'festa', slot: 'head', name: 'Chapéu de festa', price: 40, lvl: 1, w: 0.3, ay: 1,
    svg: S('0 0 60 80', '<path d="M30 8 52 76H8Z" fill="#ffcf33"/><path d="M22 34l17-6M17 50l25-8M12 66l34-10" stroke="#ff5fa2" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="8" r="7" fill="#ff5fa2"/>') },
  { id: 'laco', slot: 'head', name: 'Laço', price: 50, lvl: 1, w: 0.32, ay: 0.8,
    svg: S('0 0 100 60', '<path d="M50 30 8 6v48Z" fill="#ff6fae"/><path d="M50 30 92 6v48Z" fill="#ff6fae"/><path d="M50 30 16 14v32Z" fill="#ff9cc8"/><path d="M50 30 84 14v32Z" fill="#ff9cc8"/><circle cx="50" cy="30" r="10" fill="#e0457f"/>') },
  { id: 'bone', slot: 'head', name: 'Boné', price: 60, lvl: 2, w: 0.5, ay: 0.95,
    svg: S('0 0 120 60', '<path d="M18 50C18 18 38 4 60 4s42 14 42 46Z" fill="#3a7bff"/><path d="M60 4v46" stroke="#2a5fd0" stroke-width="3"/><rect x="10" y="44" width="106" height="12" rx="6" fill="#2a5fd0"/><circle cx="60" cy="6" r="5" fill="#fff"/>') },
  { id: 'flores', slot: 'head', name: 'Tiara de flores', price: 90, lvl: 3, w: 0.56, ay: 0.85,
    svg: S('0 0 140 50', '<path d="M8 44Q70 0 132 44" stroke="#5aa95a" stroke-width="5" fill="none"/>' +
      [[18, 36, '#ff8fb8'], [40, 20, '#ffd84a'], [70, 12, '#ff6fae'], [100, 20, '#9b8bff'], [122, 36, '#ffd84a']]
        .map(([x, y, c]) => `<g transform="translate(${x} ${y})"><circle r="6" cx="0" cy="-7" fill="${c}"/><circle r="6" cx="7" cy="0" fill="${c}"/><circle r="6" cx="0" cy="7" fill="${c}"/><circle r="6" cx="-7" cy="0" fill="${c}"/><circle r="5" fill="#fff6c9"/></g>`).join('')) },
  { id: 'fone', slot: 'head', name: 'Fone de ouvido', price: 110, lvl: 3, w: 0.82, ay: 0.1,
    svg: S('0 0 160 120', '<path d="M22 84V64a58 58 0 0 1 116 0v20" stroke="#2b2b3a" stroke-width="10" fill="none"/><rect x="6" y="62" width="30" height="48" rx="12" fill="#ff5f6d"/><rect x="124" y="62" width="30" height="48" rx="12" fill="#ff5f6d"/><rect x="12" y="70" width="10" height="32" rx="5" fill="#ff9aa3"/><rect x="138" y="70" width="10" height="32" rx="5" fill="#ff9aa3"/>') },
  { id: 'bruxa', slot: 'head', name: 'Chapéu de bruxa', price: 120, lvl: 4, w: 0.62, ay: 0.97,
    svg: S('0 0 140 100', '<path d="M70 4c14 20 26 46 30 78H40C46 52 58 30 70 4Z" fill="#6b3fc9"/><path d="M84 18c10 2 18 8 22 16" stroke="#6b3fc9" stroke-width="8" fill="none" stroke-linecap="round"/><ellipse cx="70" cy="86" rx="66" ry="12" fill="#5430a6"/><rect x="40" y="70" width="60" height="10" fill="#ffcf33"/>') },
  { id: 'coroa', slot: 'head', name: 'Coroa', price: 150, lvl: 5, w: 0.42, ay: 1,
    svg: S('0 0 100 64', '<path d="M8 60 4 16l24 20L50 4l22 32 24-20-4 44Z" fill="#ffcc2e" stroke="#e0a400" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="40" r="7" fill="#ff4f7a"/><circle cx="26" cy="46" r="5" fill="#4fc3ff"/><circle cx="74" cy="46" r="5" fill="#4fc3ff"/>') },
  // ── olhos ──
  { id: 'redondos', slot: 'eyes', name: 'Óculos redondos', price: 60, lvl: 1, w: 0.56, ay: 0.5,
    svg: S('0 0 100 40', '<circle cx="28" cy="20" r="15" fill="#bfe6ff" fill-opacity=".25" stroke="#3b2b1a" stroke-width="4"/><circle cx="72" cy="20" r="15" fill="#bfe6ff" fill-opacity=".25" stroke="#3b2b1a" stroke-width="4"/><path d="M43 18q7-6 14 0" stroke="#3b2b1a" stroke-width="4" fill="none"/>') },
  { id: 'escuros', slot: 'eyes', name: 'Óculos escuros', price: 70, lvl: 2, w: 0.58, ay: 0.5,
    svg: S('0 0 100 40', '<path d="M6 10h38v10c0 10-8 16-19 16S6 30 6 20Z" fill="#15151f"/><path d="M56 10h38v10c0 10-8 16-19 16S56 30 56 20Z" fill="#15151f"/><path d="M44 14h12" stroke="#15151f" stroke-width="5"/><path d="M12 15l10 0" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><path d="M62 15l10 0" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>') },
  { id: 'coracao', slot: 'eyes', name: 'Óculos de coração', price: 100, lvl: 4, w: 0.6, ay: 0.5,
    svg: S('0 0 100 44', '<path d="M27 40 9 22a10 10 0 0 1 18-12 10 10 0 0 1 18 12Z" fill="#ff3d6e" fill-opacity=".85" stroke="#c4134a" stroke-width="3"/><path d="M73 40 55 22a10 10 0 0 1 18-12 10 10 0 0 1 18 12Z" fill="#ff3d6e" fill-opacity=".85" stroke="#c4134a" stroke-width="3"/><path d="M44 18h12" stroke="#c4134a" stroke-width="4"/>') },
  // ── pescoço ──
  { id: 'gravata', slot: 'neck', name: 'Gravata borboleta', price: 50, lvl: 1, w: 0.3, ay: 0.5,
    svg: S('0 0 100 50', '<path d="M50 25 6 4v42Z" fill="#e8344e"/><path d="M50 25 94 4v42Z" fill="#e8344e"/><rect x="40" y="15" width="20" height="20" rx="6" fill="#b81f37"/>') },
  { id: 'cachecol', slot: 'neck', name: 'Cachecol', price: 80, lvl: 2, w: 0.56, ay: 0.3,
    svg: S('0 0 140 80', '<path d="M8 10q62 24 124 0v20q-62 24-124 0Z" fill="#ff7a45"/><path d="M92 26h26v48H92Z" fill="#ff7a45"/><path d="M92 40h26M92 54h26" stroke="#ffd2bd" stroke-width="5"/><path d="M30 18v18M60 22v18M90 20v18" stroke="#ffd2bd" stroke-width="5"/>') },
  { id: 'perolas', slot: 'neck', name: 'Colar de pérolas', price: 140, lvl: 5, w: 0.5, ay: 0.3,
    svg: S('0 0 120 40', Array.from({ length: 11 }, (_, i) => {
      const t = i / 10; const x = 8 + t * 104; const y = 6 + Math.sin(t * Math.PI) * 26;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#fffaf0" stroke="#d9cbb0" stroke-width="1.5"/>`;
    }).join('')) },
  { id: 'medalha', slot: 'neck', name: 'Medalha de campeão', price: 200, lvl: 7, w: 0.3, ay: 0.08,
    svg: S('0 0 60 90', '<path d="M8 2l22 40L52 2" stroke="#3a7bff" stroke-width="10" fill="none"/><circle cx="30" cy="62" r="22" fill="#ffcc2e" stroke="#e0a400" stroke-width="4"/><path d="m30 48 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#fff3b0"/>') },
];

export const COLORS = [
  { id: 'azul', name: 'Azul', hex: '#4f8bff', price: 60, lvl: 1 },
  { id: 'verde', name: 'Verde', hex: '#38c98a', price: 60, lvl: 1 },
  { id: 'roxo', name: 'Roxo', hex: '#9b6bff', price: 60, lvl: 2 },
  { id: 'laranja', name: 'Laranja', hex: '#ff9a3c', price: 60, lvl: 2 },
  { id: 'amarelo', name: 'Amarelo', hex: '#ffd23c', price: 80, lvl: 3 },
  { id: 'menta', name: 'Menta', hex: '#6fe3d0', price: 80, lvl: 3 },
  { id: 'dourado', name: 'Dourado', hex: '#e8b923', price: 250, lvl: 6 },
];

export const WALLS = [
  { id: 'listras', name: 'Listras', price: 80, lvl: 1 },
  { id: 'bolinhas', name: 'Bolinhas', price: 90, lvl: 2 },
  { id: 'estrelas', name: 'Céu estrelado', price: 120, lvl: 3 },
  { id: 'madeira', name: 'Madeira', price: 100, lvl: 2 },
  { id: 'nuvens', name: 'Nuvens', price: 150, lvl: 4 },
];

export const SLOTS = ['head', 'eyes', 'neck'];
export const SLOT_LABEL = { head: 'Cabeça', eyes: 'Olhos', neck: 'Pescoço' };

const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
export const FOOD_BY_ID = byId(FOODS);
export const WEAR_BY_ID = byId(WEAR);
export const COLOR_BY_ID = byId(COLORS);
export const WALL_BY_ID = byId(WALLS);

// Pontos de encaixe padrão (fração da caixa do personagem)
export const ANCHORS = {
  default: { head: { x: 0.5, y: 0.2 }, eyes: { x: 0.5, y: 0.51 }, neck: { x: 0.5, y: 0.8 } },
  image: { head: { x: 0.5, y: 0.08 }, eyes: { x: 0.5, y: 0.4 }, neck: { x: 0.5, y: 0.86 } },
};
