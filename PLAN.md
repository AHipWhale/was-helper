# PLAN — vijf wijzigingen na het eerste gebruik

Opdracht voor Claude Code. Lees eerst `CLAUDE.md`, `SPEC.md` en `DECISIONS.md`.

**Voer de stappen in de genoemde volgorde uit, als losse commits, en stop na elke
stap zodat de eigenaar kan testen.** Stap 5 is de grootste en komt daarom laatst.

**De eigenaar heeft zijn hele kast al ingevoerd.** Elke wijziging moet werken met
bestaande items. Geen enkele stap mag vragen om opnieuw invoeren. Waar een
migratie nodig is, staat dat er expliciet bij.

---

## Stap 0 — Vooraf

Vraag de eigenaar een export te maken voordat je begint. Stap 2 verwijdert
gegevens (zie daar), en de rest raakt bestaande records aan.

Twee nieuwe velden komen erbij (`groupId` in stap 5, `wearsBeforeWash` in stap 3).
Daarom:

- `BACKUP_SCHEMA_VERSION` in `src/lib/backup.ts` gaat van 1 naar 2, maar pas in de
  stap waarin het eerste nieuwe veld landt. Niet vooruit verhogen.
- **Een exportbestand met versie 1 moet blijven importeren.** De nieuwe velden
  zijn optioneel; ontbreken ze, dan gelden de afgeleide standaarden.
- Voeg geen Dexie-index toe voor de nieuwe velden. Groeperen en filteren gebeurt
  in het geheugen op de al geladen itemlijst, dus een versiebump van `db.ts` is
  niet nodig en zou alleen risico toevoegen.

---

## Stap 1 — Foto vergroten in de kast

**Wens:** in de kast op de foto tikken vergroot de foto; op de rest van de rij
tikken gaat nog steeds naar het detailscherm.

### Aanpak

In `ClosetScreen.tsx` zit de `Thumbnail` nu *binnen* de `<Link>` van `ItemRow`.
Een knop binnen een link is ongeldige HTML en gedraagt zich op iOS
onvoorspelbaar, dus de rij moet opnieuw ingedeeld worden:

- De `<li>` blijft de flexcontainer.
- De thumbnail wordt een **zelfstandige `<button>`**, buiten de `<Link>`.
- De `<Link>` omsluit alleen nog het tekstblok en houdt `flex-1`, zodat de hele
  rest van de rij aantikbaar blijft.
- De bestaande wasmand-knop rechts blijft zoals hij is.

Geef de fotoknop een `aria-label` in de stijl van de bestaande labels in
`nl.closet`, bijvoorbeeld "Foto van {naam} vergroten".

### De vergroting

Een eenvoudige overlay, geen nieuwe dependency:

- Volledig scherm, donkere achtergrond, de foto gecentreerd en zo groot als
  past met behoud van verhoudingen.
- De naam van het item eronder, zodat duidelijk is wat je ziet.
- Sluiten kan op drie manieren: tikken op de achtergrond, een sluitknop, en
  Escape.
- Geen `alert`, `confirm` of `prompt`.
- Een item zonder foto heeft geen fotoknop; dan blijft de huidige lege
  thumbnail staan en is hij niet aantikbaar.

### Let op

De opgeslagen foto is 320 px aan de langste zijde (`DECISIONS.md`, 2026-09-26).
Vergroot op een retinascherm wordt dat zichtbaar zacht. Dat is genoeg om te zien
welk kledingstuk het is, en dat is het doel.

**Verhoog de thumbnailgrootte niet.** `DECISIONS.md` waarschuwt daar expliciet
voor in verband met het opslagquotum. Blijkt de scherpte in de praktijk te
krap, dan is een tweede, grotere foto per item de oplossing, en dat is een eigen
beslissing met eigen quotumgevolgen.

---

## Stap 2 — Verschoningsritme alleen bij handdoeken en beddengoed

**Wens:** het verschoningsritme is alleen in te stellen bij beddengoed en
handdoeken.

### Aanpak

Voeg in `src/lib/refresh.ts` één exporteerbare constante toe met de categorieën
die een ritme mogen hebben:

```ts
export const REFRESH_CATEGORIES = ['towel', 'bedding'] as const;
export function allowsRefreshInterval(category: Category): boolean { ... }
```

