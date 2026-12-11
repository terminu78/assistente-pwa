// Cartão de amigo: um código de texto com nome, nível, visual e (opcional) miniatura.
// Sem servidor: você compartilha o código (WhatsApp, etc.) e o amigo cola no app dele.
// Segurança: tudo é validado campo a campo; a miniatura é redesenhada num canvas antes de usar.
import { WEAR_BY_ID, COLOR_BY_ID, SLOTS } from './items.js';
import { PERSONA_IDS } from '../personas.js';

const PREFIX = 'ASSIST1-';
const MAX_CODE = 16000;
const MAX_IMG = 14000;

const b64url = (str) => btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, max);

export function makeId() {
  const a = new Uint8Array(8);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Miniatura 64 px em WebP/PNG a partir da imagem do personagem
export async function thumbFromUrl(url) {
  if (!url) return null;
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const k = Math.min(64 / img.width, 64 / img.height);
  g.drawImage(img, (64 - img.width * k) / 2, (64 - img.height * k) / 2, img.width * k, img.height * k);
  let data = c.toDataURL('image/webp', 0.7);
  if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/png');
  return data.length <= MAX_IMG ? data : null;
}

export function encodeCard({ id, name, persona, level, equip, avatar }) {
  const data = { i: id, n: name, p: persona, l: level, c: equip.color || null, e: SLOTS.map((s) => equip[s] || null) };
  if (avatar) data.a = avatar;
  return PREFIX + b64url(JSON.stringify(data));
}

export async function decodeCard(code) {
  const raw = String(code || '').trim().replace(/\s+/g, '');
  if (!raw.startsWith(PREFIX) || raw.length > MAX_CODE) throw new Error('Código inválido.');
  let d;
  try { d = JSON.parse(unb64url(raw.slice(PREFIX.length))); } catch { throw new Error('Código corrompido.'); }
  return sanitizeFriend({ id: d.i, name: d.n, persona: d.p, level: d.l, color: d.c, wear: d.e, avatar: d.a }, true);
}

// Também usado ao carregar amigos salvos
export async function sanitizeFriend(f, strict = false) {
  if (!f || typeof f !== 'object') throw new Error('Cartão inválido.');
  const id = typeof f.id === 'string' && /^[0-9a-f]{16}$/.test(f.id) ? f.id : null;
  const name = clean(f.name, 24);
  if (!id || !name) throw new Error('Cartão incompleto.');
  const out = {
    id, name,
    persona: PERSONA_IDS.includes(f.persona) ? f.persona : 'fofa',
    level: Number.isFinite(+f.level) ? Math.min(999, Math.max(1, Math.round(+f.level))) : 1,
    color: COLOR_BY_ID[f.color] ? f.color : null,
    wear: {},
    avatar: null,
  };
  const wear = Array.isArray(f.wear) ? f.wear : SLOTS.map((s) => f.wear?.[s]);
  SLOTS.forEach((s, i) => { if (WEAR_BY_ID[wear[i]]?.slot === s) out.wear[s] = wear[i]; });
  if (f.avatar) {
    if (typeof f.avatar !== 'string' || f.avatar.length > MAX_IMG || !/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(f.avatar)) {
      if (strict) throw new Error('Imagem do cartão inválida.');
    } else {
      out.avatar = await redraw(f.avatar).catch(() => null);
    }
  }
  return out;
}

// Redesenha a imagem: o que sai é sempre um bitmap novo e pequeno
async function redraw(dataUrl) {
  // decodifica o base64 manualmente (a CSP do app não permite fetch de data:)
  const [head, b64] = dataUrl.split(',');
  const type = head.slice(5, head.indexOf(';'));
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], { type });
  const bmp = await createImageBitmap(blob);
  if (bmp.width > 256 || bmp.height > 256) throw new Error('grande');
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  c.getContext('2d').drawImage(bmp, 0, 0, 64, 64);
  bmp.close?.();
  const out = c.toDataURL('image/png');
  return out.length <= MAX_IMG * 2 ? out : null;
}
