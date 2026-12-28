const STORAGE_KEY = 'gingaswipe_career_v1';

export function saveCareer(career) {
  try {
    const payload = {
      ...career,
      version: 1,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return payload;
  } catch {
    return null;
  }
}

export function loadCareer() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.player || !parsed.player.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearCareer() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input) {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function exportBackupCode(careerOverride = null) {
  const data = careerOverride || loadCareer();
  if (!data) return null;
  const json = JSON.stringify(data);
  const encoded = new TextEncoder().encode(json);
  return `GS1.${bytesToBase64Url(encoded)}`;
}

export function importBackupCode(code) {
  if (!code || typeof code !== 'string') {
    return { ok: false, error: 'Cole um código válido começando com GS1.' };
  }
  const trimmed = code.trim();
  if (!trimmed.startsWith('GS1.')) {
    return { ok: false, error: 'Formato inválido. O código precisa começar com GS1.' };
  }
  try {
    const payload = trimmed.slice(4);
    const bytes = base64UrlToBytes(payload);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || !parsed.player || !parsed.player.name || !parsed.player.position) {
      return { ok: false, error: 'Os dados de carreira nesse código estão incompletos.' };
    }
    const saved = saveCareer(parsed);
    return { ok: true, career: saved || parsed };
  } catch {
    return { ok: false, error: 'Não foi possível ler esse código. Verifique se copiou inteiro.' };
  }
}
