// Kartan fungerar som vanliga länkar även utan JavaScript.
// Här läggs det till att bitarna lyfter, att kartan zoomar och att sidan byts utan omladdning.
const svg = document.querySelector('#karta');
const namnlager = document.querySelector('#namn');
const stader = [...document.querySelectorAll('#stader span')];
const lansram = document.querySelector('#lansram');
const lyftlager = document.querySelector('#lyft');
const etikett = document.querySelector('#etikett');
const panel = document.querySelector('#panel');
const yta = svg.parentElement; // hela kartrutan
const SVG = 'http://www.w3.org/2000/svg';
const lugn = matchMedia('(prefers-reduced-motion: reduce)');
const SIDOR = 6; // antal lager som bildar kanten på en lyft bit

function rita(lager, bana, varden = {}) {
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', bana);
  for (const [namn, varde] of Object.entries(varden)) p.style.setProperty(namn, varde);
  lager.append(p);
  return p;
}

const lanbitar = [...svg.querySelectorAll('#lan a')];
const banaFor = (lank) => lank.querySelector('path').getAttribute('d');
const land = lanbitar.map(banaFor).join('');

// Grunt vatten längs kusten, en mjuk skugga och ljus som faller in från norr
// Ett streck per län, så att webbläsaren kan hoppa över de län som inte syns när man zoomat in.
for (const bredd of [44, 26, 11, 0]) {
  const g = document.createElementNS(SVG, 'g');
  g.setAttribute('class', bredd ? 'grunt' : 'markskugga');
  g.style.setProperty('--bredd', bredd || 6);
  for (const lank of lanbitar) rita(g, banaFor(lank));
  svg.querySelector('#kust').append(g);
}
svg.querySelector('#dager').setAttribute('d', land);

// Varje län får en tjock kant i sin egen färg, så att landet ligger som en skiva på bordet
const kanter = new Map(lanbitar.map((lank) => {
  const g = document.createElementNS(SVG, 'g');
  g.setAttribute('class', lank.classList.contains('ifylld') ? 'ifylld' : '');
  for (const i of [1, 0.66, 0.33]) rita(g, banaFor(lank), { '--i': i });
  svg.querySelector('#sockel').append(g);
  return [lank, g];
}));

/* ---------- Lyfta bitar ---------- */

// Originalet ligger kvar och tar emot musen. En kopia ovanpå lyfter,
// så att biten inte glider undan under muspekaren.
function lyft(lank, klass) {
  const bana = lank.querySelector('path').getAttribute('d');
  const g = document.createElementNS(SVG, 'g');
  if (lank.dataset.status) g.dataset.status = lank.dataset.status;
  g.setAttribute('class', `bit ${klass} ${lank.classList.contains('ifylld') ? 'ifylld' : ''}`);
  for (let i = 0; i <= SIDOR; i++) {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', bana);
    p.style.setProperty('--i', i / SIDOR);
    p.setAttribute('class', i === SIDOR ? 'topp' : i === 0 ? 'skugga' : 'kant');
    g.append(p);
  }
  lyftlager.append(g);
  g.getBoundingClientRect(); // tvingar fram startläget så att rörelsen syns
  g.classList.add('uppe');
  return g;
}

function sank(g) {
  if (!g) return;
  g.classList.remove('uppe');
  setTimeout(() => g.remove(), lugn.matches ? 0 : 200);
}

// Kommunens namn på kartan följer med biten upp
const namnFor = (lank) => namnlager.querySelector(`[data-namn="${lank.dataset.namn}"]:not([hidden])`);

let hovrad = null; // { lank, g }
let vald = null;

function peka(lank) {
  if (hovrad?.lank === lank) return;
  sank(hovrad?.g);
  hovrad = null;
  namnlager.querySelector('.hovrad')?.classList.remove('hovrad');
  for (const s of stader) s.classList.toggle('hovrad', Boolean(lank?.dataset.slug) && s.dataset.lan === lank.dataset.slug);
  // Etiketten behövs bara när namnet inte redan syns på kartan
  const namn = lank && namnFor(lank);
  const svar = lank && svarstext(lank);
  etikett.hidden = !lank || Boolean(namn && !svar);
  if (!lank) return;
  etikett.textContent = svar ? `${lank.dataset.namn}: ${svar}` : lank.dataset.namn;
  if (lank === vald?.lank) return;
  hovrad = { lank, g: lyft(lank, 'hovrad') };
  namn?.classList.add('hovrad');
}

