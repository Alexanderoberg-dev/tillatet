// Bygger kartfilerna i src/data/karta/ från öppna GeoJSON-data.
// Körs bara när kartan ska göras om: npm run karta
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const KALLA =
  'https://raw.githubusercontent.com/okfse/sweden-geojson/master/swedish_municipalities.geojson';
const BREDD = 1000; // hela Sverige ritas i ett koordinatsystem som är 1000 enheter brett
const UT = 'src/data/karta';

const LAN = {
  '01': 'Stockholms län', '03': 'Uppsala län', '04': 'Södermanlands län',
  '05': 'Östergötlands län', '06': 'Jönköpings län', '07': 'Kronobergs län',
  '08': 'Kalmar län', '09': 'Gotlands län', '10': 'Blekinge län',
  '12': 'Skåne län', '13': 'Hallands län', '14': 'Västra Götalands län',
  '17': 'Värmlands län', '18': 'Örebro län', '19': 'Västmanlands län',
  '20': 'Dalarnas län', '21': 'Gävleborgs län', '22': 'Västernorrlands län',
  '23': 'Jämtlands län', '24': 'Västerbottens län', '25': 'Norrbottens län',
};

const slug = (namn) =>
  namn.toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lanSlug = (namn) => slug(namn.replace(/ län$/, '').replace(/s$/, ''));

const mapp = mkdtempSync(join(tmpdir(), 'karta-'));
const ra = join(mapp, 'ra.geojson');
writeFileSync(ra, Buffer.from(await (await fetch(KALLA)).arrayBuffer()));

// SWEREF 99 TM (EPSG:3006) ger Sverige rätt form. Detaljer under 200 meter slätas ut.
const mapshaper = (...arg) =>
  execFileSync('npx', ['--yes', 'mapshaper', ra, '-proj', 'EPSG:3006',
    '-simplify', 'interval=200', 'keep-shapes', ...arg], {
    stdio: 'inherit', shell: process.platform === 'win32',
  });
const lasIn = (fil) => JSON.parse(readFileSync(join(mapp, fil), 'utf8')).features;
mapshaper('-o', join(mapp, 'kommuner.json'), 'format=geojson');
mapshaper('-points', 'inner', '-o', join(mapp, 'punkter.json'), 'format=geojson');
mapshaper('-dissolve', 'lan_code', '-o', join(mapp, 'lan.json'), 'format=geojson');

const kommuner = lasIn('kommuner.json');
const punkter = new Map(lasIn('punkter.json').map((f) => [f.properties.id, f.geometry.coordinates]));
const ringar = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flat();

const alla = kommuner.flatMap((f) => ringar(f.geometry).flat());
const minX = alla.reduce((m, p) => Math.min(m, p[0]), Infinity);
const maxX = alla.reduce((m, p) => Math.max(m, p[0]), -Infinity);
const maxY = alla.reduce((m, p) => Math.max(m, p[1]), -Infinity);
const minY = alla.reduce((m, p) => Math.min(m, p[1]), Infinity);
const skala = BREDD / (maxX - minX);
const punkt = ([x, y]) => [+((x - minX) * skala).toFixed(1), +((maxY - y) * skala).toFixed(1)];

const bana = (g) =>
  ringar(g).map((r) => 'M' + r.slice(0, -1).map((p) => punkt(p).join(' ')).join('L') + 'Z').join('');
const ruta = (g) => {
  const p = ringar(g).flat().map(punkt);
  const x = Math.min(...p.map((q) => q[0])), y = Math.min(...p.map((q) => q[1]));
  return [x, y, Math.max(...p.map((q) => q[0])) - x, Math.max(...p.map((q) => q[1])) - y]
    .map((v) => +v.toFixed(1));
};

const lan = lasIn('lan.json').map((f) => {
  const kod = f.properties.lan_code;
  const namn = LAN[kod];
  return { kod, namn, slug: lanSlug(namn), ruta: ruta(f.geometry), bana: bana(f.geometry) };
}).sort((a, b) => a.namn.localeCompare(b.namn, 'sv'));

const lista = kommuner.map((f) => ({
  kod: f.properties.id,
  namn: f.properties.kom_namn,
  slug: slug(f.properties.kom_namn),
  lan: lanSlug(LAN[f.properties.lan_code]),
  punkt: punkt(punkter.get(f.properties.id)),
  ruta: ruta(f.geometry),
  bana: bana(f.geometry),
})).sort((a, b) => a.namn.localeCompare(b.namn, 'sv'));

mkdirSync(UT, { recursive: true });
writeFileSync(join(UT, 'lan.json'), JSON.stringify({
  storlek: [BREDD, Math.ceil((maxY - minY) * skala)], lan,
}));
writeFileSync(join(UT, 'kommuner.json'), JSON.stringify(lista));
console.log(`${lan.length} län och ${lista.length} kommuner sparade i ${UT}`);
