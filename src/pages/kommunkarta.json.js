// Alla kommuners former. Hämtas först när man zoomar in på Sverigekartan.
import { kommuner, svarFor } from '../data/karta.js';

export const GET = () =>
  Response.json(kommuner.map((k) => ({
    namn: k.namn,
    adress: k.adress,
    ifylld: Boolean(k.innehall),
    svar: svarFor([k]),
    punkt: k.punkt,
    bredd: k.ruta[2],
    bana: k.bana,
  })));