function flyttaEtikett(x, y, luft = 22) {
  const ram = yta.getBoundingClientRect();
  // Hela etiketten ska synas även när man pekar nära kanten
  const halva = etikett.offsetWidth / 2 + 6;
  const mitt = Math.max(halva, Math.min(ram.width - halva, x - ram.left));
  const hojd = Math.max(etikett.offsetHeight + 6, y - ram.top - luft);
  etikett.style.translate = `calc(${mitt}px - 50%) calc(${hojd}px - 100%)`;
}

function etikettOver(bit) {
  const r = bit.getBoundingClientRect();
  flyttaEtikett(r.left + r.width / 2, r.top + r.height / 2);
}

// Det län man redan är inne i ska inte lyfta
const bitUnder = (mal) => {
  const lank = mal.closest?.('#karta a');
  return lank && !(lank.dataset.slug && lank.dataset.slug === document.body.dataset.lan) ? lank : null;
};

svg.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || drag) return;
  peka(bitUnder(e.target));
  flyttaEtikett(e.clientX, e.clientY);
});
svg.addEventListener('pointerleave', () => peka(null));
svg.addEventListener('focusin', (e) => {
  const lank = bitUnder(e.target);
  if (!lank?.matches(':focus-visible')) return;
  peka(lank);
  const r = lank.getBoundingClientRect();
  flyttaEtikett(r.left + r.width / 2, r.top + r.height / 2);
});
svg.addEventListener('focusout', () => peka(null));

// Hovrar man ett namn i listan lyfter samma bit på kartan
const bitForLank = (mal) => {
  const a = mal.closest?.('.lista a');
  return a && svg.querySelector(`a[href="${a.getAttribute('href')}"]`);
};
panel.addEventListener('pointerover', (e) => {
  const bit = e.pointerType !== 'touch' && bitForLank(e.target);
  peka(bit || null);
  if (bit) etikettOver(bit);
});
panel.addEventListener('pointerleave', () => peka(null));

/* ---------- Filter ---------- */

const filterval = document.querySelector('#filter');
const statusText = Object.fromEntries(
  [...yta.querySelectorAll('.med-filter [data-status]')].map((p) => [p.dataset.status, p.dataset.text]),
);
let filter = ''; // id på vald regel, t.ex. 'grilla'

// { 'ja-men': 2, oklart: 1 } för vald regel, vanligaste svaret först
function svarFor(lank) {
  if (!filter || !lank.dataset.svar) return [];
  return Object.entries(JSON.parse(lank.dataset.svar)[filter]).sort((a, b) => b[1] - a[1]);
}

function svarstext(lank) {
  if (!filter) return '';
  const svar = svarFor(lank);
  if (!svar.length) return 'inte kontrollerat';
  if (!lank.dataset.slug) return statusText[svar[0][0]];
  return svar.map(([status, antal]) => `${statusText[status]} (${antal})`).join(' / ');
}

// Ett län får färg efter det vanligaste svaret bland kommunerna
function fargaKartan() {
  if (filter) document.body.dataset.filter = filter;
  else delete document.body.dataset.filter;
  const satt = (el, status) => (status ? (el.dataset.status = status) : delete el.dataset.status);
  // En tydlig ram runt länet man är inne i
  lansram.setAttribute('d', yta.classList.contains('narbild') && kommunerInne ? land : '');
  for (const bit of svg.querySelectorAll('#lan a, #kommuner a')) {
    const status = svarFor(bit)[0]?.[0];
    satt(bit, status);
    for (const s of stader) if (s.dataset.lan === bit.dataset.slug) satt(s, status);
    const kant = kanter.get(bit);
    if (kant) {
      if (bit.dataset.slug === document.body.dataset.lan) lansram.setAttribute('d', banaFor(bit));
      satt(kant, status);
      // Med filter på har kommunerna olika färg, då får länet en neutral kant
      kant.classList.toggle('oppen', !filter && bit.dataset.slug === document.body.dataset.lan);
    }
    const ilista = panel.querySelector(`.lista a[href="${bit.getAttribute('href')}"]`);
    if (ilista) satt(ilista, status);
    const namn = !bit.dataset.slug && namnlager.querySelector(`[data-namn="${bit.dataset.namn}"]`);
    if (namn) satt(namn, status);
  }
  // I närbild har staden samma färg som sin kommun, annars som länet
  if (!kommunerInne || !yta.classList.contains('narbild')) return;
  for (const s of stader) {
    const kommun = svg.querySelector(`#kommuner a[data-namn="${s.textContent}"]`);
    if (kommun) satt(s, svarFor(kommun)[0]?.[0]);
  }
}

