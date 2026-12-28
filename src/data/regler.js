const ORDNINGSLAGEN = {
  namn: 'Ordningslagen',
  url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/ordningslag-19931617_sfs-1993-1617/',
};

// Reglerna som visas för varje kommun, i den här ordningen.
// "filter" är texten i kartans filter, efter orden "Får man …".
// "landet" är det som gäller i hela Sverige.
export const regler = [
  {
    id: 'alkohol',
    filter: 'dricka alkohol',
    fraga: 'Får man dricka alkohol utomhus?',
    landet: {
      text: 'Kommunen bestämmer om det finns områden på offentlig plats där alkohol är förbjudet.',
      kalla: ORDNINGSLAGEN,
    },
  },
  {
    id: 'folkol',
    filter: 'dricka folköl',
    fraga: 'Får man dricka folköl utomhus?',
    landet: {
      text: 'Folköl är öl på mer än 2,25 och högst 3,5 procent. Starkare öl är starköl.',
      kalla: { namn: 'Alkohollagen', url: 'https://www.riksdagen.se/sv/dokument-lagar/dokument/_sfs-2010-1622' },
    },
  },
  {
    id: 'hund',
    filter: 'släppa hunden lös',
    fraga: 'Får hunden vara lös?',
    landet: {
      text: 'Mellan 1 mars och 20 augusti får hundar inte springa lösa där det finns vilt.',
      kalla: {
        namn: 'Lagen om tillsyn över hundar och katter',
        url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-20071150-om-tillsyn-over-hundar-och-katter_sfs-2007-1150/',
      },
    },
  },
  {
    id: 'badplats',
    filter: 'ha hunden på badplatsen',
    fraga: 'Får hunden vara på badplatsen?',
    landet: {
      text: 'Det finns ingen regel om badplatser som gäller i hela landet. Men hunden måste alltid hållas under uppsikt.',
      kalla: {
        namn: 'Lagen om tillsyn över hundar och katter',
        url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-20071150-om-tillsyn-over-hundar-och-katter_sfs-2007-1150/',
      },
    },
  },
  {
    id: 'fyrverkerier',
    filter: 'skjuta fyrverkerier',
    fraga: 'Får man skjuta fyrverkerier?',
    landet: {
      text: 'Du får aldrig skjuta om det kan skada någon eller något, inte ens på tillåten tid. Då krävs polisens tillstånd.',
      kalla: ORDNINGSLAGEN,
    },
  },
  {
    id: 'talta',
    filter: 'tälta',
    fraga: 'Får man tälta?',
    landet: {
      text: 'Allemansrätten låter dig tälta någon enstaka natt i naturen, långt från bostadshus. Naturreservat har ofta egna regler.',
      kalla: {
        namn: 'Naturvårdsverket',
        url: 'https://www.naturvardsverket.se/amnesomraden/allemansratten/aktiviteter/taltning/',
      },
    },
  },
  {
    id: 'hons',
    filter: 'ha höns',
    fraga: 'Får man ha höns i trädgården?',
    landet: {
      text: 'Alla som har höns måste anmäla dem till Jordbruksverket, även om de bara har några få.',
      kalla: {
        namn: 'Länsstyrelsen',
        url: 'https://www.lansstyrelsen.se/vastmanland/djur/skota-visa-behandla-eller-transportera-djur/hons-i-hobbybesattning.html',
      },
    },
  },
  {
    id: 'elda',
    filter: 'elda löv och ris',
    fraga: 'Får man elda löv och ris på tomten?',
    landet: {
      text: 'I vissa fall får du elda trädgårdsavfall. Men kommunen får begränsa eller förbjuda det.',
      kalla: {
        namn: 'Naturvårdsverket',
        url: 'https://www.naturvardsverket.se/vagledning-och-stod/avfall/krav-pa-separat-insamling-av-bioavfall',
      },
    },
  },
  {
    id: 'bilsova',
    filter: 'sova i bilen',
    fraga: 'Får man sova i bilen eller husbilen?',
    landet: {
      text: 'Allemansrätten gäller inte bilar och husbilar. På rastplatser får du oftast stå i högst 24 timmar på vardagar.',
      kalla: {
        namn: 'Naturvårdsverket',
        url: 'https://www.naturvardsverket.se/amnesomraden/allemansratten/sa-gor-vi-allemansratt/husvagn-husbil-och-taktalt-i-naturen/',
      },
    },
  },
  {
    id: 'grilla',
    filter: 'grilla',
    fraga: 'Får man grilla i parken?',
    landet: {
      text: 'Vid eldningsförbud gäller strängare regler. Kolla alltid läget innan du tänder.',
      kalla: { namn: 'Krisinformation.se', url: 'https://www.krisinformation.se/' },
    },
  },
];

export const statusText = { ja: 'Ja', 'ja-men': 'Ja, men', nej: 'Nej', oklart: 'Oklart' };
