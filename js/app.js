import * as db from './storage.js';
import { Brain } from './engine.js';
import { PERSONAS, PERSONA_IDS, fmt } from './personas.js';
import { STARTERS } from './kb.js';
import { Character, POSES } from './character.js';
import { processImage } from './imageproc.js';
import { play, unlockAudio, setSoundEnabled, suspendAudio, audioState } from './audio.js';
import { detectPlatform, quickPlatform, PLATFORM_LABEL } from './platform.js';
import { Reminders, sanitizeReminders, dayPart, isNight, todayKey, LIMIT as REM_LIMIT } from './reminders.js';
import { Game } from './game/state.js';
import { World } from './game/world.js';
import { isAdjusting } from './game/accessories.js';
import { sanitizeFriend } from './game/card.js';
import { initVoices, getVoices, speak, stopSpeech, unlockSpeech, ttsSupported } from './speech.js';

const VERSION = '1.3.1';
const $ = (id) => document.getElementById(id);

const DEFAULTS = {
  name: 'Lumi', genero: 'f', persona: 'fofa',
  voice: true, sound: true, voiceURI: '',
  imgMode: 'default', removeBg: true, useColors: true, colors: null,
  water: 0, dayGreet: true, lastGreetDay: '', device: 'auto',
  onboarded: false,
};
const LIMITS = { custom: 200, keys: 12, keyLen: 40, answer: 600, history: 40, importBytes: 1_000_000 };

let S = { ...DEFAULTS };
let custom = [];
const brain = new Brain();
const game = new Game();
let world = null;
let char;
const history = [];
let sayId = 0;
let lastAct = Date.now();
let idleSaid = false;
let sleeping = false;

const persona = () => PERSONAS[S.persona] || PERSONAS.fofa;
const rand = (a, b) => a + Math.random() * (b - a);
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

// ───────── utilidades de texto/validação (segurança) ─────────
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max);

function sanitizeSettings(raw) {
  const o = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return o;
  if (typeof raw.name === 'string' && clean(raw.name, 24)) o.name = clean(raw.name, 24);
  if (raw.genero === 'm' || raw.genero === 'f') o.genero = raw.genero;
  if (PERSONA_IDS.includes(raw.persona)) o.persona = raw.persona;
  for (const k of ['voice', 'sound', 'removeBg', 'useColors', 'onboarded', 'dayGreet']) if (typeof raw[k] === 'boolean') o[k] = raw[k];
  if ([0, 30, 45, 60, 90, 120].includes(raw.water)) o.water = raw.water;
  if (['auto', 'ios', 'samsung', 'android'].includes(raw.device)) o.device = raw.device;
  if (typeof raw.lastGreetDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastGreetDay)) o.lastGreetDay = raw.lastGreetDay;
  if (typeof raw.voiceURI === 'string') o.voiceURI = raw.voiceURI.slice(0, 200);
  if (['default', 'single', 'poses'].includes(raw.imgMode)) o.imgMode = raw.imgMode;
  if (raw.colors && typeof raw.colors.accent === 'string' && /^hsl\(\d{1,3} \d{1,3}% \d{1,3}%\)$/.test(raw.colors.accent)) {
    o.colors = { accent: raw.colors.accent };
  }
  return o;
}

function sanitizeCustom(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const it of list.slice(0, LIMITS.custom)) {
    if (!it || !Array.isArray(it.k)) continue;
    const k = it.k.map((x) => clean(x, LIMITS.keyLen)).filter(Boolean).slice(0, LIMITS.keys);
    const a = clean(it.a, LIMITS.answer);
    if (k.length && a) out.push({ k, a });
  }
  return out;
}

const save = () => db.set('settings', S).catch(() => toast('Não consegui salvar.'));

// ───────── plataforma ─────────
let detected = quickPlatform();
const platform = () => (S.device && S.device !== 'auto' ? S.device : detected);
const isIOS = () => platform() === 'ios';
function syncPlatform() { S.platform = platform(); }
const buzz = (ms) => { if (S.sound && navigator.vibrate) try { navigator.vibrate(ms); } catch { /* opcional */ } };

// ───────── interface ─────────
let toastTimer;
function toast(msg, ms = 2200) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}

function applyTheme() {
  const p = persona();
  const useImg = S.useColors && S.colors?.accent && S.imgMode !== 'default';
  document.documentElement.style.setProperty('--accent', useImg ? S.colors.accent : p.accent);
  $('charName').textContent = S.name;
  $('personaLabel').textContent = `${p.emoji} ${p.label}`;
  $('btnMute').textContent = S.voice || S.sound ? '🔊' : '🔇';
  document.title = S.name;
}