// På en kommunsida öppnas svaret man filtrerar på
function visaValdRegel() {
  panel.querySelector('.aktuell')?.classList.remove('aktuell');
  const rad = filter && panel.querySelector(`.regler > #${filter}`);
  if (!rad) return;
  rad.classList.add('aktuell');
  rad.querySelector('details').open = true;
  // På mobilen ligger rubriken kvar överst i arket
  const luft = mobil.matches ? panel.querySelector('h1').offsetHeight : 24;
  if (panel.scrollHeight > panel.clientHeight) {
    panel.scrollTop += rad.getBoundingClientRect().top - panel.getBoundingClientRect().top - luft;
  }
}

function lasFilter() {
  const onskat = new URLSearchParams(location.search).get('visa') ?? '';
  const val = [...filterval.elements.visa];
  const knapp = val.find((r) => r.value === onskat) ?? val.at(-1); // sist ligger "Visa allt"
  knapp.checked = true;
  // På smala skärmar är filtret en rad, dra fram det valda
  const rad = filterval.querySelector('.val');
  rad.scrollLeft = onskat ? knapp.parentElement.offsetLeft - rad.offsetLeft - (rad.clientWidth - knapp.parentElement.offsetWidth) / 2 : 0;
  filter = knapp.value;
}

filterval.addEventListener('change', () => {
  filter = filterval.elements.visa.value;
  history.replaceState(null, '', location.pathname + (filter ? `?visa=${filter}` : ''));
  peka(null);
  fargaKartan();
  markeraVald();
  if (filter && panel.querySelector('.regler') && lage() === 'lagt') flyttaArk('halvt');
  visaValdRegel();
});
filterval.addEventListener('submit', (e) => e.preventDefault());

/* ---------- Alla kommuner när man zoomar in på Sverige ---------- */

const NARBILD = 2; // så många gånger man ska ha zoomat in
let kommundata;
let kommunerInne = false;

function visaNarbild() {
  const nara = zoomgrad() >= NARBILD;
  if (nara === yta.classList.contains('narbild')) return;
  yta.classList.toggle('narbild', nara);
  if (nara) laggInKommuner();
  if (kommunerInne) fargaKartan();
}

async function laggInKommuner() {
  if (kommunerInne) return;
  try {
    kommundata ??= fetch('/kommunkarta.json').then((s) => (s.ok ? s.json() : Promise.reject(s.status)));
    const alla = await kommundata;
    // Användaren kan ha bytt sida eller zoomat ut medan formerna hämtades
    if (kommunerInne || document.body.dataset.niva !== 'sverige') return;
    svg.querySelector('#kommuner').replaceChildren(...alla.map((k) => {
      const a = document.createElementNS(SVG, 'a');
      a.setAttribute('href', k.adress);
      a.setAttribute('tabindex', '-1'); // med tangentbord når man kommunerna via sökrutan och listorna
      a.setAttribute('class', k.ifylld ? 'ifylld' : '');
      a.dataset.namn = k.namn;
      if (k.svar) a.dataset.svar = k.svar;
      rita(a, k.bana);
      return a;
    }));
    namnlager.replaceChildren(...alla.map((k) => {
      const s = document.createElement('span');
      Object.assign(s.dataset, { x: k.punkt[0], y: k.punkt[1], bredd: k.bredd, namn: k.namn });
      s.textContent = k.namn;
      return s;
    }));
    kommunerInne = true;
    peka(null);
    fargaKartan();
    anpassaSkala();
  } catch {
    kommundata = undefined; // försök igen nästa gång man zoomar in
  }
}

/* ---------- Städer ---------- */

