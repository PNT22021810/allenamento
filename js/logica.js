// Regole di allenamento. Funzioni pure: niente schermo, niente archivio. Tutto ciò che decide
// cosa proporre e come farlo crescere è qui.

export const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const ATTREZZI = { elastici: 'elastici', manubri: 'manubri', sbarra: 'sbarra', bilanciere: 'bilanciere', rack: 'rack', panca: 'panca' };

export const PREDEFINITE = {
  giorni: [1, 2, 4, 6], durata: 50,
  attrezzi: ['elastici', 'manubri', 'sbarra', 'bilanciere', 'rack', 'panca'],
  pesiManubri: [5, 6, 8, 10, 12, 14, 16, 18, 20],
  bilMin: 10, bilMax: 60, dischi: [10, 10, 5, 2.5, 1.25], // dischi disponibili per ogni lato
  rumore: true, corsa: true, suoni: 'silenzioso', voce: true, tema: 'auto',
  benvenuto: false, ultimoBackup: null
};

// ---- date (sempre ora locale) ----
export const due = n => String(n).padStart(2, '0');
export const dataLocale = (d = new Date()) => `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;
export const daData = s => { const [a, m, g] = s.split('-').map(Number); return new Date(a, m - 1, g, 12); };
export const piuGiorni = (s, n) => { const d = daData(s); d.setDate(d.getDate() + n); return dataLocale(d); };
export const giorniTra = (a, b) => Math.round((daData(b) - daData(a)) / 864e5);
const lunedi = s => piuGiorni(s, -((daData(s).getDay() + 6) % 7));

// ---- programma: quattro allenamenti a rotazione ----
export const PROGRAMMA = {
  gambe: { nome: 'Gambe e core', leggero: false, esercizi: ['squat_bilanciere', 'stacco_rumeno', 'affondi_manubri', 'hip_thrust', 'plank'],
    prima: [['marcia', 60], ['gatto_mucca', 45], ['affondo_rotazione', 30], ['squat_libero', 45], ['ponte_glutei', 45]], dopo: [['flessori_anca', 45], ['femorali', 45], ['quadricipite', 30], ['bambino', 60]] },
  altaA: { nome: 'Parte alta A', leggero: false, esercizi: ['trazioni_elastico', 'panca_bilanciere', 'rematore_bilanciere', 'piegamenti', 'dead_bug'],
    prima: [['saltelli', 60], ['giri_braccia', 45], ['gatto_mucca', 45], ['rotazione_toracica', 30], ['apertura_elastico', 45], ['piegamenti_ginocchia', 30]], dopo: [['petto_parete', 45], ['rotazione_toracica', 45], ['cobra', 45], ['bambino', 60]] },
  gambeL: { nome: 'Gambe leggere e mobilità', leggero: true, esercizi: ['squat_pausa', 'ponte_una_gamba', 'step_up', 'plank_laterale'],
    prima: [['marcia', 60], ['gatto_mucca', 45], ['affondo_rotazione', 30], ['squat_profondo', 45], ['squat_libero', 45]], dopo: [['novanta', 60], ['cane', 60], ['femorali', 45], ['rotazione_toracica', 45], ['flessori_anca', 45], ['squat_profondo', 60], ['cobra', 45], ['bambino', 60]] },
  altaB: { nome: 'Parte alta B', leggero: false, esercizi: ['lento_manubri', 'rematore_manubrio', 'piegamenti_stretti', 'face_pull', 'curl_manubri', 'plank_tocco'],
    prima: [['saltelli', 60], ['giri_braccia', 45], ['gatto_mucca', 45], ['rotazione_toracica', 30], ['apertura_elastico', 45], ['piegamenti_ginocchia', 30]], dopo: [['petto_parete', 45], ['rotazione_toracica', 45], ['cobra', 45], ['bambino', 60]] }
};
export const ROTAZIONE = ['gambe', 'altaA', 'gambeL', 'altaB'];
const INTENSI = { gambe: ['gambe'], altaA: ['spinta', 'tirata'], gambeL: [], altaB: ['spinta', 'tirata'] };
export const NOMI = { ...Object.fromEntries(Object.entries(PROGRAMMA).map(([k, v]) => [k, v.nome])), mobilita: 'Mobilità', corsa: 'Corsa facile' };
const MOBILITA = [['gatto_mucca', 60], ['affondo_rotazione', 45], ['squat_profondo', 45], ['novanta', 45], ['femorali', 45], ['rotazione_toracica', 45], ['cobra', 45], ['bambino', 60]];

// ---- pesi ----
export function pesi(tipo, imp) {
  if (!tipo) return [];
  if (tipo !== 'bilanciere') return imp.pesiManubri;
  return [...combinazioni(imp).keys()].map(p => tondo(imp.bilMin + 2 * p)).filter(p => p <= imp.bilMax + 1e-9).sort((a, b) => a - b);
}
const tondo = n => Math.round(n * 1000) / 1000;
function combinazioni(imp) { // peso per lato -> dischi da montare, il minor numero possibile
  let m = new Map([[0, []]]);
  for (const d of [...imp.dischi].sort((a, b) => b - a)) {
    const n = new Map(m);
    for (const [p, l] of m) { const q = tondo(p + d); if (imp.bilMin + 2 * q <= imp.bilMax + 1e-9 && (!n.has(q) || n.get(q).length > l.length + 1)) n.set(q, [...l, d]); }
    m = n;
  }
  return m;
}
export const dischiPerLato = (carico, imp) => combinazioni(imp).get(tondo((carico - imp.bilMin) / 2)) ?? null;
export function testoDischi(carico, imp) {
  const d = dischiPerLato(carico, imp);
  return !d ? '' : d.length ? `Per lato: <b>${d.map(x => String(x).replace('.', ',')).join(' + ')}</b>` : '<b>Solo l’asta</b>, senza dischi';
}
export function pesoVicino(v, tipo, imp) { // il più vicino disponibile senza superarlo
  const l = pesi(tipo, imp); const sotto = l.filter(p => p <= v + 1e-9);
  return sotto.length ? sotto[sotto.length - 1] : l[0];
}
export function pesoPasso(v, verso, tipo, imp) {
  const l = pesi(tipo, imp);
  return verso > 0 ? l.find(p => p > v + 1e-9) ?? null : [...l].reverse().find(p => p < v - 1e-9) ?? null;
}
export const kg = n => String(n).replace('.', ',') + ' kg';
export const testoCarico = (e, c) => !e.carico || c == null ? '' : (e.carico === 'manubri' && !['goblet'].includes(e.id) ? '2 × ' : '') + kg(c);

// ---- progressi ----
export function statoEsercizio(e, S) {
  const p = S.progressi[e.id];
  const carico = e.carico ? pesoVicino(p?.carico ?? e.caricoIniziale, e.carico, S.impostazioni) : null;
  return { id: e.id, serie: p?.serie ?? e.serie, rip: p?.rip ?? e.inizio, carico, giusti: p?.giusti ?? 0, difficili: p?.difficili ?? 0, dolore: p?.dolore ?? false, iniziale: p?.iniziale ?? null };
}
const passoRip = e => e.id === 'corsa' ? 120 : e.misura === 'sec' ? 5 : 1;
export const unita = (e, n) => e.id === 'corsa' ? `${Math.round(n / 60)} min` : e.misura === 'sec' ? `${n} s` : `${n}`;
export const testoQuantita = (e, v) => e.id === 'corsa' ? unita(e, v.rip) : `${v.serie} × ${unita(e, v.rip)}${e.perLato ? ' per lato' : ''}`;
const inDolore = (id, S) => !!S.progressi[id]?.dolore;

export function disponibile(e, S, senza) {
  if (inDolore(e.id, S)) return false;
  if (e.rumoroso && !S.impostazioni.rumore) return false;
  return senza ? e.attrezzi.length === 0 : e.attrezzi.every(a => S.impostazioni.attrezzi.includes(a));
}

// Alternative allo stesso esercizio: prima più facile e più difficile, poi chi condivide più muscoli.
export function alternative(id, S, { senza = false, usati = [], evitaMuscolo = null } = {}) {
  const e = S.mappa[id];
  return S.esercizi.filter(x => x.id !== id && x.gruppo === e.gruppo && !usati.includes(x.id) && disponibile(x, S, senza) && !(evitaMuscolo && x.muscoli[0] === evitaMuscolo))
    .map((x, i) => ({ x, v: x.muscoli.filter(m => e.muscoli.includes(m)).length * 2 + (x.muscoli[0] === e.muscoli[0] ? 3 : 0) + (x.id === e.facile || x.id === e.difficile ? 4 : 0) + (x.misura === e.misura ? 1 : 0) - i / 1000 }))
    .sort((a, b) => b.v - a.v).map(o => o.x);
}

function scegli(slot, S, adatta, usati) {
  const base = S.varianti[slot.chiave] || slot.id;
  const voluto = adatta.sostituzioni?.[slot.chiave];
  if (voluto && S.mappa[voluto] && disponibile(S.mappa[voluto], S, adatta.senza) && !usati.includes(voluto)) return voluto;
  const e = S.mappa[base];
  if (disponibile(e, S, adatta.senza) && !usati.includes(base)) return base;
  // Dopo un dolore non si propone un esercizio con lo stesso muscolo principale.
  const evita = inDolore(base, S) || inDolore(slot.id, S) ? e.muscoli[0] : null;
  return alternative(base, S, { senza: adatta.senza, usati, evitaMuscolo: evita })[0]?.id ?? null;
}

// ---- storia ----
const vere = S => S.sessioni.filter(s => ROTAZIONE.includes(s.tipo) && serieFatte(s) > 0).sort((a, b) => a.inizio - b.inizio);
export const serieFatte = s => s.esercizi.reduce((t, x) => t + x.serie.length, 0);
const seriePreviste = s => s.esercizi.reduce((t, x) => t + x.previste, 0);
const contata = s => s.stato === 'finita' ? serieFatte(s) >= seriePreviste(s) / 2 : serieFatte(s) >= seriePreviste(s) / 2;

export function prossimoTipo(S, data) {
  const v = vere(S), valide = v.filter(contata), ultima = valide[valide.length - 1];
  let i = ultima ? (ROTAZIONE.indexOf(ultima.tipo) + 1) % 4 : 0;
  // Mai due giorni di fila sugli stessi muscoli in modo intenso.
  const carichi = {};
  for (const s of v.filter(s => giorniTra(s.data, data) <= 1)) if (!PROGRAMMA[s.tipo].leggero)
    for (const x of s.esercizi) { const g = S.mappa[x.id]?.gruppo; if (g) carichi[g] = (carichi[g] || 0) + x.serie.length; }
  for (let k = 0; k < 4 && INTENSI[ROTAZIONE[i]].some(g => carichi[g] >= 4); k++) i = (i + 1) % 4;
  return { tipo: ROTAZIONE[i], ultima: v[v.length - 1], carichi };
}

export function rientro(S, data) { // 0 nessuno, 1: 5-9 giorni, 2: 10-20, 3: oltre 20
  const v = vere(S); if (!v.length) return { livello: 0, giorni: 0 };
  const g = giorniTra(v[v.length - 1].data, data), gs = [...S.impostazioni.giorni].sort();
  let normale = 7; if (gs.length > 1) normale = Math.max(...gs.map((x, i) => (gs[(i + 1) % gs.length] - x + 7) % 7));
  return { giorni: g, livello: g > 20 ? 3 : g >= 10 ? 2 : g >= 5 && g > normale ? 1 : 0 };
}

export function settimanaLeggera(S, data) { // ogni quinta settimana, contando dall'ultima ripartenza
  const v = vere(S); if (!v.length) return false;
  let inizio = v[0].data;
  for (let i = 1; i < v.length; i++) if (giorniTra(v[i - 1].data, v[i].data) >= 10) inizio = v[i].data;
  if (giorniTra(v[v.length - 1].data, data) >= 10) return false;
  return Math.floor(giorniTra(lunedi(inizio), lunedi(data)) / 7) % 5 === 4;
}

// ---- costruzione dei passi della sessione ----
export const PREPARA = 5, CAMBIO = 5, EXTRA = 30;
function passiTempo(lista, fase, S, adatta, inizio) {
  const r = [];
  for (let [id, sec] of lista) {
    let e = S.mappa[id];
    if (!disponibile(e, S, adatta.senza)) {
      const alt = id === 'saltelli' ? 'marcia' : id === 'apertura_elastico' ? 'angeli_proni' : null;
      if (!alt || !disponibile(S.mappa[alt], S, adatta.senza)) continue; e = S.mappa[alt];
    }
    const lati = e.perLato ? [1, 2] : [0];
    for (const lato of lati) {
      r.push({ t: 'pausa', durata: r.length || !inizio ? (lato === 2 ? CAMBIO : PREPARA) : PREPARA, fase, cambio: lato === 2 });
      r.push({ t: 'fai', fase, id: e.id, misura: 'sec', quanto: sec, lato, n: 1, tot: 1 });
    }
  }
  return r;
}
export function passiEsercizio(v, e, da = 1, primaPausa = null) {
  const r = [];
  for (let n = da; n <= v.serie; n++) {
    const base = { t: 'fai', fase: 'centrale', id: v.id, chiave: v.chiave, misura: e.misura, quanto: v.rip, carico: v.carico, n, tot: v.serie, conta: true };
    if (n === da && primaPausa != null) r.push({ t: 'pausa', durata: primaPausa, fase: 'centrale', chiave: v.chiave });
    if (e.perLato && e.misura === 'sec') r.push({ ...base, lato: 1, conta: false }, { t: 'pausa', durata: CAMBIO, fase: 'centrale', cambio: true, chiave: v.chiave }, { ...base, lato: 2 });
    else r.push({ ...base, lato: 0 });
    r.push({ t: 'pausa', durata: v.recupero + (n === v.serie ? EXTRA : 0), fase: 'centrale', chiave: v.chiave });
  }
  return r;
}
export const durataPasso = (p, S) => p.t === 'pausa' ? p.durata : p.misura === 'sec' ? p.quanto : p.quanto * 3 * (S.mappa[p.id].perLato ? 2 : 1) + 3;
export const durataPassi = (l, S) => l.reduce((t, p) => t + durataPasso(p, S), 0);

function avvicinamento(voci, S) { // una serie leggera prima degli esercizi con rack
  const v = voci.find(v => S.mappa[v.id].attrezzi.includes('rack') && v.carico);
  if (!v) return [];
  const c = pesoVicino(v.carico / 2, S.mappa[v.id].carico, S.impostazioni);
  return c < v.carico ? [{ t: 'pausa', durata: 60, fase: 'riscaldamento' }, { t: 'fai', fase: 'riscaldamento', id: v.id, misura: 'rip', quanto: 8, carico: c, lato: 0, n: 1, tot: 1, leggera: true }] : [];
}

export function componi(tipo, voci, S, adatta) {
  const P = PROGRAMMA[tipo], senza = adatta.senza; let prima, dopo, mezzo = [];
  const rip = (l, sec) => { const r = []; let t = 0; for (let i = 0; t < sec && i < 40; i++) { const x = l[i % l.length], pezzo = passiTempo([x], 'x', S, { senza }, false), d = durataPassi(pezzo, S); if (t + d > sec + 25) { if (i >= l.length) break; continue; } if (d) r.push(x); t += d; } return r; };
  if (adatta.dieci) {
    prima = passiTempo([[P.prima[0][0], 55], [P.prima[tipo.startsWith('alta') ? 1 : 3][0], 55]], 'riscaldamento', S, adatta, true);
    const giro = voci.length;
    for (let n = 1; n <= 3; n++) voci.forEach((v, k) => {
      const e = S.mappa[v.id], ps = passiEsercizio({ ...v, serie: 3 }, e, n).filter(p => p.n === n || (p.t === 'pausa' && p.cambio));
      const taglio = e.perLato && e.misura === 'sec' ? 3 : 1;
      mezzo.push(...ps.slice(0, taglio), { t: 'pausa', durata: v.recupero, fase: 'centrale', chiave: v.chiave });
    });
    dopo = giro ? passiTempo([['bambino', 45]], 'defaticamento', S, adatta, false) : [];
  } else {
    prima = passiTempo(P.prima, 'riscaldamento', S, adatta, true).concat(avvicinamento(voci, S));
    voci.forEach(v => mezzo.push(...passiEsercizio(v, S.mappa[v.id])));
    // La mobilità finale riempie il tempo rimasto; se sei stanco resta breve.
    const resto = S.impostazioni.durata * 60 - durataPassi(prima, S) - durataPassi(mezzo, S);
    dopo = passiTempo(rip([...P.dopo, ...(P.leggero ? [] : MOBILITA.filter(m => !P.dopo.some(d => d[0] === m[0])))], Math.max(300, Math.min(P.leggero ? 1260 : 780, adatta.stanco && !P.leggero ? 360 : resto))), 'defaticamento', S, adatta, false);
  }
  // Serve sempre il tempo di prepararsi prima della prima serie, e niente recupero doppio prima del defaticamento.
  if (mezzo.length) { mezzo.unshift({ t: 'pausa', durata: adatta.dieci ? 20 : 60, fase: 'centrale' }); mezzo.pop(); }
  return [...prima, ...mezzo, ...dopo];
}

export function creaAllenamento(tipo, S, data, adatta = {}) {
  const P = PROGRAMMA[tipo], rie = rientro(S, data), leggera = settimanaLeggera(S, data), usati = [], voci = [];
  // I posti sostituiti a mano hanno la precedenza sui doppioni.
  P.esercizi.forEach((id, i) => {
    const slot = { chiave: `${tipo}-${i}`, id }, scelto = scegli(slot, S, adatta, usati);
    if (!scelto) return; usati.push(scelto);
    const e = S.mappa[scelto], st = statoEsercizio(e, S), v = { chiave: slot.chiave, id: scelto, serie: st.serie, rip: st.rip, carico: st.carico, recupero: e.recupero };
    if (rie.livello === 3) { v.serie = Math.max(2, e.serie - 1); v.rip = Math.min(st.rip, e.inizio); if (e.carico) v.carico = pesoVicino(Math.min(st.carico, st.iniziale ?? e.caricoIniziale) * 0.8, e.carico, S.impostazioni); }
    else if (rie.livello) { v.serie = Math.max(1, v.serie - 1); if (rie.livello === 2 && e.carico) v.carico = pesoVicino(v.carico * 0.9, e.carico, S.impostazioni); }
    else if (leggera) v.serie = Math.max(1, v.serie - 1);
    if (adatta.stanco) { v.serie = Math.max(1, v.serie - 1); v.recupero += 30; }
    voci.push(v);
  });
  let scelte = voci;
  if (adatta.dieci) {
    const semplice = v => S.mappa[v.id].attrezzi.includes('bilanciere') ? 1 : 0;
    const ord = [...voci].sort((a, b) => semplice(a) - semplice(b) || voci.indexOf(a) - voci.indexOf(b));
    const due = ord.length ? [ord[0], ord.find(v => S.mappa[v.id].gruppo !== S.mappa[ord[0].id].gruppo) || ord[1]].filter(Boolean) : [];
    scelte = due.map(v => ({ ...v, serie: 3, recupero: adatta.stanco ? 45 : 30 }));
  }
  let passi = componi(tipo, scelte, S, adatta);
  if (adatta.dieci) while (durataPassi(passi, S) > 630 && scelte.some(v => v.recupero > 15)) { scelte = scelte.map(v => ({ ...v, recupero: v.recupero - 5 })); passi = componi(tipo, scelte, S, adatta); }
  else for (let k = 0; k < 30 && durataPassi(passi, S) > S.impostazioni.durata * 60 + 90; k++) {
    // Troppo lungo: si toglie una serie dove ce ne sono di più, partendo dal fondo, poi l'ultimo esercizio.
    const m = Math.max(...scelte.map(v => v.serie));
    if (m > 2) { const j = scelte.map(v => v.serie).lastIndexOf(m); scelte = scelte.map((v, i) => i === j ? { ...v, serie: v.serie - 1 } : v); }
    else if (scelte.length > 2) scelte = scelte.slice(0, -1); else break;
    passi = componi(tipo, scelte, S, adatta);
  }
  const neutro = !!(adatta.dieci || adatta.stanco || rie.livello === 1 || rie.livello === 2 || leggera);
  return finisci({ tipo, nome: P.nome, voci: scelte, passi, neutro, rientro: rie.livello, leggera, dieci: !!adatta.dieci }, S);
}

function finisci(a, S) {
  const att = new Set();
  for (const p of a.passi) if (p.id) S.mappa[p.id].attrezzi.forEach(x => att.add(x));
  return { ...a, minuti: Math.max(1, Math.round(durataPassi(a.passi, S) / 60)), attrezzi: Object.keys(ATTREZZI).filter(x => att.has(x)) };
}
export function creaMobilita(S, adatta = {}) {
  return finisci({ tipo: 'mobilita', nome: NOMI.mobilita, voci: [], passi: passiTempo(MOBILITA, 'mobilità', S, { ...adatta }, true), neutro: true }, S);
}
export function creaCorsa(S) {
  const e = S.mappa.corsa, st = statoEsercizio(e, S), v = { chiave: 'corsa-0', id: 'corsa', serie: 1, rip: st.rip, carico: null, recupero: 0 };
  return finisci({ tipo: 'corsa', nome: NOMI.corsa, voci: [v], neutro: false, passi: [{ t: 'pausa', durata: PREPARA, fase: 'corsa' }, { t: 'fai', fase: 'corsa', id: 'corsa', chiave: v.chiave, misura: 'sec', quanto: v.rip, lato: 0, n: 1, tot: 1, conta: true }] }, S);
}

// ---- proposta del giorno, con la spiegazione in una riga ----
export function proposta(S, data, adatta = {}) {
  const g = daData(data).getDay(), imp = S.impostazioni, oggi = S.sessioni.filter(s => s.data === data);
  const fattoOggi = oggi.some(s => ROTAZIONE.includes(s.tipo) && s.stato === 'finita' && serieFatte(s) > 0);
  const { tipo, ultima, carichi } = prossimoTipo(S, data);
  const previsto = imp.giorni.includes(g);
  const domaniPrevisto = imp.giorni.includes((g + 1) % 7);

  if (!adatta.comunque && (fattoOggi || !previsto)) {
    const corsaRecente = S.sessioni.some(s => s.tipo === 'corsa' && giorniTra(s.data, data) < 3);
    const domaniPesante = domaniPrevisto && tipo === 'gambe';
    const farCorsa = imp.corsa && !fattoOggi && !corsaRecente && !domaniPesante && !inDolore('corsa', S);
    const a = farCorsa ? creaCorsa(S) : creaMobilita(S, adatta);
    const perche = fattoOggi ? 'Per oggi hai finito: se ti va, un po’ di mobilità e basta.'
      : farCorsa ? 'Giorno libero: una corsa facile, facoltativa, a un ritmo in cui riesci a parlare.'
      : corsaRecente ? 'Giorno di riposo: hai corso da poco, al massimo un po’ di mobilità.'
      : domaniPesante ? 'Giorno di riposo: domani toccano le gambe, meglio arrivarci fresco.'
      : 'Giorno di riposo: se ti va, qualche minuto di mobilità.';
    return { ...a, riposo: true, fattoOggi, perche, titolo: fattoOggi ? 'Finito' : farCorsa ? 'Corsa facile' : 'Riposo', prossimo: NOMI[tipo] };
  }

  const a = creaAllenamento(tipo, S, data, adatta);
  let perche;
  const gg = ultima ? giorniTra(ultima.data, data) : null;
  if (!ultima) perche = 'Primo allenamento: si parte dalle gambe, con pesi da regolare insieme.';
  else if (a.rientro === 3) perche = 'Si riparte con calma: pesi e serie leggeri, poi si risale.';
  else if (a.rientro) perche = `Bentornato: una serie in meno per esercizio${a.rientro === 2 ? ' e pesi più leggeri' : ''}, solo per oggi.`;
  else if (a.leggera) perche = 'Quinta settimana: una serie in meno ovunque, per recuperare.';
  else if (tipo === 'gambeL') perche = 'Gambe già caricate da poco: oggi senza pesi, con più mobilità.';
  else if (gg <= 1 && carichi.gambe >= 4) perche = `${gg ? 'Ieri' : 'Oggi hai già fatto'} gambe: ora spinta e tirata, così le gambe recuperano.`;
  else if (gg <= 1 && (carichi.spinta >= 4 || carichi.tirata >= 4)) perche = `${gg ? 'Ieri' : 'Oggi hai già fatto'} parte alta: ora gambe, così braccia e schiena recuperano.`;
  else if (tipo === 'gambe') perche = 'Sei riposato: è il giorno giusto per le gambe.';
  else perche = 'L’ultima volta hai allenato le gambe: ora tocca a spinta e tirata.';
  if (adatta.stanco) perche = 'Sei stanco: una serie in meno e recuperi più lunghi.' + (adatta.dieci ? ' Solo l’essenziale.' : '');
  else if (adatta.dieci) perche = 'Dieci minuti: due esercizi di gruppi diversi, a giri.';
  else if (adatta.senza) perche = 'Senza attrezzi: stessi gruppi muscolari, a corpo libero.';
  return { ...a, riposo: false, perche, titolo: NOMI[tipo] };
}

// ---- equilibrio della settimana ----
export const GRUPPI = ['spinta', 'tirata', 'gambe', 'core'];
export function settimana(S, data) {
  const da = lunedi(data), a = piuGiorni(da, 6), qui = S.sessioni.filter(s => s.data >= da && s.data <= a);
  const fatto = { spinta: 0, tirata: 0, gambe: 0, core: 0, 'mobilità': 0 }, meta = { ...fatto };
  for (const s of qui) { fatto['mobilità'] += (s.mobilita || 0) / 60; for (const x of s.esercizi) { const g = S.mappa[x.id]?.gruppo; if (GRUPPI.includes(g)) fatto[g] += x.serie.length; } }
  // Il riferimento è una rotazione completa, in proporzione ai giorni scelti.
  const neutro = { ...S, sessioni: [] };
  for (const t of ROTAZIONE) { const p = creaAllenamento(t, neutro, data); p.voci.forEach(v => { meta[S.mappa[v.id].gruppo] += v.serie; }); p.passi.forEach(q => { if (q.id && S.mappa[q.id].gruppo === 'mobilità') meta['mobilità'] += q.quanto / 60; }); }
  const quota = S.impostazioni.giorni.length / 4;
  for (const k in meta) { meta[k] = Math.max(1, Math.round(meta[k] * quota)); fatto[k] = Math.round(fatto[k]); }
  const allenamenti = qui.filter(s => ROTAZIONE.includes(s.tipo) && serieFatte(s) > 0).length;
  const q = GRUPPI.map(g => [g, fatto[g] / meta[g]]).sort((x, y) => x[1] - y[1]);
  return { da, a, fatto, meta, allenamenti, indietro: allenamenti && q[3][1] - q[0][1] >= 0.2 ? q[0][0] : null };
}

// ---- sostituzione a sessione iniziata ----
export function sostituisci(passi, i, chiave, nuovo, S, recupero) {
  const e = S.mappa[nuovo.id], prima = passi.slice(0, i), poi = [];
  let fatto = 0;
  passi.slice(i).forEach(p => {
    if (p.chiave !== chiave) { poi.push(p); return; }
    if (p.t === 'pausa') { if (!p.cambio) poi.push(p); return; }
    if (p.lato === 1) return; // la coppia dei lati vale una serie: la rappresenta il lato 2
    fatto++;
    const v = { ...nuovo, chiave, serie: p.tot, recupero };
    poi.push(...passiEsercizio(v, e, p.n).filter(x => x.n === p.n || x.cambio).slice(0, e.perLato && e.misura === 'sec' ? 3 : 1));
  });
  if (!fatto) return null;
  while (poi[0]?.t === 'pausa') poi.shift();
  return [...prima, { t: 'pausa', durata: 30, fase: 'centrale', chiave }, ...poi];
}
export function saltaEsercizio(passi, i, chiave) {
  const poi = passi.slice(i).filter(p => p.chiave !== chiave);
  while (poi[0]?.t === 'pausa') poi.shift();
  return [...passi.slice(0, i), ...(poi.length ? [{ t: 'pausa', durata: 30, fase: poi[0].fase }] : []), ...poi];
}

// ---- dopo la sessione: cambia una sola cosa per esercizio ----
export function valuta(sessione, giudizio, S) {
  const progressi = {}, varianti = {}, note = [];
  if (sessione.stato !== 'finita') return { progressi, varianti, note };
  const leggero = PROGRAMMA[sessione.tipo]?.leggero;
  for (const x of sessione.esercizi) {
    const e = S.mappa[x.id]; if (!e || !x.serie.length) continue;
    const st = statoEsercizio(e, S), caricoUsato = e.carico ? x.serie[x.serie.length - 1].carico : null;
    const p = { ...(S.progressi[x.id] || {}), id: x.id, serie: st.serie, rip: st.rip, carico: st.carico, giusti: st.giusti, difficili: st.difficili, dolore: st.dolore, iniziale: st.iniziale ?? caricoUsato, ultimoGiudizio: giudizio, ultimaData: sessione.data };
    const nota = t => note.push({ id: x.id, nome: e.nome, testo: t });
    const come = v => `${testoQuantita(e, v)}${e.carico ? ', ' + testoCarico(e, v.carico) : ''}`;
    if (sessione.rientro === 3) { p.serie = Math.max(2, e.serie - 1); p.rip = x.rip; p.carico = caricoUsato; p.giusti = p.difficili = 0; }
    const base = sessione.rientro === 3 ? { ...p } : st;
    const cambiato = e.carico && caricoUsato !== x.carico; // peso corretto a mano durante la sessione
    if (cambiato && !(sessione.neutro && caricoUsato < base.carico)) p.carico = caricoUsato;

    if (giudizio === 'difficile') {
      p.giusti = 0; p.difficili = base.difficili + 1;
      if (cambiato && caricoUsato < x.carico) nota(`Hai già alleggerito: ${come(p)}`);
      else if (p.difficili >= 2) {
        p.difficili = 0;
        const giu = e.carico && pesoPasso(p.carico, -1, e.carico, S.impostazioni);
        const facile = S.mappa[e.facile];
        if (giu != null && giu !== false) { p.carico = giu; nota(`Più leggero: ${come(p)}`); }
        else if (facile && disponibile(facile, S) && x.chiave && !altroPosto(facile.id, x.chiave, S)) { varianti[x.chiave] = facile.id; nota(`Variante più facile: ${facile.nome}`); }
        else { p.serie = Math.max(2, p.serie - 1); nota(`Una serie in meno: ${come(p)}`); }
      } else {
        const minimo = e.id === 'corsa' ? 600 : e.misura === 'sec' ? 10 : Math.max(2, e.min - 2);
        p.rip = Math.max(minimo, p.rip - (e.id === 'corsa' ? 300 : e.misura === 'sec' ? 10 : 2));
        nota(p.rip < base.rip ? `Più leggero: ${come(p)}` : `Uguale: ${come(p)}`);
      }
    } else if (sessione.neutro || sessione.rientro === 3) nota(`Si riprende da ${come(p)}`);
    else {
      p.difficili = 0;
      const complete = x.serie.length >= x.previste && x.serie.every(s => s.fatte >= x.rip);
      if (cambiato) { p.giusti = 0; nota(`Nuovo peso registrato: ${come(p)}`); }
      else if (!complete) { p.giusti = 0; nota(`Uguale, per completare tutte le serie: ${come(p)}`); }
      else if (giudizio === 'giusto' && base.giusti < 1) { p.giusti = 1; nota(`Uguale una volta: ${come(p)}`); }
      else { p.giusti = 0; aumenta(p, e, x, varianti, nota, come, leggero, S); }
    }
    progressi[x.id] = p;
  }
  return { progressi, varianti, note };
}
function altroPosto(id, chiave, S) { // evita due volte lo stesso esercizio nello stesso allenamento
  const tipo = chiave.split('-')[0];
  return (PROGRAMMA[tipo]?.esercizi || []).some((b, i) => `${tipo}-${i}` !== chiave && (S.varianti[`${tipo}-${i}`] || b) === id);
}
function aumenta(p, e, x, varianti, nota, come, leggero, S) {
  if (p.rip < e.max) { p.rip = Math.min(e.max, p.rip + passoRip(e)); return nota(e.id === 'corsa' ? `2 minuti in più: ${come(p)}` : `${e.misura === 'sec' ? 'Qualche secondo' : 'Una ripetizione'} in più: ${come(p)}`); }
  if (e.id === 'corsa') return nota(`Uguale: ${come(p)}`);
  const su = e.carico && pesoPasso(p.carico, 1, e.carico, S.impostazioni);
  if (su) { p.carico = su; p.rip = e.min; return nota(`Più peso, ripetizioni dal minimo: ${come(p)}`); }
  const d = S.mappa[e.difficile];
  if (d && disponibile(d, S) && !(leggero && d.carico) && x.chiave && !altroPosto(d.id, x.chiave, S)) { varianti[x.chiave] = d.id; return nota(`Variante più difficile: ${d.nome}`); }
  if (p.serie < (leggero ? 4 : 5)) { p.serie++; return nota(`Una serie in più: ${come(p)}`); }
  nota(`Uguale: ${come(p)}`);
}

// ---- backup ----
export function creaBackup(S) {
  return { app: 'allenamento', versione: 1, creato: new Date().toISOString(), impostazioni: S.impostazioni, varianti: S.varianti, progressi: Object.values(S.progressi), sessioni: S.sessioni };
}
export function leggiBackup(testo, S) {
  const no = m => { throw new Error(m); };
  let b; try { b = JSON.parse(testo); } catch { no('Il file non è leggibile.'); }
  if (!b || b.app !== 'allenamento') no('Non è un backup di questa app.');
  if (b.versione !== 1) no('Il backup viene da una versione diversa dell’app.');
  const num = (v, a = 0, z = 1e6) => typeof v === 'number' && isFinite(v) && v >= a && v <= z;
  const dataOk = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && dataLocale(daData(v)) === v;
  if (!Array.isArray(b.progressi) || !Array.isArray(b.sessioni) || typeof b.impostazioni !== 'object' || !b.impostazioni) no('Il backup è incompleto.');
  const progressi = {}, i = b.impostazioni, D = PREDEFINITE;
  for (const p of b.progressi) {
    const e = S.mappa[p?.id]; if (!e) continue;
    if (!num(p.serie, 1, 10) || !num(p.rip, 1, 7200) || (e.carico && !num(p.carico, 0.5, 500))) no('Un progresso nel backup non è valido.');
    progressi[p.id] = { id: p.id, serie: p.serie, rip: p.rip, carico: e.carico ? p.carico : null, giusti: num(p.giusti) ? p.giusti : 0, difficili: num(p.difficili) ? p.difficili : 0, dolore: p.dolore === true, iniziale: num(p.iniziale) ? p.iniziale : null, ultimoGiudizio: String(p.ultimoGiudizio ?? '').slice(0, 12), ultimaData: dataOk(p.ultimaData) ? p.ultimaData : null };
  }
  const visti = new Set();
  const sessioni = b.sessioni.map(s => {
    if (!s || typeof s.id !== 'string' || visti.has(s.id) || !NOMI[s.tipo] || !dataOk(s.data) || !num(s.inizio, 0, 1e14) || !num(s.secondi, 0, 864e3) || !Array.isArray(s.esercizi)) no('Una sessione nel backup non è valida.');
    visti.add(s.id);
    return { id: s.id.slice(0, 40), data: s.data, inizio: s.inizio, tipo: s.tipo, secondi: s.secondi, mobilita: num(s.mobilita, 0, 864e3) ? s.mobilita : 0, perche: String(s.perche ?? '').slice(0, 300), stato: s.stato === 'finita' ? 'finita' : 'interrotta', giudizio: ['facile', 'giusto', 'difficile'].includes(s.giudizio) ? s.giudizio : null, neutro: s.neutro === true, rientro: num(s.rientro, 0, 3) ? s.rientro : 0, adattamenti: Array.isArray(s.adattamenti) ? s.adattamenti.filter(a => ['dieci', 'stanco', 'senza'].includes(a)) : [],
      esercizi: s.esercizi.map(x => {
        if (!x || typeof x.id !== 'string' || !num(x.previste, 0, 50) || !num(x.rip, 0, 7200) || !Array.isArray(x.serie) || x.serie.some(q => !q || !num(q.fatte, 0, 7200) || (q.carico != null && !num(q.carico, 0, 500)))) no('Una serie nel backup non è valida.');
        return { id: x.id.slice(0, 40), chiave: String(x.chiave ?? '').slice(0, 20), previste: x.previste, rip: x.rip, carico: num(x.carico) ? x.carico : null, serie: x.serie.map(q => ({ fatte: q.fatte, carico: q.carico ?? null })) };
      }) };
  });
  const lista = (v, ok, d) => Array.isArray(v) && v.length && v.every(ok) ? [...new Set(v)] : d;
  const impostazioni = { ...D,
    giorni: lista(i.giorni, x => Number.isInteger(x) && x >= 0 && x < 7, D.giorni), durata: [30, 40, 50].includes(i.durata) ? i.durata : 50,
    attrezzi: Array.isArray(i.attrezzi) ? Object.keys(ATTREZZI).filter(a => i.attrezzi.includes(a)) : D.attrezzi,
    pesiManubri: lista(i.pesiManubri, x => num(x, 0.5, 200), D.pesiManubri).sort((a, z) => a - z),
    bilMin: num(i.bilMin, 1, 200) ? i.bilMin : D.bilMin, bilMax: num(i.bilMax, 1, 500) ? i.bilMax : D.bilMax, dischi: Array.isArray(i.dischi) && i.dischi.length <= 16 && i.dischi.every(x => num(x, 0.25, 50)) ? i.dischi : D.dischi,
    rumore: i.rumore !== false, corsa: i.corsa !== false, voce: i.voce !== false, suoni: ['silenzioso', 'musica', 'spenti'].includes(i.suoni) ? i.suoni : D.suoni, tema: ['auto', 'chiaro', 'scuro'].includes(i.tema) ? i.tema : 'auto', benvenuto: true, ultimoBackup: num(i.ultimoBackup, 0, 1e14) ? i.ultimoBackup : null };
  if (impostazioni.bilMax < impostazioni.bilMin) { impostazioni.bilMin = D.bilMin; impostazioni.bilMax = D.bilMax; }
  const varianti = {};
  for (const [k, v] of Object.entries(b.varianti || {})) if (/^[a-zA-Z]+-\d$/.test(k) && S.mappa[v]) varianti[k] = v;
  return { impostazioni, varianti, progressi, sessioni };
}
