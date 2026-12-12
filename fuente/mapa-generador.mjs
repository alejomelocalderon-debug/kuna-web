import fs from 'fs';
import * as topo from 'topojson-client';
import { geoNaturalEarth1, geoContains } from 'd3-geo';
const t = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const paises = topo.feature(t, t.objects.countries).features;
const W = 1000, H = 640;
const region = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[-126, -55], [30, -55], [30, 66], [-126, 66], [-126, -55]].reverse()] } };
const proy = geoNaturalEarth1().rotate([52, 0]).fitExtent([[10, 10], [W - 10, H - 10]], region);
const ACTIVOS = { 'Colombia': 'Colombia', 'Chile': 'Chile', 'Argentina': 'Argentina', 'Brazil': 'Brasil', 'Panama': 'Panamá', 'Mexico': 'México', 'Puerto Rico': 'Puerto Rico', 'Costa Rica': 'Costa Rica', 'United States of America': 'Estados Unidos', 'Spain': 'España', 'France': 'Francia', 'Italy': 'Italia' };
const activos = paises.filter(f => ACTIVOS[f.properties.name]);
console.error('activos', activos.length);
const STEP = 7.5; let gris = '', oro = '';
for (let y = STEP / 2; y < H; y += STEP) for (let x = STEP / 2; x < W; x += STEP) {
  const ll = proy.invert([x, y]); if (!ll || ll[0] < -130 || ll[0] > 40 || ll[1] < -57 || ll[1] > 72) continue;
  const p = paises.find(f => geoContains(f, ll));
  if (!p) continue;
  const seg = `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
  if (ACTIVOS[p.properties.name]) oro += seg; else gris += seg;
}
const PUNTOS = [['Colombia', 5.02, -74.0, 'Zipaquirá · sede'], ['Chile', -33.45, -70.67], ['Argentina', -34.6, -58.38], ['Brasil', -23.55, -46.63], ['Panamá', 8.98, -79.52], ['México', 19.43, -99.13], ['Puerto Rico', 18.47, -66.1], ['Costa Rica', 9.93, -84.08], ['Estados Unidos', 40.71, -74.0], ['España', 40.42, -3.7], ['Francia', 48.86, 2.35], ['Italia', 41.9, 12.5]];
const marcas = PUNTOS.map(([n, la, lo, d]) => { const [x, y] = proy([lo, la]); return { n, x: +x.toFixed(1), y: +y.toFixed(1), d: d || '' }; });
fs.writeFileSync('mapa.json', JSON.stringify({ W, H, gris, oro, marcas }));
console.error(gris.length, oro.length);