Eén plek, zodat de eigenaar er later een categorie bij kan zetten zonder te
zoeken. `suggestedRefreshInterval` blijft bestaan en moet consistent zijn met
deze lijst.

Daarna:

- In `ItemFormScreen.tsx` wordt het veld voor het verschoningsritme alleen
  getoond als de gekozen categorie het toestaat.
- Wisselt de gebruiker in het formulier naar een categorie die het niet
  toestaat, dan wordt de waarde gewist in plaats van onzichtbaar bewaard.
- Bij opslaan wordt `refreshIntervalDays` altijd leeggemaakt voor categorieën
  buiten de lijst. Dat is de vangnetregel; vertrouw niet alleen op de interface.

### Migratie — dit verwijdert gegevens

De eigenaar heeft tijdens het testen ritmes op andere categorieën kunnen zetten.
Die items staan nu in het verschoningsoverzicht en zouden na deze wijziging een
ritme hebben dat nergens meer te bewerken is.

Voeg daarom in `src/migrations.ts` een migratie toe naast de bestaande, die bij
het opstarten `refreshIntervalDays` wist op items waarvan de categorie geen ritme
mag hebben. Volg de stijl van `migratePhotoBlobsToBytes`: idempotent, en niets
doen als er niets te wissen is.

**Noem in je antwoord hoeveel items dit raakt**, zodat de eigenaar weet wat er is
veranderd. Een theedoek hoort volgens `DECISIONS.md` als `towel` ingevoerd te
zijn en blijft dus ongemoeid.

---

## Stap 3 — Sokken en ondergoed automatisch naar de wasmand

**Wens:** een onderbroek of paar sokken gaat na één keer dragen automatisch naar
de wasmand.

### Aanpak

Een nieuw optioneel veld op `TextileItem`:

```ts
wearsBeforeWash?: number; // bij deze draagbeurt gaat het item naar de wasmand
```

**De standaard wordt afgeleid, niet opgeslagen.** Een functie in
`src/lib/laundryState.ts` of `src/lib/refresh.ts`-stijl:

```ts
export function wearsBeforeWash(item: Pick<TextileItem, 'category' | 'wearsBeforeWash'>): number | undefined
```

Staat het veld ingevuld, dan geldt dat. Anders geldt de categoriestandaard:
`socks` en `underwear` geven 1, alle andere categorieën geen automatische
verplaatsing.

**Dit is bewust afgeleid en niet gemigreerd.** Daarmee krijgen de bestaande
sokken en onderbroeken van de eigenaar het nieuwe gedrag meteen, zonder dat er
iets aan zijn data verandert. Volg hier dus niet het patroon van
`refreshIntervalDays`, dat wel opgeslagen is.

### De logica

`markWorn` in `src/lib/laundryState.ts` krijgt de drempel erbij en zet `isDirty`
mee op `true` zodra de nieuwe `wearCount` de drempel haalt. Het blijft een pure
functie die een `LaundryPatch` teruggeeft; de beslissing hoort niet in de
interface.

Gevallen die in de tests moeten staan:

- Sok met `wearCount: 0` → na één keer dragen `wearCount: 1` en `isDirty: true`.
- T-shirt zonder drempel → na één keer dragen `wearCount: 1`, `isDirty`
  onveranderd.
- Een item dat al in de wasmand ligt: dragen verandert `isDirty` niet (het staat
  al op `true`) en mag niets stuk maken.
- Een eigen drempel van 3 op een item: pas bij de derde draagbeurt naar de
  wasmand.
- Na wassen staat `wearCount` weer op 0 (`markWashed`), dus de automaat is weer
  geladen. Test dat de cyclus twee keer werkt.

### In het formulier

Een veld voor de drempel, met de categoriestandaard als zichtbare suggestie,
net zoals het verschoningsritme dat doet. De gebruiker moet de automaat ook uit
kunnen zetten op een item dat hem via de categorie zou krijgen; kies daarvoor
een expliciete waarde ("niet automatisch") en niet een leeg veld, want leeg
betekent juist "gebruik de standaard".

### Interface

Als een item automatisch naar de wasmand verhuist, moet dat te merken zijn.
Een korte melding in de bestaande meldingsstijl bij het aantikken van
"gedragen" is genoeg. Verrassend verdwijnen uit de kast is erger dan een extra
regel tekst.

