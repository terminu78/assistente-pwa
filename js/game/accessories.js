// Desenha roupinhas por cima do personagem e permite ajustar posição/tamanho (modo imagem).
import { WEAR_BY_ID, ANCHORS, SLOTS, COLOR_BY_ID } from './items.js';

export function anchorsFor(mode, adjust) {
  const base = mode === 'default' ? ANCHORS.default : ANCHORS.image;
  const adj = adjust?.[mode === 'default' ? 'default' : 'image'] || {};
  const out = {};
  for (const s of SLOTS) {
    const a = adj[s] || { x: 0, y: 0, s: 1 };
    out[s] = { x: base[s].x + a.x, y: base[s].y + a.y, s: a.s };
  }
  return out;
}

// Coloca a camada de roupinhas dentro do corpo do personagem (acompanha as animações)
export function renderWear(body, { equip, mode, adjust }) {
  body.querySelector('.wear-layer')?.remove();
  const layer = document.createElement('div');
  layer.className = 'wear-layer';
  const anchors = anchorsFor(mode, adjust);
  for (const slot of SLOTS) {
    const item = WEAR_BY_ID[equip?.[slot]];
    if (!item) continue;
    const a = anchors[slot];
    const el = document.createElement('div');
    el.className = 'wear wear-' + slot;
    el.dataset.slot = slot;
    el.innerHTML = item.svg; // SVG estático do catálogo
    el.style.left = (a.x * 100).toFixed(2) + '%';
    el.style.top = (a.y * 100).toFixed(2) + '%';
    el.style.width = (item.w * a.s * 100).toFixed(2) + '%';
    el.style.transform = `translate(-50%, ${(-item.ay * 100).toFixed(1)}%)`;
    layer.append(el);
  }
  body.append(layer);
}

export function bodyColor(root, equip) {
  const c = COLOR_BY_ID[equip?.color];
  if (c) {
    root.style.setProperty('--body', c.hex);
    root.style.setProperty('--body-2', `color-mix(in oklab, ${c.hex} 55%, white)`);
  } else {
    root.style.removeProperty('--body');
    root.style.removeProperty('--body-2');
  }
}

// Ajuste manual: arrastar move o item do slot escolhido; a barra muda o tamanho.
let adjusting = null;
export const isAdjusting = () => !!adjusting;

export function startAdjust(root, { slot, game, mode, onChange }) {
  stopAdjust();
  const key = mode === 'default' ? 'default' : 'image';
  const get = () => ((game.s.adjust[key] ??= {})[slot] ??= { x: 0, y: 0, s: 1 });
  let start = null;
  const down = (e) => {
    e.preventDefault();
    const a = get();
    start = { px: e.clientX, py: e.clientY, x: a.x, y: a.y, rect: root.getBoundingClientRect() };
    root.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (!start) return;
    const a = get();
    a.x = Math.max(-0.5, Math.min(0.5, start.x + (e.clientX - start.px) / start.rect.width));
    a.y = Math.max(-0.5, Math.min(0.5, start.y + (e.clientY - start.py) / start.rect.height));
    onChange?.();
  };
  const up = () => { if (start) { start = null; game.save(); } };
  root.addEventListener('pointerdown', down);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', up);
  root.classList.add('adjusting');
  adjusting = {
    root, slot,
    setScale(v) { get().s = Math.max(0.3, Math.min(3, v)); onChange?.(); game.save(); },
    getScale() { return get().s; },
    reset() { (game.s.adjust[key] ??= {})[slot] = { x: 0, y: 0, s: 1 }; onChange?.(); game.save(); },
    off() {
      root.removeEventListener('pointerdown', down);
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerup', up);
      root.removeEventListener('pointercancel', up);
      root.classList.remove('adjusting');
    },
  };
  return adjusting;
}

export function stopAdjust() {
  adjusting?.off();
  adjusting = null;
}

// Mascote pequeno para a cidade (vizinhos e amigos sem imagem). Cores vêm só do catálogo/lista fixa.
export function miniMascot(hex, equip = {}) {
  const safe = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#ff6fae';
  const wrap = document.createElement('div');
  wrap.className = 'mini-char';
  wrap.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true">
    <path d="M100 36c44 0 70 30 70 74 0 44-28 66-70 66S30 154 30 110c0-44 26-74 70-74z" fill="${safe}"/>
    <ellipse cx="78" cy="64" rx="16" ry="9" fill="#fff" opacity=".3"/>
    <ellipse cx="78" cy="102" rx="10" ry="13" fill="#1b1530"/><ellipse cx="122" cy="102" rx="10" ry="13" fill="#1b1530"/>
    <circle cx="82" cy="97" r="3.5" fill="#fff"/><circle cx="126" cy="97" r="3.5" fill="#fff"/>
    <path d="M88 128q12 12 24 0" stroke="#1b1530" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
  renderWear(wrap, { equip, mode: 'default', adjust: {} });
  return wrap;
}