// Namnet hamnar till höger, till vänster, ovanför eller under punkten, där det finns plats.
// Får det inte plats alls visas staden först när man zoomar in.
function placeraStader(paSkarmen) {
  // Knapparna och filtret ligger ovanpå kartan, där får inget namn hamna
  const mitt = stader[0].parentElement.getBoundingClientRect();
  const upptaget = [...yta.querySelectorAll('.zoom, #filter')].map((el) => {
    const r = el.getBoundingClientRect();
    return [r.left - mitt.left, r.top - mitt.top, r.right - mitt.left, r.bottom - mitt.top];
  });
  // I närbild syns kommunernas namn. Då behövs staden bara om kommunens namn inte fick plats.
  const synliga = new Map(); // kommunnamn -> ytan som texten tar
  if (kommunerInne && yta.classList.contains('narbild')) {
    for (const n of namnlager.children) {
      if (n.hidden) continue;
      const [x, y] = paSkarmen(n.dataset);
      const w = n.textContent.length * 4;
      synliga.set(n.dataset.namn, { n, yta: [x - w, y - 9, x + w, y + 9] });
    }
  }
  const inzoomad = grund()[2] / tal(svg.getAttribute('viewBox'))[2] > 1.3;
  const overlappar = (r) => (u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1];
  const krockar = (r) => upptaget.some(overlappar(r));
  let mindre = false;
  for (const s of stader) {
    // De stora städerna går före kommunnamnen runt om, de mindre får ta den plats som blir över
    if (s.dataset.mindre === 'true' && !mindre) {
      mindre = true;
      for (const { n, yta: r } of synliga.values()) {
        if (krockar(r)) n.hidden = true;
        else upptaget.push(r);
      }
    }
    s.hidden = (s.dataset.mindre === 'true' && !inzoomad) || synliga.has(s.textContent);
    if (s.hidden) continue;
    const [x, y] = paSkarmen(s.dataset);
    const w = s.textContent.length * 7 + 2;
    const lagen = {
      hoger: [x + 6, y - 9, x + 10 + w, y + 9],
      vanster: [x - 10 - w, y - 9, x - 6, y + 9],
      ovan: [x - w / 2, y - 24, x + w / 2, y - 6],
      under: [x - w / 2, y + 6, x + w / 2, y + 24],
    };
    const prick = [x - 6, y - 6, x + 6, y + 6];
    const lage = !krockar(prick) && Object.keys(lagen).find((l) => !krockar(lagen[l]));
    s.hidden = !lage;
    if (!lage) continue;
    s.dataset.lage = lage;
    s.style.translate = `${x}px ${y}px`;
    upptaget.push(prick, lagen[lage]);
  }
}

/* ---------- Zoom ---------- */

// Höjd, skugga och text anges i pixlar men ritas i kartans enheter
function anpassaSkala() {
  // Räknas på kartans egen yta, eftersom lutningen gör skärmmåtten missvisande
  const [x0, y0, b, h] = svg.getAttribute('viewBox').split(' ').map(Number);
  const skala = Math.min(svg.clientWidth / b, svg.clientHeight / h);
  svg.style.setProperty('--px', 1 / skala);

  // Namnen ligger ovanpå den lutande kartan, så att de alltid är raka och skarpa.
  // Här räknas ut var på skärmen varje kommun hamnar.
  const lutning = new DOMMatrix(getComputedStyle(svg).transform);
  const avstand = parseFloat(getComputedStyle(yta).perspective);
  const paSkarmen = ({ x, y }) => {
    const p = lutning.transformPoint({ x: (x - x0 - b / 2) * skala, y: (y - y0 - h / 2) * skala });
    const narhet = avstand / (avstand - p.z); // över 1 = nära betraktaren
    return [p.x * narhet, p.y * narhet, narhet];
  };
  for (const n of namnlager.children) {
    const [x, y, narhet] = paSkarmen(n.dataset);
    n.style.translate = `calc(${x}px - 50%) calc(${y}px - 50%)`;
    n.hidden = n.textContent.length * 7.6 > n.dataset.bredd * skala * narhet * 0.8;
  }
  // Den valda kommunens namn syns alltid, och grannarnas får vika sig om de krockar
  const valtNamn = namnlager.querySelector('.vald');
  if (valtNamn) {
    valtNamn.hidden = false;
    const [vx, vy] = paSkarmen(valtNamn.dataset);
    for (const n of namnlager.children) {
      if (n === valtNamn || n.hidden) continue;
      const [x, y] = paSkarmen(n.dataset);
      const bredd = (n.textContent.length + valtNamn.textContent.length) * 4 + 4;
      if (Math.abs(x - vx) < bredd && Math.abs(y - (vy - 12)) < 18) n.hidden = true;
    }
  }
  if (document.body.dataset.niva === 'sverige') {
    visaNarbild();
    placeraStader(paSkarmen);
  }
}

let pagaende = 0;
let ruta = svg.getAttribute('viewBox'); // dit kartan är på väg eller redan är
function zooma(till) {
  cancelAnimationFrame(pagaende);
  ruta = till;
  visaZoomlage();
  const mal = till.split(' ').map(Number);
  const fran = svg.getAttribute('viewBox').split(' ').map(Number);
  const klar = () => {
    svg.setAttribute('viewBox', till);
    anpassaSkala();
    // Pekar man i listan medan kartan zoomar ska etiketten följa med
    if (hovrad && panel.matches(':hover')) { const { lank } = hovrad; peka(null); peka(lank); etikettOver(lank); }
  };
  if (lugn.matches || fran.every((v, i) => v === mal[i])) return klar();
  const start = performance.now();
  const steg = (nu) => {
    const t = Math.min(1, (nu - start) / 650);
    if (t === 1) return klar();
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    svg.setAttribute('viewBox', fran.map((v, i) => v + (mal[i] - v) * e).join(' '));
    anpassaSkala();
    pagaende = requestAnimationFrame(steg);
  };
  pagaende = requestAnimationFrame(steg);
}
new ResizeObserver(anpassaSkala).observe(svg);

