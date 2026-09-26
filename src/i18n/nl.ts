// All user-facing text. UI is Dutch, code is English (see CLAUDE.md).

import type { Category, ColorGroup, FabricClass } from '../types';

export const colorGroupLabels: Record<ColorGroup, string> = {
  white: 'Wit',
  light: 'Licht',
  dark: 'Donker',
  red: 'Rood & fel',
};

export const fabricClassLabels: Record<FabricClass, string> = {
  cotton: 'Katoen',
  synthetic: 'Synthetisch',
  delicate: 'Fijne was',
  wool: 'Wol',
  handwash: 'Handwas',
};

export const categoryLabels: Record<Category, string> = {
  top: 'Bovenstuk',
  bottom: 'Broek & rok',
  dress: 'Jurk',
  outerwear: 'Jas',
  knitwear: 'Trui & vest',
  underwear: 'Ondergoed',
  socks: 'Sokken',
  sportswear: 'Sportkleding',
  towel: 'Handdoek',
  bedding: 'Beddengoed',
  other: 'Overig',
};

export const nl = {
  appName: 'Was',
  back: 'Terug',
  cancel: 'Annuleren',

  tabs: {
    closet: 'Kast',
    basket: 'Wasmand',
    refresh: 'Verschonen',
  },

  laundry: {
    worn: 'Gedragen +1',
    toBasket: 'In wasmand',
    toCloset: 'Terug naar kast',
    washed: 'Gewassen',
    refreshed: 'Verschoond',
    inBasket: 'In de wasmand',
    inCloset: 'In de kast',
    wearCount: (n: number) =>
      n === 0 ? 'Nog niet gedragen sinds de laatste wasbeurt' : `${n}× gedragen sinds de laatste wasbeurt`,
    wearCountShort: (n: number) => `${n}× gedragen`,
    lastWashed: (days: number) => `Laatst gewassen ${daysAgo(days)}`,
    neverWashed: 'Nog geen wasbeurt vastgelegd',
  },

  basket: {
    title: 'Wasmand',
    emptyTitle: 'De wasmand is leeg',
    emptyBody: 'Leg items in de wasmand vanuit de kast.',
  },

  refresh: {
    title: 'Verschonen',
    emptyTitle: 'Nog niets met een verschoningsritme',
    emptyBody: 'Geef handdoeken en beddengoed een ritme bij het bewerken van het item.',
    ago: (days: number) => daysAgo(days),
    every: (days: number) => `elke ${days} dagen`,
    due: 'Tijd om te verschonen',
    overdue: (days: number) => `${days} ${days === 1 ? 'dag' : 'dagen'} over tijd`,
    dueIn: (days: number) => (days === 1 ? 'Nog 1 dag' : `Nog ${days} dagen`),
    unknown: 'Wanneer voor het laatst verschoond?',
    setDate: 'Datum invullen',
  },

  detail: {
    edit: 'Bewerken',
  },

  closet: {
    title: 'Kast',
    add: 'Toevoegen',
    searchPlaceholder: 'Zoek op naam of merk',
    allColors: 'Alle kleuren',
    allCategories: 'Alle categorieën',
    emptyTitle: 'Nog niets in de kast',
    emptyBody: 'Voeg je eerste kledingstuk of handdoek toe.',
    noMatches: 'Niets gevonden met deze filters.',
    clearFilters: 'Filters wissen',
    all: 'Alles',
    clean: 'Schoon',
    dirty: 'In wasmand',
    toBasket: (name: string) => `${name} in de wasmand`,
    toCloset: (name: string) => `${name} terug naar de kast`,
    count: (n: number) => (n === 1 ? '1 item' : `${n} items`),
    notFound: 'Dit item bestaat niet meer.',
  },

  form: {
    newTitle: 'Nieuw item',
    editTitle: 'Bewerken',
    photo: 'Foto',
    takePhoto: 'Foto maken',
    choosePhoto: 'Kies uit bibliotheek',
    removePhoto: 'Foto verwijderen',
    photoProcessing: 'Foto verwerken…',
    photoError: 'Deze foto kon niet worden gelezen. Probeer een andere.',
    name: 'Naam',
    namePlaceholder: 'Bijv. chino lichtblauw',
    brand: 'Merk',
    category: 'Categorie',
    colorGroup: 'Kleurgroep',
    maxTemp: 'Maximale wastemperatuur',
    maxTempHint: 'Het getal in de wastobbe op het label. Lager wassen mag altijd.',
    noMachine: 'Niet in de machine',
    fabricClass: 'Programma',
    fabricClassHint: 'Wat het label voorschrijft. Streepjes onder de tobbe: één = synthetisch, twee = fijne was.',
    washSeparately: 'Apart wassen',
    washSeparatelyHint:
      'Alleen voor dit stuk zelf, bijvoorbeeld nieuwe kleding die nog afgeeft. De zin "wash dark colors separately" op een label betekent dit niet: dat gaat over sorteren op kleur.',
    bleachAllowed: 'Bleken toegestaan',
    iron: 'Strijken',
    ironUnknown: 'Onbekend',
    ironNo: 'Niet',
    material: 'Materiaal',
    materialPlaceholder: 'Bijv. 98% katoen, 2% elastaan',
    notes: 'Notities',
    refreshInterval: 'Verschoningsritme',
    refreshIntervalHint:
      'Voor handdoeken, theedoeken en beddengoed: na hoeveel dagen wil je ze verschonen? Kleding laat je op "Geen".',
    refreshNone: 'Geen',
    refreshDays: (n: number) => `${n} dagen`,
    refreshEvery: 'Elke',
    refreshEveryUnit: 'dagen',
    lastRefreshed: 'Laatst verschoond',
    lastRefreshedHint: 'Laat leeg als je het niet meer weet.',
    required: 'Nog in te vullen:',
    save: 'Opslaan',
    saving: 'Opslaan…',
    saveError: 'Opslaan is mislukt. Probeer het opnieuw.',
    delete: 'Verwijderen',
    deleteConfirm: (name: string) => `"${name}" definitief verwijderen?`,
    deleteConfirmBody: 'Dit kan niet ongedaan worden gemaakt.',
  },
} as const;

function daysAgo(days: number): string {
  if (days === 0) return 'vandaag';
  if (days === 1) return 'gisteren';
  return `${days} dagen geleden`;
}
