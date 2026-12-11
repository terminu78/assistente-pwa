// Estado do jogo: nível, XP, moedas, necessidades, inventário, missões e amigos.
// Tudo fica no aparelho (IndexedDB) e é validado ao carregar.
import * as db from '../storage.js';
import { FOOD_BY_ID, WEAR_BY_ID, COLOR_BY_ID, WALL_BY_ID, SLOTS } from './items.js';

export const NEEDS = ['fome', 'energia', 'diversao', 'higiene'];
export const NEED_INFO = {
  fome: { emoji: '🍗', label: 'Fome' },
  energia: { emoji: '⚡', label: 'Energia' },
  diversao: { emoji: '🎈', label: 'Diversão' },
  higiene: { emoji: '🫧', label: 'Higiene' },
};
// Quanto cada necessidade cai por hora (energia sobe dormindo)
const DECAY = { fome: 5, energia: 3, diversao: 4, higiene: 2.5 };
const SLEEP_GAIN = 25;

// XP por ação e limite diário (evita "farmar" tocando sem parar)
const XP_RULE = {
  // cap = máximo de XP por dia vindo dessa ação
  ask: { xp: 3, cap: 45 }, tap: { xp: 1, cap: 15 }, pet: { xp: 2, cap: 20 },
  feed: { xp: 5, cap: 40 }, bath: { xp: 6, cap: 24 }, sleep: { xp: 10, cap: 20 },
  wave: { xp: 2, cap: 20 },
};

export const xpToNext = (lvl) => 40 + lvl * 20;
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const clampN = (v, lo, hi, def) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : def);

function fresh() {
  return {
    v: 1, level: 1, xp: 0, coins: 40,
    needs: { fome: 80, energia: 85, diversao: 70, higiene: 85 },
    sleeping: false, lastTick: Date.now(),
    food: { maca: 2, banana: 1 },
    owned: [], equip: { head: null, eyes: null, neck: null, color: null, wall: null },
    adjust: {},
    daily: { day: '', streak: 0 },
    day: { day: today(), counts: {}, xp: {} },
    missions: { day: '', list: [] },
    best: { catch: 0, jump: 0 },
    friends: [], waved: {},
  };
}

function sanitize(raw) {
  const g = fresh();
  if (!raw || typeof raw !== 'object') return g;
  g.level = Math.round(clampN(raw.level, 1, 999, 1));
  g.xp = Math.round(clampN(raw.xp, 0, 1e6, 0));
  g.coins = Math.round(clampN(raw.coins, 0, 1e7, 40));
  for (const n of NEEDS) g.needs[n] = clampN(raw.needs?.[n], 0, 100, g.needs[n]);
  g.sleeping = raw.sleeping === true;
  g.lastTick = clampN(raw.lastTick, 0, Date.now(), Date.now());
  g.food = {};
  for (const [k, v] of Object.entries(raw.food || {})) if (FOOD_BY_ID[k]) g.food[k] = Math.round(clampN(v, 0, 999, 0));
  const known = (id) => WEAR_BY_ID[id] || COLOR_BY_ID[id] || WALL_BY_ID[id];
  g.owned = Array.isArray(raw.owned) ? [...new Set(raw.owned.filter((id) => typeof id === 'string' && known(id)))] : [];
  for (const s of SLOTS) { const id = raw.equip?.[s]; if (WEAR_BY_ID[id]?.slot === s && g.owned.includes(id)) g.equip[s] = id; }
  if (COLOR_BY_ID[raw.equip?.color] && g.owned.includes(raw.equip.color)) g.equip.color = raw.equip.color;
  if (WALL_BY_ID[raw.equip?.wall] && g.owned.includes(raw.equip.wall)) g.equip.wall = raw.equip.wall;
  for (const mode of ['default', 'image']) {
    for (const s of SLOTS) {
      const a = raw.adjust?.[mode]?.[s];
      if (a) { (g.adjust[mode] ??= {})[s] = { x: clampN(a.x, -0.5, 0.5, 0), y: clampN(a.y, -0.5, 0.5, 0), s: clampN(a.s, 0.3, 3, 1) }; }
    }
  }
  if (typeof raw.daily?.day === 'string') g.daily = { day: raw.daily.day.slice(0, 10), streak: Math.round(clampN(raw.daily.streak, 0, 9999, 0)) };
  if (raw.day?.day === today()) {
    for (const [k, v] of Object.entries(raw.day.counts || {})) if (/^\w{1,20}$/.test(k)) g.day.counts[k] = Math.round(clampN(v, 0, 9999, 0));
    for (const [k, v] of Object.entries(raw.day.xp || {})) if (XP_RULE[k]) g.day.xp[k] = Math.round(clampN(v, 0, 9999, 0));
  }
  if (raw.missions?.day === today() && Array.isArray(raw.missions.list)) {
    g.missions = { day: today(), list: raw.missions.list.slice(0, 5).filter((m) => m && MISSION_BY_ID[m.id]).map((m) => ({ id: m.id, claimed: m.claimed === true })) };
  }
  g.best.catch = Math.round(clampN(raw.best?.catch, 0, 1e7, 0));
  g.best.jump = Math.round(clampN(raw.best?.jump, 0, 1e7, 0));
  g.friends = Array.isArray(raw.friends) ? raw.friends.slice(0, 20) : []; // revalidados em card.js
  if (raw.waved && typeof raw.waved === 'object') for (const [k, v] of Object.entries(raw.waved)) if (/^[\w-]{1,40}$/.test(k) && v === today()) g.waved[k] = v;
  return g;
}