/* ---------- Zooma och dra själv ---------- */

// Hur många gånger större än grundläget. Från hela Sverige behövs mer för att nå de minsta kommunerna.
const maxZoom = () => (document.body.dataset.niva === 'sverige' ? 12 : 8);
const tal = (text) => text.split(' ').map(Number);
const grund = () => tal(document.body.dataset.vy);
const zoomgrad = () => grund()[2] / tal(ruta)[2];
const inUt = { in: document.querySelector('#zooma-in'), ut: document.querySelector('#zooma-ut') };

function visaZoomlage() {
  const grad = zoomgrad();
  yta.classList.toggle('inzoomad', grad > 1.01);
  inUt.in.disabled = grad > maxZoom() * 0.99;
  inUt.ut.disabled = grad < 1.01 && document.body.dataset.niva === 'sverige';
}

// Från en punkt på skärmen till avståndet från kartans mitt, med lutningen borträknad
function paKartan(klientX, klientY) {
  const ram = yta.getBoundingClientRect();
  // #namn ligger i kartans mittpunkt
  const x = klientX - ram.left - namnlager.offsetLeft;
  const y = klientY - ram.top - namnlager.offsetTop;
  const m = new DOMMatrix(getComputedStyle(svg).transform);
  const avstand = parseFloat(getComputedStyle(yta).perspective);
  const dy = (avstand * (y - m.m42)) / (avstand * m.m22 + y * m.m23);
  return [(x * (avstand - dy * m.m23)) / avstand, dy];
}

const skalaFor = ([, , b, h]) => Math.min(svg.clientWidth / b, svg.clientHeight / h);

// Kartpunkten som ligger under muspekaren
function punktUnder(klientX, klientY, r = tal(ruta)) {
  const [dx, dy] = paKartan(klientX, klientY);
  const s = skalaFor(r);
  return [r[0] + r[2] / 2 + dx / s, r[1] + r[3] / 2 + dy / s];
}

// Räknar ut rutan där kartpunkten hamnar under (klientX, klientY) vid en viss zoom
// Med fri = true får rutan ligga utanför kartans gränser, som startläge för en rörelse.
function rutaDar(punkt, klientX, klientY, grad, fri = false) {
  const [gx, gy, gb, gh] = grund();
  if (!fri) grad = Math.max(1, Math.min(maxZoom(), grad));
  const b = gb / grad, h = gh / grad;
  const [dx, dy] = paKartan(klientX, klientY);
  const s = skalaFor([0, 0, b, h]);
  const inom = (v, min, max) => (fri ? v : Math.max(min, Math.min(max, v)));
  return [
    inom(punkt[0] - dx / s - b / 2, gx, gx + gb - b),
    inom(punkt[1] - dy / s - h / 2, gy, gy + gh - h),
    b, h,
  ].join(' ');
}

function hoppaTill(r) {
  cancelAnimationFrame(pagaende);
  ruta = r;
  pagaende = requestAnimationFrame(() => {
    svg.setAttribute('viewBox', ruta);
    anpassaSkala();
    visaZoomlage();
  });
}

// Är man redan helt utzoomad i ett län går man tillbaka till hela Sverige
const uppEttSteg = () => document.body.dataset.niva === 'lan' && visa('/');

function knappzoom(faktor) {
  if (faktor < 1 && zoomgrad() < 1.01) return uppEttSteg();
  const ram = yta.getBoundingClientRect();
  const mitt = [ram.left + namnlager.offsetLeft, ram.top + namnlager.offsetTop];
  zooma(rutaDar(punktUnder(...mitt), ...mitt, zoomgrad() * faktor));
}
inUt.in.addEventListener('click', () => knappzoom(1.6));
inUt.ut.addEventListener('click', () => knappzoom(1 / 1.6));

let senasteHjul = 0;
yta.addEventListener('wheel', (e) => {
  if (e.target.closest('#filter')) return;
  // Ligger kartan i en vanlig sida scrollar hjulet sidan, om man inte nyper eller håller Ctrl
  if (!e.ctrlKey && !mobil.matches && matchMedia('(max-width: 860px)').matches) return;
  e.preventDefault();
  const nyRorelse = e.timeStamp - senasteHjul > 300;
  senasteHjul = e.timeStamp;
  const steg = e.deltaY * (e.deltaMode === 1 ? 16 : 1) * (e.ctrlKey ? 5 : 1);
  if (steg > 0 && zoomgrad() < 1.01) {
    if (nyRorelse) uppEttSteg();
    return;
  }
  const faktor = Math.exp(-Math.max(-160, Math.min(160, steg)) * 0.002);
  // Utgår från det som syns just nu, även mitt i en animering
  ruta = svg.getAttribute('viewBox');
  hoppaTill(rutaDar(punktUnder(e.clientX, e.clientY), e.clientX, e.clientY, zoomgrad() * faktor));
}, { passive: false });

