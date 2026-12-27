import * as L from '../js/logica.js';import fs from 'fs';import assert from 'assert';
const es=JSON.parse(fs.readFileSync(new URL('../dati/esercizi.json',import.meta.url)));
const nuovo=()=>({esercizi:es,mappa:Object.fromEntries(es.map(e=>[e.id,e])),impostazioni:structuredClone(L.PREDEFINITE),progressi:{},varianti:{},sessioni:[]});
const fai=(S,data,g='giusto',ad={},f=1)=>{const a=L.proposta(S,data,ad);if(a.riposo&&!ad.x)return a;const s={id:data,data,inizio:+L.daData(data),tipo:a.tipo,secondi:3000,stato:'finita',neutro:a.neutro,rientro:a.rientro||0,esercizi:a.voci.map(v=>({id:v.id,chiave:v.chiave,previste:v.serie,rip:v.rip,carico:v.carico,serie:Array.from({length:Math.round(v.serie*f)},()=>({fatte:v.rip,carico:v.carico}))}))};const r=L.valuta(s,g,S);Object.assign(S.progressi,r.progressi);Object.assign(S.varianti,r.varianti);s.giudizio=g;S.sessioni.push(s);return{...a,note:r.note}};
let S=nuovo(),d='2027-01-04';
console.log('--- settimana');const tot={};
for(let i=0;i<7;i++){const x=L.piuGiorni(d,i),a=fai(S,x);console.log(L.GIORNI[L.daData(x).getDay()],a.titolo,a.minuti+'min',a.perche);a.voci.forEach(v=>{const g=S.mappa[v.id].gruppo;if(!a.riposo)tot[g]=(tot[g]||0)+v.serie})}
console.log(tot);
console.log('--- adattamenti');for(const ad of[{dieci:1},{stanco:1},{senza:1},{dieci:1,senza:1},{dieci:1,stanco:1,senza:1}])for(const dd of['2027-01-04','2027-01-05','2027-01-07','2027-01-09']){S=nuovo();for(let x='2027-01-04';x<dd;x=L.piuGiorni(x,1))fai(S,x);const a=L.proposta(S,dd,ad);console.log(JSON.stringify(ad),a.titolo,a.minuti,a.attrezzi.join(),a.voci.map(v=>v.id+' '+v.serie+'x'+v.rip).join('; '));if(ad.senza)assert(!a.attrezzi.length);if(ad.dieci)assert(a.minuti<=11,a.minuti)}
// un anno, giudizi vari: invarianti
for(const seq of[['facile'],['giusto'],['difficile'],['facile','giusto','difficile']]){S=nuovo();let k=0,prec=null;for(let i=0;i<365;i++){const x=L.piuGiorni('2027-01-04',i);const old=structuredClone(S.progressi),ov={...S.varianti};const a=fai(S,x,seq[k++%seq.length]);if(a.riposo){prec=null;continue}
 assert(a.minuti<=52,a.minuti+' '+a.tipo);assert(new Set(a.voci.map(v=>v.id)).size===a.voci.length,'doppioni');
 for(const v of a.voci){const e=S.mappa[v.id];const o=old[v.id],n=S.progressi[v.id];if(o){let c=0;if(o.serie!==n.serie)c++;if(o.carico!==n.carico)c++;else if(o.rip!==n.rip)c++;if(ov[v.chiave]!==S.varianti[v.chiave])c++;assert(c<=1,'più variabili '+v.id)}}
 if(prec&&!L.PROGRAMMA[a.tipo].leggero&&!L.PROGRAMMA[prec].leggero)assert(a.tipo.slice(0,4)!==prec.slice(0,4));prec=a.tipo}
 console.log(seq.join(),'dopo un anno:',Object.values(S.progressi).map(p=>`${p.id} ${p.serie}x${p.rip} ${p.carico??''}`).join(' | '),JSON.stringify(S.varianti))}
