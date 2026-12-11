// Minijogos originais em canvas:
//  • Pega-pega do céu: arraste para pegar frutas e moedas e fugir das bombas.
//  • Pulo nas nuvens: suba pulando de nuvem em nuvem (arraste ou incline o celular).
// Desempenho: um único loop requestAnimationFrame, resolução limitada a 2x,
// sprites pré-desenhados e pausa automática quando o app sai da tela.

const DPR = () => Math.min(2, window.devicePixelRatio || 1);
const rand = (a, b) => a + Math.random() * (b - a);

const emojiCache = new Map();
function emojiSprite(ch, size) {
  const key = ch + size;
  if (emojiCache.has(key)) return emojiCache.get(key);
  const c = document.createElement('canvas');
  const d = DPR();
  c.width = c.height = Math.ceil(size * 1.3 * d);
  const g = c.getContext('2d');
  g.scale(d, d);
  g.font = `${size}px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ch, size * 0.65, size * 0.7);
  emojiCache.set(key, c);
  return c;
}

export const GAMES = {
  catch: { name: 'Pega-pega do céu', emoji: '🍎', how: 'Arraste o dedo para mover seu assistente. Pegue frutas e moedas e fuja das bombas 💣! São 3 vidas.' },
  jump: { name: 'Pulo nas nuvens', emoji: '☁️', how: 'Seu assistente pula sozinho. Arraste o dedo (ou incline o celular) para cair nas nuvens. Nuvens cinzas quebram, molas dão super pulo!' },
};

export class MiniGame {
  constructor({ view, canvas, hud, sprite, onEnd, play }) {
    this.view = view; this.canvas = canvas; this.hud = hud;
    this.sprite = sprite; this.onEnd = onEnd; this.play = play || (() => {});
    this.g = canvas.getContext('2d');
    this.running = false;
    this.pointer = null;
    this.tilt = null;
    this.bindInput();
    this.onVis = () => { if (document.hidden && this.running) this.pause(); };
    document.addEventListener('visibilitychange', this.onVis);
  }

  bindInput() {
    const pos = (e) => { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    this.canvas.addEventListener('pointerdown', (e) => { this.pointer = pos(e); this.canvas.setPointerCapture?.(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => { if (this.pointer) this.pointer = pos(e); });
    const up = () => { this.pointer = null; };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
    this.onTilt = (e) => { if (e.gamma != null) this.tilt = Math.max(-1, Math.min(1, e.gamma / 25)); };
  }

  // iOS pede permissão para o sensor de inclinação (só dentro de um toque)
  async enableTilt() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') return;
      }
      window.addEventListener('deviceorientation', this.onTilt);
    } catch { /* sem sensor */ }
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const d = DPR();
    this.W = r.width; this.H = r.height;
    this.canvas.width = Math.round(r.width * d);
    this.canvas.height = Math.round(r.height * d);
    this.g.setTransform(d, 0, 0, d, 0, 0);
  }

  start(kind) {
    this.kind = kind;
    this.resize();
    this.t = 0; this.score = 0; this.coins = 0; this.lives = 3; this.shake = 0;
    if (kind === 'catch') this.initCatch(); else { this.initJump(); this.enableTilt(); }
    this.running = true;
    this.updateHud();
    this.loop();
  }

  loop() {
    let last = performance.now();
    const frame = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      this.t += dt;
      if (this.kind === 'catch') this.updateCatch(dt); else this.updateJump(dt);
      if (!this.running) return;
      this.draw();
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.view.dataset.state = 'paused';
  }
  resume() {
    this.view.dataset.state = 'playing';
    this.running = true;
    this.loop();
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('deviceorientation', this.onTilt);
  }

  finish() {
    this.stop();
    this.play('oops');
    this.onEnd?.({ kind: this.kind, score: Math.floor(this.score), coins: this.coins });
  }

  updateHud() {
    const unit = this.kind === 'jump' ? ' m' : '';
    this.hud.score.textContent = Math.floor(this.score) + unit;
    this.hud.coins.textContent = '🪙 ' + this.coins;
    this.hud.lives.textContent = this.kind === 'catch' ? '❤️'.repeat(Math.max(0, this.lives)) : '';
  }

  // ───────── Pega-pega do céu ─────────
  initCatch() {
    this.px = this.W / 2;
    this.items = [];
    this.spawnT = 0.6;
  }

  updateCatch(dt) {
    const target = this.pointer ? this.pointer.x : this.px;
    this.px += (target - this.px) * Math.min(1, dt * 14);
    this.px = Math.max(30, Math.min(this.W - 30, this.px));
    const speedUp = Math.min(2.6, 1 + this.t / 40);
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = Math.max(0.28, 0.85 - this.t * 0.008);
      const r = Math.random();
      const bombChance = Math.min(0.35, 0.15 + this.t * 0.004);
      const type = r < bombChance ? 'bomb' : r < bombChance + 0.38 ? 'coin' : r < 0.985 ? 'fruit' : 'heart';
      const fruits = ['🍎', '🍌', '🍓', '🍇', '🍊', '🍉', '🥝'];
      this.items.push({
        x: rand(24, this.W - 24), y: -30, type,
        vy: rand(150, 210) * speedUp,
        ch: type === 'bomb' ? '💣' : type === 'coin' ? '🪙' : type === 'heart' ? '💖' : fruits[Math.floor(Math.random() * fruits.length)],
        rot: rand(-1, 1),
      });
    }
    const py = this.H - 70;
    for (const it of this.items) {
      it.y += it.vy * dt;
      if (!it.hit && Math.abs(it.x - this.px) < 38 && Math.abs(it.y - py) < 34) {
        it.hit = true;
        if (it.type === 'bomb') { this.lives--; this.shake = 0.35; this.play('oops'); navigator.vibrate?.(80); }
        else if (it.type === 'coin') { this.coins++; this.score += 2; this.play('blip'); }
        else if (it.type === 'heart') { this.lives = Math.min(3, this.lives + 1); this.play('happy'); }
        else { this.score += 5; this.play('tap'); }
        this.updateHud();
      }
    }
    this.items = this.items.filter((it) => !it.hit && it.y < this.H + 40);
    if (this.shake > 0) this.shake -= dt;
    if (this.lives <= 0) this.finish();
  }

  drawCatch(g) {
    const sky = g.createLinearGradient(0, 0, 0, this.H);
    sky.addColorStop(0, '#7ec8ff'); sky.addColorStop(1, '#d9f1ff');
    g.fillStyle = sky; g.fillRect(0, 0, this.W, this.H);
    g.fillStyle = '#7bd389'; g.fillRect(0, this.H - 30, this.W, 30);
    for (const it of this.items) {
      const s = emojiSprite(it.ch, 34);
      const d = DPR();
      g.drawImage(s, it.x - s.width / d / 2, it.y - s.height / d / 2, s.width / d, s.height / d);
    }
    this.drawPlayer(g, this.px, this.H - 70, 76, 0);
  }

  // ───────── Pulo nas nuvens ─────────
  initJump() {
    this.p = { x: this.W / 2, y: this.H - 120, vx: 0, vy: -700 };
    this.camY = 0;
    this.maxH = 0;
    this.plats = [{ x: this.W / 2 - 50, y: this.H - 40, w: 100, type: 'n' }];
    this.topY = this.H - 40;
    this.genPlatforms();
  }

  genPlatforms() {
    while (this.topY > this.camY - this.H) {
      const height = Math.max(0, -this.topY / 10);
      const gap = rand(70, 95) + Math.min(70, height / 6);
      this.topY -= gap;
      const w = Math.max(58, 96 - height / 20);
      const r = Math.random();
      let type = 'n';
      if (height > 120 && r < 0.18) type = 'break';
      else if (height > 250 && r < 0.38) type = 'move';
      const pl = { x: rand(8, this.W - w - 8), y: this.topY, w, type, vx: type === 'move' ? rand(50, 110) * (Math.random() < 0.5 ? -1 : 1) : 0 };
      if (type !== 'break' && Math.random() < 0.22) pl.coin = true;
      if (type === 'n' && Math.random() < 0.06) pl.spring = true;
      this.plats.push(pl);
      // garante uma nuvem firme quando aparecer uma que quebra
      if (type === 'break') { this.topY -= 20; this.plats.push({ x: rand(8, this.W - w - 8), y: this.topY, w, type: 'n' }); }
    }
  }

  updateJump(dt) {
    const p = this.p;
    let dir = 0;
    if (this.pointer) dir = Math.max(-1, Math.min(1, (this.pointer.x - p.x) / 60));
    else if (this.tilt != null) dir = this.tilt;
    p.vx += (dir * 330 - p.vx) * Math.min(1, dt * 10);
    p.x += p.vx * dt;
    if (p.x < -20) p.x = this.W + 20;
    if (p.x > this.W + 20) p.x = -20;
    const prevY = p.y;
    p.vy += 1500 * dt;
    p.y += p.vy * dt;
    for (const pl of this.plats) {
      if (pl.type === 'move') { pl.x += pl.vx * dt; if (pl.x < 4 || pl.x + pl.w > this.W - 4) pl.vx *= -1; }
      if (pl.gone) continue;
      // só colide caindo, cruzando a borda de cima da nuvem
      if (p.vy > 0 && prevY + 22 <= pl.y && p.y + 22 >= pl.y && p.x > pl.x - 10 && p.x < pl.x + pl.w + 10) {
        if (pl.type === 'break') { pl.gone = true; this.play('oops'); continue; }
        p.vy = pl.spring ? -1150 : -720;
        this.play(pl.spring ? 'happy' : 'blip');
      }
      if (pl.coin && Math.abs(p.x - (pl.x + pl.w / 2)) < 26 && Math.abs(p.y - (pl.y - 26)) < 26) {
        pl.coin = false; this.coins++; this.play('tap'); this.updateHud();
      }
    }
    const targetCam = p.y - this.H * 0.4;
    if (targetCam < this.camY) this.camY = targetCam;
    this.maxH = Math.max(this.maxH, (this.H - 120 - p.y) / 10);
    if (Math.floor(this.maxH) !== Math.floor(this.score)) { this.score = this.maxH; this.updateHud(); }
    this.plats = this.plats.filter((pl) => pl.y < this.camY + this.H + 60);
    this.genPlatforms();
    if (p.y - this.camY > this.H + 60) this.finish();
  }

  drawJump(g) {
    const h = Math.min(1, this.maxH / 600);
    const sky = g.createLinearGradient(0, 0, 0, this.H);
    sky.addColorStop(0, `hsl(${215 + h * 40} 70% ${62 - h * 45}%)`);
    sky.addColorStop(1, `hsl(${200 + h * 40} 80% ${85 - h * 50}%)`);
    g.fillStyle = sky; g.fillRect(0, 0, this.W, this.H);
    if (h > 0.4) { // estrelas lá no alto
      g.fillStyle = `rgba(255,255,255,${(h - 0.4) * 1.5})`;
      for (let i = 0; i < 30; i++) { const sx = (i * 97) % this.W; const sy = ((i * 53 - this.camY * 0.1) % this.H + this.H) % this.H; g.fillRect(sx, sy, 2, 2); }
    }
    for (const pl of this.plats) {
      if (pl.gone) continue;
      const y = pl.y - this.camY;
      g.fillStyle = pl.type === 'break' ? '#9aa3b5' : pl.type === 'move' ? '#e9f3ff' : '#ffffff';
      const r = 12;
      g.beginPath();
      g.arc(pl.x + r, y + 6, r, Math.PI * 0.5, Math.PI * 1.5);
      g.arc(pl.x + pl.w * 0.35, y - 2, r + 4, Math.PI, Math.PI * 2);
      g.arc(pl.x + pl.w * 0.68, y, r + 2, Math.PI, Math.PI * 2);
      g.arc(pl.x + pl.w - r, y + 6, r, Math.PI * 1.5, Math.PI * 0.5);
      g.closePath();
      g.fill();
      if (pl.spring) { g.fillStyle = '#ff5f6d'; g.fillRect(pl.x + pl.w / 2 - 9, y - 16, 18, 10); }
      if (pl.coin) { const s = emojiSprite('🪙', 24); const d = DPR(); g.drawImage(s, pl.x + pl.w / 2 - s.width / d / 2, y - 44, s.width / d, s.height / d); }
    }
    this.drawPlayer(g, this.p.x, this.p.y - this.camY, 60, this.p.vx / 1200);
  }

  drawPlayer(g, x, y, size, tilt) {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    const s = this.sprite;
    if (s) g.drawImage(s, -size / 2, -size / 2, size, size);
    g.restore();
  }

  draw() {
    const g = this.g;
    g.save();
    if (this.shake > 0) g.translate(rand(-6, 6), rand(-6, 6));
    if (this.kind === 'catch') this.drawCatch(g); else this.drawJump(g);
    g.restore();
  }
}

// Sprite do personagem para os jogos (mascote vetorial ou a imagem do usuário)
export async function makeSprite({ mode, imageUrl, color }) {
  const d = DPR();
  const c = document.createElement('canvas');
  c.width = c.height = Math.round(96 * d);
  const g = c.getContext('2d');
  g.scale(d, d);
  if (mode !== 'default' && imageUrl) {
    try {
      const img = new Image(); img.src = imageUrl; await img.decode();
      const k = Math.min(96 / img.width, 96 / img.height);
      g.drawImage(img, (96 - img.width * k) / 2, (96 - img.height * k) / 2, img.width * k, img.height * k);
      return c;
    } catch { /* cai no mascote */ }
  }
  g.scale(96 / 200, 96 / 200);
  g.fillStyle = color || '#ff6fae';
  g.fill(new Path2D('M100 36c44 0 70 30 70 74 0 44-28 66-70 66S30 154 30 110c0-44 26-74 70-74z'));
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(78, 64, 16, 9, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1b1530';
  g.beginPath(); g.ellipse(78, 102, 10, 13, 0, 0, Math.PI * 2); g.ellipse(122, 102, 10, 13, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(82, 97, 3.5, 0, Math.PI * 2); g.arc(126, 97, 3.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1b1530'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(88, 128); g.quadraticCurveTo(100, 140, 112, 128); g.stroke();
  return c;
}