// Med ett finger på en karta som inte är inzoomad känner man sig fram:
// biten under fingret lyfter och visar namn och svar. Ett vanligt tryck öppnar den.
let slapp;
function kann(e) {
  clearTimeout(slapp);
  peka(bitUnder(document.elementFromPoint(e.clientX, e.clientY) ?? yta));
  flyttaEtikett(e.clientX, e.clientY, 48);
}

// Dra med musen eller ett finger, nyp med två fingrar
const pekare = new Map();
let drag = null; // { punkt, fran, avstand, grad }
let nyssDragen = false;

function borjaDra() {
  const p = [...pekare.values()];
  const mitt = p.length > 1 ? [(p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2] : [p[0].x, p[0].y];
  return {
    punkt: punktUnder(...mitt),
    avstand: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0,
    grad: zoomgrad(),
  };
}

yta.addEventListener('pointerdown', (e) => {
  if (e.button || e.target.closest('.zoom, #filter')) return;
  nyssDragen = false;
  pekare.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY });
  if (pekare.size === 2) drag = borjaDra();
  else if (e.pointerType === 'touch' && mobil.matches) kann(e);
});
yta.addEventListener('pointermove', (e) => {
  const p = pekare.get(e.pointerId);
  if (!p) return;
  if (!drag) {
    if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) < 6) return;
    if (zoomgrad() < 1.01) {
      if (e.pointerType !== 'touch' || !mobil.matches) return;
      nyssDragen = true;
      kann(e);
      return;
    }
    drag = borjaDra();
  }
  if (!yta.classList.contains('drar')) {
    nyssDragen = true;
    peka(null);
    yta.classList.add('drar');
    for (const id of pekare.keys()) yta.setPointerCapture(id);
  }
  p.x = e.clientX;
  p.y = e.clientY;
  const alla = [...pekare.values()];
  if (alla.length > 1) {
    const [a, b] = alla;
    const grad = drag.avstand ? (drag.grad * Math.hypot(a.x - b.x, a.y - b.y)) / drag.avstand : drag.grad;
    hoppaTill(rutaDar(drag.punkt, (a.x + b.x) / 2, (a.y + b.y) / 2, grad));
  } else {
    hoppaTill(rutaDar(drag.punkt, p.x, p.y, drag.grad));
  }
});
for (const typ of ['pointerup', 'pointercancel']) {
  yta.addEventListener(typ, (e) => {
    if (!pekare.delete(e.pointerId)) return;
    if (e.pointerType === 'touch') slapp = setTimeout(() => peka(null), nyssDragen ? 250 : 700);
    drag = drag && pekare.size ? borjaDra() : null;
    if (!drag) yta.classList.remove('drar');
  });
}
yta.addEventListener('dragstart', (e) => e.preventDefault());
// Ett drag ska inte räknas som ett klick på länet man släpper på
yta.addEventListener('click', (e) => {
  if (nyssDragen) { e.preventDefault(); e.stopPropagation(); nyssDragen = false; }
}, true);

/* ---------- Arket på mobilen ---------- */

const mobil = matchMedia('(max-width: 860px) and (min-height: 441px)');
const ark = document.querySelector('#ark');
const handtag = document.querySelector('#handtag');
const LAGEN = ['lagt', 'halvt', 'helt'];
const lage = () => document.body.dataset.ark;

function stallArk(nytt) {
  document.body.dataset.ark = nytt;
  handtag.setAttribute('aria-expanded', nytt !== 'lagt');
}

// Startsidan och länen visar mest karta, övriga sidor mest text
function arkForSidan() {
  if (location.pathname === '/') return 'lagt';
  if (panel.querySelector('.lista')) return !lage() || lage() === 'lagt' ? 'lagt' : 'halvt';
  return 'halvt';
}

// Höjden i pixlar för varje läge, samma mått som i sida.css
const arkhojder = () => [160, innerHeight * 0.54, innerHeight - 68];

