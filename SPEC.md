# SPEC — Wasbeheer-app

Functioneel ontwerp. Dit document beschrijft *wat* de app doet en waarom het zo
gemodelleerd is. Voor stack en werkafspraken zie `CLAUDE.md`.

---

## 1. Probleem

Bij elke wasbeurt moet het label van elk kledingstuk opnieuw opgezocht en gelezen
worden om twee vragen te beantwoorden: op hoeveel graden mag dit, en mag dit samen
met de rest. Labels zijn klein, vervaagd of eruit geknipt. De informatie is statisch
maar wordt steeds opnieuw opgehaald.

## 2. Oplossing

Een eenmalige registratie per textielstuk, daarna een planner die de vuile was
groepeert in veilige ladingen en per lading het concrete machineprogramma noemt.

## 3. Scope

**Wel:**
- Eén gebruiker, geen accounts of eigenaarsvelden
- Kleding én huishoudtextiel (handdoeken, beddengoed, theedoeken)
- Registratie met foto, via camera of fotobibliotheek
- Vuil/schoon-status en draagteller
- Wasladingen samenstellen met temperatuur- en programma-advies
- Vertaling naar de programma's van de eigen wasmachine
- Waslabels uitlezen met AI
- Export en import van alle data als JSON

**Niet:**
- Drogerbeheer. De gebruiker heeft geen droger. Het veld wordt wel vastgelegd
  (labels bevatten die informatie) maar krijgt geen eigen scherm of logica.
- Synchronisatie tussen apparaten. Overdracht gaat via export/import.
- Outfitplanning, garderobestatistiek, duurzaamheidsscores.
- Meerdere huishoudleden.
- Pushmeldingen.

---

## 4. Datamodel

Dexie-database, versie 1. Alle id's zijn `crypto.randomUUID()`.

### 4.1 `TextileItem`

```ts
type ColorGroup = 'white' | 'light' | 'dark' | 'red';
// UI: Wit | Licht | Donker | Rood & fel

type FabricClass = 'cotton' | 'synthetic' | 'delicate' | 'wool' | 'handwash';
// UI: Katoen | Synthetisch | Fijne was | Wol | Handwas
// Oplopend in kwetsbaarheid, zie §6.2

type Category =
  | 'top' | 'bottom' | 'dress' | 'outerwear' | 'knitwear'
  | 'underwear' | 'socks' | 'sportswear' | 'towel' | 'bedding' | 'other';

interface TextileItem {
  id: string;
  name: string;                 // "Uniqlo chino lichtblauw"
  category: Category;
  brand?: string;

  photo?: Blob;                 // thumbnail, zie §7
  labelPhoto?: Blob;            // foto van het waslabel, zie §7

  colorGroup: ColorGroup;
  maxTempC: 30 | 40 | 60 | 95 | null;   // null = geen machinewas
  fabricClass: FabricClass;

  washSeparately: boolean;      // zie §4.2
  bleachAllowed: boolean;
  ironMaxDots: 0 | 1 | 2 | 3 | null;    // 0 = niet strijken
  tumbleDryAllowed: boolean | null;     // vastgelegd, niet gebruikt in UI

  material?: string;            // "98% katoen, 2% elastaan"
  notes?: string;               // vrije tekst van het label

  isDirty: boolean;
  wearCount: number;            // sinds laatste wasbeurt
  lastWashedAt?: number;        // epoch ms

  createdAt: number;
  updatedAt: number;
}
```

### 4.2 Over `washSeparately`

Dit vlaggetje betekent: dit item mag niet met andere items in één lading, ongeacht
kleurgroep of temperatuur. Zet het bij nieuwe kleding die nog afgeeft, en bij items
waarvan het label om aparte behandeling vraagt.

Let op de veelvoorkomende labeltekst *"wash dark colors separately"*. Die staat op
kledingstukken van elke kleur en betekent niet dat dit item apart moet, maar dat
donkere kleuren in het algemeen apart van lichte gewassen moeten worden. Een
lichtblauwe broek met die tekst hoort dus gewoon bij de lichte was en krijgt
`washSeparately: false`. De AI-extractie (§8) moet dit expliciet zo behandelen.