// ───────── missões diárias (dadas pelos vizinhos da cidade) ─────────
export const MISSIONS = [
  { id: 'ask3', npc: 'nina', text: 'Faça 3 perguntas ao seu assistente', count: 'ask', goal: 3, coins: 25, xp: 12 },
  { id: 'feed2', npc: 'bia', text: 'Alimente seu assistente 2 vezes', count: 'feed', goal: 2, coins: 25, xp: 12 },
  { id: 'bath1', npc: 'bia', text: 'Dê um banho caprichado', count: 'bath', goal: 1, coins: 20, xp: 10 },
  { id: 'games2', npc: 'rex', text: 'Jogue 2 partidas de qualquer minijogo', count: 'games', goal: 2, coins: 35, xp: 15 },
  { id: 'catch50', npc: 'rex', text: 'Faça 50 pontos no Pega-pega do céu', count: 'catchBest', goal: 50, coins: 40, xp: 18 },
  { id: 'jump80', npc: 'rex', text: 'Chegue a 80 m no Pulo nas nuvens', count: 'jumpBest', goal: 80, coins: 40, xp: 18 },
  { id: 'pet3', npc: 'tobias', text: 'Faça carinho 3 vezes (segure o personagem)', count: 'pet', goal: 3, coins: 15, xp: 8 },
  { id: 'wave1', npc: 'tobias', text: 'Acene para um vizinho ou amigo na cidade', count: 'wave', goal: 1, coins: 15, xp: 8 },
];
export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

export class Game {
  constructor() {
    this.s = fresh();
    this.listeners = new Set();
    this.saveTimer = null;
  }

  async load() {
    try { this.s = sanitize(await db.get('game')); } catch { this.s = fresh(); }
    this.tick();
    this.ensureDay();
  }