let arkdrag = null; // { y, x, hojd, drar, fart }
function borjaArk(e) {
  if (!mobil.matches || e.touches.length > 1) { arkdrag = null; return; }
  const { clientX: x, clientY: y } = e.touches[0];
  arkdrag = { x, y, hojd: ark.offsetHeight, drar: false, senast: y, tid: e.timeStamp, fart: 0 };
}
function draArk(e) {
  if (!arkdrag || arkdrag.drar === null) return;
  const { clientX: x, clientY: y } = e.touches[0];
  if (!arkdrag.drar) {
    const dx = x - arkdrag.x, dy = y - arkdrag.y;
    if (Math.hypot(dx, dy) < 6) return;
    // Texten scrollar som vanligt när arket är helt uppe. Annars flyttas arket.
    const flytta = handtag.contains(e.target) || (Math.abs(dy) > Math.abs(dx) && (dy < 0 ? lage() !== 'helt' : panel.scrollTop <= 0));
    if (!flytta) { arkdrag.drar = null; return; }
    arkdrag.drar = true;
    arkdrag.y = y;
    ark.classList.add('dras');
  }
  e.preventDefault();
  const [lagst, , hogst] = arkhojder();
  ark.style.height = `${Math.max(lagst - 30, Math.min(hogst, arkdrag.hojd + arkdrag.y - y))}px`;
  arkdrag.fart = (arkdrag.senast - y) / Math.max(1, e.timeStamp - arkdrag.tid); // pixlar per ms, uppåt är plus
  arkdrag.senast = y;
  arkdrag.tid = e.timeStamp;
}
function slappArk(e) {
  if (arkdrag?.drar) {
    // Ett snabbt svep räknas som längre än det var
    const fart = e.timeStamp - arkdrag.tid < 80 ? arkdrag.fart : 0;
    const mal = ark.offsetHeight + fart * 220;
    const avstand = arkhojder().map((h) => Math.abs(h - mal));
    ark.classList.remove('dras');
    ark.getBoundingClientRect(); // så att rörelsen börjar där fingret släppte
    ark.style.height = '';
    flyttaArk(LAGEN[avstand.indexOf(Math.min(...avstand))]);
  }
  arkdrag = null;
}
ark.addEventListener('touchstart', borjaArk, { passive: true });
ark.addEventListener('touchmove', draArk, { passive: false });
ark.addEventListener('touchend', slappArk);
ark.addEventListener('touchcancel', slappArk);
handtag.addEventListener('click', () => flyttaArk(LAGEN[(LAGEN.indexOf(lage()) + 1) % 3]));

/* ---------- Byta sida ---------- */

function markeraVald() {
  sank(vald?.g);
  vald = null;
  svg.querySelector('[aria-current]')?.removeAttribute('aria-current');
  const lank = svg.querySelector(`#kommuner a[href="${location.pathname}"]`);
  if (!lank) return;
  lank.setAttribute('aria-current', 'page');
  vald = { lank, g: lyft(lank, 'vald') };
  namnlager.querySelector(`[data-namn="${lank.dataset.namn}"]`)?.classList.add('vald');
}

// Rutan som visar den valda kommunen på mobilen. Den blir aldrig mindre på skärmen
// än den redan är (minst, i pixlar per kartenhet), om den inte är för stor för att få plats.
function rutaForVald(minst = 0) {
  const [gx, gy, gb, gh] = grund();
  const r = vald.lank.querySelector('path').getBBox();
  const hel = skalaFor(grund());
  const fyller = (del) => Math.min((svg.clientWidth * del) / r.width, (svg.clientHeight * del) / r.height);
  const skala = Math.max(Math.min(fyller(0.5), hel * 5), Math.min(minst * 1.15, fyller(0.92)));
  const grad = Math.max(1, Math.min(maxZoom(), skala / hel));
  const b = gb / grad, h = gh / grad;
  const inom = (v, min, max) => Math.max(min, Math.min(max, v));
  return [
    inom(r.x + r.width / 2 - b / 2, gx, gx + gb - b),
    inom(r.y + r.height / 2 - h / 2, gy, gy + gh - h),
    b, h,
  ].join(' ');
}

// Kartrutan byter höjd när arket flyttas. Kartan hålls kvar på samma plats och i samma
// storlek på skärmen i bytet, och glider sedan till rutan som mal ger.
function medKartan(andra, mal) {
  const mitt = () => {
    const ram = yta.getBoundingClientRect();
    return [ram.left + namnlager.offsetLeft, ram.top + namnlager.offsetTop];
  };
  const forr = mitt();
  const nu = tal(svg.getAttribute('viewBox'));
  const skala = skalaFor(nu);
  const punkt = punktUnder(...forr, nu);
  andra();
  const grad = skala / skalaFor(grund());
  svg.setAttribute('viewBox', rutaDar(punkt, ...forr, grad, true));
  zooma(mal({ skala, grad, punkt, mitt: mitt() }));
}