### 4.3 `WashProgram`

De programma's van de eigen wasmachine, ingevoerd in instellingen.

```ts
interface WashProgram {
  id: string;
  name: string;              // exact zoals op de machine: "Katoen Eco"
  fabricClass: FabricClass;  // welke klasse dit programma bedient
  tempOptions: number[];     // instelbare temperaturen, bijv. [20, 30, 40, 60]
  maxSpinRpm?: number;
  durationMin?: number;
  note?: string;
}
```

Bij eerste gebruik wordt een generieke set voorgesteld (Katoen, Katoen Eco,
Synthetisch/Kreukherstellend, Fijne was, Wol/Handwas, Snelwas 30) die de gebruiker
kan aanpassen aan de eigen machine. De programmalijst is volledig bewerkbaar:
toevoegen, hernoemen, verwijderen.

### 4.4 `WashLoad`

Een samengestelde lading. Wordt aangemaakt door de planner en na afloop afgevinkt.

```ts
interface WashLoad {
  id: string;
  itemIds: string[];
  colorGroup: ColorGroup;
  tempC: number;
  programId: string;
  status: 'planned' | 'done';
  createdAt: number;
  completedAt?: number;
}
```

---

## 5. Schermen

1. **Kast** — lijst van alle items met thumbnail. Filteren op kleurgroep,
   categorie, vuil/schoon. Zoeken op naam. Tikken opent detail.
2. **Item toevoegen / bewerken** — foto maken of kiezen, naam, categorie,
   kleurgroep, temperatuur, programmaklasse, vlaggen, notities. Knop "Label scannen"
   die het AI-pad start (§8).
3. **Wasmand** — alle items met `isDirty: true`. Knop "Ladingen samenstellen".
4. **Ladingen** — resultaat van de planner: per lading de items, de temperatuur,
   het aanbevolen programma en eventuele waarschuwingen. Per lading een knop
   "Gewassen" die de items op schoon zet.
5. **Instellingen** — API-key, programmalijst van de wasmachine, export, import,
   opslagstatus (§7.3).

Mobile-first. De app wordt bediend met één hand, staand bij de wasmachine.

---

## 6. De wasplanner

Volledig deterministisch. Geen AI. Implementeren als pure functies in
`src/lib/planner.ts` met unit tests.

### 6.1 Groeperen

**Stap 1.** Items met `washSeparately: true` worden elk een eigen lading van één stuk.

**Stap 2.** De overige items worden verdeeld over de vier kleurgroepen. Kleurgroepen
worden nooit gemengd.

**Stap 3.** Binnen een kleurgroep worden items met `maxTempC: null` afgesplitst naar
een aparte "handwas"-lading, want die mogen niet in de machine.

**Stap 4.** Binnen wat overblijft kan splitsing nodig zijn als de kwetsbaarheden te
ver uiteenlopen, zie 6.3.

### 6.2 Temperatuur en programmaklasse

Voor een lading:

```
tempC       = min(item.maxTempC voor alle items)
fabricClass = de kwetsbaarste fabricClass in de lading
```

Kwetsbaarheidsvolgorde, van ruw naar zacht:

```
cotton (4) > synthetic (3) > delicate (2) > wool (1) > handwash (0)
```

De grondregel: **de temperatuur op een label is een maximum, nooit een minimum.**
Lager wassen is altijd veilig, hoger nooit. Daarom wint het laagste maximum en de
zachtste klasse.

### 6.3 Waarschuwing bij overbescherming

Als de kwetsbaarste klasse meer dan één stap zachter is dan de rest van de lading,
toon dan een waarschuwing dat één item de hele lading omlaag trekt, met de naam van
dat item en het voorstel het apart te wassen. Splits niet automatisch — dat is een
keuze van de gebruiker.

Zelfde logica voor temperatuur: als één item de lading van 60 naar 30 dwingt terwijl
het om handdoeken gaat, meld dat.

### 6.4 Vertaling naar een machineprogramma

Gegeven een lading met `tempC` en `fabricClass`, zoek de geschikte programma's:

