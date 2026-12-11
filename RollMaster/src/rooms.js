const tokenKey = 'rollMaster.roomToken.v1';
let token;

export async function roomRequest(server, path, body) {
  const base = new URL(server.trim());
  if (base.protocol !== 'https:' && !(base.protocol === 'http:' && base.hostname === 'localhost')) {
    throw new Error('Use o endereço HTTPS do Worker da Cloudflare.');
  }
  if (!token) {
    try { token = localStorage.getItem(tokenKey); } catch {}
    token ||= crypto.randomUUID();
    try { localStorage.setItem(tokenKey, token); } catch {}
  }
  const response = await fetch(new URL(path, base), {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'O servidor de salas não respondeu.');
    error.roomStatus = response.status;
    throw error;
  }
  if (!/^[A-F0-9]{8}$/.test(data.code) || !Array.isArray(data.players) || !Array.isArray(data.turns) || !Number.isInteger(data.revision)) {
    throw new Error('Esse endereço não respondeu como um servidor Roll Master.');
  }
  return data;
}
