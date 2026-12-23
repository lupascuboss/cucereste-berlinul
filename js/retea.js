// Legătura dintre jucători: două relee MQTT publice în paralel, ca jocul să meargă și dacă unul cade.
// shortcut: releele sunt publice și necriptate (doar porecle și răspunsuri), de înlocuit cu un server propriu dacă jocul devine serios.
import mqtt from '../vendor/mqtt.esm.js';
const RELEE = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];

export function conecteaza(cod, eu, primeste, stare) {
  const tema = `cucereste-berlinul/v1/${cod}`, vazute = new Set(), sesiune = Math.random().toString(36).slice(2, 8); let n = 0;
  const c = RELEE.map(u => { const x = mqtt.connect(u, { reconnectPeriod: 2000, connectTimeout: 8000, keepalive: 20, queueQoSZero: false });
    x.on('connect', () => x.subscribe(tema, e => { if (!e) stare(true); })); x.on('close', () => stare(viu())); x.on('error', () => {});
    x.on('message', (_, d) => { let m; try { m = JSON.parse(d.toString()); } catch { return; } if (!m || typeof m !== 'object' || m.de === eu || vazute.has(m.n)) return; vazute.add(m.n); if (vazute.size > 400) vazute.delete(vazute.values().next().value); primeste(m); });
    return x; });
  const viu = () => c.some(x => x.connected);
  return { viu, trimite: m => { const d = JSON.stringify({ ...m, de: eu, n: `${eu}-${sesiune}-${n++}` }); c.forEach(x => { if (x.connected) x.publish(tema, d); }); }, inchide: () => c.forEach(x => x.end(true)) };
}