---

## Stap 4 — Wasinstructies overnemen van een ander item

**Wens:** bij veel onderbroeken van één merk met verschillende prints hoeven de
wasinstructies niet elke keer opnieuw ingevuld te worden.

### Aanpak

In `ItemFormScreen.tsx`, naast de bestaande knop "Label scannen", een actie
**"Instellingen overnemen van…"**. Die opent een keuzelijst van bestaande items,
met zoeken op naam zoals de kast dat heeft, en vult daarna het formulier voor.

### Welke velden wel en niet

**Wel overnemen:** `maxTempC`, `fabricClass`, `washSeparately`, `bleachAllowed`,
`ironMaxDots`, `tumbleDryAllowed`, `material`, `brand` en `category`.

**Niet overnemen:** `name`, `photo`, `labelPhoto`, `colorGroup`, en alle
toestandsvelden (`isDirty`, `wearCount`, `lastWashedAt`, `createdAt`). Ook niet
`refreshIntervalDays`, `wearsBeforeWash` of `groupId`.

De reden voor `colorGroup`: de eigenaar noemt juist verschillende prints, dus de
kleurgroep kan afwijken en die bepaalt bij welke was het kledingstuk terechtkomt.
Een fout daar is duurder dan een leeg veld.

### Verder

- Het resultaat is een **voorstel**, net als bij de labelscan: markeer de
  gevulde velden zichtbaar en laat alles aanpasbaar. Hergebruik het patroon van
  `LabelScanPanel` in plaats van iets nieuws te verzinnen.
- Werkt ook in het bewerkformulier van een bestaand item, niet alleen bij nieuw.
- Overnemen voegt het item **niet** toe aan een groep. Dat is stap 5 en een
  andere handeling.
- Het al ingevulde deel van het formulier wordt overschreven door wat er
  overgenomen wordt; zeg dat in de interface voordat het gebeurt, of maak het
  terug te draaien.

---

## Stap 5 — Meerdere exemplaren van hetzelfde item

**Wens:** veel identieke witte sokken, zonder twintig losse regels in de kast,
en kunnen aangeven hoeveel ervan gedragen zijn.

### De keuze: kopieën met een groep, geen aantalveld

De eigenaar stelde een aantalveld voor (`quantity`). Dat is niet de juiste
aanpak hier, en de reden staat in het datamodel.

`WashLoad.itemIds` is een lijst met id's. Met een aantalveld zou één item
gedeeltelijk vuil kunnen zijn, en dan moet een lading niet "item X" maar "3 van
item X" kunnen bevatten. Dat raakt `planLoads`, `splitLoad`, `returnToBasket`,
`completeLoad`, het geschiedenisscherm en de export. Dat is de duurste wijziging
in dit hele plan, met het grootste risico voor de bestaande data.

**Doe het daarom andersom:** één databaserecord per fysiek exemplaar, en groepeer
ze in de weergave. Acht sokken zijn acht items met dezelfde `groupId`, en de kast
toont één kaart met "×8". De planner, de wasmand, de ladingen en de export
blijven precies zoals ze zijn. Drie vuile sokken zijn gewoon drie vuile items,
wat correct is: het zijn drie fysieke dingen die in de trommel gaan.

Leg deze afweging vast in `DECISIONS.md`, inclusief waarom een aantalveld is
afgewezen. Anders komt het voorstel terug.

### Het veld

```ts
groupId?: string; // exemplaren van hetzelfde kledingstuk delen deze waarde
```

Geen index nodig; groeperen gebeurt in het geheugen.

### Kopiëren

Een actie **"Kopie maken"** op het detailscherm van een item, met een aantal
(bijvoorbeeld 1 tot 20).

- De kopie neemt alles over behalve de toestandsvelden: schoon, `wearCount` op 0,
  geen `lastWashedAt`, nieuwe `id`, nieuwe `createdAt`.
- De foto wordt mee gekopieerd als bytes. Een thumbnail is circa 40 KB, dus acht
  sokken kosten ongeveer 320 KB. Dat past binnen het budget uit `DECISIONS.md`,
  maar waarschuw de eigenaar bij grote aantallen in één keer.
