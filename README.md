# Tillåtet.se

Vad är tillåtet i din kommun? En karta över Sverige där du klickar på län och kommun och ser vad som gäller.

## Kom igång

Kräver Node 22.12 eller senare.

```
npm install
npm run dev
```

Öppna sedan http://localhost:4321. `npm run build` bygger den färdiga sajten till `dist/`.

## Lägg till en kommun

1. Kopiera `src/innehall/kommuner/malmo.json` och döp kopian efter kommunens adress, till exempel `landskrona.json` (små bokstäver, å och ä blir a, ö blir o).
2. Fyll i alla regler. `status` är `ja`, `ja-men`, `nej` eller `oklart`, och varje regel behöver minst en källa.
3. Sätt `kontrollerad` till dagens datum.

Kommunen blir gul på kartan automatiskt. Bygget stoppas om något saknas. Sidor utan regler är dolda för Google (`noindex`) tills de fylls i.

## Lägg till en regel

Lägg till den i `src/data/regler.js` och sedan i varje kommunfil. Den dyker då upp i kartans filter automatiskt.

## Var finns vad

| Mapp eller fil | Innehåll |
|---|---|
| `src/innehall/kommuner/` | Reglerna, en fil per kommun |
| `src/data/regler.js` | Frågorna och vad som gäller i hela landet |
| `src/pages/` | Startsida, länssidor, kommunsidor och Om |
| `src/components/` | Kartan och skyltarna |
| `src/scripts/karta.js` | Lyft, zoom, sidbyten och sök |
| `src/styles/sida.css` | All stil, färgerna ligger överst |
| `src/data/karta/` | Färdig kartdata, görs om med `npm run karta` |

## Kartdata

Kommungränserna kommer från [okfse/sweden-geojson](https://github.com/okfse/sweden-geojson), som bygger på Valmyndighetens data.
