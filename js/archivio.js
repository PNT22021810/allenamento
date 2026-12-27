// Archivio sul dispositivo (IndexedDB). Ogni scrittura è una sola transazione: o tutto o niente.
let db;
export function apri() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('allenamento', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('valori'); r.result.createObjectStore('progressi'); r.result.createObjectStore('sessioni'); };
    r.onsuccess = () => { db = r.result; db.onclose = () => { db = null; }; db.onversionchange = () => db.close(); ok(); };
    r.onerror = () => no(r.error);
  });
}
const tutto = (t, nome) => new Promise((ok, no) => {
  const s = t.objectStore(nome), k = s.getAllKeys(), v = s.getAll();
  v.onsuccess = () => ok(k.result.map((c, i) => [c, v.result[i]])); v.onerror = () => no(v.error);
});
export async function leggi() {
  const t = db.transaction(['valori', 'progressi', 'sessioni']);
  const [v, p, s] = await Promise.all(['valori', 'progressi', 'sessioni'].map(n => tutto(t, n)));
  return { valori: Object.fromEntries(v), progressi: Object.fromEntries(p), sessioni: s.map(x => x[1]).sort((a, b) => a.inizio - b.inizio) };
}
// ops: [archivio, chiave, valore]; valore undefined = elimina; chiave null = svuota
export async function scrivi(ops) {
  if (!db) await apri(); // iOS può chiudere l'archivio quando l'app resta in secondo piano
  return new Promise((ok, no) => {
    const t = db.transaction([...new Set(ops.map(o => o[0]))], 'readwrite');
    t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error);
    for (const [n, k, v] of ops) { const s = t.objectStore(n); k === null ? s.clear() : v === undefined ? s.delete(k) : s.put(v, k); }
  });
}