// rientri
for(const g of[5,8,12,30]){S=nuovo();fai(S,'2027-01-04');fai(S,'2027-01-05');const x=L.piuGiorni('2027-01-05',g);const a=L.proposta(S,x,{comunque:1});console.log('pausa',g,a.titolo,a.rientro,a.perche,a.voci.map(v=>`${v.serie}x${v.rip} ${v.carico??''}`).join('; '))}
S=nuovo();for(let w=0;w<35;w++)fai(S,L.piuGiorni('2027-01-04',w));assert(S.sessioni.filter(s=>s.neutro).every(s=>s.data>='2027-02-01'&&s.data<'2027-02-08'));console.log('settimana leggera ok',S.sessioni.filter(s=>s.neutro).length);
// dolore
S=nuovo();S.progressi.squat_bilanciere={id:'squat_bilanciere',serie:4,rip:8,carico:35,dolore:true};let a=L.proposta(S,'2027-01-04');console.log('dolore squat →',a.voci.map(v=>v.id).join());assert(a.voci.every(v=>!(S.mappa[v.id].muscoli[0]==='quadricipiti'&&v.chiave==='gambe-0')));
// interrotta poco dopo l'inizio, giorno dopo: non saltare
S=nuovo();fai(S,'2027-01-04','giusto',{},.3);console.log('parziale →',L.proposta(S,'2027-01-05').titolo);
for(const t of[30,40,50]){S=nuovo();S.impostazioni.durata=t;console.log(t,L.ROTAZIONE.map(q=>L.creaAllenamento(q,S,'2027-01-04').minuti).join())}
S=nuovo();S.impostazioni.attrezzi=[];console.log('zero attrezzi',L.ROTAZIONE.map(q=>L.creaAllenamento(q,S,'2027-01-04').voci.map(v=>v.id).join()).join(' / '));
// sostituzione
S=nuovo();a=L.proposta(S,'2027-01-04');let i=a.passi.findIndex(p=>p.conta&&p.n===2);for(const nid of['goblet','plank_laterale','affondi_indietro']){const v={...L.statoEsercizio(S.mappa[nid],S)};const r=L.sostituisci(a.passi,i,'gambe-0',v,S,60);assert.equal(r.filter(p=>p.conta&&p.chiave==='gambe-0').length,4);assert(!r.some((p,j)=>j>=i&&p.t==='pausa'&&r[j+1]?.t==='pausa'),'pause doppie')}
let r=L.saltaEsercizio(a.passi,i,'gambe-0');assert(!r.slice(i).some(p=>p.chiave==='gambe-0'));
for(const q of L.ROTAZIONE)for(const ad of[{},{dieci:1}]){const p=L.creaAllenamento(q,S,'2027-01-04',ad).passi;assert(!p.some((x,j)=>x.t==='pausa'&&p[j+1]?.t==='pausa'),'pause doppie '+q+JSON.stringify(ad));assert(p.at(-1).t==='fai')}
// backup
S=nuovo();for(let w=0;w<20;w++)fai(S,L.piuGiorni('2027-01-04',w));const b=L.leggiBackup(JSON.stringify(L.creaBackup(S)),S);assert.equal(b.sessioni.length,S.sessioni.length);assert.deepEqual(b.progressi.plank.rip,S.progressi.plank.rip);
for(const t of['x','{}','{"app":"allenamento","versione":1}','null'])assert.throws(()=>L.leggiBackup(t,S));// dischi
{const imp=structuredClone(L.PREDEFINITE);const l=L.pesi('bilanciere',imp);assert.equal(l.length,21);assert.equal(l[0],10);assert.equal(l.at(-1),60);
for(const p of l)assert.equal(imp.bilMin+2*L.dischiPerLato(p,imp).reduce((a,b)=>a+b,0),p);assert.deepEqual(L.dischiPerLato(35,imp),[10,2.5]);assert.deepEqual(L.dischiPerLato(10,imp),[]);
imp.dischi=[10,5];assert.deepEqual(L.pesi('bilanciere',imp),[10,20,30,40]);assert.equal(L.pesoPasso(30,1,'bilanciere',imp),40);assert.equal(L.dischiPerLato(35,imp),null);imp.dischi=[];assert.deepEqual(L.pesi('bilanciere',imp),[10])}
// equilibrio
S=nuovo();for(let w=0;w<7;w++)fai(S,L.piuGiorni('2027-01-04',w));let w=L.settimana(S,'2027-01-10');assert.deepEqual([w.fatto.spinta,w.fatto.tirata,w.fatto.gambe,w.fatto.core],[14,16,23,11]);assert.equal(w.allenamenti,4);assert.equal(w.indietro,null);console.log('meta',w.meta);
S.sessioni=S.sessioni.slice(0,1);w=L.settimana(S,'2027-01-05');assert(['spinta','tirata'].includes(w.indietro));assert.equal(L.settimana(S,'2027-01-12').allenamenti,0);
console.log('OK');
