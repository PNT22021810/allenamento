// Sessione guidata: tempi basati sull'orologio, salvata a ogni cambio di passo.
import * as L from './logica.js';
import * as A from './suoni.js';

export const adesso = () => Date.now();
const LUNGA_ASSENZA = 120000;

export class Sessione {
  constructor(dati, { salva, disegna, S }) { this.d = dati; this.salva = salva; this.disegna = disegna; this.S = S; this.timer = null; this.ultimoSec = null; this.blocco = null; }
  static nuova(piano, data, adatta) {
    const passi = piano.passi.map(p => ({ ...p, ...(p.conta ? { previsto: p.carico, prev: p.tot } : p.lato === 1 && p.chiave ? { previsto: p.carico } : {}) }));
    return { id: `${data}-${adesso()}`, data, inizio: adesso(), tipo: piano.tipo, nome: piano.nome, perche: piano.perche, neutro: piano.neutro, rientro: piano.rientro || 0,
      adattamenti: ['dieci', 'stanco', 'senza'].filter(k => adatta[k]), passi, i: 0, registri: {}, ultimo: null, pausa: true, resta: null, fine: null, daQuando: null, attivo: 0, passato: 0, finita: false };
  }
  get passo() { return this.d.passi[this.d.i]; }
  get prossimo() { for (let k = this.d.i + (this.passo?.t === 'fai' ? 1 : 0); k < this.d.passi.length; k++) if (this.d.passi[k].t === 'fai') return this.d.passi[k]; return null; }
  get esercizioAttuale() { // durante un recupero: quello appena fatto, altrimenti quello in arrivo
    if (this.passo?.t === 'fai') return this.passo;
    for (let k = this.d.i - 1; k >= 0; k--) if (this.d.passi[k].t === 'fai') return this.d.passi[k];
    return this.prossimo;
  }
  durata(p = this.passo) { return p.t === 'pausa' ? p.durata * 1000 : p.misura === 'sec' ? p.quanto * 1000 : null; }

  entra(i, suono = true) {
    const d = this.d; d.i = i; this.ultimoSec = null;
    if (i >= d.passi.length) return this.concludi('finita');
    const dur = this.durata(); d.passato = 0;
    d.resta = dur;
    if (d.pausa) d.fine = null; else { d.visto = null; d.daQuando = adesso(); d.fine = dur == null ? null : adesso() + dur; }
    if (suono && !d.pausa) { A.suona(this.passo.t === 'fai' ? 'lavoro' : 'recupero'); A.parla(this.annuncio(), 600); } else A.zitto();
    this.salva(); this.disegna();
  }
  annuncio() {
    const p = this.passo, sec = n => n % 60 === 0 ? (n === 60 ? '1 minuto' : `${n / 60} minuti`) : n > 60 ? `${Math.floor(n / 60)} minut${n < 120 ? 'o' : 'i'} e ${n % 60}` : `${n} secondi`;
    const lato = l => l === 1 ? ', lato destro' : l === 2 ? ', lato sinistro' : '';
    const quanto = q => { const e = this.S.mappa[q.id]; return q.misura === 'sec' ? sec(q.quanto) + lato(q.lato) : `${q.quanto} ripetizioni${e.perLato ? ' per lato' : ''}`; };
    if (p.t === 'fai') return quanto(p);
    const n = this.prossimo, e = this.S.mappa[n.id]; if (p.cambio) return 'Cambia lato';
    const c = n.carico == null ? '' : `, ${e.carico === 'manubri' && e.id !== 'goblet' ? 'due manubri da ' : ''}${String(n.carico).replace('.', ',')} chili`;
    const serie = n.leggera ? ', serie leggera' : n.fase === 'centrale' ? `, serie ${n.n} di ${n.tot}` : '';
    return p.durata <= 10 ? e.nome : `Recupero, ${sec(p.durata)}. Poi: ${e.nome}${serie}${c}.`;
  }
  avvia() { // da "Inizia" o "Riprendi"
    const d = this.d; A.sblocca(); this.tieniAcceso();
    if (d.pausa) { d.pausa = false; const n = adesso(); d.daQuando = n; d.fine = d.resta == null && this.durata() == null ? null : n + (d.resta ?? this.durata()); d.ripresa = null; d.visto = null; }
    clearInterval(this.timer); this.timer = setInterval(() => this.batti(), 200);
    this.ultimoSec = null; A.parla(this.annuncio()); this.salva(); this.disegna();
  }
  ferma() {
    const d = this.d; if (d.pausa || d.finita) return;
    A.zitto(); const n = adesso(); d.passato += n - d.daQuando; d.attivo += n - d.daQuando;
    d.resta = d.fine == null ? null : Math.max(0, d.fine - n); d.fine = null; d.pausa = true;
    clearInterval(this.timer); this.salva();
  }
  stacca() { clearInterval(this.timer); this.timer = null; this.rilascia(); A.zitto(); A.chiudi(); }

