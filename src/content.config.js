import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { regler } from './data/regler.js';

const svar = z.object({
  status: z.enum(['ja', 'ja-men', 'nej', 'oklart']),
  kort: z.string(), // ett svar på en mening
  villkor: z.array(z.string()).default([]),
  kallor: z.array(z.object({ namn: z.string(), url: z.url() })).min(1),
});

// En JSON-fil per kommun. Filnamnet ska vara samma som kommunens adress, t.ex. malmo.json.
// Bygget stoppas om en regel saknas, en källa saknas eller en status är felstavad.
const kommuner = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/innehall/kommuner' }),
  schema: z.object({
    kontrollerad: z.iso.date(), // ÅÅÅÅ-MM-DD
    regler: z.object(Object.fromEntries(regler.map((r) => [r.id, svar]))),
  }),
});

export const collections = { kommuner };
