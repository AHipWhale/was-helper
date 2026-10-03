// All user-facing text. UI is Dutch, code is English (see CLAUDE.md).

import type { ScanFailure } from '../lib/labelScan';
import type { ProgramFacts } from '../lib/programFacts';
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
    historyLink: 'Geschiedenis',
    historyLinkBody: 'Afgeronde wasbeurten',
  },

  history: {
    title: 'Geschiedenis',
    emptyTitle: 'Nog geen afgeronde wasbeurten',
    emptyBody: 'Zet je een lading op Gewassen, dan verschijnt hij hier.',
    program: (name: string, tempC?: number) => (tempC === undefined ? name : `${name} op ${tempC} °C`),
    deletedProgram: (tempC?: number) =>
      tempC === undefined ? 'Programma inmiddels verwijderd' : `Programma inmiddels verwijderd, op ${tempC} °C`,
    hand: (tempC?: number) => (tempC === undefined ? 'Met de hand' : `Met de hand, max. ${tempC} °C`),
    missing: (n: number) =>
      n === 1 ? '1 item is inmiddels verwijderd' : `${n} items zijn inmiddels verwijderd`,
    showItems: 'Items tonen',
    hideItems: 'Items verbergen',
  },

  settings: {
    title: 'Instellingen',
    machineTitle: 'Wasmachine',
    machineBody: 'De programma\'s van je eigen wasmachine. De planner kiest hieruit.',
    machineRow: 'Programma\'s en temperaturen van je wasmachine',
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

  backup: {
    title: 'Back-up',
    body: 'Er is geen server: je gegevens staan alleen op dit apparaat. De back-up is je vangnet. Bewaar het bestand bijvoorbeeld in Bestanden of iCloud Drive.',
    lastExport: (date: string) => `Laatste back-up: ${date}`,
    neverExported: 'Nog geen back-up gemaakt.',
    export: 'Back-up maken',
    exporting: 'Back-up maken…',
    exported: 'Back-up gemaakt.',
    exportError: 'De back-up kon niet worden gemaakt. Probeer het opnieuw.',
    import: 'Back-up terugzetten',
    importHint: 'Kies een back-upbestand van deze app.',
    preview: (date: string, items: number, programs: number, loads: number) =>
      `Back-up van ${date}: ${items} ${items === 1 ? 'item' : 'items'}, ${programs} ${programs === 1 ? 'programma' : "programma's"}, ${loads} ${loads === 1 ? 'lading' : 'ladingen'}.`,
    merge: 'Samenvoegen',
    mergeHint: 'Wat in de back-up staat, overschrijft hetzelfde item, programma of dezelfde lading hier. De rest op dit apparaat blijft staan.',
    replace: 'Alles vervangen',
    replaceHint: 'Alle items, programma\'s en ladingen op dit apparaat worden vervangen door de back-up.',
    mergeConfirm: 'Back-up samenvoegen met je gegevens?',
    mergeConfirmBody:
      'Items, programma\'s en ladingen uit de back-up overschrijven die met dezelfde id op dit apparaat. Wat alleen hier staat, blijft bestaan.',
    replaceConfirm: 'Alles vervangen door de back-up?',
    replaceConfirmBody:
      'Alle items, programma\'s en ladingen op dit apparaat worden verwijderd en vervangen door de back-up. Dit kan niet ongedaan worden gemaakt.',
    imported: (items: number) => `Back-up teruggezet. Er staan nu ${items} ${items === 1 ? 'item' : 'items'} in de kast.`,
    importFailed: 'Terugzetten is mislukt. Er is niets gewijzigd.',
    errors: {
      empty: 'Dit bestand is leeg. Kies een back-upbestand van deze app.',
      invalidJson: 'Dit bestand kan niet worden gelezen. Het is geen geldig back-upbestand.',
      wrongFormat: 'Dit is geen back-up van deze app. Kies een bestand dat begint met "wasbeheer-backup".',
      newerVersion: (version: number) =>
        `Deze back-up komt uit een nieuwere versie van de app (versie ${version}). Werk de app bij en probeer het opnieuw.`,
      invalidData: 'Deze back-up is beschadigd of onvolledig en kan niet worden teruggezet.',
      readFailed: 'Het bestand kon niet worden geopend. Probeer het opnieuw.',
    },
    nothingChanged: 'Je gegevens zijn niet gewijzigd.',
    detail: (detail: string) => `Technisch detail: ${detail}`,
    reminderNever: 'Je hebt nog geen back-up gemaakt.',
    reminderOld: (days: number) => `Je laatste back-up is ${days} dagen oud.`,
    reminderAction: 'Nu maken',
    clearAll: 'Alle kleding en wasbeurten verwijderen',
    clearAllHint:
      'Voor opnieuw beginnen met een lege kast. De programmalijst en je API-key blijven staan. Maak eerst een back-up met de knop hierboven als je iets wilt kunnen terughalen.',
    clearAllConfirm: 'Alle kleding en wasbeurten verwijderen?',
    clearAllConfirmBody:
      'Alle kledingstukken en huishoudtextiel met hun foto\'s verdwijnen, net als de wasmand, de geplande ladingen en de hele washistorie. De programmalijst van je wasmachine, je API-key en je andere instellingen blijven staan. Dit kan niet ongedaan worden gemaakt. Wil je iets kunnen terughalen, maak dan eerst een back-up met "Back-up maken".',
    clearAllButton: 'Alles verwijderen',
    cleared: 'Alle kleding en wasbeurten zijn verwijderd. De programmalijst en je API-key zijn bewaard.',
    clearFailed: 'Verwijderen is mislukt. Er is niets gewijzigd.',
  },

  ai: {
    title: 'Labels scannen',
    body: 'Met een eigen API-key van Google AI Studio kan de app een foto van een waslabel uitlezen en het formulier alvast invullen. Zonder key werkt alles gewoon; je vult dan alles zelf in.',
    facts: [
      'De gratis versie kost niets. Hoeveel scans per dag erin passen, hangt af van het model; zie hieronder.',
      'Bij de gratis versie mag Google je labelfoto\'s en de uitkomst gebruiken om zijn modellen te verbeteren.',
      'De gratis versie is niet bedoeld voor commercieel gebruik.',
      'De key blijft op dit apparaat en gaat alleen naar Google zelf.',
    ],
    sharedOrigin: (host: string) =>
      `De key wordt alleen op dit apparaat bewaard, in de browser zelf. Hij wordt niet naar ${host} of een andere server gestuurd, alleen naar Google als je scant. Wel kunnen andere apps die ook op ${host} draaien, op dit apparaat bij de key.`,
    getKey: 'Een key maak je aan op aistudio.google.com, onder "Get API key".',
    keyLabel: 'API-key',
    keySet: 'Er is een key ingesteld.',
    keyPlaceholder: 'Plak hier je key',
    save: 'Key opslaan',
    saved: 'Key opgeslagen.',
    test: 'Test de key',
    testing: 'Testen…',
    testOk: (model: string) => `De key werkt. Model ${model} is bereikbaar.`,
    modelTitle: 'Model',
    modelWhyDefault:
      'Flash Lite is de standaard. Elke scan is een voorstel dat je nakijkt, dus een lichter model kost hooguit wat correcties en geen verkeerde data. De daglimiet maakt het verschil tussen één avond en vier avonden je kast invoeren.',
    models: {
      'gemini-3.5-flash-lite': { name: 'Gemini 3.5 Flash Lite', description: 'Standaard. Sneller en lichter.' },
      'gemini-3.8-flash': {
        name: 'Gemini 3.8 Flash',
        description:
          'Sterker model, maar met een veel lagere daglimiet: genoeg voor af en toe een scan, te weinig om een hele garderobe in te voeren.',
      },
    } as Record<string, { name: string; description: string } | undefined>,
    limits: (perMinute: number, perDay: number) => `Gratis: ${perMinute} scans per minuut, ${perDay} per dag.`,
    limitsNote: (asOf: string) =>
      `De limieten zijn die van de gratis versie, per ${asOf}. Ze gelden per project en kunnen veranderen. De actuele limieten staan in Google AI Studio:`,
    limitsLink: 'aistudio.google.com',
    customModel: 'Ander model',
    customModelHint:
      'Vul de exacte modelnaam uit Google AI Studio in, bijvoorbeeld als een model is uitgefaseerd of er een nieuw is. Limieten zijn dan niet bekend in de app.',
    customModelPlaceholder: 'bijv. gemini-4.0-flash',
    customModelSave: 'Model gebruiken',
    customModelInvalid: 'Een modelnaam bestaat alleen uit kleine letters, cijfers, punten en streepjes, zonder spaties.',
    modelSaved: (model: string) => `Model ingesteld: ${model}. Gebruik "Test de key" om te controleren of Google het kent.`,
    remove: 'Key verwijderen',
    removed: 'Key verwijderd. Scannen staat uit; handmatig invoeren werkt gewoon.',
    failures: {
      network: 'Geen verbinding met Google. Controleer je internetverbinding en probeer het opnieuw.',
      invalidKey: 'Google accepteert deze API-key niet. Controleer de key in Instellingen, of maak een nieuwe aan op aistudio.google.com.',
      quota: 'De gratis limiet van Google is even bereikt. Wacht een minuut en probeer het opnieuw, of vul het formulier zelf in.',
      unreadable: 'Het label is op deze foto niet te lezen. Maak een nieuwe foto: dichtbij, recht van voren, scherp en met genoeg licht.',
      modelNotFound: (model: string) =>
        `Google kent het model "${model}" niet (meer). De modelnaam is mogelijk verouderd. Kies een ander model bij Instellingen › Labels scannen.`,
      unavailable: 'Google is even niet bereikbaar of overbelast. Probeer het over een paar minuten opnieuw.',
      unexpected: 'Er ging iets mis bij het scannen. Probeer het opnieuw, of vul het formulier zelf in.',
    },
  },

  groups: {
    times: (name: string, n: number) => `${name} ×${n}`,
    mixedSettings: 'Instellingen verschillen per exemplaar',
    status: (inBasket: number, worn: number) =>
      [inBasket > 0 ? `${inBasket} in de wasmand` : '', worn > 0 ? `${worn} gedragen` : ''].filter(Boolean).join(' · '),
    allClean: 'Alles schoon en ongedragen',
    open: (name: string) => `${name}, groep openen`,
    title: 'Exemplaren',
    notFound: 'Deze groep bestaat niet meer.',
    single: 'Er is nog maar één exemplaar over; het staat weer als los item in de kast.',
    openSingle: 'Naar het item',
    wear: 'Gedragen',
    wearHint: 'Eén tik is één exemplaar: het schone exemplaar dat het minst gedragen is.',
    wore: (name: string) => `Eén exemplaar van ${name} gedragen.`,
    woreToBasket: (name: string) => `Eén exemplaar van ${name} gedragen en vanzelf naar de wasmand gegaan.`,
    noneClean: 'Geen schoon exemplaar meer: alles ligt in de wasmand.',
    toBasket: 'Naar de wasmand',
    toCloset: 'Terug naar de kast',
    movedToBasket: (n: number) => (n === 1 ? '1 exemplaar naar de wasmand.' : `${n} exemplaren naar de wasmand.`),
    movedToCloset: (n: number) => (n === 1 ? '1 exemplaar terug naar de kast.' : `${n} exemplaren terug naar de kast.`),
    closetHint: 'Exemplaren in een geplande lading blijven daar tot ze gewassen zijn of uit de lading worden gehaald.',
    members: 'Losse exemplaren',
    memberStatus: (isDirty: boolean, wearCount: number) =>
      isDirty ? 'In de wasmand' : wearCount > 0 ? `${wearCount}× gedragen` : 'Schoon',
    washedAll: (n: number) => (n === 1 ? 'Gewassen' : `${n} gewassen`),
    partOfGroup: (n: number) => `Hoort bij een groep van ${n} gelijke exemplaren.`,
    toGroup: 'Naar de groep',
    takeOut: 'Uit de groep halen',
    takeOutHint: 'Bijvoorbeeld als dit exemplaar een gat heeft en apart behandeld moet worden.',
    takenOut: 'Uit de groep gehaald. Dit exemplaar staat nu als los item in de kast.',
    copyTitle: 'Kopie maken',
    copyHint: 'Meer van precies dit kledingstuk, zoals gelijke sokken? Kopieën worden in de kast als één groep getoond.',
    copyCount: 'Aantal',
    copyButton: (n: number) => (n === 1 ? '1 kopie maken' : `${n} kopieën maken`),
    copySize: (size: string) => `Kost ongeveer ${size} opslag voor de foto's.`,
    copyLarge: (n: number, size: string) =>
      `Dat zijn ${n} kopieën in één keer, samen ongeveer ${size} aan foto's. Dat past, maar maak er niet meer dan nodig.`,
    copied: (n: number) => (n === 1 ? '1 kopie gemaakt.' : `${n} kopieën gemaakt.`),
    decrease: 'Minder',
    increase: 'Meer',
  },

  copy: {
    title: 'Instellingen overnemen',
    hint: 'Hetzelfde kledingstuk in een andere print of kleur? Neem de wasinstructies over van een item dat je al hebt.',
    open: 'Instellingen overnemen van…',
    pickerTitle: 'Overnemen van…',
    overwriteWarning:
      'Categorie, merk, materiaal en de wasinstructies in het formulier worden vervangen door die van het item dat je kiest. Naam, foto en kleurgroep blijven staan. Je kunt het daarna ongedaan maken.',
    done: (name: string) =>
      `Overgenomen van "${name}". Controleer de gemarkeerde velden; de kleurgroep kies je zelf.`,
    undo: 'Ongedaan maken',
    fromCopy: 'overgenomen',
  },

  scan: {
    title: 'Label scannen',
    hint: 'Maak een foto van het waslabel. De app vult het formulier in; jij controleert het.',
    withItemPhoto: 'De foto van het kledingstuk gaat mee, voor een voorstel voor naam, categorie en kleurgroep.',
    withoutItemPhoto:
      'Tip: voeg eerst hierboven een foto van het kledingstuk toe. Dan stelt de scan ook naam, categorie en kleurgroep voor.',
    takePhoto: 'Label fotograferen',
    choosePhoto: 'Uit bibliotheek',
    again: 'Opnieuw scannen',
    scanning: 'Label lezen…',
    photoError: 'Deze foto kon niet worden geopend. Probeer een andere.',
    filled: (n: number) =>
      `${n} ${n === 1 ? 'veld' : 'velden'} ingevuld vanuit de scan. Controleer de gemarkeerde velden voordat je opslaat.`,
    lowConfidence:
      'De scan is onzeker. Vergelijk de gemarkeerde velden zelf met het label; vooral de temperatuur.',
    fromScan: 'uit scan',
    scannedWith: (model: string) => `Gescand met ${model}`,
    keepLabelPhoto: 'Labelfoto bij dit item bewaren',
    labelPhoto: 'Labelfoto',
    removeLabelPhoto: 'Labelfoto verwijderen',
  },

  storage: {
    title: 'Opslag',
    persistent: 'Permanente opslag: aan',
    notPersistent: 'Permanente opslag: uit',
    unknown: 'Permanente opslag: onbekend in deze browser',
    notPersistentBody:
      'De browser mag je gegevens opruimen, bijvoorbeeld als je de app een week niet opent. Zet de app op je beginscherm en maak regelmatig een back-up.',
    request: 'Permanente opslag aanvragen',
    requestDenied: 'De browser heeft het verzoek niet toegekend. Vanaf het beginscherm lukt het vaker.',
    usage: (used: string, quota: string) => `${used} van ${quota} in gebruik`,
    originNote: (host: string) =>
      `Dit getal geldt voor alles op ${host}, dus ook voor andere apps op hetzelfde adres, niet alleen voor deze app.`,
  },

  install: {
    title: 'Zet de app op je beginscherm',
    iosSteps: 'Tik in Safari op de deelknop en kies "Zet op beginscherm".',
    otherSteps: 'In Safari op de Mac: Archief › Voeg toe aan Dock. In Chrome: de installeerknop in de adresbalk.',
    why: 'In de browser kan je gegevens na zeven dagen zonder gebruik verdwijnen. Vanaf het beginscherm is dat veel minder waarschijnlijk.',
    noMigration:
      'Let op: wat je hier in de browser invoert, gaat niet vanzelf mee naar de app op het beginscherm. Maak eerst een back-up en zet die daar terug.',
    dismiss: 'Sluiten',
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
    autoBasketRule: (n: number) =>
      n === 1 ? 'Gaat na 1× dragen vanzelf naar de wasmand.' : `Gaat na ${n}× dragen vanzelf naar de wasmand.`,
    autoBasketDone: (n: number) =>
      `Na ${n}× dragen is dit vanzelf naar de wasmand gegaan. Toch nog schoon? Tik op "Terug naar kast".`,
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
    clearedNotice: (count: number, names: string) =>
      `Een verschoningsritme kan nu alleen nog bij handdoeken en beddengoed. Daarom is het ritme gewist bij ${
        count === 1 ? '1 item' : `${count} items`
      }: ${names}. De rest van ${count === 1 ? 'dat item' : 'die items'} is niet veranderd.`,
    clearedNoticeDismiss: 'Begrepen',
    setDate: 'Datum invullen',
  },

  detail: {
    edit: 'Bewerken',
  },

  photoViewer: {
    close: 'Sluiten',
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
    sortLabel: 'Sorteren',
    sortNewest: 'Nieuwste eerst',
    sortName: 'Op naam',
    groupByCategory: 'Per categorie',
    all: 'Alles',
    clean: 'Schoon',
    dirty: 'In wasmand',
    toBasket: (name: string) => `${name} in de wasmand`,
    toCloset: (name: string) => `${name} terug naar de kast`,
    enlargePhoto: (name: string) => `Foto van ${name} vergroten`,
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
    refreshIntervalHint: 'Na hoeveel dagen wil je dit verschonen? Een theedoek voer je in als handdoek.',
    refreshNone: 'Geen',
    refreshDays: (n: number) => `${n} dagen`,
    refreshEvery: 'Elke',
    refreshEveryUnit: 'dagen',
    autoBasket: 'Automatisch naar de wasmand',
    autoBasketDefault: 'Standaard',
    autoBasketOff: 'Niet automatisch',
    autoBasketAfter: (n: number) => `Na ${n}×`,
    autoBasketAfterPrefix: 'Na',
    autoBasketAfterSuffix: 'keer dragen',
    autoBasketHintNoCategory: 'Na hoeveel keer dragen gaat dit vanzelf naar de wasmand? Kies eerst een categorie om de standaard te zien.',
    autoBasketHintDefault: (category: string, n: number) =>
      `Standaard voor ${category}: na ${n}× dragen vanzelf naar de wasmand.`,
    autoBasketHintNone: (category: string) =>
      `Standaard voor ${category}: niet automatisch. Kies een aantal als je dat wel wilt.`,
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

// "27 september 2026"
export function formatDate(epochMs: number): string {
  return new Date(epochMs).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
}

// "12,3 MB"
export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  return `${value.toLocaleString('nl-NL', { maximumFractionDigits: unit === 0 ? 0 : 1 })} ${units[unit]}`;
}

// One Dutch message with a next step per scan failure (SPEC.md §8.5).
export function scanFailureText(failure: ScanFailure, model: string): string {
  const f = nl.ai.failures;
  return failure === 'modelNotFound' ? f.modelNotFound(model) : f[failure];
}

// Display name of a model: the known name, or the id for a typed-in model.
export function modelName(id: string): string {
  return nl.ai.models[id]?.name ?? id;
}

// "2 u 17", "2 u", "30 min"
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} u` : `${h} u ${String(m).padStart(2, '0')}`;
}

const kWh = (value: number) => value.toLocaleString('nl-NL', { maximumFractionDigits: 2 });
const liters = (value: number) => Math.round(value).toLocaleString('nl-NL');
const range = (values: number[], format: (v: number) => string) => {
  const low = format(Math.min(...values));
  const high = format(Math.max(...values));
  return low === high ? low : `${low}–${high}`;
};

// Duration and consumption next to a program advice, e.g.
// "± 2 u 17 · 0,25 kWh · 84 L". The duration is shown as an approximation,
// because the real duration depends on temperature and load.
export function formatProgramFacts(facts: ProgramFacts): string {
  switch (facts.kind) {
    case 'measured': {
      const { durationMinutes, energyKWh, waterLiters } = facts.measurement;
      return `± ${formatDuration(durationMinutes)} · ${kWh(energyKWh)} kWh · ${liters(waterLiters)} L`;
    }
    case 'byLoad': {
      const ms = facts.measurements;
      const durations = ms.map((m) => m.durationMinutes);
      const loads = ms.map((m) => m.loadKg);
      return (
        `${formatDuration(Math.min(...durations))} tot ${formatDuration(Math.max(...durations))}, ` +
        `afhankelijk van de vulling (${range(loads, String)} kg) · ` +
        `${range(ms.map((m) => m.energyKWh), kWh)} kWh · ${range(ms.map((m) => m.waterLiters), liters)} L`
      );
    }
    case 'own':
      return `± ${formatDuration(facts.durationMinutes)} · eigen waarde, niet uit de handleiding`;
  }
}

// "27 september 2026, 14:30"
export function formatDateTime(epochMs: number): string {
  const d = new Date(epochMs);
  const time = d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  return `${formatDate(epochMs)}, ${time}`;
}