function renderChips(list) {
  const box = $('chips');
  box.replaceChildren(...list.slice(0, 6).map((txt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = txt;
    b.addEventListener('click', () => ask(txt));
    return b;
  }));
  box.scrollLeft = 0;
}

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Mostra a fala no balão (efeito de digitação), fala em voz alta e anima.
function say(text, { mood = 'happy', q = '', voice = true, start = 'talk' } = {}) {
  const id = ++sayId;
  const bubble = $('bubble');
  const out = $('bubbleText');
  $('bubbleQ').textContent = q ? 'Você: ' + q : '';
  bubble.classList.add('show');
  out.classList.remove('typing');
  bubble.scrollTop = 0;

  const p = persona();
  const finish = () => {
    if (id !== sayId) return;
    if (sleeping) { char.set('sleep'); return; }
    const rest = game.lowestNeed().value < 20 ? 'sad' : 'idle';
    char.set(mood === 'idle' ? rest : mood, mood === 'idle' || mood === 'sad' ? 0 : 1800, rest);
  };
  if (start === 'talk') char.set('talk');
  else char.set(start, 750, 'talk');

  const useVoice = voice && S.voice && ttsSupported();
  if (reduceMotion.matches) {
    out.textContent = text;
  } else {
    const chars = Array.from(text); // não corta emojis ao meio
    const step = Math.max(1, Math.ceil(chars.length / 80));
    let n = 0;
    const tick = () => {
      if (id !== sayId || document.hidden) { if (id === sayId) out.textContent = text; return; }
      n = Math.min(chars.length, n + step);
      out.textContent = chars.slice(0, n).join('');
      if (!useVoice && n % (step * 4) < step) play('blip', p.sound);
      if (n < chars.length) setTimeout(tick, 18);
    };
    tick();
  }

  if (useVoice) {
    speak(text, { voiceURI: S.voiceURI, rate: p.voice.rate, pitch: p.voice.pitch, onEnd: finish });
  } else {
    stopSpeech();
    setTimeout(finish, Math.min(4500, 700 + text.length * 22));
  }
}

function thinking(q) {
  ++sayId;
  stopSpeech();
  $('bubbleQ').textContent = 'Você: ' + q;
  const out = $('bubbleText');
  out.textContent = '';
  out.classList.add('typing');
  $('bubble').classList.add('show');
  char.set('think');
}

function addHistory(q, a) {
  history.push({ q, a });
  if (history.length > LIMITS.history) history.shift();
}

function renderHistory() {
  const ul = $('histList');
  if (!history.length) {
    const li = document.createElement('li');
    li.textContent = 'Nada por aqui ainda. Faça uma pergunta!';
    ul.replaceChildren(li);
    return;
  }
  ul.replaceChildren(...history.slice().reverse().map(({ q, a }) => {
    const li = document.createElement('li');
    const qq = document.createElement('div'); qq.className = 'q'; qq.textContent = 'Você: ' + q;
    const aa = document.createElement('div'); aa.className = 'a'; aa.textContent = a;
    li.append(qq, aa);
    return li;
  }));
}

// ───────── conversa ─────────
let asking = false;
async function ask(raw) {
  const q = clean(raw, 200);
  if (!q || asking) return;
  asking = true;
  activity();
  unlock();
  play('send', persona().sound);
  thinking(q);
  const r = brain.answer(q, S);
  const [a, b] = persona().thinkMs;
  await delay(rand(a, b));
  play(r.fallback ? 'oops' : 'reply', persona().sound);
  say(r.text, { mood: r.fallback ? 'idle' : r.mood, q });
  addHistory(q, r.text);
  game.addXP('ask');
  game.count('ask');
  renderChips(r.suggestions || shuffled(STARTERS).slice(0, 4));
  asking = false;
}

// ───────── toques no personagem ─────────
let pressTimer = null;
let longPressed = false;
const taps = [];

function unlock() { unlockAudio(); unlockSpeech(); }

function activity() {
  lastAct = Date.now();
  idleSaid = false;
  if (sleeping) wake(false);
}

function wake(withLine = true) {
  sleeping = false;
  if (game.s.sleeping) game.setSleeping(false);
  if (withLine) {
    play('wake', persona().sound);
    say(brain.line('wake', S), { mood: 'happy', start: 'surprise' });
  } else {
    char.set('idle');
  }
}

function onTap() {
  unlock();
  if (sleeping) { lastAct = Date.now(); wake(true); return; }
  activity();
  const now = Date.now();
  taps.push(now);
  while (taps.length && now - taps[0] > 2500) taps.shift();
  const p = persona();
  if (taps.length >= 6) {
    taps.length = 0;
    play('oops', p.sound);
    say(brain.line('spam', S), { mood: 'idle', start: 'surprise' });
    return;
  }
  play('tap', p.sound);
  buzz(12);
  game.addXP('tap');
  say(brain.line('tap', S), { mood: 'happy', start: 'happy' });
}

