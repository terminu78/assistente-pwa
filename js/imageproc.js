// Processamento de imagens enviadas pelo usuário — tudo no aparelho.
// Segurança: só aceita bitmaps (sem SVG), redesenha num canvas e exporta PNG novo.
// Isso descarta metadados (EXIF/GPS) e qualquer conteúdo estranho do arquivo original.
// Desempenho: reduz para no máximo MAX px (imagens leves, animação fluida).

const MAX = 640;
const MAX_BYTES = 20 * 1024 * 1024;
const OK_TYPES = /^image\/(png|jpeg|jpg|webp|gif|heic|heif)$/i;

export async function processImage(file, { removeBg = true } = {}) {
  if (!file) throw new Error('Nenhum arquivo.');
  if (file.size > MAX_BYTES) throw new Error('Imagem muito grande (máx. 20 MB).');
  if (file.type && !OK_TYPES.test(file.type)) throw new Error('Formato não suportado. Use PNG, JPG, WEBP ou HEIC.');

  const bmp = await decode(file);
  const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();

  if (removeBg) removeSolidBackground(g, w, h);
  const trimmed = trim(canvas, g);

  const blob = await new Promise((res, rej) => trimmed.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao gerar a imagem.'))), 'image/png'));
  const colors = extractColors(trimmed);
  return { blob, colors };
}

async function decode(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* tenta via <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw new Error('Não consegui ler essa imagem.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Remove fundo de cor sólida (ou quase) por preenchimento a partir das bordas.
function removeSolidBackground(g, w, h) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  // Se a imagem já tem transparência nas bordas, não mexe.
  const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
  if (corners.some((i) => d[i + 3] < 20)) return;

  // Cor de referência = média dos cantos; só remove se os cantos forem parecidos.
  const ref = [0, 1, 2].map((c) => corners.reduce((s, i) => s + d[i + c], 0) / 4);
  const cornerSpread = Math.max(...corners.map((i) => dist(d, i, ref)));
  if (cornerSpread > 60) return;

  const TOL = 48;
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) { stack.push(x, (h - 1) * w + x); }
  for (let y = 0; y < h; y++) { stack.push(y * w, y * w + w - 1); }
  let removed = 0;
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    seen[p] = 1;
    const i = p * 4;
    if (dist(d, i, ref) > TOL) continue;
    d[i + 3] = 0;
    removed++;
    const x = p % w;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (p >= w) stack.push(p - w);
    if (p < w * (h - 1)) stack.push(p + w);
  }
  // Se removeu quase tudo, provavelmente errou: desfaz.
  if (removed > w * h * 0.92) return;
  // Suaviza a borda: pixels vizinhos ao fundo ficam semitransparentes.
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (d[i + 3] === 0) continue;
    const x = p % w;
    const n = (x > 0 && d[i - 1] === 0) + (x < w - 1 && d[i + 7] === 0) + (p >= w && d[i - w * 4 + 3] === 0) + (p < w * (h - 1) && d[i + w * 4 + 3] === 0);
    if (n) d[i + 3] = Math.min(d[i + 3], 255 - n * 50);
  }
  g.putImageData(img, 0, 0);
}

function dist(d, i, ref) {
  const r = d[i] - ref[0], gg = d[i + 1] - ref[1], b = d[i + 2] - ref[2];
  return Math.sqrt(r * r + gg * gg + b * b);
}

// Corta as sobras transparentes para o personagem ficar centralizado.
function trim(canvas, g) {
  const { width: w, height: h } = canvas;
  const d = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0 || (x0 === 0 && y0 === 0 && x1 === w - 1 && y1 === h - 1)) return canvas;
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d').drawImage(canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

// Cor principal (mais frequente e saturada) para o tema do app.
export function extractColors(canvas) {
  const s = document.createElement('canvas');
  s.width = 40; s.height = 40;
  const g = s.getContext('2d', { willReadFrequently: true });
  g.drawImage(canvas, 0, 0, 40, 40);
  const d = g.getImageData(0, 0, 40, 40).data;
  const bins = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const [hh, ss, ll] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
    if (ll < 0.12 || ll > 0.92) continue;
    const key = Math.round(hh / 20) * 20;
    const wgt = 0.3 + ss;
    const b = bins.get(key) || { w: 0, h: 0, s: 0, l: 0 };
    b.w += wgt; b.h += hh * wgt; b.s += ss * wgt; b.l += ll * wgt;
    bins.set(key, b);
  }
  let best = null;
  for (const b of bins.values()) if (!best || b.w > best.w) best = b;
  if (!best) return null;
  const h = best.h / best.w;
  const sat = Math.max(0.45, Math.min(0.85, best.s / best.w));
  return { accent: `hsl(${h.toFixed(0)} ${(sat * 100).toFixed(0)}% 62%)`, hue: Math.round(h) };
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const dd = max - min;
  const s = l > 0.5 ? dd / (2 - max - min) : dd / (max + min);
  let h;
  if (max === r) h = (g - b) / dd + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / dd + 2;
  else h = (r - g) / dd + 4;
  return [h * 60, s, l];
}
