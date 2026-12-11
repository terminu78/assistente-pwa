// Telas do "mundo": Casa (4 cômodos), Jogos, Cidade (vizinhos + amigos) e Loja.
import { NEEDS, NEED_INFO, xpToNext, MISSION_BY_ID } from './state.js';
import { FOODS, FOOD_BY_ID, WEAR, WEAR_BY_ID, COLORS, COLOR_BY_ID, WALLS, WALL_BY_ID, SLOTS, SLOT_LABEL } from './items.js';
import { renderWear, bodyColor, startAdjust, stopAdjust, miniMascot } from './accessories.js';
import { MiniGame, GAMES, makeSprite } from './games.js';
import { encodeCard, decodeCard, sanitizeFriend, makeId, thumbFromUrl } from './card.js';
import { PERSONAS } from '../personas.js';

const $ = (id) => document.getElementById(id);
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (text, cls, fn) => { const b = h('button', 'btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };

// Vizinhos da cidade (personagens originais)
const NPCS = [
  { id: 'bia', name: 'Bia da Padaria', place: 'Padaria', emoji: '🥐', color: '#ffb36b', wear: { head: 'laco' }, house: '#ffd9b3',
    lines: ['Pão quentinho saindo! Quer um lanche? 🥐', 'Um assistente bem alimentado é um assistente feliz!', 'Passa aqui todo dia que eu sempre guardo algo pra você.'] },
  { id: 'nina', name: 'Nina Cientista', place: 'Laboratório', emoji: '🔬', color: '#6fe3d0', wear: { eyes: 'redondos' }, house: '#c9f2ea',
    lines: ['Sabia que perguntar é o primeiro passo de toda descoberta? 🔬', 'Estou estudando como os celulares sonham... 🤓', 'Curiosidade é o melhor combustível!'] },
  { id: 'rex', name: 'Rex Treinador', place: 'Ginásio', emoji: '🏅', color: '#4f8bff', wear: { head: 'bone', neck: 'medalha' }, house: '#cfe0ff',
    lines: ['Bora treinar! Pulo nas nuvens é ótimo pras pernas! 💪', 'Campeão não nasce pronto: joga todo dia!', 'Seu recorde tá aí pra ser quebrado!'] },
  { id: 'tobias', name: 'Tobias Carteiro', place: 'Correio', emoji: '✉️', color: '#9b6bff', wear: { neck: 'gravata' }, house: '#e3d6ff',
    lines: ['Entrego cartões de amizade pra toda a cidade! ✉️', 'Quer convidar um amigo? É só me passar o cartão dele.', 'Cada amigo novo ganha uma casinha aqui na rua!'] },
];
const NPC_BY_ID = Object.fromEntries(NPCS.map((n) => [n.id, n]));

export class World {
  constructor(ctx) {
    // ctx: { game, char, getSettings, say, play, toast, unlock, setSleeping, isSleeping, imageUrl, onShowChat }
    this.c = ctx;
    this.game = ctx.game;
    this.tab = 'chat';
    this.room = 'cozinha';
    this.blockTapUntil = 0;
    this.bath = { on: false, progress: 0 };
  }

  init() {
    for (const b of document.querySelectorAll('.nav button')) b.addEventListener('click', () => this.show(b.dataset.tab));
    for (const b of document.querySelectorAll('.room-tabs button')) b.addEventListener('click', () => this.setRoom(b.dataset.room));
    for (const b of document.querySelectorAll('.shop-tabs button')) b.addEventListener('click', () => { this.shopCat = b.dataset.cat; this.renderShop(); });
    this.shopCat = 'food';
    $('hudCoins').addEventListener('click', () => this.show('shop'));
    this.game.on((ev) => this.onGame(ev));
    this.initBath();
    this.initGames();
    this.renderHud();
    this.applyLook();
  }

  blockTap() { return Date.now() < this.blockTapUntil || this.bath.on; }

  // ───────── navegação ─────────
  show(tab) {
    if (tab === this.tab) return;
    this.c.unlock();
    stopAdjust();
    this.bath.on = false;
    $('roomScene')?.classList.remove('soap');
    this.tab = tab;
    document.body.dataset.tab = tab;
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.dataset.tab !== tab;
    for (const b of document.querySelectorAll('.nav button')) b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false');
    // O personagem (com o balão de fala) "vai junto" para a casinha
    const parts = [$('bubble'), document.querySelector('.tail'), this.c.char.root];
    if (tab === 'house') { $('roomChar').append(...parts); this.setRoom(this.room); }
    else if (parts[2].parentElement !== $('stage')) { $('stage').append(...parts); }
    if (tab === 'games') this.renderGames();
    if (tab === 'city') this.renderCity();
    if (tab === 'shop') this.renderShop();
    if (tab === 'chat') this.c.onShowChat?.();
  }

  // ───────── HUD (nível, XP, moedas) ─────────
  renderHud() {
    const s = this.game.s;
    $('hudLevel').textContent = 'Nv ' + s.level;
    const pct = Math.round((s.xp / xpToNext(s.level)) * 100);
    $('hudXpFill').style.width = pct + '%';
    $('hudXp').setAttribute('aria-label', `Experiência: ${s.xp} de ${xpToNext(s.level)}`);
    $('hudCoins').textContent = '🪙 ' + s.coins;
    if (this.tab === 'house') this.renderNeeds();
  }

  renderNeeds() {
    const box = $('needs');
    box.replaceChildren(...NEEDS.map((n) => {
      const v = Math.round(this.game.s.needs[n]);
      const row = h('div', 'need');
      row.title = NEED_INFO[n].label;
      const bar = h('div', 'need-bar');
      const fill = h('div', 'need-fill');
      fill.style.width = v + '%';
      fill.dataset.level = v < 25 ? 'low' : v < 55 ? 'mid' : 'ok';
      bar.append(fill);
      row.append(h('span', 'need-ico', NEED_INFO[n].emoji), bar);
      row.setAttribute('aria-label', `${NEED_INFO[n].label}: ${v}%`);
      return row;
    }));
  }

  onGame(ev) {
    this.renderHud();
    if (ev.type === 'levelup') this.celebrate(ev);
    if (ev.type === 'look') this.applyLook();
    if (ev.type === 'sleep' && this.tab === 'house') this.setRoom(this.room);
    if (ev.type === 'inventory' && this.tab === 'house') this.renderRoomActions();
    if (ev.type === 'inventory' && this.tab === 'shop') this.renderShop();
    if (ev.type === 'missions' && this.tab === 'city' && this.openNpc) this.openNpcSheet(this.openNpc);
  }

  celebrate({ level, coins }) {
    this.c.play('happy');
    this.c.toast(`🎉 Nível ${level}! Ganhou ${coins} moedas`, 3500);
    this.c.say(this.c.line('levelup', { nivel: level }), { mood: 'happy', start: 'happy' });
    const stage = this.c.char.root.parentElement;
    for (let i = 0; i < 14; i++) {
      const e = h('span', 'confetti', ['🎉', '✨', '⭐', '🪙', '🎈'][i % 5]);
      e.style.left = (10 + Math.random() * 80) + '%';
      e.style.setProperty('--dx', (Math.random() * 80 - 40).toFixed(0) + 'px');
      e.style.animationDelay = (i * 0.05) + 's';
      e.addEventListener('animationend', () => e.remove(), { once: true });
      stage.append(e);
    }
  }

  // Roupinhas + cor + papel de parede
  applyLook() {
    const s = this.game.s;
    const ch = this.c.char;
    bodyColor(ch.root, s.equip);
    const mode = ch.mode === 'default' ? 'default' : 'image';
    if (ch.body) renderWear(ch.body, { equip: s.equip, mode, adjust: s.adjust });
    const scene = $('roomScene');
    if (scene) scene.dataset.wall = WALL_BY_ID[s.equip.wall] ? s.equip.wall : '';
  }

  // ───────── Casa ─────────
  setRoom(room) {
    this.room = room;
    stopAdjust();
    this.bath.on = false;
    $('roomScene').classList.remove('soap');
    $('roomScene').dataset.room = room;
    for (const b of document.querySelectorAll('.room-tabs button')) b.setAttribute('aria-current', b.dataset.room === room ? 'true' : 'false');
    $('roomScene').classList.toggle('dark', room === 'quarto' && this.game.s.sleeping);
    this.renderNeeds();
    this.renderRoomActions();
  }

  renderRoomActions() {
    const box = $('roomActions');
    const s = this.game.s;
    box.replaceChildren();
    if (this.room === 'cozinha') {
      const owned = FOODS.filter((f) => s.food[f.id]);
      if (!owned.length) box.append(h('p', 'hint', 'A geladeira está vazia! Compre comida na Loja.'));
      const row = h('div', 'food-row');
      for (const f of owned) {
        const b = h('button', 'food-btn');
        b.type = 'button';
        b.append(h('span', 'food-emoji', f.emoji), h('span', 'food-count', '×' + s.food[f.id]));
        b.setAttribute('aria-label', `Dar ${f.name} (${s.food[f.id]})`);
        b.addEventListener('click', () => this.feed(f.id, b));
        row.append(b);
      }
      box.append(row, btn('🛒 Comprar comida', '', () => { this.shopCat = 'food'; this.show('shop'); }));
    } else if (this.room === 'banheiro') {
      box.append(h('p', 'hint', 'Toque em "Ensaboar" e esfregue o dedo no seu assistente até a barra encher. 🫧'),
        btn(this.bath.on ? '✋ Parar' : '🧼 Ensaboar', 'primary', () => this.toggleSoap()));
      const pr = h('div', 'need-bar bath-bar'); const fill = h('div', 'need-fill'); fill.id = 'bathFill'; fill.style.width = this.bath.progress + '%'; pr.append(fill);
      box.append(pr);
    } else if (this.room === 'quarto') {
      box.append(h('p', 'hint', s.sleeping ? 'Dormindo... a energia sobe mesmo com o app fechado. 💤' : 'Apague a luz para seu assistente dormir e recuperar energia.'),
        btn(s.sleeping ? '💡 Acender a luz' : '🌙 Apagar a luz', 'primary', () => this.toggleSleep()));
    } else {
      box.append(btn('👕 Guarda-roupa', 'primary', () => this.openWardrobe()),
        btn('🎨 Papel de parede', '', () => this.openWalls()),
        btn('🎮 Jogar', '', () => this.show('games')));
    }
  }

  feed(id, el) {
    this.c.unlock();
    if (this.game.s.sleeping) { this.c.toast('Shh... está dormindo 💤'); return; }
    const r = this.game.feed(id);
    if (r === 'cheio') { this.c.say(this.c.line('full'), { mood: 'idle' }); return; }
    if (!r) return;
    this.c.play('happy');
    navigator.vibrate?.(20);
    // comida "voa" até o personagem
    const f = h('span', 'fly-food', r.emoji);
    const from = el.getBoundingClientRect(); const to = this.c.char.root.getBoundingClientRect();
    f.style.left = from.left + from.width / 2 + 'px'; f.style.top = from.top + 'px';
    f.style.setProperty('--tx', (to.left + to.width / 2 - from.left - from.width / 2) + 'px');
    f.style.setProperty('--ty', (to.top + to.height * 0.6 - from.top) + 'px');
    f.addEventListener('animationend', () => f.remove(), { once: true });
    document.body.append(f);
    setTimeout(() => this.c.say(this.c.line('eat', { comida: r.name.toLowerCase() }), { mood: 'happy', start: 'eat' }), 450);
  }

  toggleSleep() {
    this.c.unlock();
    const v = !this.game.s.sleeping;
    this.game.setSleeping(v);
    this.c.setSleeping(v);
    $('roomScene').classList.toggle('dark', v && this.room === 'quarto');
    this.c.play(v ? 'sleep' : 'wake');
    this.renderRoomActions();
  }

  initBath() {
    const scene = $('roomScene');
    // Progresso pela distância esfregada (igual em celular rápido ou lento)
    let lastPt = null, lastFoam = 0;
    const end = () => { lastPt = null; };
    scene.addEventListener('pointerup', end);
    scene.addEventListener('pointercancel', end);
    scene.addEventListener('pointermove', (e) => {
      if (!this.bath.on || !(e.buttons || e.pointerType === 'touch')) return;
      const r = this.c.char.root.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { lastPt = null; return; }
      const pt = { x: e.clientX, y: e.clientY };
      const dist = lastPt ? Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y) : 0;
      lastPt = pt;
      if (!dist) return;
      this.blockTapUntil = Date.now() + 800;
      // ~6 passadas de um lado ao outro do personagem enchem a barra
      this.bath.progress = Math.min(100, this.bath.progress + (dist / r.width) * 17);
      const fill = $('bathFill'); if (fill) fill.style.width = this.bath.progress.toFixed(1) + '%';
      const now = performance.now();
      if (now - lastFoam > 70 && scene.querySelectorAll('.bubble-foam').length < 24) {
        lastFoam = now;
        const b = h('span', 'bubble-foam');
        const sr = scene.getBoundingClientRect();
        b.style.left = (e.clientX - sr.left) + 'px'; b.style.top = (e.clientY - sr.top) + 'px';
        b.style.setProperty('--s', (0.6 + Math.random() * 0.9).toFixed(2));
        scene.append(b);
      }
      if (this.bath.progress >= 100) { lastPt = null; this.finishBath(); }
    }, { passive: true });
  }

  toggleSoap() {
    this.c.unlock();
    if (this.game.s.sleeping) { this.c.toast('Shh... está dormindo 💤'); return; }
    this.bath.on = !this.bath.on;
    $('roomScene').classList.toggle('soap', this.bath.on);
    this.renderRoomActions();
  }

  finishBath() {
    this.bath = { on: false, progress: 0 };
    this.blockTapUntil = Date.now() + 1500;
    const scene = $('roomScene');
    scene.classList.remove('soap');
    for (const b of scene.querySelectorAll('.bubble-foam')) { b.classList.add('pop'); b.addEventListener('animationend', () => b.remove(), { once: true }); }
    this.game.changeNeed('higiene', 45);
    this.game.addXP('bath');
    this.game.count('bath');
    this.c.play('happy');
    this.c.say(this.c.line('clean'), { mood: 'happy', start: 'happy' });
    this.renderRoomActions();
  }

  // Guarda-roupa: vestir e ajustar
  openWardrobe() {
    const sheet = $('wardrobe');
    const body = $('wardrobeBody');
    const s = this.game.s;
    const ch = this.c.char;
    const mode = ch.mode === 'default' ? 'default' : 'image';
    body.replaceChildren();
    const owned = WEAR.filter((w) => s.owned.includes(w.id));
    if (!owned.length) body.append(h('p', 'hint', 'Você ainda não tem roupinhas. Que tal dar uma olhada na Loja? 🛍️'));
    for (const slot of SLOTS) {
      const items = owned.filter((w) => w.slot === slot);
      if (!items.length) continue;
      body.append(h('h3', null, SLOT_LABEL[slot]));
      const grid = h('div', 'item-grid');
      for (const w of items) {
        const card = h('button', 'item-card' + (s.equip[slot] === w.id ? ' on' : ''));
        card.type = 'button';
        const pic = h('div', 'item-pic'); pic.innerHTML = w.svg;
        card.append(pic, h('span', 'item-name', w.name), h('span', 'item-price', s.equip[slot] === w.id ? '✓ Usando' : 'Vestir'));
        card.addEventListener('click', () => { this.game.equip(slot, w.id); this.c.play('tap'); this.openWardrobe(); });
        grid.append(card);
      }
      body.append(grid);
      if (s.equip[slot] && mode === 'image') {
        const row = h('div', 'row');
        row.append(btn('✋ Ajustar ' + SLOT_LABEL[slot].toLowerCase(), '', () => { sheet.close(); this.beginAdjust(slot); }));
        body.append(row);
      }
    }
    const colors = COLORS.filter((c) => s.owned.includes(c.id));
    if (colors.length) {
      body.append(h('h3', null, 'Cor do mascote'));
      if (mode !== 'default') body.append(h('p', 'hint', 'A cor vale para o mascote padrão (Configurações › Aparência › Mascote).'));
      const grid = h('div', 'item-grid');
      for (const c of colors) {
        const card = h('button', 'item-card' + (s.equip.color === c.id ? ' on' : ''));
        card.type = 'button';
        const dot = h('div', 'color-dot'); dot.style.background = c.hex;
        card.append(dot, h('span', 'item-name', c.name), h('span', 'item-price', s.equip.color === c.id ? '✓ Usando' : 'Usar'));
        card.addEventListener('click', () => { this.game.equip('color', c.id); this.c.play('tap'); this.openWardrobe(); });
        grid.append(card);
      }
      body.append(grid);
    }
    if (!sheet.open) sheet.showModal();
  }

  beginAdjust(slot) {
    const ch = this.c.char;
    const bar = $('adjustBar');
    const adj = startAdjust(ch.root, {
      slot, game: this.game, mode: 'image',
      onChange: () => renderWear(ch.body, { equip: this.game.s.equip, mode: 'image', adjust: this.game.s.adjust }),
    });
    $('adjustTitle').textContent = 'Arraste para mover: ' + SLOT_LABEL[slot];
    $('adjustSize').value = String(adj.getScale());
    $('adjustSize').oninput = (e) => adj.setScale(+e.target.value);
    $('adjustReset').onclick = () => { adj.reset(); $('adjustSize').value = '1'; };
    $('adjustDone').onclick = () => { stopAdjust(); bar.hidden = true; this.c.toast('Ajuste salvo ✅'); };
    bar.hidden = false;
  }

  openWalls() {
    const sheet = $('wardrobe');
    const body = $('wardrobeBody');
    const s = this.game.s;
    body.replaceChildren(h('h3', null, 'Papel de parede'));
    const grid = h('div', 'item-grid');
    const opts = [{ id: null, name: 'Padrão' }, ...WALLS.filter((w) => s.owned.includes(w.id))];
    for (const w of opts) {
      const on = (s.equip.wall || null) === w.id;
      const card = h('button', 'item-card' + (on ? ' on' : ''));
      card.type = 'button';
      const pic = h('div', 'wall-pic'); pic.dataset.wall = w.id || '';
      card.append(pic, h('span', 'item-name', w.name), h('span', 'item-price', on ? '✓ Usando' : 'Usar'));
      card.addEventListener('click', () => { if (w.id) this.game.equip('wall', w.id); else { this.game.s.equip.wall = null; this.game.save(); this.game.emit({ type: 'look' }); } this.openWalls(); });
      grid.append(card);
    }
    body.append(grid);
    if (opts.length === 1) body.append(h('p', 'hint', 'Compre papéis de parede na Loja › Decoração.'));
    if (!sheet.open) sheet.showModal();
  }

  // ───────── Jogos ─────────
  initGames() {
    const view = $('gameView');
    this.mini = new MiniGame({
      view, canvas: $('gameCanvas'),
      hud: { score: $('gScore'), coins: $('gCoins'), lives: $('gLives') },
      play: (n) => this.c.play(n),
      onEnd: (r) => this.endGame(r),
    });
    $('gClose').addEventListener('click', () => this.closeGame());
    $('gPause').addEventListener('click', () => (this.mini.running ? this.mini.pause() : this.mini.resume()));
    $('gResume').addEventListener('click', () => this.mini.resume());
    $('gAgain').addEventListener('click', () => this.playGame(this.mini.kind));
    $('gExit').addEventListener('click', () => this.closeGame());
    $('gQuit').addEventListener('click', () => this.closeGame());
  }

  renderGames() {
    const list = $('gameList');
    const s = this.game.s;
    list.replaceChildren(...Object.entries(GAMES).map(([id, g]) => {
      const card = h('div', 'game-card');
      card.append(h('div', 'game-emoji', g.emoji), h('h3', null, g.name), h('p', 'hint', g.how),
        h('p', 'game-best', `🏆 Recorde: ${s.best[id]}${id === 'jump' ? ' m' : ' pts'}`),
        btn('▶︎ Jogar', 'primary', () => this.playGame(id)));
      return card;
    }));
    $('gameEnergy').textContent = `⚡ Energia: ${Math.round(s.needs.energia)}% · cada partida gasta um pouco e dá diversão 🎈`;
  }

  async playGame(kind) {
    this.c.unlock();
    if (this.game.s.sleeping) { this.c.toast('Seu assistente está dormindo 💤 (Casa › Quarto)'); return; }
    if (this.game.s.needs.energia < 12) { this.c.toast('Muito cansado para jogar 😴 Coloque para dormir (Casa › Quarto).', 3500); return; }
    const ch = this.c.char;
    this.mini.sprite = await makeSprite({ mode: ch.mode, imageUrl: ch.urls?.idle, color: getComputedStyle(ch.root).getPropertyValue('--body').trim() || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() });
    $('gameView').hidden = false;
    $('gameView').dataset.state = 'playing';
    $('gTitle').textContent = GAMES[kind].name;
    document.body.classList.add('in-game');
    requestAnimationFrame(() => this.mini.start(kind));
  }

  endGame({ kind, score, coins }) {
    const g = this.game;
    const xp = Math.max(1, Math.floor(kind === 'catch' ? score / 8 : score / 10));
    const record = score > g.s.best[kind];
    if (record) g.s.best[kind] = score;
    g.addCoins(coins);
    g.addXP(null, xp);
    g.changeNeed('diversao', 20);
    g.changeNeed('energia', -8);
    g.changeNeed('fome', -4);
    g.count('games');
    g.setMax(kind === 'catch' ? 'catchBest' : 'jumpBest', score);
    $('gameView').dataset.state = 'over';
    $('gResult').textContent = `${record ? '🏆 NOVO RECORDE! ' : ''}${score}${kind === 'jump' ? ' m' : ' pontos'}`;
    $('gReward').textContent = `+${coins} 🪙   +${xp} XP   +20 🎈`;
  }

  closeGame() {
    this.mini.stop();
    $('gameView').hidden = true;
    document.body.classList.remove('in-game');
    this.renderGames();
  }

  // ───────── Cidade ─────────
  async renderCity() {
    const street = $('street');
    const s = this.game.s;
    const lots = [];
    // sua casa
    const mine = this.lot({ name: 'Sua casa', label: '🏠', color: '#ffd1e6', char: this.myMini(), onClick: () => this.show('house') });
    mine.classList.add('lot-mine');
    lots.push(mine);
    for (const n of NPCS) {
      const pending = s.missions.list.some((m) => MISSION_BY_ID[m.id].npc === n.id && !m.claimed);
      const lot = this.lot({ name: n.name, label: n.emoji + ' ' + n.place, color: n.house, char: miniMascot(n.color, n.wear), badge: pending ? '!' : '', onClick: () => this.openNpcSheet(n.id) });
      lots.push(lot);
    }
    for (const f of s.friends) {
      const c = f.avatar ? (() => { const d = h('div', 'mini-char'); const img = h('img'); img.alt = ''; img.src = f.avatar; d.append(img); renderWear(d, { equip: f.wear, mode: 'image', adjust: {} }); return d; })()
        : miniMascot(COLOR_BY_ID[f.color]?.hex || PERSONAS[f.persona]?.accent, f.wear);
      lots.push(this.lot({ name: f.name, label: `💛 Nv ${f.level}`, color: '#fff1b8', char: c, onClick: () => this.openFriendSheet(f.id) }));
    }
    lots.push(this.lot({ name: 'Terreno livre', label: '➕ Convidar amigo', color: '#e9e9f2', char: h('div', 'mini-char empty', '❔'), onClick: () => this.openNpcSheet('tobias') }));
    street.replaceChildren(...lots);
  }

  myMini() {
    const ch = this.c.char;
    const s = this.game.s;
    if (ch.mode !== 'default' && ch.urls?.idle) {
      const d = h('div', 'mini-char'); const img = h('img'); img.alt = ''; img.src = ch.urls.idle; d.append(img);
      renderWear(d, { equip: s.equip, mode: 'image', adjust: s.adjust });
      return d;
    }
    const color = COLOR_BY_ID[s.equip.color]?.hex || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    return miniMascot(/^#/.test(color) ? color : '#ff6fae', s.equip);
  }

  lot({ name, label, color, char, onClick, badge }) {
    const lot = h('button', 'lot');
    lot.type = 'button';
    const house = h('div', 'house');
    house.style.setProperty('--house', color);
    house.append(h('div', 'roof'), h('div', 'win'), h('div', 'door'));
    if (badge) house.append(h('span', 'lot-badge', badge));
    lot.append(house, char, h('span', 'lot-name', name), h('span', 'lot-label', label));
    lot.addEventListener('click', () => { this.c.unlock(); this.c.play('tap'); onClick(); });
    return lot;
  }

  openNpcSheet(id) {
    const n = NPC_BY_ID[id];
    this.openNpc = id;
    const g = this.game;
    const body = $('npcBody');
    $('npcTitle').textContent = n.name;
    body.replaceChildren();
    const top = h('div', 'npc-top');
    top.append(miniMascot(n.color, n.wear), h('p', 'npc-line', n.lines[Math.floor(Math.random() * n.lines.length)]));
    body.append(top);
    // missões deste vizinho
    const mine = g.s.missions.list.filter((m) => MISSION_BY_ID[m.id].npc === id);
    if (mine.length) {
      body.append(h('h3', null, 'Missão de hoje'));
      for (const m of mine) {
        const p = g.missionProgress(m);
        const row = h('div', 'mission');
        row.append(h('span', 'mission-text', `${p.def.text} (${p.value}/${p.def.goal})`), h('span', 'mission-reward', `${p.def.coins} 🪙 · ${p.def.xp} XP`));
        if (p.claimed) row.append(h('span', 'mission-done', '✓ Recebido'));
        else row.append(btn(p.done ? '🎁 Receber' : 'Em andamento', p.done ? 'primary' : '', () => {
          const d = g.claimMission(m.id);
          if (d) { this.c.play('happy'); this.c.toast(`+${d.coins} 🪙  +${d.xp} XP`); this.openNpcSheet(id); }
        }));
        body.append(row);
      }
    }
    body.append(btn('👋 Acenar', '', () => this.wave('npc-' + id, n.name)));
    if (id === 'bia') {
      const key = 'gift-bia';
      const got = g.s.waved[key];
      body.append(btn(got ? '🥐 Volte amanhã para outro presente' : '🎁 Pegar lanche grátis do dia', got ? '' : 'primary', () => {
        if (g.s.waved[key]) return;
        const f = FOODS[Math.floor(Math.random() * 5)];
        g.s.food[f.id] = (g.s.food[f.id] || 0) + 1;
        g.s.waved[key] = g.s.day.day;
        g.save(); g.emit({ type: 'inventory' });
        this.c.play('happy'); this.c.toast(`Ganhou ${f.emoji} ${f.name}!`);
        this.openNpcSheet(id);
      }));
    }
    if (id === 'tobias') this.cardTools(body);
    if (!$('npcSheet').open) $('npcSheet').showModal();
  }

  wave(key, name) {
    const g = this.game;
    if (g.s.waved[key]) { this.c.toast(`Você já acenou para ${name} hoje 👋`); return; }
    g.s.waved[key] = g.s.day.day;
    g.addXP('wave');
    g.count('wave');
    this.c.play('tap');
    this.c.toast(`${name} acenou de volta! 👋 +XP`);
  }

  cardTools(body) {
    body.append(h('h3', null, 'Seu cartão de amizade'),
      h('p', 'hint', 'Envie para um amigo que também tem o app. Ele cola na cidade dele e sua casinha aparece lá. O cartão leva só nome, nível e visual.'));
    const row = h('div', 'row');
    row.append(btn('📤 Compartilhar', 'primary', () => this.shareCard()), btn('📋 Copiar', '', () => this.shareCard(true)));
    body.append(row, h('h3', null, 'Adicionar amigo'));
    const ta = h('textarea', 'text card-input');
    ta.placeholder = 'Cole aqui o código ASSIST1-… do seu amigo';
    ta.maxLength = 16000;
    ta.rows = 3;
    body.append(ta, btn('➕ Adicionar à cidade', '', async () => {
      try {
        const f = await decodeCard(ta.value);
        const g = this.game;
        if (f.id === this.myId()) throw new Error('Esse é o seu próprio cartão 😄');
        const i = g.s.friends.findIndex((x) => x.id === f.id);
        if (i >= 0) g.s.friends[i] = f; else {
          if (g.s.friends.length >= 20) throw new Error('Limite de 20 amigos.');
          g.s.friends.push(f);
        }
        g.save();
        ta.value = '';
        this.c.play('happy');
        this.c.toast(`${f.name} agora mora na sua cidade! 🏡`);
        $('npcSheet').close();
        this.renderCity();
      } catch (e) { this.c.toast(e.message || 'Código inválido.', 3000); }
    }));
  }

  myId() {
    let id = localStorage.getItem('cardId');
    if (!id || !/^[0-9a-f]{16}$/.test(id)) { id = makeId(); localStorage.setItem('cardId', id); }
    return id;
  }

  async shareCard(copyOnly = false) {
    const st = this.c.getSettings();
    const ch = this.c.char;
    const avatar = ch.mode !== 'default' ? await thumbFromUrl(ch.urls?.idle).catch(() => null) : null;
    const code = encodeCard({ id: this.myId(), name: st.name, persona: st.persona, level: this.game.s.level, equip: this.game.s.equip, avatar });
    const text = `Vem morar na minha cidade! 🏙️ No app Meu Assistente, vá em Cidade › Correio e cole este código:\n${code}`;
    if (!copyOnly && navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(code); this.c.toast('Código copiado! Cole numa conversa com seu amigo 📋'); }
    catch { this.c.toast('Não consegui copiar automaticamente.'); }
  }

  openFriendSheet(fid) {
    const g = this.game;
    const f = g.s.friends.find((x) => x.id === fid);
    if (!f) return;
    this.openNpc = null;
    $('npcTitle').textContent = f.name;
    const body = $('npcBody');
    body.replaceChildren();
    const top = h('div', 'npc-top');
    const c = f.avatar ? (() => { const d = h('div', 'mini-char'); const img = h('img'); img.alt = ''; img.src = f.avatar; d.append(img); renderWear(d, { equip: f.wear, mode: 'image', adjust: {} }); return d; })()
      : miniMascot(COLOR_BY_ID[f.color]?.hex || PERSONAS[f.persona]?.accent, f.wear);
    top.append(c, h('p', 'npc-line', `Nível ${f.level} · ${PERSONAS[f.persona]?.emoji || ''} ${PERSONAS[f.persona]?.label || ''}`));
    body.append(top,
      btn('👋 Acenar', 'primary', () => this.wave('f-' + f.id, f.name)),
      h('p', 'hint', 'Para ver o visual novo do seu amigo, peça um cartão atualizado e cole de novo no Correio.'),
      btn('🗑 Remover da cidade', 'danger', () => {
        if (!confirm(`Remover ${f.name} da sua cidade?`)) return;
        g.s.friends = g.s.friends.filter((x) => x.id !== fid);
        g.save(); $('npcSheet').close(); this.renderCity();
      }));
    if (!$('npcSheet').open) $('npcSheet').showModal();
  }

  // ───────── Loja ─────────
  renderShop() {
    const s = this.game.s;
    for (const b of document.querySelectorAll('.shop-tabs button')) b.setAttribute('aria-current', b.dataset.cat === this.shopCat ? 'true' : 'false');
    const grid = $('shopGrid');
    const cards = [];
    const buyMsg = (ok, item) => {
      if (ok) { this.c.play('happy'); this.c.toast(`Comprou ${item.name}! ✨`); }
      else if (s.level < (item.lvl || 1)) this.c.toast(`Libera no nível ${item.lvl} 🔒`);
      else this.c.toast('Moedas insuficientes 🪙 Jogue minijogos para ganhar mais!');
    };
    if (this.shopCat === 'food') {
      for (const f of FOODS) {
        const card = this.shopCard({ pic: h('div', 'food-emoji big', f.emoji), name: f.name, sub: `+${f.fome} 🍗${f.energia ? ` +${f.energia} ⚡` : ''}${f.diversao ? ` +${f.diversao} 🎈` : ''}`, price: f.price, owned: s.food[f.id] ? `Tem ${s.food[f.id]}` : '' });
        card.addEventListener('click', () => buyMsg(this.game.buyFood(f.id), f));
        cards.push(card);
      }
    } else {
      const list = this.shopCat === 'wear' ? WEAR : this.shopCat === 'color' ? COLORS : WALLS;
      for (const it of list) {
        let pic;
        if (this.shopCat === 'wear') { pic = h('div', 'item-pic'); pic.innerHTML = it.svg; }
        else if (this.shopCat === 'color') { pic = h('div', 'color-dot'); pic.style.background = it.hex; }
        else { pic = h('div', 'wall-pic'); pic.dataset.wall = it.id; }
        const has = s.owned.includes(it.id);
        const locked = s.level < it.lvl;
        const card = this.shopCard({ pic, name: it.name, sub: this.shopCat === 'wear' ? SLOT_LABEL[it.slot] : '', price: it.price, owned: has ? '✓ Seu' : locked ? `🔒 Nv ${it.lvl}` : '', locked });
        card.addEventListener('click', () => {
          if (has) { if (this.shopCat === 'wall') { this.show('house'); this.setRoom('sala'); this.openWalls(); } else { this.show('house'); this.setRoom('sala'); this.openWardrobe(); } return; }
          buyMsg(this.game.buyItem(it), it);
        });
        cards.push(card);
      }
    }
    grid.replaceChildren(...cards);
  }

  shopCard({ pic, name, sub, price, owned, locked }) {
    const card = h('button', 'item-card' + (locked ? ' locked' : ''));
    card.type = 'button';
    card.append(pic, h('span', 'item-name', name));
    if (sub) card.append(h('span', 'item-sub', sub));
    card.append(h('span', 'item-price', owned || `🪙 ${price}`));
    return card;
  }
}