function onPet() {
  unlock();
  activity();
  const p = persona();
  play('pet', p.sound);
  buzz([15, 60, 15]);
  hearts();
  game.addXP('pet');
  game.count('pet');
  game.changeNeed('diversao', 2);
  say(brain.line('pet', S), { mood: 'happy', start: 'pet' });
}

function hearts() {
  if (reduceMotion.matches) return;
  const stage = $('charWrap').parentElement;
  const r = $('charWrap').getBoundingClientRect();
  const sr = stage.getBoundingClientRect();
  for (let i = 0; i < 5; i++) {
    const h = document.createElement('span');
    h.className = 'heart';
    h.textContent = ['💖', '💕', '✨', '💗', '🥰'][i];
    h.style.left = (r.left - sr.left + r.width * rand(0.2, 0.8)) + 'px';
    h.style.top = (r.top - sr.top + r.height * 0.3) + 'px';
    h.style.setProperty('--dx', rand(-40, 40).toFixed(0) + 'px');
    h.style.animationDelay = (i * 0.08) + 's';
    h.addEventListener('animationend', () => h.remove(), { once: true });
    stage.append(h);
  }
}

function bindCharacter() {
  const el = $('charWrap');
  const busy = () => isAdjusting() || world?.blockTap();
  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || busy()) return;
    longPressed = false;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => { longPressed = true; onPet(); }, 550);
  });
  const cancel = () => clearTimeout(pressTimer);
  el.addEventListener('pointerup', cancel);
  el.addEventListener('pointerleave', cancel);
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('click', () => { if (!longPressed && !busy()) onTap(); longPressed = false; });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Ocioso → comentário → dorme. Pausa tudo em segundo plano (bateria).
let idleInterval = null;
let idleTicks = 0;
function startIdleLoop() {
  clearInterval(idleInterval);
  idleInterval = setInterval(() => {
    if (document.hidden) return;
    if (++idleTicks % 12 === 0) game.tick();
    if (sleeping || asking || $('settings').open || $('onboard').open || !$('gameView').hidden) return;
    if (idleTicks % 4 === 0 && reminders.tick()) return;
    const low = game.lowestNeed();
    const t = Date.now() - lastAct;
    if (t > (isNight() ? 60_000 : 120_000)) {
      sleeping = true;
      stopSpeech();
      play('sleep', persona().sound);
      char.set('sleep');
      $('bubbleQ').textContent = '';
      $('bubbleText').textContent = brain.line('sleep', S);
    } else if (t > 45_000 && !idleSaid) {
      idleSaid = true;
      if (low.value < 30) say(brain.line(NEED_LINE[low.need], S), { mood: 'sad', voice: false, start: 'sad' });
      else say(brain.line('idle', S), { mood: 'idle', voice: false });
    } else if (low.value < 20 && char.state === 'idle') {
      char.set('sad');
    } else if (t > 8000 && char.state === 'idle' && Math.random() < 0.18) {
      fidget();
    }
  }, 5000);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    game.flush();
    stopSpeech();
    suspendAudio();
    char?.pause();
    clearInterval(idleInterval);
  } else {
    char?.resume();
    game.tick();
    game.ensureDay();
    startIdleLoop();
  }
});

const NEED_LINE = { fome: 'hungry', energia: 'tired', diversao: 'bored', higiene: 'dirty' };

// Pequenos movimentos quando está parado (olha para os lados, pulinho)
function fidget() {
  if (reduceMotion.matches) return;
  const el = $('charWrap');
  const kind = ['look', 'look', 'hop'][Math.floor(Math.random() * 3)];
  if (kind === 'hop') { char.set('happy', 1300); return; }
  el.classList.remove('fidget-look');
  void el.offsetWidth; // reinicia a animação
  el.classList.add('fidget-look');
  setTimeout(() => el.classList.remove('fidget-look'), 2000);
}

// O personagem se inclina (e o mascote olha) na direção do dedo/cursor.
function bindLook() {
  if (reduceMotion.matches) return;
  const el = $('charWrap');
  let raf = 0, px = 0, py = 0, resetT = 0;
  const apply = () => {
    raf = 0;
    const r = el.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (px - (r.left + r.width / 2)) / (window.innerWidth / 2)));
    const dy = Math.max(-1, Math.min(1, (py - (r.top + r.height / 2)) / (window.innerHeight / 2)));
    el.style.setProperty('--lean', (dx * 4).toFixed(2) + 'deg');
    const eyes = el.querySelector('.m-eyes');
    if (eyes) eyes.style.transform = `translate(${(dx * 6).toFixed(1)}px, ${(dy * 5).toFixed(1)}px)`;
  };
  const onMove = (e) => {
    if (sleeping || document.hidden) return;
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(apply);
    clearTimeout(resetT);
    resetT = setTimeout(() => {
      el.style.setProperty('--lean', '0deg');
      const eyes = el.querySelector('.m-eyes');
      if (eyes) eyes.style.transform = '';
    }, 1800);
  };
  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerdown', onMove, { passive: true });
}

