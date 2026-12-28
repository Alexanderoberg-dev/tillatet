import { kommuner, lan } from '../data/karta.js';

// Liten lista till sökrutan
const lansnamn = new Map(lan.map((l) => [l.slug, l.namn]));
export const GET = () =>
  Response.json(kommuner.map((k) => ({ namn: k.namn, lan: lansnamn.get(k.lan), adress: k.adress, ifylld: Boolean(k.innehall) })));
