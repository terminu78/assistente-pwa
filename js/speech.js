// Voz: usa a síntese de fala do próprio iOS (vozes pt-BR funcionam offline).
const synth = window.speechSynthesis;
let voices = [];
let unlocked = false;

function loadVoices() {
  if (!synth) return [];
  voices = synth.getVoices().filter((v) => /^pt/i.test(v.lang));
  voices.sort((a, b) => (b.lang === 'pt-BR') - (a.lang === 'pt-BR') || (b.localService - a.localService));
  return voices;
}

export function initVoices(onChange) {
  if (!synth) return;
  loadVoices();
  synth.addEventListener?.('voiceschanged', () => { loadVoices(); onChange?.(voices); });
  onChange?.(voices);
}

export const getVoices = () => voices;
export const ttsSupported = () => !!synth;

// iOS só libera a voz depois de um toque do usuário.
export function unlockSpeech() {
  if (!synth || unlocked) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  synth.speak(u);
  unlocked = true;
}

// Limpa o texto para a fala: sem emojis, setas viram pausas.
function forSpeech(t) {
  return t
    .replace(/\p{Extended_Pictographic}|️|‍/gu, '')
    .replace(/›/g, ', ')
    .replace(/•/g, '')
    .replace(/\(i\)/g, 'informações')
    .replace(/\s+/g, ' ')
    .trim();
}

let speakTimer = null;
export function speak(text, { voiceURI, rate = 1, pitch = 1, onStart, onEnd } = {}) {
  if (!synth) { onEnd?.(); return; }
  clearTimeout(speakTimer);
  // iOS descarta a fala se ela vier logo depois de cancel(): só cancela se preciso e espera um pouco.
  if (synth.speaking || synth.pending) {
    synth.cancel();
    speakTimer = setTimeout(() => doSpeak(text, { voiceURI, rate, pitch, onStart, onEnd }), 150);
  } else {
    doSpeak(text, { voiceURI, rate, pitch, onStart, onEnd });
  }
}

function doSpeak(text, { voiceURI, rate, pitch, onStart, onEnd }) {
  if (!voices.length) loadVoices();
  if (synth.paused) synth.resume();
  const clean = forSpeech(text);
  if (!clean) { onEnd?.(); return; }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'pt-BR';
  const v = voices.find((x) => x.voiceURI === voiceURI) || voices[0];
  if (v) { u.voice = v; u.lang = v.lang; }
  u.rate = rate;
  u.pitch = pitch;
  let done = false;
  const finish = () => { if (!done) { done = true; onEnd?.(); } };
  u.onstart = () => onStart?.();
  u.onend = finish;
  u.onerror = finish;
  // Segurança extra: alguns iOS não disparam onend
  setTimeout(finish, 1500 + clean.length * 90);
  synth.speak(u);
}

export function stopSpeech() { clearTimeout(speakTimer); if (synth && (synth.speaking || synth.pending)) synth.cancel(); }