// ───────── lembretes ─────────
let remList = [];
const saveRem = (list) => { remList = list; db.set('reminders', list).catch(() => {}); };
const reminders = new Reminders({
  save: saveRem,
  onReminder: (r, late) => {
    if (asking) return;
    if (sleeping) wake(false);
    lastAct = Date.now();
    play('happy', persona().sound);
    say(brain.line(late ? 'late' : 'remind', S, { texto: r.text, hora: r.time }), { mood: 'happy', start: 'surprise' });
    if ($('settings').open) renderReminders();
  },
  onWater: () => {
    if (asking) return;
    if (sleeping) wake(false);
    lastAct = Date.now();
    play('reply', persona().sound);
    say(brain.line('water', S), { mood: 'happy', start: 'happy' });
  },
});

function renderReminders() {
  const ul = $('remList');
  ul.replaceChildren(...remList.map((r, idx) => {
    const li = document.createElement('li');
    const k = document.createElement('div'); k.className = 'k'; k.textContent = '⏰ ' + r.time + ' · todo dia';
    const a = document.createElement('div'); a.className = 'a'; a.textContent = r.text;
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'del'; del.textContent = '🗑'; del.setAttribute('aria-label', 'Apagar lembrete');
    del.addEventListener('click', () => {
      const list = remList.slice(); list.splice(idx, 1);
      reminders.setList(list); saveRem(reminders.list); renderReminders();
    });
    li.append(k, a, del);
    return li;
  }));
}

// Saudação conforme o horário (bom dia / boa tarde / boa noite)
function greeting() {
  if (!S.dayGreet) return brain.line('greet', S);
  return brain.line(dayPart(), S);
}