  secondi() { const d = this.d; const ms = d.pausa ? d.resta : d.fine == null ? null : d.fine - adesso(); return ms == null ? null : Math.max(0, Math.ceil(ms / 1000)); }
  trascorsi() { const d = this.d; return Math.floor((d.passato + (d.pausa ? 0 : adesso() - d.daQuando)) / 1000); }
  batti() {
    if (this.d.pausa || document.hidden) return;
    // Ogni 5 secondi salva dove sei: iOS può chiudere l'app senza preavviso.
    if (adesso() - (this.d.visto || this.d.daQuando) >= 5000) { this.d.visto = adesso(); this.salva(); }
    const s = this.secondi();
    if (s == null) return this.numero?.(null);
    if (s <= 0) return this.avanti(true);
    if (s !== this.ultimoSec) { if (s <= 3) A.suona('conto'); else { const tot = this.durata() / 1000; if (s === 10 && tot >= 30) A.parla('Dieci secondi'); else if (this.passo.t === 'fai' && tot >= 40 && s === Math.floor(tot / 2)) A.parla('Metà'); } this.ultimoSec = s; this.numero?.(s); }
  }
  conta() { const d = this.d; if (!d.pausa) d.attivo += adesso() - d.daQuando; }

  registra(fatte) {
    const p = this.passo, d = this.d; if (!p.conta) return;
    const k = p.chiave + '|' + p.id;
    const r = d.registri[k] ||= { id: p.id, chiave: p.chiave, previste: p.prev, rip: p.quanto, carico: p.previsto ?? null, serie: [] };
    r.serie.push({ fatte, carico: p.carico ?? null }); d.ultimo = { k, n: r.serie.length - 1 };
  }
  // Fine del passo, da solo (tempo scaduto) o con il pulsante.
  avanti(scaduto = false) {
    const p = this.passo, d = this.d; if (d.finita) return;
    this.conta();
    if (p.t === 'fai' && this.S.mappa[p.id].gruppo === 'mobilità') d.mobilita = (d.mobilita || 0) + (scaduto ? p.quanto : Math.min(p.quanto, this.trascorsi()));
    if (p.t === 'fai') this.registra(p.misura === 'rip' ? p.quanto : scaduto ? p.quanto : Math.min(p.quanto, Math.max(1, this.trascorsi())));
    else d.ultimo = null;
    this.entra(d.i + 1);
  }
  salta() { // senza registrare: si passa subito a quello che viene dopo, con qualche secondo per prepararsi
    const d = this.d; this.conta();
    if (this.passo.t === 'pausa') { d.ultimo = null; return this.entra(d.i + 1); }
    let k = d.i + 1; const c = this.passo;
    if (c.lato === 1) while (d.passi[k] && !(d.passi[k].t === 'fai')) k++, 0;
    if (c.lato === 1 && d.passi[k]?.lato === 2 && d.passi[k].id === c.id) k++;
    if (d.passi[k]?.t === 'pausa') d.passi[k] = { ...d.passi[k], durata: Math.min(d.passi[k].durata, 15) };
    d.ultimo = null; this.entra(k);
  }
  piuTempo(s) { const d = this.d; if (this.passo.t !== 'pausa') return; if (d.pausa) d.resta += s * 1000; else d.fine += s * 1000; this.ultimoSec = null; this.salva(); this.numero?.(this.secondi()); }
  correggi(n) { // ripetizioni o secondi dell'ultima serie
    const u = this.d.ultimo; if (!u) return null; const r = this.d.registri[u.k].serie[u.n];
    r.fatte = Math.max(0, Math.min(999, r.fatte + n)); this.salva(); return r.fatte;
  }
  cambiaPeso(verso) {
    const p = this.prossimo; if (!p || p.carico == null || !p.chiave) return null;
    const e = this.S.mappa[p.id], c = L.pesoPasso(p.carico, verso, e.carico, this.S.impostazioni); if (c == null) return p.carico;
    this.d.passi.forEach((q, k) => { if (k > this.d.i && q.chiave === p.chiave && q.t === 'fai') q.carico = c; });
    this.salva(); return c;
  }
  cambiaEsercizio(chiave, id) {
    const d = this.d, e = this.S.mappa[id], v = L.statoEsercizio(e, this.S);
    const stesso = d.ultimo;
    const rec = e.recupero;
    const nuovi = L.sostituisci(d.passi, d.i, chiave, { id, rip: v.rip, carico: v.carico }, this.S, rec);
    if (!nuovi) return false;
    const n = nuovi.filter((p, k) => k >= d.i && p.chiave === chiave && p.conta).length;
    d.passi = nuovi.map((p, k) => k >= d.i && p.chiave === chiave && p.t === 'fai' ? { ...p, previsto: p.carico, prev: n } : p);
    d.ultimo = stesso; this.entra(d.i, false); return true;
  }
  saltaEsercizio() {
    const d = this.d, p = this.passo.t === 'fai' ? this.passo : this.prossimo; if (!p) return this.concludi('finita');
    if (p.chiave) d.passi = L.saltaEsercizio(d.passi, d.i, p.chiave); else { let k = d.i; while (d.passi[k] && !(d.passi[k].t === 'fai' && d.passi[k].id !== p.id)) k++; if (d.passi[k - 1]?.t === 'pausa' && k - 1 >= d.i) k--; d.passi = [...d.passi.slice(0, d.i), ...d.passi.slice(k)]; }
    this.entra(d.i, false);
  }

