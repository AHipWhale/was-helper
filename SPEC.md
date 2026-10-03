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

  photo?: ArrayBuffer;          // thumbnail als JPEG-bytes, zie §7
  labelPhoto?: ArrayBuffer;     // foto van het waslabel als JPEG-bytes, zie §7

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

  refreshIntervalDays?: number; // zie §4.5

  wearsBeforeWash?: number;     // zie hieronder
  groupId?: string;             // exemplaren van hetzelfde kledingstuk, zie hieronder

  createdAt: number;
  updatedAt: number;
}
```

**`wearsBeforeWash`** bepaalt bij welke draagbeurt een item vanzelf naar de wasmand
gaat. Leeg betekent de standaard van de categorie: sokken en ondergoed na 1×, de
andere categorieën niet automatisch. `0` betekent "niet automatisch", ook bij sokken
en ondergoed. Een getal betekent: bij dat aantal draagbeurten. De standaard wordt
afgeleid (`wearsBeforeWash()` in `src/lib/laundryState.ts`) en niet opgeslagen. Zo
krijgen bestaande items het gedrag zonder migratie. "Gedragen" verplaatst een item
alleen van de kast naar de wasmand, nooit andersom, en het detailscherm meldt het als
dat gebeurt.

**`groupId`**: meerdere gelijke exemplaren (acht witte sokken) zijn elk een eigen
item met dezelfde `groupId`. Er is bewust geen aantalveld. De planner, de wasmand,
de ladingen, de geschiedenis en de export werken met losse exemplaren. Alleen de kast
en de wasmand tonen een groep als één kaart (§5). Een groep bestaat zolang minstens
twee items dezelfde `groupId` hebben; één overgebleven exemplaar verschijnt als
gewoon item. Geen index, groeperen gebeurt in het geheugen.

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
  durationMin?: number;      // eigen waarneming, bijv. van het display; zie §4.6
  preferredColorGroups?: ColorGroup[];  // zie hieronder
  note?: string;
  referenceKey?: ProgramReferenceKey;   // koppeling naar de handleiding, zie §4.6
}
```

`preferredColorGroups` is een voorkeurshint, geen beperking. Sommige machines hebben
een programma dat direct met een kleurgroep correspondeert, zoals LG's "Donkere was".
Komt de kleurgroep van een lading voor in dit veld, dan krijgt dat programma voorrang
boven een even geschikt algemeen programma. Is het veld leeg, dan geldt het programma
voor alle kleurgroepen.

**Deze machine heeft geen kleurgebonden programma** (zie de startlijst hieronder), dus
het veld blijft in de praktijk leeg. Het mechanisme blijft in het datamodel omdat het
gratis is en bij een volgende machine wel van pas kan komen. Bouw er geen zichtbare
interface rond; het is een optioneel veld in het programmaformulier, niets meer.

De programmalijst is volledig bewerkbaar: toevoegen, hernoemen, verwijderen,
temperatuuropties aanpassen.

#### Startlijst — LG GC3M108N3

De machine is een LG GC3M108N3: voorlader, 8 kg, 1400 toeren, Inverter Direct Drive,
met ThinQ maar zonder stoom.

**De namen en de volgorde komen van de programmaknop van de machine zelf**, afgelezen
door de eigenaar. Namen uit specificatietabellen van webshops kloppen niet met de
knop en horen hier niet; zie DECISIONS.md.

Op de knop staat, in deze volgorde: Katoen · Eco 40-60 · Mix · Synthetisch · Extra
verzorging · Sportkleding · Delicaat · Wol · Snelwas 30 · Spoelen + Centrifugeren.

Wat deze machine **niet** heeft: Donkere was, Dekbed, Anti-Allergie, Stoom,
TurboWash, Download-programma, en geen aparte stand Intensief (dat is een optie
bovenop Katoen, zie §4.6). Bouw daar dus niets op.

| Programma | fabricClass | tempOptions | Opmerking |
|---|---|---|---|
| Katoen | cotton | 20, 30, 40, 60, 95 | handdoeken en beddengoed |
| Eco 40-60 | cotton | 40, 60 | vast programma, lange duur |
| Mix | synthetic | 20, 30, 40 | |
| Synthetisch | synthetic | 20, 30, 40 | |
| Extra verzorging | cotton | 40, 60 | babysymbool op de knop |
| Sportkleding | synthetic | 20, 30, 40 | |
| Delicaat | delicate | 20, 30 | |
| Wol | wool | 20, 30 | |
| Snelwas 30 | synthetic | 20, 30 | kleine, licht vuile lading |

De namen staan vast. De temperatuurbereiken zijn nog een aanname, behalve waar de
referentiedata uit de handleiding ze bevestigt (§4.6, zie §11).

Toon bij eerste gebruik alsnog: *"Controleer deze lijst tegen de knop op je
wasmachine en pas hem aan waar nodig."* De temperatuurbereiken komen niet allemaal
uit de handleiding, en de namen op de knop kunnen per bouwjaar en per
taalinstelling afwijken.

**Let op: er is geen Handwas-programma.** De machine heeft alleen Wol. Dat betekent
dat een lading met `fabricClass: 'handwash'` geen enkele kandidaat oplevert in §6.4,
waardoor de planner correct doorverwijst naar handwas in de wasbak. Dat is gewenst
gedrag, geen bug — repareer het niet door Wol als handwas-programma te registreren.

**Spoelen + Centrifugeren en Trommelreiniging zijn geen wasprogramma's** maar
nabehandelingen. Ze staan niet in de startlijst, en de planner mag ze nooit als
kandidaat voorstellen: ze wassen niet. Spoelen + Centrifugeren staat wel op de knop,
maar hoort daarom niet in de lijst. Zet ze er ook niet in "voor de volledigheid".

