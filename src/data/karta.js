import { getCollection } from 'astro:content';
import lanfil from './karta/lan.json';
import kommunfil from './karta/kommuner.json';
import { regler } from './regler.js';

// Habo och Håbo har samma adress, så deras filer heter habo-jonkoping.json och habo-uppsala.json
const ifyllda = new Map((await getCollection('kommuner')).map((k) => [k.id, k.data]));

export const [bredd, hojd] = lanfil.storlek;

export const kommuner = kommunfil.map((k) => ({
  ...k,
  adress: `/${k.lan}/${k.slug}/`,
  innehall: ifyllda.get(`${k.slug}-${k.lan}`) ?? ifyllda.get(k.slug) ?? null,
}));

// Svaren som kartans filter behöver: { grilla: { 'ja-men': 2, oklart: 1 }, ... }
export const svarFor = (lista) => {
  const klara = lista.filter((k) => k.innehall);
  if (!klara.length) return undefined;
  return JSON.stringify(Object.fromEntries(regler.map(({ id }) => {
    const antal = {};
    for (const k of klara) {
      const { status } = k.innehall.regler[id];
      antal[status] = (antal[status] ?? 0) + 1;
    }
    return [id, antal];
  })));
};

export const lan = lanfil.lan.map((l) => {
  const egna = kommuner.filter((k) => k.lan === l.slug);
  return { ...l, adress: `/${l.slug}/`, kommuner: egna, antalIfyllda: egna.filter((k) => k.innehall).length };
});

// Rutan som kartan zoomar till, med lite luft runt om
export const vy = ([x, y, b, h], luft = 0.08) => {
  const m = Math.max(b, h) * luft;
  return [x - m, y - m, b + 2 * m, h + 2 * m].map((v) => +v.toFixed(1)).join(' ');
};
export const helaSverige = vy([0, 0, bredd, hojd], 0.02);
