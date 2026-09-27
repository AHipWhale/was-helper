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
    loads: 'Ladingen',
    refresh: 'Verschonen',
    settings: 'Instellingen',
  },

  loads: {
    title: 'Ladingen',
    emptyTitle: 'Geen ladingen gepland',
    emptyBody: 'Stel ladingen samen vanuit de wasmand.',
    toBasket: 'Naar de wasmand',
    count: (n: number) => (n === 1 ? '1 lading' : `${n} ladingen`),
    handwash: 'Handwas',
    separately: 'Apart',
    machineAdvice: (program: string, tempC: number) => `${program} op ${tempC} °C`,
    handwashAdvice: (maxTempC: number | null) =>
      maxTempC === null ? 'Met de hand wassen' : `Met de hand wassen, max. ${maxTempC} °C`,
    handwashReason: 'Deze items mogen niet in de machine.',
    noProgram: 'Je wasmachine heeft geen programma dat veilig is voor deze lading.',
    alternatives: 'Ook mogelijk:',
    fabricWarning: (names: string, count: number, loadClass: string, restClass: string) =>
      `${names} ${count === 1 ? 'trekt' : 'trekken'} de hele lading omlaag naar ${loadClass}. De rest kan als ${restClass}. Was ${count === 1 ? 'het' : 'ze'} liever apart.`,
    temperatureWarning: (names: string, count: number, from: number, to: number) =>
      `${names} ${count === 1 ? 'dwingt' : 'dwingen'} de lading van ${from} naar ${to} °C. Was ${count === 1 ? 'het' : 'ze'} liever apart.`,
    smallWarning: (n: number) =>
      `Maar ${n} ${n === 1 ? 'item' : 'items'}. Misschien is deze lading de moeite nog niet waard.`,
    split: 'Splits deze lading',
    returnItem: (name: string) => `${name} terug naar de wasmand`,
    washed: 'Gewassen',
    replan: 'Alles opnieuw samenstellen',
    replanHint: 'Voegt alles in de wasmand en in deze ladingen opnieuw samen. Je splitsingen vervallen.',
  },

  settings: {
    title: 'Instellingen',
    machineTitle: 'Wasmachine',
    machineBody: 'De programma\'s van je eigen wasmachine. De planner kiest hieruit.',
    checkNotice: 'Controleer deze lijst tegen de knop op je wasmachine en pas hem aan waar nodig.',
    checkNoticeDetail:
      'De namen op de knop kunnen per bouwjaar en taalinstelling afwijken, en niet alle temperaturen komen letterlijk uit de handleiding.',
    markChecked: 'Lijst gecontroleerd',
    addProgram: 'Programma toevoegen',
    noPrograms: 'Nog geen programma\'s. Voeg de programma\'s van je wasmachine toe.',
    resetPrograms: 'Terugzetten naar startlijst',
    resetConfirm: 'Programmalijst terugzetten naar de startlijst?',
    resetConfirmBody:
      'Al je eigen wijzigingen gaan verloren: aangepaste, toegevoegde en verwijderde programma\'s. Daarna moet je de lijst opnieuw controleren.',
    resetConfirmButton: 'Terugzetten',
  },

  program: {
    newTitle: 'Nieuw programma',
    editTitle: 'Programma bewerken',
    name: 'Naam',
    nameHint: 'Precies zoals op de knop van de machine.',
    namePlaceholder: 'Bijv. Katoen',
    fabricClass: 'Soort was',
    fabricClassHint:
      'De kwetsbaarste was die dit programma veilig aankan. Kies Handwas alleen als de machine echt een programma heeft dat zo heet.',
    temps: 'Temperaturen',
    tempsHint: 'Alle temperaturen die je bij dit programma kunt instellen.',
    spin: 'Maximaal toerental',
    spinUnit: 'toeren',
    duration: 'Duur',
    durationUnit: 'minuten',
    note: 'Opmerking',
    colorGroups: 'Alleen voor kleurgroep',
    colorGroupsHint:
      'Meestal leeg laten. Alleen voor een programma dat bij één kleur hoort, zoals "Donkere was".',
    required: 'Nog in te vullen:',
    problems: { name: 'Naam', tempOptions: 'Temperaturen' },
    save: 'Opslaan',
    saveError: 'Opslaan is mislukt. Probeer het opnieuw.',
    delete: 'Verwijderen',
    deleteConfirm: (name: string) => `Programma "${name}" verwijderen?`,
    deleteConfirmBody: 'Je kunt het later opnieuw toevoegen.',
    notFound: 'Dit programma bestaat niet meer.',
    temp: (t: number) => `${t} °C`,
    tempList: (temps: readonly number[]) => `${temps.join(' · ')} °C`,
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
    plan: 'Ladingen samenstellen',
    plannedBanner: (n: number) => (n === 1 ? '1 lading klaar om te wassen' : `${n} ladingen klaar om te wassen`),
    viewLoads: 'Bekijk',
    allPlanned: 'Alles in de wasmand zit al in een lading.',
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

// "A", "A en B", "A, B en C"
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} en ${names[names.length - 1]}`;
}