### 4.4 `WashLoad`

Een samengestelde lading. Wordt aangemaakt door de planner en na afloop afgevinkt.

```ts
interface WashLoad {
  id: string;
  itemIds: string[];
  colorGroup: ColorGroup;
  handwash: boolean;         // items die niet in de machine mogen, zie §6.1
  status: 'planned' | 'done';
  createdAt: number;
  completedAt?: number;
  tempC?: number;            // vastgelegd bij afvinken
  programId?: string;        // vastgelegd bij afvinken; leeg bij handwas
}
```

Zolang een lading gepland is, worden temperatuur, programma en waarschuwingen
live berekend uit de huidige items en programma's. Pas bij "Gewassen" worden de
gebruikte temperatuur en het programma vastgelegd. Zo verwijst een geplande lading
nooit naar een programma dat intussen verwijderd of teruggezet is.

Een geplande lading bevat alleen items die vuil en ongewijzigd zijn sinds het
plannen. Wordt een item bewerkt, gewassen, teruggezet naar de kast of verwijderd,
dan verlaat het zijn lading. Een lege lading verdwijnt.

### 4.5 Verschoningsritme

Handdoeken en beddengoed werken anders dan kleding. Je "draagt" ze niet, je gebruikt
ze continu, en ze gaan direct na het wassen weer terug op het bed of aan het haakje.
De vuil/schoon-cyclus van §4.1 past daar slecht op. Wat je wilt weten is: *hoe lang
is het geleden dat ik dit verschoond heb, en is het weer tijd?*

Daarvoor is `refreshIntervalDays`. Staat het veld ingevuld, dan doet het item mee in
het verschoningsoverzicht (§5, scherm 6).

**Alleen handdoeken en beddengoed.** Een ritme kan alleen bij de categorieën in
`REFRESH_CATEGORIES` (`src/lib/refresh.ts`), nu `towel` en `bedding`. Een theedoek
is een `towel`. Het formulier toont het veld alleen bij die categorieën. Wisselt de
gebruiker naar een andere categorie, dan wordt het ritme gewist in plaats van
onzichtbaar bewaard. Bij opslaan en bij het terugzetten van een back-up wordt een
ritme buiten deze categorieën altijd leeggemaakt. Bij het opstarten wist een
migratie zulke ritmes uit eerder ingevoerde data, en de kast meldt eenmalig bij
welke items dat gebeurd is.

Standaardvoorstellen bij het aanmaken:

- Handdoek: 7 dagen
- Beddengoed: 14 dagen
- Theedoek: 4 dagen

Alle drie zijn voorstellen die de gebruiker per item kan overschrijven. Is het veld
leeg, dan gedraagt het item zich als gewone kleding.

Berekening: `dagenGeleden = (nu - lastWashedAt) / dag`. Status:

- `< interval` → op tijd
- `>= interval` → tijd om te verschonen
- `>= interval * 1.5` → ruim over tijd, opvallender tonen
- `lastWashedAt` ontbreekt → onbekend, vraag de gebruiker een datum in te vullen

Twee manieren om de teller te resetten:

1. Via de planner, als het item in een afgevinkte lading zat.
2. Via een knop **"Verschoond"** op het item zelf, die `lastWashedAt` op nu zet en
   `isDirty` op `false`. Nodig omdat beddengoed vaak gewassen wordt zonder dat het
   ooit via de wasmand loopt.

Daarnaast moet `lastWashedAt` handmatig op een datum in het verleden gezet kunnen
worden, zodat de gebruiker bij het invoeren van een item meteen kan vastleggen
wanneer het voor het laatst verschoond is.

Sets (dekbedovertrek, hoeslaken, slopen) worden niet als entiteit gemodelleerd. De
gebruiker voert ze als losse items in, of als één item "Beddengoed blauw" als hij ze
toch altijd samen wast. Dat is een invoerkeuze, geen datamodel.

### 4.6 Referentiedata uit de handleiding

