// Sons sintetizados com Web Audio: nenhum arquivo, zero download, funciona offline.
let ctx = null;
let enabled = true;
let master = null;

export function setSoundEnabled(v) { enabled = !!v; }

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// iOS: por padrão o áudio da web obedece à chave de silencioso (fica mudo).
// "playback" faz o app tocar como player de mídia, respeitando o volume.
function setPlaybackSession() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* opcional */ }
}

// iOS < 17: tocar um <audio> silencioso dentro do toque também muda a sessão.
let silentEl = null;
function silentWavUrl() {
  const n = 800, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  w(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

let unlocked = false;
// Precisa ser chamado dentro de um toque (regra do iOS).
export function unlockAudio() {
  setPlaybackSession();
  const c = ac();
  if (!c) return;
  if (!unlocked) {
    unlocked = true;
    // buffer vazio "acorda" o hardware de áudio no iOS
    const b = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = b; src.connect(c.destination); src.start(0);
    if (!navigator.audioSession) {
      try {
        silentEl = new Audio(silentWavUrl());
        silentEl.setAttribute('playsinline', '');
        silentEl.play().catch(() => {});
      } catch { /* opcional */ }
    }
  }
}

export function suspendAudio() { if (ctx && ctx.state === 'running') ctx.suspend(); }

export function audioState() { return ctx ? ctx.state : 'sem-toque'; }

function tone(c, { f, f2, d = 0.12, type = 'sine', v = 0.18, t = 0 }) {
  const o = c.createOscillator();
  const g = c.createGain();
  const t0 = c.currentTime + t;
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + d + 0.03);
}

const BANK = {
  fofa: {
    tap: [{ f: 900, f2: 1500, d: 0.1 }],
    pet: [{ f: 700, f2: 1100, d: 0.15 }, { f: 1100, f2: 1600, d: 0.18, t: 0.12 }],
    send: [{ f: 600, f2: 900, d: 0.08 }],
    reply: [{ f: 1046, d: 0.09 }, { f: 1318, d: 0.12, t: 0.08 }],
    happy: [{ f: 784, d: 0.08 }, { f: 988, d: 0.08, t: 0.07 }, { f: 1318, d: 0.16, t: 0.14 }],
    think: [{ f: 520, f2: 620, d: 0.2, v: 0.08 }],
    oops: [{ f: 700, f2: 400, d: 0.22 }],
    sleep: [{ f: 600, f2: 300, d: 0.5, v: 0.08 }],
    wake: [{ f: 400, f2: 1200, d: 0.25 }],
    blip: [{ f: 1200, d: 0.03, v: 0.05 }],
  },
  zoeira: {
    tap: [{ f: 300, f2: 180, d: 0.1, type: 'square', v: 0.07 }],
    pet: [{ f: 220, f2: 440, d: 0.2, type: 'square', v: 0.07 }],
    send: [{ f: 400, d: 0.05, type: 'square', v: 0.06 }],
    reply: [{ f: 523, d: 0.07, type: 'square', v: 0.07 }, { f: 659, d: 0.09, type: 'square', v: 0.07, t: 0.07 }],
    happy: [{ f: 392, d: 0.08, type: 'square', v: 0.07 }, { f: 523, d: 0.08, type: 'square', v: 0.07, t: 0.08 }, { f: 784, d: 0.14, type: 'square', v: 0.07, t: 0.16 }],
    think: [{ f: 200, f2: 260, d: 0.25, type: 'triangle', v: 0.1 }],
    oops: [{ f: 392, f2: 370, d: 0.25, type: 'sawtooth', v: 0.06 }, { f: 370, f2: 349, d: 0.25, type: 'sawtooth', v: 0.06, t: 0.28 }, { f: 349, f2: 260, d: 0.5, type: 'sawtooth', v: 0.06, t: 0.56 }],
    sleep: [{ f: 150, f2: 90, d: 0.6, type: 'square', v: 0.05 }],
    wake: [{ f: 150, f2: 600, d: 0.2, type: 'square', v: 0.07 }],
    blip: [{ f: 440, d: 0.025, type: 'square', v: 0.03 }],
  },
  sabia: {
    tap: [{ f: 523, d: 0.35, type: 'triangle', v: 0.12 }],
    pet: [{ f: 392, d: 0.5, type: 'triangle', v: 0.1 }, { f: 587, d: 0.6, type: 'triangle', v: 0.08, t: 0.15 }],
    send: [{ f: 440, d: 0.2, type: 'triangle', v: 0.08 }],
    reply: [{ f: 659, d: 0.5, type: 'triangle', v: 0.1 }, { f: 988, d: 0.7, type: 'sine', v: 0.05, t: 0.05 }],
    happy: [{ f: 523, d: 0.4, type: 'triangle', v: 0.1 }, { f: 659, d: 0.4, type: 'triangle', v: 0.1, t: 0.15 }, { f: 784, d: 0.7, type: 'triangle', v: 0.1, t: 0.3 }],
    think: [{ f: 330, d: 0.6, type: 'sine', v: 0.07 }],
    oops: [{ f: 440, f2: 330, d: 0.5, type: 'triangle', v: 0.1 }],
    sleep: [{ f: 262, d: 1.0, type: 'sine', v: 0.06 }],
    wake: [{ f: 392, d: 0.3, type: 'triangle', v: 0.08 }, { f: 523, d: 0.5, type: 'triangle', v: 0.08, t: 0.2 }],
    blip: [{ f: 660, d: 0.04, type: 'sine', v: 0.03 }],
  },
};

export function play(name, bank = 'fofa') {
  if (!enabled || !ctx) return; // o contexto só nasce num toque (unlockAudio)
  const c = ac();
  if (!c || c.state !== 'running' && c.state !== 'suspended') return;
  const seq = (BANK[bank] || BANK.fofa)[name];
  if (!seq) return;
  for (const n of seq) tone(c, n);
}
