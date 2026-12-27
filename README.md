# Allenamento

Web app per iPhone, in italiano: propone ogni giorno un allenamento e lo guida serie per serie, con voce e segnali sonori. Funziona offline, senza account. I dati restano sul telefono.

## Pubblicarla con GitHub Pages
1. Nel repository: Settings, Pages, Source "Deploy from a branch", ramo `main`, cartella `/ (root)`.
2. Dopo circa un minuto l'app è su `https://<utente>.github.io/<repository>/`.
3. Su iPhone apri l'indirizzo in Safari, tocca Condividi, poi "Aggiungi a Home". Usa sempre l'icona sulla Home: Safari tiene i dati separati.

## Aggiungere un esercizio
Aggiungi una riga in `dati/esercizi.json`:
- `gruppo`: spinta, tirata, gambe, core, mobilità
- `misura`: `rip` o `sec`; `min` e `max` sono l'intervallo, `inizio` il valore di partenza
- `carico`: `bilanciere`, `manubri` (coppia), `manubrio` (uno) oppure `null`
- `facile` e `difficile`: l'id di un altro esercizio o una breve frase
- `pose`: due nomi presenti in `dati/pose.json`, da cui nasce il disegno

Poi aumenta `VERSIONE` in `sw.js`: serve a ogni modifica, altrimenti il telefono continua a usare la copia vecchia. L'aggiornamento si vede dalla seconda apertura.

## File
- `js/logica.js`: regole di proposta e progressione
- `js/sessione.js`: sessione guidata e timer
- `js/app.js`: schermate
- `js/archivio.js`: salvataggio (IndexedDB)
- `prove/logica.mjs`: prove delle regole, `node prove/logica.mjs`

Provarla in locale: `python3 -m http.server`, poi http://localhost:8000

Font Barlow, licenza OFL (`font/LICENZA-OFL.txt`).
