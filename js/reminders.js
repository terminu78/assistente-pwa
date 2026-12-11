// Lembretes dentro do app (o iOS não permite agendar notificações locais em PWA).
// Checa a cada 20 s com o app aberto. Se o app estava fechado na hora,
// avisa na próxima abertura ("você tinha um lembrete às 20:00").

export const LIMIT = { count: 30, text: 120 };

const pad = (n) => String(n).padStart(2, '0');
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const minutesOf = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const LATE_MS = 3 * 60 * 1000; // mais de 3 min depois da hora = "atrasado"
const MISSED_MAX_MIN = 12 * 60; // não avisa lembretes de mais de 12 h atrás

export function sanitizeReminders(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const r of list.slice(0, LIMIT.count)) {
    if (!r || typeof r.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) continue;
    const text = String(r.text ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, LIMIT.text);
    if (!text) continue;
    const last = typeof r.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.last) ? r.last : '';
    out.push({ time: r.time, text, last });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}

export function dayPart(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'manha';
  if (h >= 12 && h < 18) return 'tarde';
  if (h >= 18 && h < 24) return 'noite';
  return 'madrugada';
}

export const isNight = (d = new Date()) => d.getHours() >= 23 || d.getHours() < 6;

export class Reminders {
  constructor({ onReminder, onWater, save }) {
    this.list = [];
    this.waterMin = 0;
    this.lastWater = Date.now();
    this.onReminder = onReminder;
    this.onWater = onWater;
    this.save = save;
  }

  setList(list) { this.list = sanitizeReminders(list); }
  setWater(min) { this.waterMin = [0, 30, 45, 60, 90, 120].includes(+min) ? +min : 0; this.lastWater = Date.now(); }

  // Retorna true se disparou algo (para não atropelar outra fala).
  tick(now = new Date()) {
    const today = todayKey(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    for (const r of this.list) {
      if (r.last === today) continue;
      const rm = minutesOf(r.time);
      if (nowMin < rm) continue;
      r.last = today;
      this.save?.(this.list);
      if (nowMin - rm > MISSED_MAX_MIN) continue; // velho demais: só marca
      const late = (nowMin - rm) * 60000 > LATE_MS;
      this.onReminder?.(r, late);
      return true; // um por vez
    }
    if (this.waterMin) {
      const h = now.getHours();
      if (h >= 8 && h < 22 && Date.now() - this.lastWater >= this.waterMin * 60000) {
        this.lastWater = Date.now();
        this.onWater?.();
        return true;
      }
    }
    return false;
  }
}