- Heeft het bronitem nog geen `groupId`, dan krijgt het er een, en de kopieën
  dezelfde. Zo ontstaat de groep bij de eerste kopie.
- Namen blijven gelijk; nummeren is niet nodig omdat ze als groep getoond worden.
- Alles in één Dexie-transactie.

### De groepskaart in de kast en de wasmand

Groepeer in een **pure functie** in `src/lib/`, met tests, en niet in het scherm.
Werk op de al gefilterde en gesorteerde lijst, zodat `filterItems` ongemoeid
blijft.

De kaart toont:

- De naam met het aantal, bijvoorbeeld "Witte sokken ×8".
- De gedeelde gegevens: kleurgroep, categorie, temperatuur.
- Hoeveel er in de wasmand liggen en hoeveel er gedragen zijn, bijvoorbeeld
  "2 in de wasmand · 1 gedragen".
- De foto van het oudste lid, met dezelfde vergrotingsactie uit stap 1.

Sortering: een groep neemt de plaats in van zijn **oudste** lid bij "op naam",
en van zijn **nieuwste** lid bij "nieuwste eerst". Anders springt een groep door
de lijst zodra je een kopie maakt.

**Als leden van een groep verschillende wasinstructies hebben**, toon dan geen
van beide waarden als gedeeld feit maar een neutrale aanduiding dat de
instellingen verschillen. De planner gebruikt per item de eigen waarden, dus
wassen blijft correct; het is alleen de kaart die niet mag liegen.

### Handelingen op een groep

Eén tik werkt op één exemplaar, want je draagt één paar sokken. Welk exemplaar
dat is, moet deterministisch zijn: maak daar een pure functie van met tests.

- **"Gedragen"** werkt op het schone lid met de laagste `wearCount`, bij gelijke
  stand het oudste. Dat exemplaar kan door stap 3 meteen naar de wasmand gaan.
- **"Naar de wasmand"** met een aantal: werkt op dat aantal schone leden, in
  dezelfde volgorde.
- **"Terug naar de kast"** met een aantal: werkt op vuile leden die nog niet in
  een geplande lading zitten.
- Tikken op de kaart opent een scherm met de losse exemplaren, zodat één
  specifieke sok nog te bereiken is om te bewerken of te verwijderen.
- **"Uit de groep halen"** op een los exemplaar wist zijn `groupId`. Nodig als
  één sok een gat krijgt en apart behandeld moet worden.
- Verdwijnt het laatste lid van een groep, dan is er niets op te ruimen; een
  `groupId` zonder leden bestaat simpelweg niet meer.

### Wat niet verandert

De ladingen en het geschiedenisscherm tonen losse exemplaren, niet groepen. Een
lading is een trommel met fysieke kledingstukken, en daar is één regel per stuk
juist. Doe hier niets aan in deze stap.

---

## Documentatie bijwerken

- **`SPEC.md` §4.1** — de twee nieuwe velden `groupId` en `wearsBeforeWash`.
- **`SPEC.md` §4.5** — dat het verschoningsritme beperkt is tot de categorieën in
  `REFRESH_CATEGORIES`.
- **`SPEC.md` §5** — de groepskaart, het scherm met losse exemplaren, de
  fotovergroting, en "Instellingen overnemen van…".
- **`SPEC.md` §7.4** — schemaversie 2 van de export, en dat versie 1 nog leest.
- **`SPEC.md` §9** — de fasering is af; voeg deze vijf wijzigingen toe als wat er
  ná het eerste echte gebruik is veranderd.
- **`DECISIONS.md`** — per stap de keuze met de reden: waarom kopieën met een
  groep en geen aantalveld, waarom `wearsBeforeWash` afgeleid wordt en niet
  gemigreerd, waarom het verschoningsritme gewist wordt buiten de toegestane
  categorieën, welke velden "overnemen van" wel en niet kopieert, en waarom de
  foto niet groter wordt opgeslagen.
- **`CLAUDE.md`** — alleen aanvullen als er een harde regel bijkomt. Kandidaat:
  dat de planner en de ladingen met losse exemplaren werken en nooit met
  aantallen.

Alle nieuwe teksten in `src/i18n/nl.ts`, niet in de componenten.

Draai na elke stap `npm run typecheck` en `npm test`.