```
kandidaat = programma's waarvoor geldt:
    rank(programma.fabricClass) <= rank(lading.fabricClass)
  én min(programma.tempOptions) <= lading.tempC
```

Een zachter programma is altijd veilig, een ruwer nooit. Van de kandidaten wordt het
programma gekozen met de hoogste `rank` die nog toegestaan is — het minst
overdreven zachte programma dat veilig is, want fijnwasprogramma's reinigen minder goed.

De aanbevolen temperatuurinstelling is de hoogste waarde in `tempOptions` die
`<= lading.tempC` is.

Uitvoer: `"Fijne was op 30 °C"`. Alternatieven worden eronder getoond.

Is er geen enkele kandidaat, meld dan dat de machine geen geschikt programma heeft
en adviseer handwas.

---

## 7. Foto's en opslag

### 7.1 Schalen

Camera-afbeeldingen van een iPhone 14 zijn enkele megabytes. Die gaan nooit
ongewijzigd naar IndexedDB.

- **Thumbnail (`photo`)** — langste zijde 320 px, JPEG kwaliteit 0.75. Circa 30–50 KB.
- **Labelfoto (`labelPhoto`)** — langste zijde 1024 px, JPEG kwaliteit 0.8. Groter,
  omdat kleine lettertjes leesbaar moeten blijven. Opslaan is optioneel en
  standaard uit; de gebruiker kan per item kiezen de labelfoto te bewaren.
- **Voor de AI-aanroep** — langste zijde 1024 px, base64. Niet opslaan tenzij hierboven.

Schalen gebeurt in de browser via `canvas`, in `src/lib/image.ts`.

### 7.2 Camera-invoer

```html
<input type="file" accept="image/*" capture="environment">
```

Dit opent op iOS direct de achtercamera. Bied daarnaast een knop zonder `capture`
aan, zodat een bestaande foto uit de bibliotheek gekozen kan worden.

### 7.3 Opslagrisico

WebKit verwijdert alle script-writable storage van een origin — IndexedDB,
localStorage, Cache API — na zeven dagen zonder interactie met de site. Een web-app
die vanaf het beginscherm draait valt buiten die opruiming, maar dat is een
heuristiek en geen garantie.

Gevolgen voor het ontwerp:

1. Bij de eerste keer opslaan, binnen een user gesture, `navigator.storage.persist()`
   aanroepen en de uitkomst met `persisted()` teruglezen.
2. Het instellingenscherm toont de opslagstatus: persistent of niet, en het
   geschatte gebruik via `navigator.storage.estimate()`.
3. Draait de app in Safari in plaats van vanaf het beginscherm, toon dan eenmalig
   een sluitbare melding met de instructie om te installeren.
4. **Data die in Safari is ingevoerd migreert niet mee naar de geïnstalleerde app.**
   Vermeld dit in de installatiemelding.
5. De export naar JSON is geen extraatje maar de back-up. Herinner de gebruiker
   eraan als de laatste export meer dan 30 dagen geleden is.

### 7.4 Export en import

Eén JSON-bestand met alle items, programma's en ladingen. Foto's als base64 data-URI
ingesloten, zodat het bestand op zichzelf staat. Bestandsnaam met datum.

Import vraagt om bevestiging en biedt twee modi: samenvoegen op id, of alles
vervangen.

---

## 8. AI-labelherkenning

### 8.1 Opzet

Gemini Flash via de Google AI Studio API, rechtstreeks aangeroepen vanuit de
browser met een key die de gebruiker zelf in instellingen invoert en die in
IndexedDB staat. Geen proxy, geen backend.

Wat de gebruiker moet weten, te tonen bij het invoerveld voor de key:
- De gratis tier is ruim voldoende (Flash zit rond 15 requests per minuut en 1.500
  per dag), dus dit kost niets.
- Op de gratis tier kan Google invoer en uitvoer gebruiken voor modelverbetering.
- De gratis tier is niet bedoeld voor commercieel gebruik.
- De key verlaat het apparaat niet, behalve richting Google zelf.

### 8.2 Gestructureerde uitvoer

