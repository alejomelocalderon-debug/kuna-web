import fs from 'fs';
import * as topo from 'topojson-client';
import { geoNaturalEarth1, geoContains, geoBounds } from 'd3-geo';
const t = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const paises = topo.feature(t, t.objects.countries).features.filter(f => f.properties.name !== 'Antarctica');
paises.forEach(f => f.bb = geoBounds(f));
const W = 1000, H = 520;
const region = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[-128, -46], [160, -46], [160, 70], [-128, 70], [-128, -46]].reverse()] } };
const proy = geoNaturalEarth1().rotate([-16, 0]).fitExtent([[8, 8], [W - 8, H - 8]], region);
const ACT = { 'Colombia': 'Colombia', 'Chile': 'Chile', 'Argentina': 'Argentina', 'Brazil': 'Brasil', 'Panama': 'Panamá', 'Mexico': 'México', 'Puerto Rico': 'Puerto Rico', 'Costa Rica': 'Costa Rica', 'United States of America': 'Estados Unidos', 'Spain': 'España', 'France': 'Francia', 'Italy': 'Italia', 'Australia': 'Australia' };
const dentro = (ll, lista) => lista.find(f => { const [[a, b], [c, d]] = f.bb; const lon = ll[0]; return ll[1] >= b - .5 && ll[1] <= d + .5 && (a <= c ? lon >= a - .5 && lon <= c + .5 : true) && geoContains(f, ll); });
function puntos(x0, y0, x1, y1, step, lista) {
  let g = '', o = '', co = '';
  for (let y = y0 + step / 2; y < y1; y += step) for (let x = x0 + step / 2; x < x1; x += step) {
    const ll = proy.invert([x, y]); if (!ll || ll[1] < -60 || ll[1] > 75) continue;
    const p = dentro(ll, lista); if (!p) continue; if (p.properties.name === 'United States of America' && x > W * .7) continue;
    const s = `M${x.toFixed(2)} ${y.toFixed(2)}h0`;
    if (p.properties.name === 'Colombia') co += s; else if (ACT[p.properties.name]) o += s; else g += s;
  }
  return { g, o, co };
}
const mundo = puntos(0, 0, W, H, 6.2, paises);
// Caja de Colombia con la misma proporción
const col = paises.find(f => f.properties.name === 'Colombia');
const pts = [[-79.2, -4.3], [-66.8, -4.3], [-66.8, 12.6], [-79.2, 12.6]].map(p => proy(p));
let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let h = (y1 - y0) * 1.18, w = h * W / H;
const caja = [cx - w / 2, cy - h / 2, w, h];
const cerca = paises.filter(f => { const [[a, b], [c, d]] = f.bb; return c > -95 && a < -50 && d > -15 && b < 25; });
const zoom = puntos(caja[0], caja[1], caja[0] + w, caja[1] + h, w / 170, cerca);
const P = ([n, la, lo, d]) => { const [x, y] = proy([lo, la]); return { n, x: +x.toFixed(2), y: +y.toFixed(2), d: d || '' }; };
const marcas = [['Colombia', 5.02, -74.0, 'Zipaquirá · sede'], ['Chile', -33.45, -70.67], ['Argentina', -34.6, -58.38], ['Brasil', -23.55, -46.63], ['Panamá', 8.98, -79.52], ['México', 19.43, -99.13], ['Puerto Rico', 18.47, -66.1], ['Costa Rica', 9.93, -84.08], ['Estados Unidos', 40.71, -74.0], ['España', 40.42, -3.7], ['Francia', 48.86, 2.35], ['Italia', 41.9, 12.5], ['Australia', -33.87, 151.21]].map(P);
const ciudades = [['Zipaquirá', 5.025, -74.0, 'Sede'], ['Bogotá', 4.711, -74.072], ['Medellín', 6.244, -75.581], ['Cali', 3.452, -76.532], ['Barranquilla', 10.964, -74.796], ['Cartagena', 10.391, -75.479], ['Pasto', 1.214, -77.281], ['Cúcuta', 7.894, -72.507], ['Villavicencio', 4.142, -73.626]].map(P);
fs.writeFileSync('mapa.json', JSON.stringify({ W, H, gris: mundo.g, oro: mundo.o + mundo.co, marcas, caja, zgris: zoom.g + zoom.o, zcol: zoom.co, ciudades, paso: w / 170 }));
console.error('ok', mundo.g.length, mundo.o.length, zoom.co.length, caja);
