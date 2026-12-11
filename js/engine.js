// Motor de respostas 100% local: normaliza, pontua palavras-chave,
// tolera erros de digitação e lembra o app citado na conversa.
import { INTENTS, APPS, APP_GROUPS } from './kb.js';
import { PERSONAS, fmt } from './personas.js';

export function normalize(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    // plural simples: "fotos apagadas" ≈ "foto apagada" (aplicado igual na pergunta e nas palavras-chave)
    .replace(/\b([a-z]{4,})s\b/g, '$1');
}

// Distância de edição com limite (para cedo, barato em textos curtos).
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  // Damerau (OSA): letras trocadas de lugar contam como 1 erro ("bateira" ≈ "bateria")
  let prev2 = null;
  let prevMin = 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max && prevMin > max) return max + 1; // transposição ainda pode baixar 1 linha depois
    prevMin = rowMin;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

// Pré-processa as intenções uma vez só (desempenho).
function compile(list) {
  return list.map((it) => ({
    ...it,
    nk: (it.k || []).map((k) => {
      const n = normalize(k);
      return { n, multi: n.includes(' '), words: n.split(' ').length };
    }).filter((k) => k.n),
  }));
}
const BASE = compile(INTENTS);
const APP_ALIASES = APPS.map((a) => ({ id: a.id, al: a.alias.map(normalize) }));
const APP_NAMES = Object.fromEntries(APPS.map((a) => [a.id, a.nome]));
const appMatches = (want, app) => want === app || (APP_GROUPS[want]?.includes(app) ?? false);

function hasPhrase(q, phrase) {
  return (' ' + q + ' ').includes(' ' + phrase + ' ');
}

function findApp(q, tokens) {
  for (const a of APP_ALIASES) {
    for (const al of a.al) {
      if (al.includes(' ') ? hasPhrase(q, al) : tokens.has(al)) return a.id;
    }
  }
  // erro de digitação em nomes longos (ex.: "instagan")
  for (const a of APP_ALIASES) {
    for (const al of a.al) {
      if (al.length < 6 || al.includes(' ')) continue;
      for (const t of tokens) if (t.length >= 5 && lev(t, al, 1) <= 1) return a.id;
    }
  }
  return null;
}

function scoreIntent(it, q, tokens, tokenList) {
  let s = 0;
  for (const k of it.nk) {
    if (k.multi) {
      if (hasPhrase(q, k.n)) s += 2 + k.words * 0.5;
    } else if (tokens.has(k.n)) {
      s += 1.5;
    } else if (k.n.length >= 5) {
      const max = k.n.length >= 8 ? 2 : 1;
      for (const t of tokenList) {
        if (t.length >= 4 && t[0] === k.n[0]) {
          const dd = lev(t, k.n, max);
          if (dd <= max) { s += dd === 1 ? 1.5 : 1; break; }
        }
      }
    }
  }
  return s;
}

export class Brain {
  constructor() {
    this.ctxApp = null;
    this.ctxTurns = 0;
    this.custom = [];
    this.last = new Map(); // evita repetir a mesma resposta sorteada
  }

  setCustom(list) {
    this.custom = compile(list.map((c, i) => ({ id: 'custom_' + i, cat: 'custom', k: c.k, a: c.a, raw: true })));
  }

  pickFrom(key, arr) {
    if (!arr || !arr.length) return '';
    if (arr.length === 1) return arr[0];
    let i;
    do { i = Math.floor(Math.random() * arr.length); } while (i === this.last.get(key));
    this.last.set(key, i);
    return arr[i];
  }

  // Monta o "ctx" dado às respostas-função
  ctx(settings, app = null) {
    const p = PERSONAS[settings.persona] || PERSONAS.fofa;
    return {
      nome: settings.name,
      appNome: APP_NAMES[app] && app !== 'iphone' ? APP_NAMES[app] : 'app',
      aparelho: settings.platform === 'ios' ? 'iPhone' : 'celular',
      p: { pick: (k, vars) => fmt(this.pickFrom(p.id + ':' + k, p[k]), { nome: settings.name, genero: settings.genero, vars }) },
    };
  }

  line(kind, settings, vars) {
    return this.ctx(settings).p.pick(kind, vars);
  }

  answer(text, settings) {
    const q = normalize(text).slice(0, 300);
    const tokenList = q.split(' ').filter(Boolean);
    const tokens = new Set(tokenList);
    const persona = PERSONAS[settings.persona] || PERSONAS.fofa;
    const f = (t) => fmt(t, { nome: settings.name, genero: settings.genero });

    if (!q) return { text: f(this.pickFrom('fb', persona.fallback)), mood: 'think' };

    const mentioned = findApp(q, tokens);
    if (mentioned) { this.ctxApp = mentioned; this.ctxTurns = 0; }
    const app = mentioned || (this.ctxTurns < 3 ? this.ctxApp : null);

    let best = null;
    let bestScore = 0;
    let bestKw = 0; // desempate: quem casou palavra-chave vence a resposta geral do app

    // Respostas ensinadas pelo usuário têm prioridade
    for (const it of this.custom) {
      const s = scoreIntent(it, q, tokens, tokenList);
      if (s > 0 && s + 1 > bestScore) { best = it; bestScore = s + 1; }
    }

    for (const it of BASE) {
      if (it.app && (app === 'iphone' || !appMatches(it.app, app))) continue;
      let s = scoreIntent(it, q, tokens, tokenList);
      const kw = s;
      if (it.app) {
        if (it.nk.length && s === 0) continue; // app sozinho não basta para uma resposta específica
        // App citado agora pesa mais que app lembrado do contexto
        if (!it.nk.length) s += mentioned ? 1.5 : 0; // resposta geral do app só ganha se nada mais específico casar
        else s += mentioned ? 2.1 : 0.25;
      }
      if (s > bestScore || (s === bestScore && kw > bestKw)) { best = it; bestScore = s; bestKw = kw; }
    }

    this.ctxTurns++;

    if (!best || bestScore < 1.5) {
      return { text: f(this.pickFrom('fb', persona.fallback)), mood: 'think', fallback: true };
    }

    const c = this.ctx(settings, app);
    // No Android usa a versão com os menus da Samsung/Android, se existir
    const android = settings.platform && settings.platform !== 'ios';
    let a = android && best.and ? best.and.replace(/\{app\}/g, c.appNome) : best.a;
    if (typeof a === 'function') a = a(c);
    else if (Array.isArray(a)) a = this.pickFrom(best.id, a);
    else if (a && typeof a === 'object') a = this.pickFrom(best.id + persona.id, a[persona.id] || Object.values(a)[0]);

    let out = f(a);
    if (!best.raw) {
      out = f(this.pickFrom('pre', persona.prefix)) + out + f(this.pickFrom('suf', persona.suffix));
    }
    const mood = best.cat === 'seguranca' ? 'think' : best.cat === 'papo' ? 'happy' : 'happy';
    return { text: out, mood, suggestions: best.s || null, id: best.id };
  }
}