Gebruik `responseSchema` zodat de modeluitvoer gegarandeerd het juiste JSON-formaat
heeft. Nooit vrije tekst parsen.

Schema, één op één met `TextileItem`:

```
maxTempC: integer | null        // 30 | 40 | 60 | 95, null bij "niet machinewassen"
fabricClass: enum               // cotton | synthetic | delicate | wool | handwash
washSeparately: boolean
bleachAllowed: boolean
ironMaxDots: integer | null     // 0..3
tumbleDryAllowed: boolean | null
material: string | null
notes: string | null            // overige labeltekst, letterlijk overgenomen
confidence: enum                // high | medium | low
```

### 8.3 Instructies in de prompt

- Lees zowel de ISO-symbolen als de tekst op het label.
- Het getal in het wasbaksymbool is de **maximum**temperatuur.
- Eén punt in het strijkijzer is laag, twee gemiddeld, drie hoog.
- Een doorgestreept symbool is een verbod.
- Zet `washSeparately` alleen op `true` als het label om aparte behandeling van
  *dit* kledingstuk vraagt. De algemene zin "wash dark colors separately" gaat over
  sorteren op kleur en is géén reden voor `true`. Zie §4.2.
- Bij twijfel over een veld: `null`, en `confidence` op `low`.

### 8.4 Gedrag in de interface

De uitkomst is een **voorstel**, geen invoer. Vul het formulier vooraf in, markeer
de ingevulde velden zichtbaar als afkomstig van de scan, en laat de gebruiker alles
aanpassen voordat er opgeslagen wordt. Bij `confidence: low` een waarschuwing tonen.

`colorGroup` wordt niet door de AI bepaald; zie fase 7.

### 8.5 Foutafhandeling

Netwerkfout, ongeldige key, quota-overschrijding (HTTP 429) en onleesbare foto
krijgen elk een eigen Nederlandse foutmelding met een bruikbare vervolgstap. De app
moet zonder key volledig bruikbaar blijven — handmatig invoeren is het
standaardpad, scannen is een versnelling.

---

## 9. Fasering

Elke fase is afgerond als hij op de iPhone werkt. Niet vooruitbouwen.

| Fase | Inhoud | Klaar als |
|---|---|---|
| 1 | Projectopzet, Tailwind, Dexie, PWA-manifest, deploy naar GitHub Pages | De lege app staat op het beginscherm van de iPhone |
| 2 | Item toevoegen met foto, schalen, opslaan, lijst met filters, bewerken, verwijderen | Tien items ingevoerd en teruggevonden na herstart |
| 3 | Vuil/schoon, draagteller, wasmandscherm | Items kunnen heen en weer tussen kast en wasmand |
| 4 | Programmalijst van de wasmachine in instellingen | Eigen machine ingevoerd |
| 5 | Planner: groeperen, temperatuur, programmavertaling, waarschuwingen, lading afvinken | Een echte wasbeurt is met de app gedraaid |
| 6 | Export en import, opslagstatus, persist-verzoek, installatiemelding | Back-up gemaakt en op de MacBook teruggezet |
| 7 | AI-labelscanner | Een label gescand en correct overgenomen |
| 8 | Optioneel: kleurgroep automatisch afleiden uit de itemfoto | — |

Fase 5 is het hart van de app. Fase 7 is een versnelling, geen voorwaarde.

### Over fase 8

Kleurgroep kan op twee manieren: met dezelfde Gemini-aanroep op de itemfoto, of
gratis en lokaal door de gemiddelde pixelkleur in `canvas` te berekenen en die naar
een van de vier groepen af te bilden op basis van helderheid en verzadiging. De
lokale variant kost geen quota en is een prettig afgebakend stukje logica. Beide
leveren een voorstel dat de gebruiker kan overschrijven.

---

## 10. Openstaande vragen

- Welk merk en model wasmachine? Dan kan de standaardprogrammalijst vooraf ingevuld
  worden in plaats van generiek.
- Moet beddengoed als één item geteld worden of per onderdeel (hoeslaken, dekbedovertrek,
  slopen)? Voorstel: per onderdeel, met de mogelijkheid ze als set te selecteren.