// ───────── diagnóstico ─────────
async function renderDiag() {
  const items = [];
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  items.push(standalone ? '✅ Instalado na Tela de Início' : 'ℹ️ Aberto no navegador (instale para usar em tela cheia)');
  let offline = false;
  try {
    if (navigator.serviceWorker?.controller) {
      const need = ['./index.html', './js/app.js', './js/engine.js', './css/app.css'];
      const hits = await Promise.all(need.map((u) => caches.match(new URL(u, location.href).href)));
      offline = hits.every(Boolean);
    }
  } catch { /* sem cache */ }
  items.push(offline ? '✅ Pronto para funcionar offline' : '⏳ Offline ainda não pronto: abra o app com internet, feche e abra de novo');
  if (!('serviceWorker' in navigator)) items.push('❌ Este navegador não permite modo offline (aba privada ou navegador embutido?)');
  else {
    const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
    const st = reg?.active ? 'ativo' : reg?.installing ? 'instalando…' : reg?.waiting ? 'aguardando' : 'não registrado';
    items.push(`🔧 Modo offline: ${st}${navigator.serviceWorker.controller ? ', controlando esta tela' : ', NÃO controla esta tela (feche e abra o app)'}`);
    const err = localStorage.getItem('swError');
    if (err) items.push('❌ Erro ao ativar o offline: ' + err);
  }
  items.push(ttsSupported() ? `🗣️ Vozes em português: ${getVoices().length || 'nenhuma ainda (toque em Testar voz)'}` : '⚠️ Voz não disponível neste navegador');
  const st = audioState();
  items.push(st === 'running' ? '✅ Sons liberados' : st === 'sem-toque' ? 'ℹ️ Sons liberam no primeiro toque' : `⚠️ Áudio: ${st} (toque em Testar sons)`);
  if (isIOS()) items.push('audioSession' in navigator ? '✅ Toca mesmo no modo silencioso' : 'ℹ️ No modo silencioso o som pode ficar mudo (iOS antigo)');
  items.push(`📱 Aparelho: ${PLATFORM_LABEL[platform()]}${S.device === 'auto' ? ' (detectado)' : ''}`);
  $('diag').replaceChildren(...items.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
}

// ───────── imagens ─────────
async function loadImages() {
  const images = {};
  if (S.imgMode === 'single') {
    images.single = await db.get('img:single');
  } else if (S.imgMode === 'poses') {
    images.poses = {};
    for (const p of POSES) images.poses[p.id] = await db.get('img:pose:' + p.id);
  }
  char.setImages(S.imgMode, images);
  if (S.imgMode !== 'default' && char.mode === 'default') toast('Envie uma imagem para usar esse modo.');
}

async function handleImage(file, key) {
  if (!file) return null;
  toast('Processando imagem…', 10_000);
  try {
    const { blob, colors } = await processImage(file, { removeBg: S.removeBg });
    await db.set(key, blob);
    if (colors && (key === 'img:single' || key === 'img:pose:idle')) S.colors = colors;
    toast('Imagem salva! ✅');
    return blob;
  } catch (err) {
    toast(err?.message || 'Não consegui usar essa imagem.', 3500);
    return null;
  }
}

const thumbUrls = new Map();
function setThumb(img, blob) {
  const old = thumbUrls.get(img);
  if (old) URL.revokeObjectURL(old);
  if (blob) {
    const u = URL.createObjectURL(blob);
    thumbUrls.set(img, u);
    img.src = u;
    img.hidden = false;
  } else {
    thumbUrls.delete(img);
    img.removeAttribute('src');
    img.hidden = true;
  }
}

async function renderPoseList() {
  const box = $('poseList');
  const rows = [];
  for (const p of POSES) {
    const row = document.createElement('div');
    row.className = 'pose';
    const img = document.createElement('img');
    img.className = 'thumb';
    img.alt = p.label;
    setThumb(img, await db.get('img:pose:' + p.id));
    const info = document.createElement('div');
    info.className = 'pose-info';
    const b = document.createElement('b'); b.textContent = p.label + (p.id === 'idle' ? ' *' : '');
    const sm = document.createElement('small'); sm.textContent = p.hint;
    info.append(b, sm);
    const pick = document.createElement('label');
    pick.className = 'btn';
    pick.textContent = img.hidden ? 'Enviar' : 'Trocar';
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*'; input.hidden = true;
    pick.append(input);
    input.addEventListener('change', async () => {
      const blob = await handleImage(input.files[0], 'img:pose:' + p.id);
      input.value = '';
      if (!blob) return;
      setThumb(img, blob);
      pick.firstChild.textContent = 'Trocar';
      S.imgMode = 'poses';
      syncModeRadios();
      await save();
      await loadImages();
      applyTheme();
      char.set(p.id === 'idle' ? 'happy' : p.id, 1500);
    });
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'btn'; del.textContent = '🗑'; del.setAttribute('aria-label', 'Remover ' + p.label);
    del.addEventListener('click', async () => {
      await db.del('img:pose:' + p.id);
      setThumb(img, null);
      pick.firstChild.textContent = 'Enviar';
      await loadImages();
    });
    row.append(img, info, pick, del);
    rows.push(row);
  }
  box.replaceChildren(...rows);
}

// ───────── configurações ─────────
function personaRadios(container, name, current, onPick) {
  container.replaceChildren(...PERSONA_IDS.map((id) => {
    const p = PERSONAS[id];
    const l = document.createElement('label');
    l.className = 'persona';
    const i = document.createElement('input');
    i.type = 'radio'; i.name = name; i.value = id; i.checked = id === current;
    i.addEventListener('change', () => onPick?.(id));
    const e = document.createElement('span'); e.className = 'p-emoji'; e.textContent = p.emoji;
    const t = document.createElement('span'); t.textContent = p.label;
    l.append(i, e, t);
    return l;
  }));
}

function syncModeRadios() {
  for (const r of document.querySelectorAll('input[name="imgMode"]')) r.checked = r.value === S.imgMode;
  $('singleBox').hidden = S.imgMode !== 'single';
  $('posesBox').hidden = S.imgMode !== 'poses';
}

function fillVoiceSelect() {
  const sel = $('setVoiceSel');
  const opts = [new Option('Automática (português)', '')];
  for (const v of getVoices()) opts.push(new Option(`${v.name} (${v.lang})`, v.voiceURI));
  sel.replaceChildren(...opts);
  sel.value = S.voiceURI;
  if (sel.value !== S.voiceURI) sel.value = '';
}

async function openSettings() {
  $('setName').value = S.name;
  for (const r of document.querySelectorAll('input[name="genero"]')) r.checked = r.value === S.genero;
  personaRadios($('personaList'), 'persona', S.persona, async (id) => {
    S.persona = id; await save(); applyTheme();
    unlock();
    say(brain.line('greet', S), { mood: 'happy' });
  });
  syncModeRadios();
  $('setRemoveBg').checked = S.removeBg;
  $('setUseColors').checked = S.useColors;
  $('setVoice').checked = S.voice;
  $('setSound').checked = S.sound;
  fillVoiceSelect();
  setThumb($('singlePrev'), await db.get('img:single'));
  await renderPoseList();
  renderCustom();
  $('setDevice').value = S.device;
  platformHints();
  $('setDayGreet').checked = S.dayGreet;
  $('setWater').value = String(S.water);
  renderReminders();
  renderDiag();
  $('version').textContent = `Versão ${VERSION} · funciona offline · seus dados ficam no aparelho`;
  $('settings').showModal();
}

function renderCustom() {
  const ul = $('customList');
  ul.replaceChildren(...custom.map((c, idx) => {
    const li = document.createElement('li');
    const k = document.createElement('div'); k.className = 'k'; k.textContent = c.k.join(', ');
    const a = document.createElement('div'); a.className = 'a'; a.textContent = c.a;
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'del'; del.textContent = '🗑'; del.setAttribute('aria-label', 'Apagar resposta');
    del.addEventListener('click', async () => {
      custom.splice(idx, 1);
      await db.set('custom', custom);
      brain.setCustom(custom);
      renderCustom();
    });
    li.append(k, a, del);
    return li;
  }));
}

function bindSettings() {
  $('btnSettings').addEventListener('click', () => { unlock(); openSettings(); });
  $('btnHistory').addEventListener('click', () => { renderHistory(); $('history').showModal(); });
  $('btnMute').addEventListener('click', async () => {
    unlock();
    const on = !(S.voice || S.sound);
    S.voice = on; S.sound = on;
    if (!on) stopSpeech();
    setSoundEnabled(S.sound);
    await save(); applyTheme();
    toast(on ? 'Voz e sons ligados 🔊' : 'Silêncio 🔇');
  });

  $('setName').addEventListener('change', async (e) => {
    S.name = clean(e.target.value, 24) || DEFAULTS.name;
    e.target.value = S.name;
    await save(); applyTheme();
  });
  for (const r of document.querySelectorAll('input[name="genero"]')) {
    r.addEventListener('change', async () => { S.genero = r.value; await save(); });
  }
  for (const r of document.querySelectorAll('input[name="imgMode"]')) {
    r.addEventListener('change', async () => {
      S.imgMode = r.value;
      syncModeRadios();
      await save(); await loadImages(); applyTheme();
    });
  }
  $('singleFile').addEventListener('change', async (e) => {
    const blob = await handleImage(e.target.files[0], 'img:single');
    e.target.value = '';
    if (!blob) return;
    S.imgMode = 'single';
    syncModeRadios();
    setThumb($('singlePrev'), blob);
    await save(); await loadImages(); applyTheme();
    char.set('happy', 1500);
  });
  $('setRemoveBg').addEventListener('change', async (e) => { S.removeBg = e.target.checked; await save(); });
  $('setUseColors').addEventListener('change', async (e) => { S.useColors = e.target.checked; await save(); applyTheme(); });
  $('setVoice').addEventListener('change', async (e) => { S.voice = e.target.checked; if (!S.voice) stopSpeech(); await save(); applyTheme(); });
  $('setSound').addEventListener('change', async (e) => { S.sound = e.target.checked; setSoundEnabled(S.sound); await save(); applyTheme(); });
  $('setVoiceSel').addEventListener('change', async (e) => { S.voiceURI = e.target.value; await save(); });
  $('btnTestVoice').addEventListener('click', () => {
    unlock();
    if (!ttsSupported()) { toast('Este navegador não tem voz.'); return; }
    const p = persona();
    speak(fmt('Oi! Eu sou {nome}. Essa é a minha voz!', { nome: S.name, genero: S.genero }), { voiceURI: S.voiceURI, rate: p.voice.rate, pitch: p.voice.pitch });
  });

  $('btnTestSound').addEventListener('click', () => {
    unlock();
    if (!S.sound) { S.sound = true; setSoundEnabled(true); $('setSound').checked = true; save(); applyTheme(); }
    setTimeout(() => { play('happy', persona().sound); renderDiag(); }, 60);
  });
  $('setDevice').addEventListener('change', async (e) => {
    S.device = e.target.value;
    syncPlatform();
    await save();
    platformHints();
    renderDiag();
    toast(`Dicas ajustadas para: ${PLATFORM_LABEL[platform()]}`);
  });
  $('setDayGreet').addEventListener('change', async (e) => { S.dayGreet = e.target.checked; await save(); });
  $('setWater').addEventListener('change', async (e) => {
    S.water = Number(e.target.value) || 0;
    reminders.setWater(S.water);
    await save();
    toast(S.water ? `Vou lembrar da água a cada ${S.water} min (8h–22h) 💧` : 'Lembrete de água desligado');
  });
  $('remForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (remList.length >= REM_LIMIT.count) { toast('Limite de lembretes atingido.'); return; }
    const time = $('remTime').value;
    const text = clean($('remText').value, REM_LIMIT.text);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !text) { toast('Escolha a hora e escreva o lembrete.'); return; }
    // Se a hora de hoje já passou, começa amanhã (não dispara na hora)
    const now = new Date();
    const passed = now.getHours() * 60 + now.getMinutes() >= Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    reminders.setList([...remList, { time, text, last: passed ? todayKey(now) : '' }]);
    saveRem(reminders.list);
    $('remText').value = '';
    renderReminders();
    toast(`Combinado! Te lembro todo dia às ${time} ⏰`);
  });

  $('customForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (custom.length >= LIMITS.custom) { toast('Limite de respostas atingido.'); return; }
    const k = $('customK').value.split(',').map((x) => clean(x, LIMITS.keyLen)).filter(Boolean).slice(0, LIMITS.keys);
    const a = clean($('customA').value, LIMITS.answer);
    if (!k.length || !a) { toast('Preencha palavras-chave e resposta.'); return; }
    custom.unshift({ k, a });
    await db.set('custom', custom);
    brain.setCustom(custom);
    $('customK').value = ''; $('customA').value = '';
    renderCustom();
    toast('Aprendi! 🧠');
  });

  $('btnExport').addEventListener('click', () => {
    const data = { app: 'assistente-pwa', v: 1, settings: { ...S }, custom, game: game.s };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `assistente-${S.name.replace(/[^\w-]+/g, '_')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });

  $('importFile').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > LIMITS.importBytes) { toast('Arquivo grande demais.'); return; }
    try {
      const data = JSON.parse(await f.text());
      if (data?.app !== 'assistente-pwa') throw new Error();
      const imgMode = S.imgMode; // imagens não vêm no backup
      S = sanitizeSettings({ ...data.settings, onboarded: true, imgMode });
      syncPlatform();
      custom = sanitizeCustom(data.custom);
      await save();
      await db.set('custom', custom);
      brain.setCustom(custom);
      if (data.game) { await game.importState(data.game); await cleanFriends(); }
      setSoundEnabled(S.sound);
      applyTheme();
      $('settings').close();
      toast('Backup restaurado! ✅');
    } catch {
      toast('Arquivo de backup inválido.', 3000);
    }
  });

  $('btnReset').addEventListener('click', async () => {
    if (!confirm('Apagar personagem, imagens, ajustes e respostas ensinadas? Isso não pode ser desfeito.')) return;
    await db.clearAll();
    location.reload();
  });
}

// ───────── primeira abertura ─────────
function openOnboard() {
  let obBlob = null;
  let obPersona = S.persona;
  personaRadios($('obPersona'), 'obPersona', obPersona, (id) => { obPersona = id; });
  $('obFile').addEventListener('change', async (e) => {
    obBlob = await handleImage(e.target.files[0], 'img:single');
    e.target.value = '';
    if (obBlob) setThumb($('obPrev'), obBlob);
  });
  $('obForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    unlock();
    S.name = clean($('obName').value, 24) || DEFAULTS.name;
    S.genero = document.querySelector('input[name="obGenero"]:checked')?.value === 'm' ? 'm' : 'f';
    S.persona = obPersona;
    if (obBlob) S.imgMode = 'single';
    S.onboarded = true;
    await save();
    await loadImages();
    applyTheme();
    $('onboard').close();
    say(brain.line('greet', S), { mood: 'happy' });
    play('happy', persona().sound);
  }, { once: true });
  $('onboard').addEventListener('cancel', (e) => e.preventDefault());
  $('onboard').showModal();
}

// ───────── instalação / offline ─────────
function platformHints() {
  if (isIOS()) {
    $('soundHint').textContent = 'Sem som? Suba o volume pelos botões laterais com o app aberto. No iOS 16 ou anterior, desligue também o modo silencioso.';
    $('voiceHint').textContent = 'Mais vozes: Ajustes › Acessibilidade › Conteúdo Falado › Vozes › Português. Baixe uma voz "Aprimorada" para soar mais natural, offline.';
  } else {
    $('soundHint').textContent = 'Sem som? Suba o volume de MÍDIA (botão de volume › ⋮ ou a barrinha de mídia) com o app aberto.';
    $('voiceHint').textContent = platform() === 'samsung'
      ? 'Voz offline: Configurações › Gerenciamento geral › Conversão de texto em voz › escolha o mecanismo (Samsung ou Google) e baixe os dados de voz em Português (Brasil).'
      : 'Voz offline: Configurações › Sistema › Idiomas › Conversão de texto em voz › Mecanismo do Google › instale os dados de voz em Português (Brasil).';
  }
}

// Android/Chrome: o navegador avisa quando o app pode ser instalado com 1 toque.
let installEvent = null;
function installHint() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const hide = () => { $('installHint').hidden = true; };
  $('installClose').addEventListener('click', () => { hide(); localStorage.setItem('hideInstall', '1'); });
  window.addEventListener('appinstalled', () => { hide(); toast('Instalado! Abra pelo ícone na tela inicial. 🎉', 3500); });
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
    if (standalone) return;
    $('installText').textContent = 'Instale o assistente: ele abre em tela cheia, ganha um ícone e funciona sem internet.';
    $('installBtn').hidden = false;
    $('installHint').hidden = false;
  });
  $('installBtn').addEventListener('click', async () => {
    if (!installEvent) return;
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice.catch(() => ({}));
    installEvent = null;
    $('installBtn').hidden = true;
    if (outcome === 'accepted') hide();
  });
  if (standalone || localStorage.getItem('hideInstall')) return;
  const p = quickPlatform();
  const ua = navigator.userAgent;
  let msg = '';
  if (p === 'ios') msg = 'Instale no iPhone: toque em Compartilhar (quadrado com seta ↑) › Adicionar à Tela de Início. Assim eu funciono offline e em tela cheia!';
  else if (/SamsungBrowser/i.test(ua)) msg = 'Instale: toque em ☰ (menu) › Adicionar página a › Tela inicial. Assim eu funciono offline e em tela cheia!';
  else if (p === 'android' || p === 'samsung') msg = 'Instale: no Chrome, toque em ⋮ (menu) › Adicionar à tela inicial › Instalar. Assim eu funciono offline e em tela cheia!';
  if (!msg) return; // computador: só mostra se o Chrome oferecer o botão
  $('installText').textContent = msg;
  $('installHint').hidden = false;
}

function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  // Quando uma versão nova assume, recarrega uma vez (o iOS costuma "retomar" o app em vez de reabrir).
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading || asking || $('settings').open || $('onboard').open) return;
    reloading = true;
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    // Procura atualização toda vez que o app volta para a tela
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw?.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          toast('Nova versão instalada! Feche e abra o app para usar. ✨', 4000);
        }
      });
    });
    localStorage.removeItem('swError');
  }).catch((err) => {
    // Guarda o motivo para aparecer em ⚙️ › Status
    try { localStorage.setItem('swError', String(err?.message || err).slice(0, 200)); } catch { /* sem storage */ }
  });
}

// Dormir pelo quarto da casinha (luz apagada)
function setGameSleep(v) {
  if (v) {
    sleeping = true;
    stopSpeech();
    ++sayId;
    char.set('sleep');
    $('bubbleQ').textContent = '';
    $('bubbleText').textContent = brain.line('sleep', S);
    $('bubble').classList.add('show');
  } else {
    sleeping = false;
    lastAct = Date.now();
    say(brain.line('wake', S), { mood: 'happy', start: 'surprise' });
  }
}

// Amigos salvos são revalidados a cada abertura (nome, itens e imagem)
async function cleanFriends() {
  const out = [];
  for (const f of game.s.friends) { try { out.push(await sanitizeFriend(f)); } catch { /* descarta */ } }
  game.s.friends = out;
  game.save();
}

// ───────── início ─────────
async function boot() {
  char = new Character($('charWrap'));
  try {
    S = sanitizeSettings(await db.get('settings'));
    custom = sanitizeCustom(await db.get('custom'));
  } catch {
    toast('Armazenamento indisponível (modo privado?). Nada será salvo.', 4000);
  }
  syncPlatform();
  detectPlatform().then((d) => { detected = d; syncPlatform(); }).catch(() => {});
  brain.setCustom(custom);
  try { reminders.setList(await db.get('reminders')); remList = reminders.list; } catch { /* sem lembretes */ }
  reminders.setWater(S.water);
  setSoundEnabled(S.sound);
  try { await game.load(); } catch { /* jogo começa do zero */ }
  char.onRender = () => world?.applyLook();
  await loadImages().catch(() => {});
  applyTheme();
  world = new World({
    game, char, getSettings: () => S, toast, unlock,
    say: (text, o) => { activity(); say(text, o); },
    line: (kind, vars) => brain.line(kind, S, vars),
    play: (n) => play(n, persona().sound),
    setSleeping: setGameSleep,
  });
  world.init();
  cleanFriends().catch(() => {});
  bindCharacter();
  bindLook();
  bindSettings();
  // iOS só libera som/voz dentro de um toque: qualquer toque na tela serve.
  document.addEventListener('touchend', unlock, { capture: true, passive: true });
  document.addEventListener('click', unlock, { capture: true });
  initVoices(() => { if ($('settings').open) fillVoiceSelect(); });

  $('askForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('ask');
    const q = input.value;
    input.value = '';
    ask(q);
  });

  renderChips(STARTERS);
  if (!S.onboarded) openOnboard();
  else {
    say(greeting(), { mood: 'happy', voice: false });
    S.lastGreetDay = todayKey();
    save();
    if (game.s.sleeping) setTimeout(() => setGameSleep(true), 2500);
    const daily = game.claimDaily();
    if (daily) setTimeout(() => toast(`🎁 Presente do dia: +${daily.coins} 🪙 · ${daily.streak} dia(s) seguido(s)`, 3500), 1200);
    // Lembretes que venceram com o app fechado aparecem logo após a saudação
    setTimeout(() => { if (!asking) reminders.tick(); }, 4500);
  }

  startIdleLoop();
  db.persist();
  installHint();
  registerSW();
}

boot();
