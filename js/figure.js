// Disegna un esercizio a partire dalle pose in dati/pose.json (area 200 x 200, pavimento a y=186).
const pl = (pts, cl) => `<polyline class="${cl}" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
const rect = (x, y, w, h, r = 3) => `<rect class="ogg" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;

function attrezzo(tipo, [x, y]) {
  if (tipo === 'bilanciere') return `<circle class="ogg" cx="${x}" cy="${y}" r="17"/><circle class="perno" cx="${x}" cy="${y}" r="4"/>`;
  const g = rect(x - 15, y - 3, 30, 6, 0) + rect(x - 21, y - 10, 12, 20) + rect(x + 9, y - 10, 12, 20);
  return `<g transform="rotate(${tipo === 'manubrio_v' ? 90 : 0} ${x} ${y})">${g}</g>`;
}

export function figura(posa, o = {}, etichetta = '') {
  const p = posa;
  let dietro = '', davanti = '';
  if (o.panca) {
    const [a, b, y] = o.panca;
    dietro += rect(a, y, b - a, 12, 5) + rect(a + 10, y + 12, 8, 186 - y - 12, 0) + rect(b - 18, y + 12, 8, 186 - y - 12, 0);
  }
  if (o.muro) dietro += rect(o.muro - 8, 8, 8, 178, 0);
  if (o.sbarra) dietro += `<circle class="ogg" cx="${o.sbarra[0]}" cy="${o.sbarra[1]}" r="8"/>`;
  if (o.elastico) dietro += pl([o.elastico, p.m], 'ela');
  if (o.elasticoPiede) dietro += pl([[o.sbarra[0] + 12, 14], [p.f[0] + 8, p.f[1]], p.a], 'ela');
  if (o.elasticoMani && p.m2) davanti += pl([[p.m[0], p.m[1] - 6], [p.m2[0], p.m2[1] - 6]], 'ela');
  if (o.mano) davanti += attrezzo(o.mano, p.m);
  if (o.spalle) davanti += attrezzo(o.spalle, [p.s[0] - 8, p.s[1] - 2]);
  if (o.anca) davanti += attrezzo(o.anca, [p.p[0] + 4, p.p[1] - 18]);
  let s = `<line class="terra" x1="4" y1="188" x2="196" y2="188"/>` + dietro;
  if (p.k2) s += pl([p.p, p.k2, p.a2, p.f2], 'gamba lontano');
  if (p.e2) s += pl([p.s, p.e2, p.m2], 'braccio lontano');
  s += pl([p.s, p.p], 'busto') + pl([p.p, p.k, p.a, p.f], 'gamba') + `<circle class="testa" cx="${p.h[0]}" cy="${p.h[1]}" r="13"/>` + davanti + pl([p.s, p.e, p.m], 'braccio');
  return `<svg class="fig" viewBox="0 -12 200 204" ${etichetta ? `role="img" aria-label="${etichetta}"` : 'aria-hidden="true"'}>${s}</svg>`;
}
