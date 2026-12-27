import * as L from './logica.js';
import * as DB from './archivio.js';
import * as A from './suoni.js';
import { figura } from './figure.js';
import { Sessione } from './sessione.js';

const $ = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const maiusc = s => s[0].toUpperCase() + s.slice(1);
const S = { impostazioni: { ...L.PREDEFINITE }, progressi: {}, varianti: {}, sessioni: [], esercizi: [], mappa: {} };
let POSE = {}, adatta = { data: '' }, ses = null, vista = 'oggi', par = {}, pila = [], offline = false, giudizio = 'giusto', gruppo = 'spinta', mese = null, giorno = null, grafico = null, avviso = '';

// ---- pezzi comuni ----
const fig = (id, n = 0, et = '') => { const e = S.mappa[id]; return figura(POSE[e.pose[n]], e.oggetti, et && esc(et)); };
const btn = (a, t, cl = 'sec', v = '', altro = '') => `<button type="button" class="${cl}" data-a="${a}"${v !== '' ? ` data-v="${esc(v)}"` : ''} ${altro}>${t}</button>`;
const riga = (a, t, s, v = '') => `<button type="button" class="riga" data-a="${a}"${v !== '' ? ` data-v="${esc(v)}"` : ''}><b>${t}</b><span>${s}</span></button>`;
const tempo = s => s >= 100 ? `${Math.floor(s / 60)}:${L.due(s % 60)}` : String(s);
const schede = i => `<nav class="schede">${[['oggi', 'Oggi'], ['storico', 'Storico'], ['altro', 'Altro']].map(([v, t]) => `<button type="button" data-a="scheda-principale" data-v="${v}"${v === i ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`;
const pagina = (titolo, corpo, piede = '', sotto = '') => `<div class="corpo pag"><h1 tabindex="-1">${titolo}</h1>${corpo}</div>${piede ? `<div class="piede">${piede}</div>` : ''}${sotto}`;
const elenco = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
const oggi = () => L.dataLocale();
const st = e => L.statoEsercizio(e, S);

async function salva(ops) {
  try { await DB.scrivi(ops); return true; } catch (e) { console.error(e); messaggio('Non riesco a salvare sul telefono. Controlla lo spazio libero e fai un backup.'); return false; }
}
function messaggio(t) { const m = document.getElementById('messaggio'); m.textContent = t; m.hidden = false; clearTimeout(m.t); m.t = setTimeout(() => { m.hidden = true; }, 5000); }
function chiedi(titolo, testo, si) {
  const d = document.getElementById('dialogo');
  d.innerHTML = `<h2>${titolo}</h2><p>${testo}</p><form method="dialog"><button class="gra" value="si">${si}</button><button class="sec" value="no">Annulla</button></form>`;
  d.returnValue = ''; d.showModal();
  return new Promise(ok => d.addEventListener('close', () => ok(d.returnValue === 'si'), { once: true }));
}
function vai(v, p = {}, { torna = false, radice = false } = {}) {
  if (radice) pila = []; else if (!torna) pila.push([vista, par]);
  vista = v; par = p; disegna(true);
}
function indietro() { const [v, p] = pila.pop() || ['oggi', {}]; vista = v; par = p; disegna(true); }
function tema() {
  const t = S.impostazioni.tema, r = document.documentElement; if (t === 'auto') r.removeAttribute('data-tema'); else r.dataset.tema = t;
}
function adattaOggi() { if (adatta.data !== oggi()) adatta = { data: oggi(), sostituzioni: {} }; return adatta; }
const salvaAdatta = () => salva([['valori', 'adatta', adatta]]);

// ---- schermate ----
const V = {};
V.benvenuto = () => {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return pagina('Prima di iniziare', `
  ${ios && !app ? `<section class="carta forte"><h2>Installa l’app</h2><ol><li>In Safari tocca Condividi.</li><li>Scegli “Aggiungi a Home”.</li><li>Apri Allenamento dalla schermata Home.</li></ol><p>Fallo adesso: Safari e l’app sulla Home tengono i dati separati.</p></section>` : ''}
  <section><h2>La tua salute</h2><p>Se hai una patologia o un infortunio, o non ti alleni da molto, senti un medico prima di iniziare.</p><p>Se senti dolore, tocca “Ho dolore”: l’esercizio si ferma. L’app non fa diagnosi.</p></section>
  <section><h2>I tuoi dati</h2><p>Restano solo su questo telefono. Ogni tanto esporta un backup da “Altro”.</p></section>`, btn('capito', 'Ho capito', 'gra'));
};

V.oggi = () => {
  const ad = adattaOggi(), a = L.proposta(S, oggi(), ad), g = L.daData(oggi());
  const primo = a.voci[0]?.id || 'gatto_mucca', data = `${maiusc(L.GIORNI[g.getDay()])} ${g.getDate()} ${L.MESI[g.getMonth()]}`;
  if (ses && !ses.d.finita) return `<div class="corpo"><header class="testata"><p>${data}</p><h1 tabindex="-1">Sessione aperta</h1></header><div class="dentro"><p class="forte-t">${esc(ses.d.nome)}: ti sei fermato a metà. Le serie fatte sono salvate.</p></div></div><div class="piede">${btn('riprendi', 'Riprendi', 'gra')}${btn('termina', 'Chiudi la sessione')}</div>${schede('oggi')}`;
  const lista = a.voci.length ? a.voci.map(v => { const e = S.mappa[v.id]; return `<button type="button" class="voce" data-a="apri-voce" data-v="${v.id}" data-c="${v.chiave}"><b>${e.nome}</b><span>${L.testoQuantita(e, v)}${e.carico ? `<br>${L.testoCarico(e, v.carico)}` : ''}</span></button>`; }).join('')
    : [...new Set(a.passi.filter(p => p.id).map(p => p.id))].map(id => `<button type="button" class="voce" data-a="scheda" data-v="${id}"><b>${S.mappa[id].nome}</b></button>`).join('');
  const chip = (k, t) => btn('adatta', t, 'chip', k, `aria-pressed="${!!ad[k]}"`);
  const vecchio = S.sessioni.length >= 4 && (!S.impostazioni.ultimoBackup || Date.now() - S.impostazioni.ultimoBackup > 21 * 864e5);
  const attr = a.attrezzi.map(x => L.ATTREZZI[x]);
  return `<div class="corpo"><header class="testata"><p>${data}</p><h1 tabindex="-1">${a.titolo}</h1><div class="scena">${fig(primo, S.mappa[primo].gruppo === 'corsa' ? 0 : 1)}</div></header>
  <div class="dentro"><div class="sommario"><strong class="num">${a.minuti} min</strong><span>${a.riposo && a.tipo === 'mobilita' ? 'mobilità, ' : ''}${attr.length ? attr.join(', ') : 'senza attrezzi'}</span></div>
  <p class="forte-t">${a.perche}</p>${lista}
  ${a.riposo ? `<p class="tenue">Prossimo allenamento: ${a.prossimo}.</p>` : ''}${vecchio ? btn('vai', 'È ora di fare un backup', 'link', 'backup') : ''}</div></div>
  <div class="piede">${!a.riposo ? `<div class="chips" role="group" aria-label="Adatta a oggi">${chip('dieci', '10 minuti')}${chip('stanco', 'Sono stanco')}${chip('senza', 'No attrezzi')}</div>` : ''}
  ${btn('inizia', 'Inizia', 'gra')}${a.riposo ? btn('comunque', a.fattoOggi ? 'Allenati ancora' : 'Allenati comunque') : ''}</div>${schede('oggi')}`;
};

V.scheda = () => {
  const e = S.mappa[par.id], due = e.pose[0] !== e.pose[1], inSes = ses && !ses.d.finita && par.sessione;
  const varia = (k, t) => { const x = S.mappa[e[k]]; return x ? btn('scheda', `<small>${t}</small><b>${x.nome}</b>`, 'variante', x.id, `data-c="${par.chiave || ''}" data-s="${par.sessione ? 1 : ''}"`) : `<div class="variante"><small>${t}</small><b>${e[k]}</b></div>`; };
  const dolore = S.progressi[e.id]?.dolore, orig = par.chiave && par.origine && par.origine !== e.id;
  const usabile = orig && L.disponibile(e, S, adatta.senza);
  return `<div class="corpo"><header class="testata"><h1 tabindex="-1">${e.nome}</h1><p>${maiusc(e.muscoli.slice(0, 3).join(', '))}${e.attrezzi.length ? ` · ${e.attrezzi.map(a => L.ATTREZZI[a]).join(', ')}` : ''}</p>
  <div class="scena doppia">${fig(e.id, 0, 'Posizione di partenza')}${due ? fig(e.id, 1, 'Posizione di arrivo') : ''}</div></header><div class="dentro">
  ${dolore ? '<p class="carta forte"><b>In pausa per dolore.</b> Non viene proposto finché non lo riattivi da Altro.</p>' : ''}
  <ol class="passi">${e.indicazioni.map(t => `<li>${t}</li>`).join('')}</ol><p class="errore"><b>Errore tipico:</b> ${e.errore[0].toLowerCase() + e.errore.slice(1)}</p>
  <div class="due">${varia('facile', 'Più facile')}${varia('difficile', 'Più difficile')}</div></div></div>
  <div class="piede">${usabile ? btn('usa', 'Usa questo oggi', 'gra', e.id) : ''}${par.chiave && !orig && !e.id.startsWith('corsa') ? btn('sostituisci', 'Sostituisci esercizio') : ''}${inSes && !orig ? btn('riprendi', 'Torna alla sessione', 'gra') : btn('indietro', 'Indietro')}</div>`;
};

V.sostituisci = () => {
  const e = S.mappa[par.id], usati = ses && par.sessione ? ses.d.passi.slice(ses.d.i).filter(p => p.chiave && p.chiave !== par.chiave && p.id).map(p => p.id) : L.proposta(S, oggi(), adatta).voci.filter(v => v.chiave !== par.chiave).map(v => v.id);
  const l = L.alternative(e.id, S, { senza: adatta.senza || (ses?.d.adattamenti || []).includes('senza') && par.sessione, usati }).slice(0, 6);
  const come = x => [x.id === e.facile ? 'Più facile' : x.id === e.difficile ? 'Più difficile' : 'Simile', x.attrezzi.length ? x.attrezzi.map(a => L.ATTREZZI[a]).join(', ') : 'senza attrezzi'].join(', ');
  return pagina(`Al posto di ${e.nome.toLowerCase()}`, l.length ? `<p class="tenue">Vale solo per oggi.</p>${l.map(x => btn('usa', `<b>${x.nome}</b><span>${come(x)}</span>`, 'scelta', x.id)).join('')}` : '<p>Con gli attrezzi attivi non ci sono alternative. Puoi saltarlo durante la sessione.</p>', btn('indietro', `Tieni ${e.nome.toLowerCase()}`));
};

// ---- sessione ----
const nomeFase = { riscaldamento: 'Riscaldamento', centrale: 'Parte centrale', defaticamento: 'Defaticamento', 'mobilità': 'Mobilità', corsa: 'Corsa' };
function barra() {
  const d = ses.d, chiavi = [], k = p => p.chiave || p.fase; d.passi.forEach(p => { if (!chiavi.includes(k(p))) chiavi.push(k(p)); });
  return `<div class="barra" aria-hidden="true">${chiavi.map(c => { const q = d.passi.map((p, i) => k(p) === c ? i : -1).filter(i => i >= 0); const f = q.filter(i => i < d.i).length / q.length; return `<i><u style="width:${Math.round(f * 100)}%"></u></i>`; }).join('')}</div>`;
}
const latoT = l => l === 1 ? 'Lato destro' : l === 2 ? 'Lato sinistro' : '';
const quanteSerie = p => p.fase === 'centrale' ? `Serie ${p.n} di ${p.tot}` : p.leggera ? 'Serie leggera' : latoT(p.lato);
V.sessione = () => {
  const p = ses.passo, d = ses.d;
  if (d.pausa) return V.pausa();
  if (p.t === 'fai') {
    const e = S.mappa[p.id], sec = p.misura === 'sec';
    const sotto = sec ? [p.fase === 'centrale' ? latoT(p.lato) : '', p.quanto >= 100 ? 'minuti' : 'secondi'].filter(Boolean).join(', ') : `ripetizioni${e.perLato ? ' per lato' : ''}${e.carico ? ', ' + L.testoCarico(e, p.carico) : ''}`;
    return `<div class="ses lavoro">${barra()}<div class="fase"><span>${nomeFase[p.fase]}</span><span>${quanteSerie(p)}</span></div><h1 tabindex="-1">${e.nome}</h1>
    <div class="disegno${e.pose[0] !== e.pose[1] ? ' doppio' : ''}">${fig(e.id, 0)}${e.pose[0] !== e.pose[1] ? fig(e.id, 1) : ''}</div>
    <div class="grande num${sec && ses.secondi() >= 100 ? ' lungo' : ''}" id="num">${sec ? tempo(ses.secondi()) : p.quanto}</div><p class="sotto">${maiusc(sotto)}</p>${!sec ? `<p class="orologio" id="orologio">${tempo(ses.trascorsi())} s</p>` : ''}
    <div class="comandi">${btn('fatta', p.conta || p.leggera ? (d.tipo === 'corsa' ? 'Finisci la corsa' : 'Serie fatta') : 'Avanti', 'gra')}<div class="due">${btn('pausa', 'Pausa')}${btn('salta', 'Salta')}</div><div class="due">${btn('come', 'Come si fa')}${btn('dolore', 'Ho dolore')}</div></div></div>`;
  }
  const n = ses.prossimo, e = S.mappa[n.id], u = d.ultimo && d.registri[d.ultimo.k], ue = u && S.mappa[u.id], breve = p.durata <= 10;
  const conta = (a, t, v, id) => `<div class="contatore"><span>${t}</span><div>${btn(a, '−', 'tondo', -1, `aria-label="${t}: meno"`)}<strong class="num" id="${id}">${v}</strong>${btn(a, '+', 'tondo', 1, `aria-label="${t}: più"`)}</div></div>`;
  const primaSerie = n.n === 1 && n.fase === 'centrale' || n.leggera;
  return `<div class="ses recupero">${barra()}<div class="fase"><span>${p.cambio ? 'Cambia lato' : breve ? 'Preparati' : 'Recupero'}</span><span>${n.fase !== p.fase ? nomeFase[n.fase] : ''}</span></div>
  <h1 class="nascosto" tabindex="-1">${p.cambio ? 'Cambia lato' : 'Recupero'}</h1><div class="grande num${ses.secondi() >= 100 ? ' lungo' : ''}" id="num">${tempo(ses.secondi())}</div><p class="sotto">${ses.secondi() >= 100 ? 'Minuti' : 'Secondi'}</p>
  ${u ? conta('correggi', ue.misura === 'sec' ? 'Secondi fatti' : 'Ripetizioni fatte', u.serie[d.ultimo.n].fatte, 'fatte') : ''}
  ${n.carico != null && n.chiave ? conta('peso', `Peso${e.carico === 'manubri' && e.id !== 'goblet' ? ' per manubrio' : ''} prossima serie`, L.kg(n.carico), 'peso') : ''}
  ${e.carico === 'bilanciere' ? `<p class="dischi" id="dischi">${L.testoDischi(n.carico, S.impostazioni)}</p>` : ''}
  <div class="poi">${primaSerie || !u ? fig(e.id, 0) : ''}<p>Poi: <b>${e.nome}</b>${quanteSerie(n) ? `<br>${quanteSerie(n)}` : ''}${n.leggera ? `, 8 ripetizioni con ${L.testoCarico(e, n.carico)}` : ''}</p></div>
  ${primaSerie && e.promemoria ? `<p class="promemoria">${e.promemoria}</p>` : ''}
  <div class="comandi">${btn('salta', breve ? 'Vai' : 'Salta recupero', 'gra')}<div class="tre">${btn('pausa', 'Pausa')}${btn('piu', '+15 s')}${btn('dolore', 'Ho dolore')}</div></div></div>`;
};
V.pausa = () => {
  const d = ses.d, p = ses.passo.t === 'fai' ? ses.passo : ses.prossimo, e = S.mappa[p.id];
  return `<div class="ses ferma">${barra()}<h1 tabindex="-1">In pausa</h1><p class="grosso">${d.ripresa ? `Sei stato via ${d.ripresa} minuti, quindi ho fermato il timer. ` : ''}${e.nome}${quanteSerie(p) ? ', ' + quanteSerie(p).toLowerCase() : ''}. I progressi sono salvati, anche se chiudi l’app.</p>
  <div class="comandi">${btn('riprendi', 'Riprendi', 'gra')}<div class="due">${p.chiave && d.tipo !== 'corsa' ? btn('cambia', 'Cambia esercizio') : ''}${btn('salta-esercizio', 'Salta esercizio')}</div><div class="due">${btn('termina', 'Termina qui')}${btn('dolore', 'Ho dolore')}</div></div></div>`;
};
V.dolore = () => `<div class="ses ferma"><h1 tabindex="-1">Fermati</h1><p class="grosso">${S.mappa[par.id].nome} interrotto. Non te lo riproporrò finché non lo riattivi tu.</p>
  <section class="soccorso"><h2>Dolore al petto, svenimento o forte affanno?</h2><p>Fermati subito e chiama i soccorsi.</p><a class="gra" href="tel:112">Chiama il 112</a></section>
  <p>Se il dolore resta o ritorna, parlane con un medico prima di riprendere.</p><div class="comandi">${btn('scheda-principale', 'Chiudi la sessione', 'sec', 'oggi')}</div></div>`;

const minuti = s => s < 60 ? 'meno di 1 minuto' : s < 120 ? '1 minuto' : `${Math.round(s / 60)} minuti`;
V.fine = () => {
  const r = ses.record('finita'), n = L.serieFatte(r), con = L.ROTAZIONE.includes(r.tipo) || r.tipo === 'corsa';
  const note = con ? L.valuta(r, giudizio, S).note : [];
  const f = (v, t, s) => btn('giudizio', `<b>${t}</b><span>${s}</span>`, 'scelta', v, `aria-pressed="${giudizio === v}"`);
  return pagina('Com’è andata?', `<p class="tenue">${esc(ses.d.nome)}: ${n && r.tipo !== 'corsa' ? `${r.esercizi.filter(x => x.serie.length).length} esercizi, ${n} serie, ` : ''}${minuti(r.secondi)}.</p>
  ${f('facile', 'Facile', 'Potevi fare di più')}${f('giusto', 'Giusto', 'Impegnativo, ma gestibile')}${f('difficile', 'Difficile', 'La prossima volta sarà più leggera')}
  ${note.length ? `<h2>La prossima volta</h2>${ses.d.neutro ? '<p class="tenue">Sessione adattata: i progressi restano fermi.</p>' : ''}<ul class="note">${note.map(x => `<li><b>${x.nome}</b><span>${x.testo}</span></li>`).join('')}</ul>` : ''}`, btn('salva-sessione', 'Salva', 'gra'));
};

// ---- storico ----
const GIUDIZI = { facile: 'facile', giusto: 'giusto', difficile: 'difficile' };
V.storico = () => {
  const o = oggi(); mese ||= o.slice(0, 7);
  const [a, m] = mese.split('-').map(Number), n = new Date(a, m, 0).getDate(), vuoti = (new Date(a, m - 1, 1).getDay() + 6) % 7;
  const nel = S.sessioni.filter(s => s.data.startsWith(mese)), all = nel.filter(s => L.ROTAZIONE.includes(s.tipo)).length, corse = nel.filter(s => s.tipo === 'corsa').length;
  let cal = '<i></i>'.repeat(vuoti);
  for (let g = 1; g <= n; g++) {
    const d = `${mese}-${L.due(g)}`, qui = nel.filter(s => s.data === d), forza = qui.some(s => L.ROTAZIONE.includes(s.tipo));
    cal += `<button type="button" data-a="giorno" data-v="${d}" class="${forza ? 'pieno' : qui.length ? 'bordo' : ''}${d === o ? ' oggi' : ''}" aria-pressed="${giorno === d}" aria-label="${g} ${L.MESI[m - 1]}${qui.length ? ', ' + qui.map(s => L.NOMI[s.tipo]).join(', ') : ''}">${g}</button>`;
  }
  const mostra = giorno && giorno.startsWith(mese) ? S.sessioni.filter(s => s.data === giorno) : S.sessioni.slice(-1);
  const det = s => { const d = L.daData(s.data); return `<section class="sessione"><h2>${maiusc(L.GIORNI[d.getDay()])} ${d.getDate()} ${L.MESI[d.getMonth()]}: ${L.NOMI[s.tipo]}</h2><p class="tenue">${[s.esercizi.some(x => x.serie.length) && s.tipo !== 'corsa' ? L.serieFatte(s) + ' serie' : '', minuti(s.secondi), s.stato === 'interrotta' ? 'interrotta' : GIUDIZI[s.giudizio]].filter(Boolean).join(', ')}</p>
    <ul class="note">${s.esercizi.filter(x => x.serie.length).map(x => { const e = S.mappa[x.id]; return `<li><b>${esc(e?.nome || x.id)}</b><span>${e?.id === 'corsa' ? minuti(x.serie[0].fatte) : x.serie.map(q => q.fatte).join(', ') + (e?.misura === 'sec' ? ' s' : '')}${e?.carico && x.serie.at(-1).carico != null ? ` · ${L.testoCarico(e, x.serie.at(-1).carico)}` : ''}</span></li>`; }).join('')}</ul>${btn('elimina-sessione', 'Elimina sessione', 'link', s.id)}</section>`; };
  const fatti = {}; S.sessioni.forEach(s => s.esercizi.forEach(x => { if (x.serie.length && S.mappa[x.id]) (fatti[x.id] ||= []).push([s, x]); }));
  const ids = Object.keys(fatti).sort((x, y) => S.mappa[x].nome.localeCompare(S.mappa[y].nome, 'it'));
  if (!fatti[grafico]) grafico = ids.slice().sort((x, y) => fatti[y].length - fatti[x].length)[0];
  let gra = '';
  if (grafico) {
    const e = S.mappa[grafico], dati = fatti[grafico].slice(-7).map(([s, x]) => { const tot = x.serie.reduce((t, q) => t + q.fatte, 0); return { d: L.daData(s.data), tot: e.id === 'corsa' ? Math.round(tot / 60) : tot, v: e.carico ? Math.max(...x.serie.map(q => q.carico || 0)) : e.id === 'corsa' ? Math.round(tot / 60) : tot }; });
    const max = Math.max(...dati.map(x => x.v), 1);
    gra = `<section class="carta"><label for="sel-grafico"><h2>Progressi</h2></label><select id="sel-grafico">${ids.map(i => `<option value="${i}"${i === grafico ? ' selected' : ''}>${S.mappa[i].nome}</option>`).join('')}</select>
    <p class="tenue">${e.carico ? 'Peso usato in kg, sotto le ripetizioni totali' : e.id === 'corsa' ? 'Minuti' : e.misura === 'sec' ? 'Secondi totali' : 'Ripetizioni totali'}</p>
    <div class="grafico">${dati.map((x, i) => `<div><b>${String(x.v).replace('.', ',')}</b><i style="height:${Math.max(3, Math.round(x.v / max * 90))}px"${i === dati.length - 1 ? ' class="ultimo"' : ''}></i>${e.carico ? `<span>${x.tot} rip</span>` : ''}<span>${x.d.getDate()}/${x.d.getMonth() + 1}</span></div>`).join('')}</div></section>`;
  }
  const w = L.settimana(S, giorno || o), dd = x => { const d = L.daData(x); return `${d.getDate()}/${d.getMonth() + 1}`; }, corrente = o >= w.da && o <= w.a, previsti = S.impostazioni.giorni.length;
  const equi = `<section class="carta equilibrio"><h2>${corrente ? 'Questa settimana' : `Settimana ${dd(w.da)} - ${dd(w.a)}`}</h2><p class="tenue">${w.allenamenti} ${w.allenamenti === 1 ? 'allenamento' : 'allenamenti'} su ${previsti}. Barra piena: settimana completa.</p>
    ${[...L.GRUPPI, 'mobilità'].map(g => `<div class="gruppo-b"><div><b>${maiusc(g)}</b><span>${w.fatto[g]} di ${w.meta[g]} ${g === 'mobilità' ? 'min' : 'serie'}</span></div><i><u style="width:${Math.min(100, Math.round(w.fatto[g] / w.meta[g] * 100))}%"></u></i></div>`).join('')}
    ${w.indietro ? `<p>Finora il gruppo meno allenato: <b>${w.indietro}</b>.</p>` : w.allenamenti ? '<p>I gruppi sono in equilibrio.</p>' : ''}</section>`;
  return `<div class="corpo pag"><div class="mese">${btn('mese', '‹', 'tondo', -1, 'aria-label="Mese precedente"')}<h1 tabindex="-1">${maiusc(L.MESI[m - 1])}${a !== +o.slice(0, 4) ? ' ' + a : ''}</h1>${btn('mese', '›', 'tondo', 1, `aria-label="Mese successivo" ${mese >= o.slice(0, 7) ? 'disabled' : ''}`)}</div>
  <p class="tenue centro">${all} ${all === 1 ? 'allenamento' : 'allenamenti'}${corse ? `, ${corse} ${corse === 1 ? 'corsa' : 'corse'}` : ''}</p>
  <div class="calendario"><span>L</span><span>M</span><span>M</span><span>G</span><span>V</span><span>S</span><span>D</span>${cal}</div><p class="tenue piccolo">Pieno: allenamento. Bordo: corsa o mobilità.</p>
  ${mostra.length ? mostra.map(det).join('') : `<p>${giorno ? 'Nessuna sessione in questo giorno.' : 'Qui troverai le tue sessioni, dalla prima in poi.'}</p>`}${S.sessioni.length ? equi : ''}${gra}</div>${schede('storico')}`;
};

// ---- altro ----
const SUONI = { silenzioso: 'Anche in silenzioso', musica: 'Insieme alla musica', spenti: 'Spenti' }, TEMI = { auto: 'Come l’iPhone', chiaro: 'Chiaro', scuro: 'Scuro' };
const BREVI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'], ORD = [1, 2, 3, 4, 5, 6, 0];
const quando = () => { const u = S.impostazioni.ultimoBackup; if (!u) return 'Mai fatto'; const g = L.giorniTra(L.dataLocale(new Date(u)), oggi()); return g <= 0 ? 'Oggi' : g === 1 ? 'Ieri' : `${g} giorni fa`; };
V.altro = () => { const i = S.impostazioni, d = Object.values(S.progressi).filter(p => p.dolore).length; return pagina('Altro', `
  ${riga('vai', 'Esercizi', `${S.esercizi.length} nel catalogo`, 'catalogo')}${riga('vai', 'Giorni e durata', ORD.filter(g => i.giorni.includes(g)).map(g => BREVI[g]).join(', ') + `, ${i.durata} min`, 'giorni')}
  ${riga('vai', 'Attrezzi e pesi', `${i.attrezzi.length} attivi`, 'attrezzi')}${riga('vai', 'Suoni', SUONI[i.suoni], 'suoni')}${riga('vai', 'Tema', TEMI[i.tema], 'tema')}
  ${riga('vai', 'Esercizi in pausa', d ? String(d) : 'Nessuno', 'dolori')}${riga('vai', 'Backup', quando(), 'backup')}${riga('vai', 'Come decide l’app', 'Regole', 'regole')}${riga('vai', 'Limiti su iPhone', 'Timer, suoni, Salute', 'limiti')}${riga('vai', 'Salute e sicurezza', '', 'salute')}
  <p class="tenue piccolo">${offline ? 'Pronta per l’uso senza internet.' : 'Non ancora pronta per l’uso senza internet: riaprila una volta con la connessione.'}</p>`, '', schede('altro')); };
const TORNA = btn('indietro', 'Indietro');
const scelte = (chiave, o) => Object.entries(o).map(([k, t]) => btn('imposta', `<b>${t}</b>`, 'scelta bassa', `${chiave}:${k}`, `aria-pressed="${String(S.impostazioni[chiave]) === k}"`)).join('');
const interr = (k, t, s) => btn('commuta', `<b>${t}</b><span>${s}</span>`, 'scelta', k, `role="switch" aria-checked="${S.impostazioni[k]}"`);
V.catalogo = () => { const G = ['spinta', 'tirata', 'gambe', 'core', 'mobilità', 'riscaldamento', 'corsa']; return pagina('Esercizi', `<div class="filtri" role="group" aria-label="Gruppo">${G.map(g => btn('gruppo', maiusc(g), 'chip', g, `aria-pressed="${g === gruppo}"`)).join('')}</div><div class="griglia">${S.esercizi.filter(e => e.gruppo === gruppo).map(e => btn('scheda', `${fig(e.id, e.pose.length - 1)}<b>${e.nome}</b>`, 'tessera', e.id)).join('')}</div>`, TORNA); };
V.giorni = () => pagina('Giorni e durata', `<h2>Giorni di allenamento</h2><div class="sette">${ORD.map(g => btn('giorno-si', maiusc(BREVI[g]), 'chip', g, `aria-pressed="${S.impostazioni.giorni.includes(g)}" aria-label="${L.GIORNI[g]}"`)).join('')}</div><p class="tenue">Se salti o sposti un giorno, l’app ricalcola da sola.</p><h2>Durata</h2><div class="sette tre-c">${[30, 40, 50].map(d => btn('imposta', d + ' min', 'chip', 'durata:' + d, `aria-pressed="${S.impostazioni.durata === d}"`)).join('')}</div><h2>Giorni liberi</h2>${interr('corsa', 'Proponi la corsa', 'Facile e facoltativa')}<h2>Casa</h2>${interr('rumore', 'Posso fare rumore', 'Ammette i salti')}`, TORNA);
V.attrezzi = () => { const i = S.impostazioni, n = v => String(v).replace('.', ','); return pagina('Attrezzi e pesi', `<div class="sette tre-c">${Object.entries(L.ATTREZZI).map(([k, t]) => btn('attrezzo', maiusc(t), 'chip', k, `aria-pressed="${i.attrezzi.includes(k)}"`)).join('')}</div>
  <form id="f-pesi"><label for="pm">Pesi dei manubri, in kg, separati da uno spazio</label><input id="pm" value="${i.pesiManubri.map(n).join(' ')}" autocomplete="off" inputmode="text">
  <p class="gruppo-t">Bilanciere, in kg</p><div class="due campi"><div><label for="bmin">Asta vuota</label><input id="bmin" inputmode="decimal" value="${n(i.bilMin)}"></div><div><label for="bmax">Massimo</label><input id="bmax" inputmode="decimal" value="${n(i.bilMax)}"></div></div>
  <label for="dis">Dischi per ogni lato, in kg, separati da uno spazio</label><input id="dis" value="${i.dischi.map(n).join(' ')}" autocomplete="off" inputmode="text">
  <p class="tenue">Scrivi i dischi che hai per un solo lato, ripetendo quelli uguali. L’app propone solo pesi che puoi montare.</p><p class="erro" id="erro" role="alert"></p><button class="gra" type="submit">Salva i pesi</button></form>`, TORNA); };
V.suoni = () => pagina('Suoni', `${scelte('suoni', SUONI)}${interr('voce', 'Voce', 'Annuncia esercizio e tempi')}<p>“Anche in silenzioso” chiede all’iPhone di suonare sempre, ma può fermare la musica. “Insieme alla musica” la lascia andare, ma tace con l’interruttore silenzioso. Con i suoni spenti tace anche la voce.</p>${btn('prova-suono', 'Prova suoni e voce')}`, TORNA);
V.tema = () => pagina('Tema', scelte('tema', TEMI), TORNA);
V.dolori = () => { const l = Object.values(S.progressi).filter(p => p.dolore && S.mappa[p.id]); return pagina('Esercizi in pausa', l.length ? `<p>Li hai fermati per dolore e non vengono proposti.</p>${l.map(p => btn('riattiva', `<b>${S.mappa[p.id].nome}</b><span>Riattiva</span>`, 'scelta', p.id)).join('')}` : '<p>Nessuno. Qui compaiono gli esercizi che interrompi con “Ho dolore”.</p>', TORNA); };
V.backup = () => pagina('Backup', `<p>I dati sono solo su questo iPhone. Se elimini l’app, si perdono: conserva una copia in File o iCloud Drive.</p><p class="forte-t">Ultimo backup: ${quando().toLowerCase()}</p>${btn('esporta', 'Esporta', 'gra')}${btn('importa', 'Importa')}<input type="file" id="file" accept=".json,application/json" class="nascosto" tabindex="-1" aria-label="File di backup"><p class="tenue">L’importazione sostituisce i dati attuali, dopo una conferma.</p>`, TORNA);
const coppie = l => `<dl>${l.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
V.regole = () => pagina('Come decide l’app', coppie([
  ['Rotazione', 'Gambe e core, parte alta A, gambe leggere e mobilità, parte alta B. Un gruppo intenso non torna intenso il giorno dopo.'],
  ['Facile', 'Una sola cosa in più per esercizio: prima una ripetizione. Al massimo dell’intervallo sale il peso e le ripetizioni tornano al minimo. Senza peso sale la variante, poi le serie.'],
  ['Giusto', 'Uguale una volta. Al secondo giusto di fila, come facile.'],
  ['Difficile', 'Due ripetizioni in meno, o 10 secondi. Due volte di fila: meno peso o variante più facile.'],
  ['Serie incomplete', 'Non si aumenta finché non completi tutte le serie. Se cambi peso durante la sessione, vale come unico cambiamento.'],
  ['Dopo una pausa', 'Da 5 a 9 giorni: una serie in meno. Da 10 a 20: anche 10% di peso in meno. Oltre 20: si riparte dai valori leggeri.'],
  ['Settimana leggera', 'Ogni quinta settimana, una serie in meno ovunque.'],
  ['Giorni adattati', 'Con 10 minuti, stanchezza o rientro i progressi non aumentano.'],
  ['Bilanciere', 'I pesi proposti sono solo quelli che puoi montare con i tuoi dischi.'],
  ['Dolore', 'L’esercizio si ferma e non torna finché non lo riattivi.']]), TORNA);
V.limiti = () => pagina('Limiti su iPhone', coppie([
  ['Schermo bloccato', 'Durante la sessione lo schermo resta acceso. Se lo blocchi, iOS ferma i suoni: al rientro il tempo è quello reale, e oltre 2 minuti la sessione va in pausa.'],
  ['Corsa', 'Il tempo resta corretto anche a schermo bloccato, ma il segnale finale non suona.'],
  ['Risparmio energetico', 'Può impedire di tenere acceso lo schermo. In quel caso imposta Blocco automatico su Mai mentre ti alleni.'],
  ['Voce', 'Usa la voce italiana dell’iPhone. A schermo bloccato tace, come i suoni.'], ['Vibrazione', 'Safari non la permette: usiamo suoni e cambi di colore.'], ['Apple Salute', 'Una web app non può leggerla né scriverla.'], ['Promemoria', 'Richiedono un server: in questa versione non ci sono.']]), TORNA);
V.salute = () => pagina('Salute e sicurezza', `<p>Se hai una patologia o un infortunio, senti un medico prima di iniziare. L’app non fa diagnosi.</p><p>Dolore durante un esercizio: tocca “Ho dolore” e fermati.</p><p><b>Dolore al petto, svenimento o forte affanno: fermati e chiama i soccorsi.</b></p><a class="gra" href="tel:112">Chiama il 112</a>`, TORNA);

// ---- disegno ----
let ultimaVista = '';
function disegna(fuoco = false) {
  let v = vista;
  if (!S.impostazioni.benvenuto) v = 'benvenuto';
  const c = v === 'sessione' ? (ses.d.pausa ? 'pausa' : ses.passo.t) : v;
  $.className = 'v-' + v; $.innerHTML = V[v]();
  document.querySelector('meta[name=theme-color]').content = getComputedStyle($.querySelector('.ses, .testata') || document.body).backgroundColor;
  if (fuoco || c !== ultimaVista) $.querySelector('h1')?.focus({ preventScroll: true });
  ultimaVista = c;
}
function monta(d) {
  ses = new Sessione(d, { S, salva: () => salva([['valori', 'incorso', structuredClone(ses.d)]]), disegna: () => {
    if (ses?.d.finita) { giudizio = 'giusto'; vista = 'fine'; pila = []; return disegna(true); }
    if (vista === 'sessione') disegna();
  } });
  ses.numero = s => {
    if (vista !== 'sessione') return;
    if (s == null) { const o = document.getElementById('orologio'); if (o) o.textContent = tempo(ses.trascorsi()) + (ses.trascorsi() < 100 ? ' s' : ''); return; }
    const n = document.getElementById('num'); if (n) { n.textContent = tempo(s); n.classList.toggle('lungo', s >= 100); }
    const t = $.querySelector('.recupero .sotto'); if (t) t.textContent = s >= 100 ? 'Minuti' : 'Secondi';
    const l = $.querySelector('.lavoro .sotto'); if (l && s === 99) l.textContent = l.textContent.replace(/minuti/i, m => m[0] === 'M' ? 'Secondi' : 'secondi');
  };
}
function chiudiSessione() { ses?.stacca(); ses = null; }
async function chiudiESalva(stato, giud) {
  const r = ses.record(stato, giud), v = L.valuta(r, giud, S);
  const ops = [['sessioni', r.id, r], ['valori', 'incorso', undefined]];
  Object.values(v.progressi).forEach(p => ops.push(['progressi', p.id, p]));
  const varianti = { ...S.varianti, ...v.varianti }; ops.push(['valori', 'varianti', varianti]);
  if (!await salva(ops)) return false;
  Object.assign(S.progressi, v.progressi); S.varianti = varianti; S.sessioni.push(r); S.sessioni.sort((a, b) => a.inizio - b.inizio);
  if (r.data === oggi()) { adatta = { data: oggi(), sostituzioni: {} }; salvaAdatta(); }
  chiudiSessione(); return true;
}
const impostaV = o => { Object.assign(S.impostazioni, o); return salva([['valori', 'impostazioni', { ...S.impostazioni }]]); };

// ---- azioni ----
const F = {
  capito: async () => { await impostaV({ benvenuto: true }); navigator.storage?.persist?.().catch(() => {}); vai('oggi', {}, { radice: true }); },
  'scheda-principale': v => { giorno = null; vai(v, {}, { radice: true }); },
  vai: v => vai(v), indietro: () => indietro(),
  adatta: k => { adattaOggi(); adatta[k] = !adatta[k]; salvaAdatta(); disegna(); $.querySelector(`[data-a=adatta][data-v=${k}]`)?.focus({ preventScroll: true }); },
  comunque: () => { adattaOggi(); adatta.comunque = true; salvaAdatta(); disegna(true); },
  inizia: () => {
    const a = L.proposta(S, oggi(), adattaOggi());
    monta(Sessione.nuova(a, oggi(), adatta)); vista = 'sessione'; pila = [];
    const d = ses.d; d.resta = ses.durata(); ses.avvia();
  },
  riprendi: () => { vista = 'sessione'; pila = []; ses.avvia(); },
  fatta: () => { A.sblocca(); ses.avanti(); }, salta: () => { A.sblocca(); ses.salta(); }, pausa: () => { ses.ferma(); disegna(true); }, piu: () => ses.piuTempo(15),
  correggi: n => { const v = ses.correggi(Number(n)); if (v != null) document.getElementById('fatte').textContent = v; },
  peso: n => { const v = ses.cambiaPeso(Number(n)); if (v != null) { document.getElementById('peso').textContent = L.kg(v); const k = document.getElementById('dischi'); if (k) k.innerHTML = L.testoDischi(v, S.impostazioni); } },
  come: () => { const p = ses.passo; ses.ferma(); vai('scheda', { id: p.id, chiave: p.chiave, origine: p.id, sessione: true }); },
  cambia: () => { const p = ses.passo.t === 'fai' ? ses.passo : ses.prossimo; vai('sostituisci', { id: p.id, chiave: p.chiave, sessione: true }); },
  'salta-esercizio': () => { ses.saltaEsercizio(); if (!ses.d.finita) disegna(true); },
  termina: async () => {
    if (L.serieFatte(ses.record('finita'))) return ses.concludi();
    if (ses.d.tipo === 'mobilita' && ses.d.attivo > 60000) return ses.concludi();
    if (await chiedi('Chiudere la sessione?', 'Non hai ancora registrato nessuna serie, quindi non verrà salvata.', 'Chiudi')) { await salva([['valori', 'incorso', undefined]]); chiudiSessione(); vai('oggi', {}, { radice: true }); }
  },
  dolore: async () => {
    ses.ferma(); const id = ses.esercizioAttuale.id, p = { ...st(S.mappa[id]), ...(S.progressi[id] || {}), dolore: true };
    vista = 'dolore'; par = { id }; pila = []; S.progressi[id] = p; disegna(true);
    if (await salva([['progressi', id, p]])) await chiudiESalva('interrotta', null);
  },
  giudizio: v => { giudizio = v; const s = $.querySelector('.corpo').scrollTop; disegna(); $.querySelector('.corpo').scrollTop = s; $.querySelector(`[data-a=giudizio][data-v=${v}]`).focus({ preventScroll: true }); },
  'salva-sessione': async () => { if (await chiudiESalva('finita', giudizio)) { mese = null; giorno = null; vai('storico', {}, { radice: true }); } },
  'apri-voce': (v, el) => vai('scheda', { id: v, chiave: el.dataset.c, origine: v }),
  scheda: (v, el) => vai('scheda', { id: v, chiave: el.dataset.c || undefined, origine: el.dataset.c ? par.origine : undefined, sessione: !!el.dataset.s }),
  sostituisci: () => vai('sostituisci', { id: par.id, chiave: par.chiave, sessione: par.sessione }),
  usa: v => {
    if (par.sessione && ses) { if (ses.cambiaEsercizio(par.chiave, v)) { vista = 'sessione'; pila = []; disegna(true); } else { messaggio('Le serie di questo esercizio sono già finite.'); vista = 'sessione'; pila = []; disegna(true); } return; }
    adattaOggi(); adatta.sostituzioni = { ...adatta.sostituzioni, [par.chiave]: v }; salvaAdatta(); vai('oggi', {}, { radice: true });
  },
  mese: n => { const [a, m] = mese.split('-').map(Number), d = new Date(a, m - 1 + Number(n), 1, 12); mese = L.dataLocale(d).slice(0, 7); giorno = null; disegna(true); },
  giorno: v => { giorno = v; const s = $.querySelector('.corpo').scrollTop; disegna(); $.querySelector('.corpo').scrollTop = s; $.querySelector(`[data-a=giorno][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  'elimina-sessione': async id => { if (await chiedi('Eliminare la sessione?', 'Sparisce dallo storico. I pesi e le ripetizioni raggiunti restano.', 'Elimina') && await salva([['sessioni', id, undefined]])) { S.sessioni = S.sessioni.filter(s => s.id !== id); disegna(); } },
  gruppo: v => { gruppo = v; disegna(); $.querySelector(`[data-a=gruppo][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  'giorno-si': v => { const g = Number(v), l = S.impostazioni.giorni; if (l.includes(g) && l.length === 1) return messaggio('Serve almeno un giorno.'); impostaV({ giorni: l.includes(g) ? l.filter(x => x !== g) : [...l, g] }); rifai(); },
  attrezzo: v => { const l = S.impostazioni.attrezzi; impostaV({ attrezzi: l.includes(v) ? l.filter(x => x !== v) : [...l, v] }); rifai(); },
  imposta: v => { const [k, x] = v.split(':'); impostaV({ [k]: k === 'durata' ? Number(x) : x }); if (k === 'tema') tema(); if (k === 'suoni') { A.imposta(x); } rifai(); },
  commuta: k => { impostaV({ [k]: !S.impostazioni[k] }); if (k === 'voce') A.impostaVoce(S.impostazioni.voce); rifai(); },
  'prova-suono': () => { if (S.impostazioni.suoni === 'spenti') return messaggio('I suoni sono spenti.'); A.sblocca(); setTimeout(() => { A.suona('conto'); setTimeout(() => A.suona('lavoro'), 500); setTimeout(() => A.suona('recupero'), 1300); setTimeout(() => A.parla('Squat con bilanciere, serie 1 di 4'), 1900); setTimeout(() => { if (!ses || ses.d.pausa) A.chiudi(); }, 2500); }, 150); },
  riattiva: async id => { if (!await chiedi(`Riattivare ${S.mappa[id].nome.toLowerCase()}?`, 'Fallo solo se non senti più dolore. Se è durato o è tornato, parlane prima con un medico.', 'Riattiva')) return; const p = { ...S.progressi[id], dolore: false }; if (await salva([['progressi', id, p]])) { S.progressi[id] = p; disegna(true); } },
  esporta: async () => {
    const ora = Date.now(), nome = `allenamento-backup-${oggi()}.json`, testo = JSON.stringify(L.creaBackup({ ...S, impostazioni: { ...S.impostazioni, ultimoBackup: ora } }), null, 1);
    const f = new File([testo], nome, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; scarica(f, nome); } } else scarica(f, nome);
    await impostaV({ ultimoBackup: ora }); if (vista === 'backup') disegna();
  },
  importa: () => document.getElementById('file').click()
};
function rifai() { const a = document.activeElement?.dataset, s = $.querySelector('.corpo').scrollTop; const q = a?.a && `[data-a="${a.a}"][data-v="${a.v}"]`; disegna(); $.querySelector('.corpo').scrollTop = s; if (q) $.querySelector(q)?.focus({ preventScroll: true }); }
function scarica(f, nome) { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
async function importa(file) {
  let n; try { n = L.leggiBackup(await file.text(), S); } catch (e) { return messaggio(e.message); }
  if (!await chiedi('Sostituire i dati?', `Il backup contiene ${n.sessioni.length} sessioni. Prenderà il posto delle ${S.sessioni.length} che hai adesso.`, 'Sostituisci')) return;
  const ops = [['progressi', null], ['sessioni', null], ['valori', 'impostazioni', n.impostazioni], ['valori', 'varianti', n.varianti], ['valori', 'incorso', undefined], ['valori', 'adatta', undefined]];
  Object.values(n.progressi).forEach(p => ops.push(['progressi', p.id, p])); n.sessioni.forEach(s => ops.push(['sessioni', s.id, s]));
  if (!await salva(ops)) return;
  chiudiSessione(); Object.assign(S, n); adatta = { data: '' }; mese = giorno = grafico = null; tema(); A.imposta(S.impostazioni.suoni); A.impostaVoce(S.impostazioni.voce); vai('storico', {}, { radice: true }); messaggio('Backup importato.');
}

let occupato = false;
$.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled || occupato) return;
  const r = F[b.dataset.a]?.(b.dataset.v, b); if (r?.then) { occupato = true; try { await r; } finally { occupato = false; } }
});
$.addEventListener('change', ev => {
  if (ev.target.id === 'file' && ev.target.files[0]) { importa(ev.target.files[0]); ev.target.value = ''; }
  if (ev.target.id === 'sel-grafico') { grafico = ev.target.value; const s = $.querySelector('.corpo').scrollTop; disegna(); $.querySelector('.corpo').scrollTop = s; document.getElementById('sel-grafico').focus({ preventScroll: true }); }
});
$.addEventListener('submit', async ev => {
  if (ev.target.id !== 'f-pesi') return; ev.preventDefault();
  const n = t => Number(t.trim().replace(',', '.')), v = id => n(document.getElementById(id).value), err = t => { document.getElementById('erro').textContent = t; };
  const m = document.getElementById('pm').value.trim().split(/[\s;]+/).map(t => n(t.replace(/,$/, ''))), [a, z] = [v('bmin'), v('bmax')], td = document.getElementById('dis').value.trim(), dis = td ? td.split(/[\s;]+/).map(t => n(t.replace(/,$/, ''))) : [];
  if (!m.length || m.some(x => !(x > 0 && x <= 200))) return err('Controlla i pesi dei manubri: servono numeri tra 1 e 200.');
  if (!(a > 0 && z >= a && z <= 500)) return err('Controlla il bilanciere: il massimo non può essere sotto l’asta vuota.');
  if (dis.length > 16 || dis.some(x => !(x >= 0.25 && x <= 50))) return err('Controlla i dischi: al massimo 16 per lato, da 0,25 a 50 kg.');
  if (await impostaV({ pesiManubri: [...new Set(m)].sort((x, y) => x - y), bilMin: a, bilMax: z, dischi: dis.sort((x, y) => y - x) })) { rifai(); messaggio('Pesi salvati.'); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return ses?.nascosta();
  ses?.tornata(); if (vista === 'oggi' && !document.getElementById('dialogo').open) disegna();
});

window.addEventListener('pagehide', () => ses?.nascosta());

async function avvia() {
  const [es, po] = await Promise.all(['dati/esercizi.json', 'dati/pose.json'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })));
  POSE = po; S.esercizi = es; S.mappa = Object.fromEntries(es.map(e => [e.id, e]));
  await DB.apri(); const d = await DB.leggi();
  Object.assign(S.impostazioni, d.valori.impostazioni); S.varianti = d.valori.varianti || {}; S.progressi = d.progressi; S.sessioni = d.sessioni; if (d.valori.adatta) adatta = d.valori.adatta;
  tema(); A.imposta(S.impostazioni.suoni); A.impostaVoce(S.impostazioni.voce);
  const c = d.valori.incorso;
  if (c && c.passi.every(p => !p.id || S.mappa[p.id])) {
    if (!c.pausa && !c.finita) { // chiusa mentre girava: si ferma a quando è stata salvata l'ultima volta
      const v = c.visto || c.daQuando; c.resta = c.fine == null ? null : Math.max(0, c.fine - v); c.attivo += v - c.daQuando; c.passato = (c.passato || 0) + v - c.daQuando; c.pausa = true; c.fine = null;
    }
    monta(c); if (c.finita) vista = 'fine';
  }
  disegna();
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; offline = true; if (vista === 'altro') disegna(); } catch (e) { console.warn('Offline non disponibile', e); }
  }
}
avvia().catch(e => { console.error(e); $.innerHTML = '<div class="corpo pag"><h1>Non riesco ad aprire l’app</h1><p>Chiudila e riaprila. Se usi la navigazione privata, aprila in una finestra normale: serve lo spazio per salvare i dati.</p></div>'; });
