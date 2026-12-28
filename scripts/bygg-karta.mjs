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

// Städer som skrivs ut på Sverigekartan: [namn, länskod, longitud, latitud].
// De viktigaste ligger först. Får två namn inte plats bredvid varandra vinner det som ligger högst upp.
const STADER = [
  ['Stockholm', '01', 18.0686, 59.3293], ['Göteborg', '14', 11.9746, 57.7089],
  ['Malmö', '12', 13.0038, 55.6050], ['Uppsala', '03', 17.6389, 59.8586],
  ['Linköping', '05', 15.6214, 58.4108], ['Norrköping', '05', 16.1924, 58.5877],
  ['Örebro', '18', 15.2134, 59.2753], ['Västerås', '19', 16.5448, 59.6099],
  ['Umeå', '24', 20.2630, 63.8258], ['Jönköping', '06', 14.1618, 57.7826],
  ['Helsingborg', '12', 12.6945, 56.0465], ['Borås', '14', 12.9401, 57.7210],
  ['Eskilstuna', '04', 16.5077, 59.3666], ['Luleå', '25', 22.1547, 65.5848],
  ['Sundsvall', '22', 17.3069, 62.3908], ['Östersund', '23', 14.6357, 63.1792],
  ['Gävle', '21', 17.1413, 60.6749], ['Karlstad', '17', 13.5115, 59.3793],
  ['Visby', '09', 18.2948, 57.6348], ['Kiruna', '25', 20.2251, 67.8558],
  ['Växjö', '07', 14.8059, 56.8777], ['Falun', '20', 15.6355, 60.6065],
  ['Kalmar', '08', 16.3568, 56.6634], ['Karlskrona', '10', 15.5869, 56.1612],
  ['Halmstad', '13', 12.8578, 56.6745],
];
// Visas först när man har zoomat in lite
const MINDRE_STADER = [
  ['Skellefteå', '24', 20.9528, 64.7507], ['Nyköping', '04', 17.0086, 58.7530],
  ['Örnsköldsvik', '22', 18.7156, 63.2909], ['Lund', '12', 13.1910, 55.7047],
  ['Södertälje', '01', 17.6253, 59.1955], ['Kristianstad', '12', 14.1567, 56.0294],
  ['Trollhättan', '14', 12.2886, 58.2837], ['Skövde', '14', 13.8453, 58.3903],
  ['Västervik', '08', 16.6373, 57.7584],
];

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

const stadsfil = join(mapp, 'stader-in.json');
writeFileSync(stadsfil, JSON.stringify({
  type: 'FeatureCollection',
  features: [...STADER, ...MINDRE_STADER].map(([namn, lan, ...coordinates]) => ({
    type: 'Feature', properties: { namn, lan }, geometry: { type: 'Point', coordinates },
  })),
}));
execFileSync('npx', ['--yes', 'mapshaper', stadsfil, '-proj', 'EPSG:3006',
  '-o', join(mapp, 'stader.json'), 'format=geojson'], { stdio: 'inherit', shell: process.platform === 'win32' });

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
writeFileSync(join(UT, 'stader.json'), JSON.stringify(lasIn('stader.json').map((f) => ({
  namn: f.properties.namn, lan: lanSlug(LAN[f.properties.lan]), punkt: punkt(f.geometry.coordinates),
  mindre: MINDRE_STADER.some(([namn]) => namn === f.properties.namn),
}))));
console.log(`${lan.length} län och ${lista.length} kommuner sparade i ${UT}`);