// När man själv drar i arket: upp visar den valda kommunen, annars behålls det man tittar på
function flyttaArk(nytt) {
  if (!mobil.matches || (nytt === 'lagt') === (lage() === 'lagt')) return stallArk(nytt);
  const inzoomad = zoomgrad() > 1.01;
  medKartan(() => stallArk(nytt), ({ skala, grad, punkt, mitt }) => {
    if (vald && nytt !== 'lagt') return rutaForVald(skala / 1.15);
    return inzoomad ? rutaDar(punkt, ...mitt, grad) : document.body.dataset.vy;
  });
}

let senaste = 0;
async function visa(adress, { spara = true } = {}) {
  const nummer = ++senaste;
  let sida;
  try {
    const svar = await fetch(adress);
    if (!svar.ok) throw new Error(svar.status);
    sida = new DOMParser().parseFromString(await svar.text(), 'text/html');
  } catch {
    location.href = adress;
    return;
  }
  if (nummer !== senaste) return; // användaren hann klicka på något annat
  if (spara) history.pushState(null, '', adress + (filter ? `?visa=${filter}` : ''));

  const gammalVy = document.body.dataset.vy;
  peka(null);
  document.title = sida.title;
  for (const namn of ['niva', 'lan', 'vy']) {
    if (sida.body.dataset[namn]) document.body.dataset[namn] = sida.body.dataset[namn];
    else delete document.body.dataset[namn];
  }
  for (const id of ['kommuner', 'namn', 'panel']) {
    document.getElementById(id).replaceChildren(...sida.getElementById(id).childNodes);
  }
  kommunerInne = false;
  yta.classList.remove('narbild');
  fargaKartan();
  markeraVald();
  // Byter man kommun inom samma län behålls zoomen
  if (mobil.matches) {
    medKartan(() => stallArk(arkForSidan()), ({ skala }) => (vald ? rutaForVald(skala) : document.body.dataset.vy));
  } else if (gammalVy === document.body.dataset.vy) anpassaSkala();
  else zooma(document.body.dataset.vy);
  panel.scrollTop = 0;
  if (!mobil.matches) stallArk(arkForSidan());
  visaValdRegel();
  if (!mobil.matches && matchMedia('(max-width: 860px)').matches && vald) panel.scrollIntoView({ behavior: lugn.matches ? 'auto' : 'smooth' });
  else scrollTo(0, 0);
  panel.focus({ preventScroll: true });
}

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const url = new URL(a.getAttribute('href'), location.href);
  if (url.origin !== location.origin || url.hash) return;
  e.preventDefault();
  if (url.pathname !== location.pathname) visa(url.pathname);
});
addEventListener('popstate', () => {
  lasFilter();
  visa(location.pathname, { spara: false });
});

/* ---------- Sök ---------- */

const falt = document.querySelector('#sokfalt');
const traffar = document.querySelector('#traffar');
let lista;

async function sok() {
  lista ??= fetch('/kommuner.json').then((s) => s.json());
  const alla = await lista;
  const ord = falt.value.trim().toLocaleLowerCase('sv');
  const hittade = ord
    ? alla.filter((k) => k.namn.toLocaleLowerCase('sv').includes(ord))
        .sort((a, b) => b.namn.toLocaleLowerCase('sv').startsWith(ord) - a.namn.toLocaleLowerCase('sv').startsWith(ord))
        .slice(0, 6)
    : [];
  traffar.replaceChildren(...hittade.map((k) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = k.adress;
    a.className = k.ifylld ? 'ifylld' : '';
    a.append(k.namn, Object.assign(document.createElement('small'), { textContent: k.lan }));
    li.append(a);
    return li;
  }));
  if (ord && !hittade.length) {
    traffar.append(Object.assign(document.createElement('li'), { textContent: 'Ingen kommun med det namnet' }));
  }
  traffar.hidden = !ord;
}
const stangSok = () => { traffar.hidden = true; falt.value = ''; };
falt.addEventListener('input', sok);
document.querySelector('#sok').addEventListener('submit', async (e) => {
  e.preventDefault();
  await sok();
  traffar.querySelector('a')?.click();
});
document.querySelector('#sok').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { stangSok(); falt.focus(); }
  const steg = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!steg || traffar.hidden) return;
  e.preventDefault();
  const val = [falt, ...traffar.querySelectorAll('a')];
  val[Math.max(0, Math.min(val.length - 1, val.indexOf(document.activeElement) + steg))].focus();
});
document.addEventListener('click', (e) => {
  if (traffar.contains(e.target) || !e.target.closest('#sok')) stangSok();
});

filterval.hidden = false;
stallArk(arkForSidan());
lasFilter();
fargaKartan();
markeraVald();
if (mobil.matches && vald) {
  ruta = rutaForVald();
  svg.setAttribute('viewBox', ruta);
}
anpassaSkala();
visaZoomlage();
visaValdRegel();