De programmatabel uit de handleiding van de LG GC3M108N3 (onder "algemene
programma's") staat als vaste referentiedata in `src/lib/programReference.ts`.
Er zijn nog geen features op gebouwd; het gaat nu alleen om het correct vastleggen.

**Losstaand van `WashProgram`.** `WashProgram` is door de gebruiker te bewerken; deze
metingen komen uit de handleiding en staan vast. Ze zijn daarom geen velden op het
programma. De koppeling loopt via `WashProgram.referenceKey`, gezet op de startlijst:

| Programma in de startlijst | referenceKey | Rijen in de handleiding |
|---|---|---|
| Katoen | `lg-gc3m108n3/cotton` | Katoen 20 ℃, Katoen 60 ℃, Katoen 40 ℃ + Intensief |
| Eco 40-60 | `lg-gc3m108n3/eco-40-60` | Eco 40-60 (vol), (helft), (kwart) |
| Mix | `lg-gc3m108n3/mix` | Mix |
| Snelwas 30 | `lg-gc3m108n3/snelwas-30` | Snelwas 30 |

De overige programma's hebben geen rij in de tabel en geen `referenceKey`. De
koppeling gaat nooit op naam, want de gebruiker kan programma's hernoemen. Het
programmaformulier toont het veld niet en bewaart het bij opslaan, zodat de
koppeling een rename overleeft. Een zelf toegevoegd programma heeft geen koppeling.

**Eén rij per meting**, met de kolommen letterlijk uit de handleiding:

| Veld | Kolom | Betekenis volgens de handleiding |
|---|---|---|
| `loadKg` | kg | geladen wasgoed |
| `duration`, `durationMinutes` | u:mm | programmaduur, als notatie en als minuten |
| `energyKWh` | kWh | energieverbruik |
| `waterLiters` | Liters | waterverbruik |
| `reachedTempC` | ℃ | maximumtemperatuur in het behandelde wasgoed |
| `maxSpinRpm` | rpm | selecteerbare maximale centrifugeersnelheid |
| `residualMoisturePercent` | % | vocht over aan het einde van de centrifugefase |

Daarnaast `settingTempC` (de ingestelde temperatuur, alleen als de handleiding die
noemt: Katoen 20, 60 en 40; anders `null`) en `option` (`'intensive'` bij "Katoen
40 ℃ + Intensief").

**De ℃-kolom is geen instelling.** Het is de temperatuur die het wasgoed feitelijk
bereikt. Eco 40-60 wordt ingesteld als 40 of 60 en bereikt 45 °C, Katoen 60
bereikt 53 °C. Deze waarde komt nooit in `tempOptions`, en de planner rekent er
niet mee. Daarom heet het veld `reachedTempC` en niet `tempC`.

**Letterlijk, zonder interpolatie.** Waarden zijn overgenomen zoals gedrukt, ook de
1360 rpm bij Eco 40-60 (helft) en (kwart) tegenover 1350 elders. Als dat een fout in
de handleiding is, staat dat als opmerking in de code en niet als stille correctie.
Een combinatie die niet in de tabel staat, zoals Katoen op 40 °C zonder Intensief,
is onbekend en wordt niet uit 20 en 60 berekend.

**Handleiding versus eigen waarneming.** `WashProgram.durationMin` blijft bestaan
voor programma's die niet in de tabel staan, waar de eigenaar de duur van het
display afleest. Referentiedata komt uit de handleiding, `durationMin` is een eigen
waarneming. Die twee worden niet gemengd.

**Eco 40-60** reinigt volgens de handleiding normaal vuil katoen wasgoed dat volgens
de verklaring wasbaar is bij 40 °C of 60 °C, in dezelfde cyclus, en maakt de
naleving van EU-verordening 2019/2023 (ecodesign) meetbaar. Het is gemeten bij
volle, halve en kwart belading.

**Belading per programma.** Mix staat op 4 kg en Snelwas 30 op 2 kg, niet de volle
8 kg van de machine. De eigenaar leest dat als de maximale belading van die
programma's. Bij Eco 40-60 zijn 4 en 2 kg meetpunten bij een halve en kwart lading,
geen maximum. Er is nog niets op gebouwd; zie §11 over vulgewicht.

---

## 5. Schermen

1. **Kast** — lijst van alle items met thumbnail. Filteren op kleurgroep,
   categorie, vuil/schoon. Zoeken op naam. Tikken opent detail.
   - Gelijke exemplaren (zelfde `groupId`) staan als één kaart: "Witte sok ×8", met
     de gedeelde kleurgroep, categorie en temperatuur, en hoeveel er in de wasmand
     liggen en gedragen zijn. Verschillen de exemplaren in wasinstellingen, dan
     toont de kaart "Instellingen verschillen per exemplaar" in plaats van een
     gedeelde waarde. Foto en naam zijn die van het oudste exemplaar. Een groep
     staat op de plek van zijn oudste exemplaar bij "Op naam" en van zijn nieuwste
     bij "Nieuwste eerst". Tikken op de kaart opent het groepsscherm.
   - Tikken op de foto vergroot hem schermvullend, met de naam eronder. Sluiten
     kan door op de achtergrond te tikken, met de sluitknop of met Escape. Tikken op
     de rest van de rij opent nog steeds het detailscherm. Een item zonder foto
     heeft geen vergrootknop.
   - Sorteren: "Nieuwste eerst" (standaard, op `createdAt` aflopend, want tijdens het
     invoeren van een garderobe wil je zien wat je net hebt toegevoegd) of "Op naam"
     (alfabetisch).
   - "Per categorie": een aan/uit-schakelaar die met beide sorteringen combineert.
     De items staan dan onder kopjes per categorie, in de vaste volgorde van
     `CATEGORIES` (niet alfabetisch), met de gekozen sortering binnen elke groep.
     Lege categorieën verschijnen niet.
   - Sorteren en groeperen zijn weergavekeuzes, geen filters. Ze tellen niet mee als
     actief filter, en "Filters wissen" laat ze staan. Net als de filters staan ze in
     de URL, zodat ze bewaard blijven als je een item opent en teruggaat.
2. **Item toevoegen / bewerken** — foto maken of kiezen, naam, categorie,
   kleurgroep, temperatuur, programmaklasse, vlaggen, notities. Knop "Label scannen"
   die het AI-pad start (§8).
   - **"Instellingen overnemen van…"** opent een doorzoekbare lijst van de andere
     items. Na het kiezen vult het formulier categorie, merk, materiaal en de
     wasinstructies (`maxTempC`, `fabricClass`, `washSeparately`, `bleachAllowed`,
     `ironMaxDots`, `tumbleDryAllowed`) van dat item in. Naam, foto's, kleurgroep,
     notities, toestand, verschoningsritme en `wearsBeforeWash` worden niet
     overgenomen. Het is een voorstel: overgenomen velden zijn gemarkeerd
     ("overgenomen"), alles blijft aanpasbaar, de lijst zegt vooraf wat er
     overschreven wordt, en "Ongedaan maken" zet het formulier terug. Werkt ook bij
     bewerken; het item zelf staat dan niet in de lijst.
3. **Wasmand** — alle items met `isDirty: true` die nog niet in een geplande
   lading zitten. Knop "Ladingen samenstellen". Gelijke exemplaren staan als één
   kaart, met een knop "n gewassen" voor de exemplaren op die kaart.
   - **Groep** (subscherm, `/groups/:groupId`) — de acties op een groep en de losse
     exemplaren. Eén tik werkt op één exemplaar, en welk exemplaar is
     deterministisch (`src/lib/groups.ts`):
     - "Gedragen": het schone exemplaar met de laagste draagteller, bij gelijke
       stand het oudste. Het kan daardoor meteen naar de wasmand gaan (§4.1);
     - "Naar de wasmand" met een aantal: zoveel schone exemplaren, in dezelfde
       volgorde;
     - "Terug naar de kast" met een aantal: vuile exemplaren die niet in een
       geplande lading zitten, oudste eerst.

     Onder de acties staan de losse exemplaren; tikken opent het detailscherm van
     dat ene exemplaar.
   - Op het **detailscherm** van een item: "Kopie maken" met een aantal (1 tot 20).
     Een kopie neemt alles over behalve de toestand (schoon, draagteller 0, geen
     wasdatum, eigen id en aanmaaktijd); de foto's worden als bytes meegekopieerd.
     Heeft het item nog geen groep, dan ontstaat die bij de eerste kopie. Vanaf 10
     kopieën in één keer staat er een waarschuwing met de opslag die de foto's
     kosten. Een exemplaar in een groep heeft "Naar de groep" en "Uit de groep
     halen".
4. **Ladingen** — resultaat van de planner: per lading de items, de temperatuur,
   het aanbevolen programma en eventuele waarschuwingen. Per lading een knop
   "Gewassen" die de items op schoon zet. Per item een knop om het terug naar de
   wasmand te sturen, en bij een overbeschermingswaarschuwing een knop "Splits
   deze lading" (§6.3). Bij het programma en de alternatieven staan de bekende duur
   en het verbruik (§6.4). Onderaan een rij naar de geschiedenis.
   - **Geschiedenis** (subscherm, `/loads/history`) — afgeronde wasbeurten, nieuwste
     eerst: datum en tijd, programma en temperatuur zoals vastgelegd bij afvinken,
     kleurgroep en aantal items. Aantikken toont welke items erin zaten. Items die
     later verwijderd zijn, worden als aantal genoemd. Een hernoemd programma staat
     er met zijn huidige naam, een verwijderd programma als "Programma inmiddels
     verwijderd", en een lading zonder programma als "Met de hand". Nog geen totalen
     of statistieken.
5. **Instellingen** — API-key en modelkeuze voor de labelscanner (§8.1), export,
   import, opslagstatus (§7.3), en een rij naar het wasmachinescherm.
   - **Wasmachine** (subscherm, `/settings/machine`) — de programmalijst van de
     wasmachine (§4.3) met de controlemelding, "Programma toevoegen" en "Terugzetten
     naar startlijst". Een programma openen of toevoegen gaat naar het
     programmaformulier; de terugknop daar leidt terug naar dit scherm.
6. **Verschonen** — overzicht van alle items met een `refreshIntervalDays`,
   gesorteerd op hoe ver over tijd ze zijn. Per item: naam, thumbnail, aantal dagen
   geleden, en een knop "Verschoond". Items die over tijd zijn staan bovenaan en
   zijn visueel gemarkeerd. Dit scherm is het eerste wat je opent om te zien of je
   bed moet worden verschoond, dus houd het compact en scanbaar.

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
een aparte "handwas"-lading, want die mogen niet in de machine. Hetzelfde geldt voor
items met `fabricClass: 'handwash'`: een label dat handwas voorschrijft sluit
machinewas uit, ook op het zachtste programma.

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
het om handdoeken gaat, meld dat. Eén stap is één positie in 30 / 40 / 60 / 95:
van 60 naar 40 is één stap en geeft geen melding, van 60 naar 30 zijn er twee.

De waarschuwing geldt alleen als de afwijkende items niet de meerderheid van de
lading zijn. Anders trekt niet "één item" de lading omlaag.

**Splits deze lading.** Bij elke overbeschermingswaarschuwing staat een knop "Splits
deze lading" die de genoemde items in een eigen lading van dezelfde kleurgroep zet.
De rest van de lading wordt opnieuw berekend. Splits nooit automatisch: de knop is
er, de keuze is van de gebruiker.

**Items uit een lading halen.** Per item in een voorgestelde lading staat een knop
die het terug naar de wasmand stuurt. Temperatuur en programma van de lading worden
daarna opnieuw berekend, want het weghalen van precies dat ene item is vaak de reden
om het te doen. Items tussen ladingen verplaatsen kan niet: dat zou de kleurscheiding
kunnen doorbreken. Wat terug in de wasmand ligt, gaat met een volgende "Ladingen
samenstellen" in een nieuwe lading. "Alles opnieuw samenstellen" op het
ladingenscherm voegt alles opnieuw samen; splitsingen vervallen dan.

**Kleine lading.** Heeft een machinelading minder dan `SMALL_LOAD_THRESHOLD` items
(nu 4, één constante in `src/lib/planner.ts`), toon dan een neutrale melding dat het
misschien de moeite niet is. Nooit blokkeren. Het aantal items is een ruwe maat, er
zijn geen gewichten. Geen melding als de lading beddengoed bevat, want één
dekbedovertrek vult de trommel al. Ook geen melding voor een item met
`washSeparately`, dat toch alleen moet, en niet voor handwasladingen.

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

Bij gelijke `rank` beslist, in deze volgorde:

1. `preferredColorGroups`: een programma met de kleurgroep van de lading gaat voor
   een algemeen programma, en een algemeen programma gaat voor een programma dat
   voor een andere kleur bedoeld is (§4.3);
2. de hoogste haalbare temperatuurinstelling;
3. het programma met de meeste temperatuuropties, het meest algemene;
4. de naam, alfabetisch.

De aanbevolen temperatuurinstelling is de hoogste waarde in `tempOptions` die
`<= lading.tempC` is.

Uitvoer: `"Fijne was op 30 °C"`. Alternatieven worden eronder getoond.

**Duur en verbruik als informatie.** Bij het aanbevolen programma en bij elk
alternatief toont het ladingenscherm wat er bekend is over duur, energie en water,
bijvoorbeeld "± 3 u 48 · 1,81 kWh · 84 L". Opzoeken gebeurt in
`src/lib/programFacts.ts`:

- alleen exacte metingen uit de handleiding (§4.6), gezocht via `referenceKey` plus
  de aanbevolen temperatuurinstelling. Geen rij die past betekent niets tonen: geen
  streepje, geen nul, geen benadering. Katoen op 30, 40 en 95 °C is onbekend;
- rijen met een optie (`Katoen 40 ℃ + Intensief`) tellen nooit als meting van het
  gewone programma;
- Eco 40-60 heeft geen eigen instelling en drie metingen bij verschillende belading.
  Die worden getoond als bereik met de vulling erbij ("2 u 43 tot 3 u 38,
  afhankelijk van de vulling (2–8 kg)");
- Mix en Snelwas 30 zijn elk één meting zonder vermelde instelling. Die passen dus
  bij geen enkele instelling en worden niet getoond;
- een programma zonder `referenceKey`, of zonder passende meting, toont de eigen
  `durationMin` als die is ingevuld, zichtbaar als eigen waarde en niet als meting
  uit de handleiding. Een meting uit de handleiding gaat voor;
- de duur staat er als benadering ("±"), want de werkelijke duur hangt af van
  temperatuur en belading.

**Duur en verbruik zijn geen sorteercriterium.** De volgorde van kandidaten blijft
precies zoals hierboven: veiligheid en reinigingskracht bepalen de keuze, niet
snelheid of verbruik.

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
   eraan als de laatste export meer dan 30 dagen geleden is. Is er nog nooit
   geëxporteerd, dan telt de klok vanaf het oudste item. Een verse installatie
   krijgt dus geen melding, maar een maand aan ongeback-upte data wel.

Invulling: het persist-verzoek gaat mee bij elke keer dat een item wordt opgeslagen,
direct in de tik. Nogmaals vragen kan geen kwaad en geeft een geweigerd verzoek een
nieuwe kans. Instellingen heeft daarnaast een knop om het zelf aan te vragen. De
installatiemelding verschijnt in de kast zolang de app niet vanaf het beginscherm
draait, totdat hij gesloten wordt (`wasbeheer:installNoticeDismissed` in
localStorage). Op een iPhone staan de stappen voor Safari erin, anders die voor de
Mac en Chrome.

### 7.4 Export en import

Eén JSON-bestand met alle items, programma's en ladingen. Foto's als base64 data-URI
ingesloten, zodat het bestand op zichzelf staat. Bestandsnaam met datum.

Import vraagt om bevestiging en biedt twee modi: samenvoegen op id, of alles
vervangen.

**Bestandsformaat** (`src/lib/backup.ts`):

```json
{
  "format": "wasbeheer-export",
  "schemaVersion": 1,
  "exportedAt": "2026-09-27T12:30:00.000Z",
  "items": [ … ],       // photo en labelPhoto als "data:image/jpeg;base64,…"
  "programs": [ … ],
  "loads": [ … ]
}
```

- Bestandsnaam: `wasbeheer-backup-JJJJ-MM-DD.json`, in lokale tijd.
- Schemaversies: **1** is het datamodel tot en met fase 7; **2** voegt het optionele
  `wearsBeforeWash` op items toe; **3** voegt het optionele `groupId` toe. Bestanden
  met versie 1 en 2 importeren zonder aanpassing: ontbreekt een veld, dan geldt de
  standaard (categoriestandaard, geen groep).
- **Niet in de export:** de `settings`-tabel (API-key, vlaggen, datum van de laatste
  export) en de referentiedata uit de handleiding (§4.6), die in de code staat.
- `schemaVersion` gaat omhoog bij elke wijziging van het geëxporteerde datamodel.
  Een bestand met een hogere versie dan de app kent, wordt geweigerd met een melding
  om de app bij te werken. Oudere versies moeten door de app gelezen kunnen worden.
- Op de telefoon gaat het bestand via het deelmenu (bewaren in Bestanden), op een
  computer als gewone download.

**Import is alles of niets.** Het bestand wordt eerst volledig gelezen en
gecontroleerd, inclusief het decoderen van de foto's, voordat de database wordt
aangeraakt. Een leeg bestand, ongeldige JSON, een bestand van een andere app, een
onbekend hogere versie of één ongeldig record geeft een eigen Nederlandse melding.
De bestaande data blijft dan volledig ongemoeid. Het wegschrijven gebeurt in één
transactie: mislukt er halverwege iets, dan blijft de database zoals hij was.
Onbekende extra velden worden niet overgenomen. Een `referenceKey` die de app niet
(meer) kent, vervalt; het programma zelf blijft.

Na het importeren gelden de regels voor geplande ladingen (§4.4) opnieuw. Items die
niet bestaan of niet vuil zijn verdwijnen uit geplande ladingen, een item zit in ten
hoogste één geplande lading, en een lege lading verdwijnt. Afgevinkte ladingen zijn
geschiedenis en blijven zoals ze zijn.

---

## 8. AI-labelherkenning

### 8.1 Opzet

Gemini Flash via de Google AI Studio API, rechtstreeks aangeroepen vanuit de
browser met een key die de gebruiker zelf in instellingen invoert en die in
IndexedDB staat. Geen proxy, geen backend.

Wat de gebruiker moet weten, te tonen bij het invoerveld voor de key:
- De gratis tier kost niets. Hoeveel scans per dag erin passen, hangt af van het
  gekozen model (zie "Modelkeuze" hieronder).
- Op de gratis tier kan Google invoer en uitvoer gebruiken voor modelverbetering.
- De gratis tier is niet bedoeld voor commercieel gebruik.
- De key verlaat het apparaat niet, behalve richting Google zelf.

**Modelkeuze.** Instellingen heeft een keuzelijst met twee bekende modellen en een
vrij invoerveld voor elke andere modelnaam:

| Model | id | Gratis tier, per september 2026 | Beschrijving |
|---|---|---|---|
| Gemini 3.5 Flash Lite | `gemini-3.5-flash-lite` | 15 per minuut, 500 per dag | standaard; sneller en lichter |
| Gemini 3.8 Flash | `gemini-3.8-flash` | 5 per minuut, 20 per dag | sterker model; genoeg voor af en toe een scan, te weinig om een hele garderobe in te voeren |

- De lijst staat in `src/lib/geminiModels.ts`, de Nederlandse beschrijvingen in
  `src/i18n/nl.ts`.
- De limieten worden nooit als vaststaand feit getoond: altijd met de datum erbij,
  met de opmerking dat ze per project en per tier gelden en kunnen veranderen, en met
  een link naar Google AI Studio. Voor een zelf ingevuld model toont de app geen
  limieten.
- Over de modellen staat alleen wat bekend is. Geen claims over hoe goed een model
  labels leest zonder bron.
- Flash Lite is de standaard. Elke scan is een voorstel dat de gebruiker nakijkt, dus
  een lichter model kost hooguit wat correcties en geen verkeerde data. De daglimiet
  maakt het verschil tussen één avond en vier avonden invoeren. Dit staat in één
  regel in de interface.
- Een zelf ingevulde naam wordt opgeschoond: spaties eromheen en een geplakt
  `models/`-voorvoegsel verdwijnen, en hoofdletters worden kleine letters. Alleen
  kleine letters, cijfers, punten en streepjes zijn toegestaan, want de naam komt in
  de URL van het verzoek.
- Het gekozen model staat in de `settings`-tabel onder `gemini:model`, naast
  `gemini:apiKey`. Zonder keuze geldt de standaard.

**De key.** De key staat in de `settings`-tabel en gaat alleen mee in de header
`x-goog-api-key`, nooit in de URL. Hij wordt nooit gelogd, verschijnt nooit in een
foutmelding en zit niet in de back-up (§7.4). Instellingen is het enige scherm dat
om een key vraagt. Zonder key toont het itemformulier geen scanknop.

**Test de key.** Instellingen heeft een knop die één kleine aanroep doet met het
gekozen model (`GET models/{model}`, zonder quotaverbruik). Die onderscheidt: key werkt, key
ongeldig, geen verbinding, limiet bereikt, en model onbekend. Zo is een mislukte scan
te onderscheiden van een verkeerde key, en een verouderde modelnaam van al het
andere.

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
brand: string | null            // merk zoals op het label, null als er geen staat
material: string | null
notes: string | null            // overige labeltekst, letterlijk overgenomen
category: enum | null           // uit de kledingfoto; CATEGORIES, bij twijfel other
colorGroup: enum | null         // uit de kledingfoto; COLOR_GROUPS, bij twijfel null
name: string | null             // uit de kledingfoto; kort Nederlands naamvoorstel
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
- `brand`: het merk zoals het op het label staat, en `null` als er geen merknaam op
  het label te zien is. Het model mag geen merk raden op grond van de stijl van het
  label of van het kledingstuk; alleen wat er letterlijk staat.

**Twee foto's, één aanroep.** Naast de labelfoto gaat de foto van het kledingstuk
mee, als het item er een heeft. Dat is de opgeslagen thumbnail van 320 px (§7.1), een
origineel wordt nooit bewaard. De prompt zegt expliciet wat uit welke foto komt:

- het waslabel (afbeelding 1) levert de wasinstructies: `maxTempC`, `fabricClass`,
  `washSeparately`, `bleachAllowed`, `ironMaxDots`, `tumbleDryAllowed`, `brand`,
  `material`, `notes`;
- de kledingfoto (afbeelding 2) levert alleen `category`, `colorGroup` en `name`;
- de wasinstructies worden nooit uit de kledingfoto afgeleid, en de categorie,
  kleurgroep en naam nooit uit het label.

Per veld uit de kledingfoto:

- `category`: één van `CATEGORIES`, bij twijfel `other`. Niet gokken.
- `colorGroup`: één van `COLOR_GROUPS`. De prompt zegt dat kleur op een foto
  beïnvloed wordt door licht en witbalans, en dat bij twijfel tussen twee groepen
  `null` met een lage `confidence` beter is dan een gok. Dit veld bepaalt bij welke
  was het kledingstuk terechtkomt, dus een fout hier is duurder dan een leeg veld.
- `name`: een kort, feitelijk voorstel van een paar woorden in het Nederlands, zoals
  "Chino lichtblauw" of "Handdoek wit". Geen merknaam en geen verzonnen details.

De labelfoto is verplicht, de kledingfoto optioneel. Zonder kledingfoto gaat de
scan door met alleen het label, zegt de prompt dat de drie velden `null` moeten
zijn, en negeert de app ze als ze toch terugkomen. Een scan met alleen een
kledingfoto bestaat niet: zonder label zijn de wasinstructies niet te lezen, en dat
is het doel van de scanner.

### 8.4 Gedrag in de interface

De uitkomst is een **voorstel**, geen invoer. Vul het formulier vooraf in, markeer
de ingevulde velden zichtbaar als afkomstig van de scan, en laat de gebruiker alles
aanpassen voordat er opgeslagen wordt. Bij `confidence: low` een waarschuwing tonen.

`colorGroup`, `category` en `name` komen, als er een kledingfoto is, uit dezelfde
aanroep (§8.3). Ook dat zijn voorstellen.

Invulling:

- Alleen velden die de scan echt heeft gelezen, worden ingevuld en gemarkeerd met
  "uit scan". Een markering verdwijnt zodra de gebruiker dat veld zelf wijzigt.
- `null` wordt niet ingevuld: het formulier houdt dan zijn eigen waarde. Voor
  `maxTempC` betekent `null` zowel "niet machinewassen" (§8.2) als "twijfel" (§8.3).
  Het wordt alleen als "Niet in de machine" overgenomen als de scan ook `handwash`
  zegt en de confidence niet `low` is. Anders kiest de gebruiker zelf.
- Een waarde buiten het labelvocabulaire (bijv. 50 °C, of 4 punten bij strijken)
  wordt niet ingevuld en zet de confidence op `low`. Gemini kan gehele getallen in
  het schema niet tot vaste waarden beperken, dus de app controleert dat zelf.
- Leest de scan niets specifieks (alles `null`) en is de confidence `low`, dan geldt
  de foto als onleesbaar. Een merk alleen telt daarbij niet mee: een leesbaar
  merklabel naast een onleesbaar waslabel zegt niets over hoe het item gewassen moet
  worden.
- Het merk wordt net als het materiaal alleen overgenomen als het na trimmen niet
  leeg is, en gemarkeerd als "uit scan".
- `category` en `colorGroup` buiten het vocabulaire worden niet ingevuld en zetten de
  confidence op `low`, net als de andere enums. `colorGroup: null` laat het veld leeg.
- De voorgestelde naam wordt getrimd en vult het naamveld alleen als dat nog leeg
  is. Een naam die de gebruiker al typte, blijft staan, ook bij opnieuw scannen.
- Stelt de scan een categorie voor, dan volgt het verschoningsritme via de bestaande
  standaardwaarden van de app (§4.5), zoals bij het zelf kiezen van de categorie.
  `refreshIntervalDays` komt nooit van het model.
- `category`, `colorGroup` en `name` tellen niet mee voor de vraag of de foto
  leesbaar was. Alleen het label bepaalt of de scan gelukt is.
- "Opnieuw scannen" met een nieuwe foto vervangt het voorstel.
- Bij elk scanvoorstel staat klein welk model het heeft uitgelezen. Dit wordt niet
  bij het item opgeslagen.
- De foto voor de AI is 1024 px (§7.1). Na een scan kan de gebruiker per item
  aanvinken dat de labelfoto bewaard wordt. Standaard staat dat uit.

### 8.5 Foutafhandeling

Netwerkfout, ongeldige key, quota-overschrijding (HTTP 429) en onleesbare foto
krijgen elk een eigen Nederlandse foutmelding met een bruikbare vervolgstap.
Daarnaast hebben een onbekend model en een storing bij Google (5xx) een eigen
melding. Een onbekend model (HTTP 404, of een 400 die over het model gaat) is de fout
die je krijgt als je zelf een naam intypt. De melding zegt dat de modelnaam mogelijk
verouderd is en verwijst naar de modelkeuze in Instellingen; hij hergebruikt niet de
netwerkfout. De foutmeldingen bevatten nooit de key of de tekst van de server. De app
moet zonder key volledig bruikbaar blijven — handmatig invoeren is het
standaardpad, scannen is een versnelling.

---

## 9. Fasering

Elke fase is afgerond als hij op de iPhone werkt. Niet vooruitbouwen.

| Fase | Inhoud | Klaar als |
|---|---|---|
| 1 | Projectopzet, Tailwind, Dexie, PWA-manifest, deploy naar GitHub Pages | De lege app staat op het beginscherm van de iPhone |
| 2 | Item toevoegen met foto, schalen, opslaan, lijst met filters, bewerken, verwijderen | Tien items ingevoerd en teruggevonden na herstart |
| 3 | Vuil/schoon, draagteller, wasmandscherm, verschoningsoverzicht (§4.5) | Items kunnen heen en weer tussen kast en wasmand, en het bed staat op de teller |
| 4 | Programmalijst van de wasmachine in instellingen, met startlijst uit §4.3 | Eigen machine ingevoerd en gecontroleerd |
| 5 | Planner: groeperen, temperatuur, programmavertaling, waarschuwingen, lading afvinken | Een echte wasbeurt is met de app gedraaid |
| 6 | Export en import, opslagstatus, persist-verzoek, installatiemelding | Back-up gemaakt en op de MacBook teruggezet |
| 7 | AI-labelscanner | Een label gescand en correct overgenomen |
| 8 | ~~Optioneel: kleurgroep automatisch afleiden uit de itemfoto~~ — opgelost in de labelscan (§8.3) | — |

Fase 5 is het hart van de app. Fase 7 is een versnelling, geen voorwaarde.

### Over fase 8

Opgelost. Kleurgroep kon op twee manieren: met dezelfde Gemini-aanroep op de
itemfoto, of lokaal door de gemiddelde pixelkleur in `canvas` naar een groep af te
beelden. Het is de eerste geworden. De kledingfoto gaat mee in de labelscan en levert
ook categorie en naam (§8.3), zonder extra request. De lokale variant is niet gebouwd.

### Na het eerste gebruik

De fasering hierboven is af. Na het invoeren van de echte kast zijn deze wijzigingen
gedaan (zie `PLAN.md`), elk zo dat bestaande items blijven werken zonder opnieuw
invoeren:

1. **Foto vergroten in de kast** — tikken op de thumbnail toont de foto
   schermvullend (§5). De opgeslagen foto blijft 320 px.
2. **Verschoningsritme alleen bij handdoeken en beddengoed** (§4.5). Ritmes op
   andere categorieën zijn bij het opstarten gewist, met een eenmalige melding.
3. **Sokken en ondergoed automatisch naar de wasmand** na één keer dragen, via het
   afgeleide `wearsBeforeWash` (§4.1). Per item aan te passen of uit te zetten.
   Exportschema naar versie 2 (§7.4).
4. **Instellingen overnemen van een ander item** in het itemformulier (§5), voor
   veel gelijke kledingstukken in verschillende prints.
5. **Meerdere exemplaren van hetzelfde item** — kopieën met een gedeelde `groupId`,
   als één kaart in de kast en de wasmand, met een groepsscherm (§4.1, §5).
   Exportschema naar versie 3 (§7.4).

---

## 10. Deployment

De app draait als **project site** op GitHub Pages:
`https://ahipwhale.github.io/was-helper/`. Niet als user site op de root.

### 10.1 Subpad

De app wordt niet vanaf `/` geserveerd. Drie plekken moeten dat weten:

1. **`vite.config.ts`** — `base: '/was-helper/'`. Zonder dit verwijzen alle
   asset-URL's in de build naar de root en krijg je een witte pagina.
2. **Manifest** — `start_url` en `scope` moeten allebei `/was-helper/` zijn. Staat
   `start_url` op `/`, dan opent het icoon op het beginscherm de verkeerde pagina.
3. **Service worker** — `vite-plugin-pwa` leidt zijn scope af van `base`; zet die
   dus correct en registreer de worker niet handmatig op een ander pad.

Gebruik **hash-routing** (`HashRouter`), geen history-routing. GitHub Pages kent
geen SPA-fallback, dus `/was-helper/kast` geeft een 404 bij een harde refresh. De
gebruikelijke `404.html`-truc werkt wel maar is fragiel in combinatie met een
service worker. Hash-routing omzeilt het probleem volledig en kost hier niets,
want er zijn geen deelbare URL's en geen SEO.

Deployen via GitHub Actions: build op push naar `main`, publiceren naar Pages.

### 10.2 Gedeelde origin — belangrijk

Alle project sites van één gebruiker draaien op dezelfde origin
(`ahipwhale.github.io`). Browseropslag is per origin, niet per pad. Gevolgen:

- IndexedDB, localStorage en het opslagquotum worden gedeeld met **elk ander**
  GitHub Pages-project van dezelfde gebruiker.
- Een ander project op die origin kan de kledingdata en de Gemini API-key uitlezen
  of overschrijven.
- `navigator.storage.persist()` geldt voor de hele origin.

Dit zijn allemaal eigen projecten, dus er lekt niets naar buiten. Maar het vraagt
wel discipline:

1. De Dexie-database krijgt een expliciete, unieke naam: `wasbeheer-db`. Nooit een
   generieke naam als `app` of `db`.
2. Alles in localStorage krijgt het prefix `wasbeheer:`.
3. De opslagstatus in instellingen toont het quotumgebruik van de **hele origin**,
   niet van dit project alleen. Benoem dat in de tekst, anders is het getal
   verwarrend.

Wordt dit ooit hinderlijk, dan is de oplossing verhuizen naar Cloudflare Pages: elk
project krijgt daar een eigen subdomein en dus een eigen, geïsoleerde origin. De
code hoeft daarvoor niet te veranderen, alleen `base` en het manifest.

---

## 11. Openstaande vragen

- **Temperatuurbereiken per programma.** De namen in §4.3 komen van de knop, maar
  de temperatuurbereiken zijn nog een aanname. Bevestigd door de referentiedata
  (§4.6) is alleen dat Katoen op 20, 40 en 60 °C ingesteld kan worden. Eco 40-60
  staat op 40 of 60 volgens de eigenaar en de beschrijving in de handleiding. Katoen
  op 30 en 95 °C, en de bereiken van alle andere programma's, zijn niet bevestigd.
  Ze zijn in de app aanpasbaar, en de melding "Controleer deze lijst tegen de knop
  op je wasmachine" blijft staan tot de gebruiker ze gecontroleerd heeft. Dit
  blokkeert dus niets.
- **Vulgewicht.** De machine doet 8 kg. De app houdt geen gewicht per item bij en kan
  dus niet waarschuwen dat een lading te groot is. Dat zou kunnen door een schatting
  per categorie op te nemen (een handdoek weegt meer dan een T-shirt), maar dat is
  bewust buiten scope gehouden tot de rest werkt.

  De referentiedata (§4.6) scherpt dit aan: niet elk programma gaat tot 8 kg. Mix
  staat in de handleiding op 4 kg en Snelwas 30 op 2 kg. Een waarschuwing voor
  ladinggrootte zou dus per programma moeten kijken, niet alleen naar de machine.
  Vastgelegd, nog niets op gebouwd.
