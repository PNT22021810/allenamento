// Cambia VERSIONE a ogni modifica dei file: è così che il telefono scarica l'aggiornamento.
const VERSIONE = '2';
const NOME = 'allenamento-' + VERSIONE;
const FILE = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'js/app.js', 'js/logica.js', 'js/archivio.js', 'js/suoni.js', 'js/sessione.js', 'js/figure.js', 'dati/esercizi.json', 'dati/pose.json',
  'font/barlow-400.woff2', 'font/barlow-500.woff2', 'font/barlow-600.woff2', 'font/barlow-700.woff2', 'font/condensed-700.woff2', 'icone/icona-180.png', 'icone/icona-192.png', 'icone/icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOME).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('allenamento-') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NOME).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
