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
    required: 'Nog in te vullen:',
    save: 'Opslaan',
    saving: 'Opslaan…',
    saveError: 'Opslaan is mislukt. Probeer het opnieuw.',
    delete: 'Verwijderen',
    deleteConfirm: (name: string) => `"${name}" definitief verwijderen?`,
    deleteConfirmBody: 'Dit kan niet ongedaan worden gemaakt.',
  },
} as const;
