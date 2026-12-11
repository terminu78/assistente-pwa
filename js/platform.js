// Descobre o tipo de aparelho para escolher as dicas certas (iPhone x Samsung x outro Android).
// O Chrome esconde o modelo no userAgent; userAgentData informa o modelo (ex.: "SM-S918B" = Samsung).
export function quickPlatform() {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/SamsungBrowser|SM-[A-Z0-9]/i.test(ua)) return 'samsung';
  if (/android/i.test(ua) || navigator.userAgentData?.platform === 'Android') return 'android';
  return 'desktop';
}

export async function detectPlatform() {
  const quick = quickPlatform();
  if (quick !== 'android') return quick;
  try {
    const d = await navigator.userAgentData?.getHighEntropyValues?.(['model']);
    if (d?.model && /^SM-|^Galaxy/i.test(d.model)) return 'samsung';
  } catch { /* sem dados extras */ }
  return quick;
}

export const PLATFORM_LABEL = { ios: 'iPhone', samsung: 'Samsung Galaxy', android: 'Android', desktop: 'Computador' };