  // Restaura de um backup (validado como se viesse do armazenamento)
  async importState(raw) {
    this.s = sanitize(raw);
    this.s.lastTick = Date.now();
    this.ensureDay();
    await this.flush();
    this.emit({ type: 'look' });
    this.emit({ type: 'inventory' });
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(ev = {}) { for (const fn of this.listeners) fn(ev, this.s); }

  // Salva com atraso curto (junta várias mudanças numa gravação só)
  save() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => db.set('game', this.s).catch(() => {}), 400);
  }
  flush() { clearTimeout(this.saveTimer); return db.set('game', this.s).catch(() => {}); }

  // Atualiza necessidades pelo tempo que passou (inclusive com o app fechado, até 48 h)
  tick(now = Date.now()) {
    const s = this.s;
    const h = Math.min(48, Math.max(0, (now - s.lastTick) / 3600000));
    s.lastTick = now;
    if (h <= 0) return;
    for (const n of NEEDS) {
      if (n === 'energia' && s.sleeping) s.needs.energia = Math.min(100, s.needs.energia + SLEEP_GAIN * h);
      else s.needs[n] = Math.max(0, s.needs[n] - DECAY[n] * (s.sleeping ? 0.5 : 1) * h);
    }
    this.save();
    this.emit({ type: 'needs' });
  }

  ensureDay() {
    const d = today();
    if (this.s.day.day !== d) this.s.day = { day: d, counts: {}, xp: {} };
    if (this.s.missions.day !== d) {
      // 3 missões por dia, de vizinhos diferentes quando possível
      const pool = MISSIONS.slice().sort(() => Math.random() - 0.5);
      const picked = [];
      for (const m of pool) { if (picked.length < 3 && !picked.some((p) => MISSION_BY_ID[p.id].npc === m.npc)) picked.push({ id: m.id, claimed: false }); }
      this.s.missions = { day: d, list: picked };
      this.save();
    }
  }

  // Bônus por entrar no dia (sequência de dias seguidos aumenta o prêmio)
  claimDaily() {
    const d = today();
    if (this.s.daily.day === d) return null;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const streak = this.s.daily.day === today(y) ? this.s.daily.streak + 1 : 1;
    this.s.daily = { day: d, streak };
    const coins = 10 + 5 * Math.min(streak, 7);
    this.addCoins(coins);
    this.addXP(null, 10);
    return { coins, streak };
  }

  count(key, n = 1) {
    this.ensureDay();
    this.s.day.counts[key] = (this.s.day.counts[key] || 0) + n;
    this.save();
    this.emit({ type: 'missions' });
  }
  setMax(key, v) {
    this.ensureDay();
    if ((this.s.day.counts[key] || 0) < v) { this.s.day.counts[key] = v; this.save(); this.emit({ type: 'missions' }); }
  }

  missionProgress(m) {
    const def = MISSION_BY_ID[m.id];
    const v = this.s.day.counts[def.count] || 0;
    return { def, value: Math.min(v, def.goal), done: v >= def.goal, claimed: m.claimed };
  }

  claimMission(id) {
    const m = this.s.missions.list.find((x) => x.id === id);
    if (!m || m.claimed) return null;
    const p = this.missionProgress(m);
    if (!p.done) return null;
    m.claimed = true;
    this.addCoins(p.def.coins);
    this.addXP(null, p.def.xp);
    return p.def;
  }

  // Ganha XP por uma ação (com limite diário) ou um valor direto (action = null)
  addXP(action, amount) {
    this.ensureDay();
    let gain = amount ?? 0;
    if (action) {
      const r = XP_RULE[action];
      if (!r) return 0;
      const used = this.s.day.xp[action] || 0;
      if (used >= r.cap) return 0;
      gain = Math.min(r.xp, r.cap - used);
      this.s.day.xp[action] = used + gain;
    }
    if (gain <= 0) return 0;
    this.s.xp += gain;
    const ups = [];
    while (this.s.xp >= xpToNext(this.s.level)) {
      this.s.xp -= xpToNext(this.s.level);
      this.s.level++;
      const reward = 20 + this.s.level * 5;
      this.s.coins += reward;
      ups.push({ level: this.s.level, coins: reward });
    }
    this.save();
    this.emit({ type: 'xp', gain });
    for (const u of ups) this.emit({ type: 'levelup', ...u });
    return gain;
  }

  addCoins(n) {
    this.s.coins = Math.max(0, Math.round(this.s.coins + n));
    this.save();
    this.emit({ type: 'coins', delta: n });
  }

  changeNeed(n, delta) {
    if (!NEEDS.includes(n)) return;
    this.s.needs[n] = Math.min(100, Math.max(0, this.s.needs[n] + delta));
    this.save();
    this.emit({ type: 'needs' });
  }

  // ───────── loja ─────────
  buyFood(id) {
    const f = FOOD_BY_ID[id];
    if (!f || this.s.coins < f.price) return false;
    this.s.coins -= f.price;
    this.s.food[id] = (this.s.food[id] || 0) + 1;
    this.save(); this.emit({ type: 'coins', delta: -f.price }); this.emit({ type: 'inventory' });
    return true;
  }

  buyItem(item) {
    if (!item || this.s.owned.includes(item.id) || this.s.coins < item.price || this.s.level < (item.lvl || 1)) return false;
    this.s.coins -= item.price;
    this.s.owned.push(item.id);
    this.save(); this.emit({ type: 'coins', delta: -item.price }); this.emit({ type: 'inventory' });
    return true;
  }

  equip(slot, id) {
    if (id && !this.s.owned.includes(id)) return;
    this.s.equip[slot] = this.s.equip[slot] === id ? null : id; // tocar de novo tira
    this.save(); this.emit({ type: 'look' });
  }

  feed(id) {
    const f = FOOD_BY_ID[id];
    if (!f || !this.s.food[id]) return null;
    if (this.s.needs.fome >= 98) return 'cheio';
    this.s.food[id]--;
    if (!this.s.food[id]) delete this.s.food[id];
    this.changeNeed('fome', f.fome);
    if (f.energia) this.changeNeed('energia', f.energia);
    if (f.diversao) this.changeNeed('diversao', f.diversao);
    this.addXP('feed');
    this.count('feed');
    this.emit({ type: 'inventory' });
    return f;
  }

  setSleeping(v) {
    if (this.s.sleeping === v) return;
    this.tick();
    this.s.sleeping = v;
    if (!v && this.s.needs.energia >= 90) this.addXP('sleep');
    this.save(); this.emit({ type: 'sleep' });
  }

  // Humor geral: a necessidade mais baixa
  lowestNeed() {
    let min = null;
    for (const n of NEEDS) if (!min || this.s.needs[n] < this.s.needs[min]) min = n;
    return { need: min, value: this.s.needs[min] };
  }
}