  record(stato, giudizio = null) {
    const d = this.d, es = Object.values(d.registri).map(r => ({ ...r }));
    d.passi.slice(d.i).filter(p => p.conta).forEach(p => { if (!es.some(x => x.chiave === p.chiave && x.id === p.id)) es.push({ id: p.id, chiave: p.chiave, previste: p.prev, rip: p.quanto, carico: p.previsto ?? null, serie: [] }); });
    return { id: d.id, data: d.data, inizio: d.inizio, tipo: d.tipo, secondi: Math.round(d.attivo / 1000), mobilita: d.mobilita || 0, perche: d.perche, stato, giudizio, neutro: d.neutro, rientro: d.rientro, adattamenti: d.adattamenti, esercizi: es };
  }
  concludi() {
    const d = this.d; d.finita = true; d.pausa = true; d.fine = null; clearInterval(this.timer);
    A.suona('fine'); A.parla('Hai finito', 1100); setTimeout(() => A.chiudi(), 1500); this.rilascia(); this.salva(); this.disegna();
  }
  // Al rientro da schermo bloccato o altra app.
  nascosta() { this.viaDa = adesso(); if (!this.d.pausa) { this.d.visto = this.viaDa; this.salva(); } }
  tornata() {
    const via = this.viaDa ? adesso() - this.viaDa : 0; this.viaDa = null; const d = this.d;
    if (d.pausa || d.finita) return;
    this.tieniAcceso(); A.sblocca();
    if (via > LUNGA_ASSENZA && d.tipo !== 'corsa') { // meglio fermarsi che far scorrere la sessione da sola
      const s = this.secondi(); d.daQuando += via; if (d.fine != null) d.fine += via;
      this.ferma(); if (this.passo.t === 'pausa' && s <= 0) d.resta = 10000;
      d.ripresa = Math.round(via / 60000); this.salva(); this.disegna(); return;
    }
    this.ultimoSec = null; this.batti();
  }
  async tieniAcceso() {
    if (!navigator.wakeLock) { this.senzaBlocco = true; return; }
    if (this.blocco && !this.blocco.released) return;
    try { this.blocco = await navigator.wakeLock.request('screen'); this.senzaBlocco = false; } catch { this.senzaBlocco = true; }
  }
  rilascia() { this.blocco?.release?.().catch?.(() => {}); this.blocco = null; }
}
