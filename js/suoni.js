// Segnali sonori generati al momento: nessun file audio, funzionano offline.
let ctx = null, modo = 'silenzioso';
export function imposta(m) {
  modo = m;
  // "playback" suona anche con l'interruttore silenzioso ma ferma la musica; "ambient" il contrario.
  try { if (navigator.audioSession) navigator.audioSession.type = m === 'musica' ? 'ambient' : m === 'spenti' ? 'auto' : 'playback'; } catch { /* non supportato */ }
}
export function sblocca() { // va chiamata da un tocco
  if (modo === 'spenti') return;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  imposta(modo);
  if (!ctx || ctx.state === 'closed') ctx = new A();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export function chiudi() { if (ctx) { ctx.close().catch(() => {}); ctx = null; } } // lascia ripartire la musica
function nota(f, quando, dur, vol = 0.5) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + quando;
  o.type = 'triangle'; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}
const S = {
  conto: () => nota(660, 0, 0.13),
  lavoro: () => { nota(990, 0, 0.45, 0.7); },
  recupero: () => { nota(520, 0, 0.2); nota(390, 0.22, 0.35); },
  fine: () => { nota(523, 0, 0.25); nota(659, 0.2, 0.25); nota(784, 0.4, 0.6); }
};
// Voce del telefono: funziona offline se l'iPhone ha una voce italiana installata.
let voce = true, attesa = 0;
export const impostaVoce = v => { voce = v; if (!v) zitto(); };
export function zitto() { clearTimeout(attesa); try { window.speechSynthesis?.cancel(); } catch { /* non supportata */ } }
export function parla(testo, dopo = 0) {
  zitto(); if (!voce || modo === 'spenti' || !testo || !window.speechSynthesis) return;
  document.dispatchEvent(new CustomEvent('voce', { detail: testo }));
  const di = () => { const u = new SpeechSynthesisUtterance(testo); u.lang = 'it-IT'; const v = speechSynthesis.getVoices().filter(x => x.lang.replace('_', '-').startsWith('it')); if (v.length) u.voice = v.find(x => x.localService) || v[0]; speechSynthesis.speak(u); };
  if (dopo) attesa = setTimeout(di, dopo); else di(); // senza attesa resta dentro il tocco, come vuole iOS
}
export function suona(n) {
  document.dispatchEvent(new CustomEvent('segnale', { detail: n }));
  if (modo === 'spenti' || !ctx) return;
  if (ctx.state !== 'running') { ctx.resume().catch(() => {}); return; }
  S[n]();
}
