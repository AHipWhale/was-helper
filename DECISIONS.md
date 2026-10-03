# DECISIONS

Waarom dingen zijn zoals ze zijn. Lees dit voordat je iets "verbetert" dat vreemd
lijkt — er zit meestal een reden achter die uit de code zelf niet af te lezen is.

Nieuwe beslissingen onderaan toevoegen, met datum. Oude niet herschrijven; als een
beslissing wordt teruggedraaid, voeg dan een nieuw item toe dat ernaar verwijst.

---

### 2026-09-26 — Een PWA, geen native iOS-app

Een native app op de eigen iPhone kan met een gratis Apple ID, maar het
provisioning profile van een Personal Team verloopt na zeven dagen, waarna je
opnieuw moet builden en installeren. Het Apple Developer Program dat dat oplost
kost 99 USD per jaar. Voor een app voor eigen gebruik is dat niet te verdedigen.

Een PWA kost niets, werkt op zowel de iPhone als de MacBook uit één codebase, en
geeft toegang tot de camera via een file-input met `capture`. Dat is alles wat deze
app van de hardware nodig heeft.

### 2026-09-26 — Geen backend, data in IndexedDB

Er is geen tweede gebruiker en geen synchronisatie-eis. Een server zou alleen maar
iets zijn dat onderhouden, betaald en beveiligd moet worden. Alles client-side
betekent: gratis statische hosting, geen accounts, geen privacyvraagstuk.

De prijs die we hiervoor betalen is het opslagrisico van WebKit (SPEC §7.3) en het
ontbreken van synchronisatie. Beide zijn bewust geaccepteerd, met export/import als
vangnet.

### 2026-09-26 — API-key in IndexedDB, niet in een proxy

De gebruikelijke oplossing is een serverless functie die de key verbergt. Dat is
hier onnodig: de key is van de gebruiker zelf, wordt door de gebruiker zelf
ingevoerd, en de app draait alleen op het apparaat van die gebruiker. Een proxy zou
een backend introduceren die we juist willen vermijden.

Wordt de app ooit door meerdere mensen gebruikt, dan moet dit alsnog een proxy
worden.

### 2026-09-26 — De planner is deterministisch, geen AI

Groeperen op kleur en het kiezen van een temperatuur is eenvoudige logica met een
duidelijk juist antwoord. Een taalmodel zou hier variabiliteit, latency en
quotaverbruik introduceren zonder enig voordeel. Bovendien moet de uitkomst
uitlegbaar zijn: de gebruiker wil zien wélk item de lading op 30 graden dwingt.

AI zit uitsluitend op het uitlezen van labelfoto's, waar het daadwerkelijk iets kan
wat code niet kan.

### 2026-09-26 — Het laagste maximum wint

De temperatuur op een waslabel is een bovengrens, geen instructie. Lager wassen is
altijd veilig, hoger kan krimp en kleurverlies veroorzaken. Dus: het laagste
maximum in een lading bepaalt de temperatuur, en de kwetsbaarste stofklasse bepaalt
het programma.

Dit voelt bij handdoeken soms verkeerd — die willen op 60 — maar de oplossing
daarvoor is een waarschuwing en een gebruikerskeuze, niet een uitzondering in de
regel.

### 2026-09-26 — Foto's naar 320px, labelfoto's naar 1024px

iOS-camerafoto's zijn enkele megabytes per stuk. Bij honderd items zou dat honderden
megabytes zijn, wat ruim boven een redelijk IndexedDB-quotum ligt en bovendien de
kans op eviction vergroot.

320px thumbnails van circa 40 KB betekent dat honderdvijftig items samen ongeveer
6 MB zijn. Labelfoto's mogen groter omdat kleine tekst leesbaar moet blijven, maar
worden standaard niet bewaard.

**Verander deze maten niet omhoog zonder de quota-impact door te rekenen.**

### 2026-09-26 — "Wash dark colors separately" betekent niet `washSeparately`

Deze zin staat op labels van kledingstukken in alle kleuren, ook lichte, en gaat
over het algemene advies om donkere was van lichte te scheiden. Hij zegt niets over
het kledingstuk waar hij op staat.

Zowel de AI-prompt als de handmatige invoer moeten dit onderscheid maken, anders
krijgt de helft van de garderobe ten onrechte een eigen lading van één stuk. Dit
was de concrete aanleiding voor het hele project en is daarmee de belangrijkste
test van of de app klopt.

### 2026-09-26 — Interface Nederlands, code Engels

De app wordt in het Nederlands gebruikt, staand bij de wasmachine. Nederlandse
variabelenamen maken de code echter lastiger te lezen voor tooling en voor iedereen
die er later naar kijkt, inclusief taalmodellen. Vandaar de scheiding, met alle
UI-teksten in `src/i18n/nl.ts`.

### 2026-09-26 — Project site op GitHub Pages, met hash-routing

Gekozen op verzoek van de eigenaar: de app draait op
`<gebruiker>.github.io/<repo>/` en niet op de user site op de root.

Hash-routing is geen stijlkeuze maar een noodzaak. GitHub Pages heeft geen
SPA-fallback, dus een harde refresh op een subpad geeft een 404. De gangbare
oplossing is een `404.html` die terugschrijft naar `index.html`, maar dat gedraagt
zich onvoorspelbaar zodra er een service worker in het spel is. Er zijn hier geen
deelbare URL's en geen SEO, dus hash-routing kost niets.

Verander `base` in `vite.config.ts` niet los van `start_url` en `scope` in het
manifest. Die drie horen bij elkaar; eentje vergeten geeft een witte pagina of een
beginschermicoon dat de verkeerde pagina opent.

### 2026-09-26 — Gedeelde origin geaccepteerd, met naamgevingsdiscipline

Een project site deelt zijn origin met alle andere GitHub Pages-projecten van
dezelfde gebruiker. Browseropslag is per origin, dus IndexedDB, localStorage, het
quotum en de persist-toekenning worden gedeeld. Een ander eigen project kan de
kledingdata en de API-key lezen of wissen.

Dit is bewust geaccepteerd omdat het allemaal projecten van dezelfde persoon zijn
en er dus niets naar buiten lekt. De prijs is naamgevingsdiscipline: `wasbeheer-db`
en het prefix `wasbeheer:`. Generieke sleutelnamen zijn hier een reëel risico op
dataverlies, niet alleen slordigheid.

Cloudflare Pages lost dit structureel op met een eigen subdomein per project. Is
overwogen en afgewezen ten gunste van GitHub Pages; de migratie kost alleen een
wijziging in `base` en het manifest, mocht dit ooit gaan knellen.

### 2026-09-26 — Verschoningsritme in plaats van sets

De eerste gedachte was om beddengoed als set te modelleren (hoeslaken +
dekbedovertrek + slopen als groep). De eigenaar gaf aan dat niet nodig te hebben;
wat hij wil weten is hoe lang geleden hij verschoond heeft en wanneer het weer tijd
is.

Dat is een fundamenteel ander model. De vuil/schoon-cyclus werkt voor kleding, die
je draagt en in de wasmand gooit, maar niet voor een dekbedovertrek dat direct na
het wassen weer op het bed ligt. Vandaar `refreshIntervalDays` plus een
"Verschoond"-knop die de teller reset zonder dat het item ooit door de wasmand gaat.

Een set is daarmee gewoon een invoerkeuze: één item "Beddengoed blauw" als je ze
altijd samen wast, of losse items als je dat liever wilt. Geen entiteit nodig.

### 2026-09-26 — Standaardprogramma's van de LG zijn een voorstel, geen waarheid

Bekend was alleen "LG Inverter Direct Drive 8 kg", wat de opdruk op de voorkant is
en geen typenummer. LG's 8kg-reeks verschilt onderling wezenlijk: het ene model
heeft Fijne Was en Wol, het andere heeft die juist niet maar wel Donkere was,
Dekbed en Baby Care.

De lijst in SPEC §4.3 is daarom expliciet een startpunt dat de gebruiker controleert
tegen de knop op de machine, en de app zegt dat er ook bij.

Het `preferredColorGroups`-veld komt hieruit voort: een programma als LG's "Donkere
was" correspondeert direct met een kleurgroep, en het zou zonde zijn als de planner
dat niet zou kiezen. Het is een voorkeurshint, geen filter — een lading moet nooit
falen omdat er geen programma met de juiste kleurhint bestaat.

*Deels achterhaald door het item hieronder: het model is nu bekend.*

### 2026-09-26 — Model is LG GC3M108N3, lijst uit drie bronnen

Typenummer bevestigd door de eigenaar. De programmalijst in SPEC §4.3 komt uit
LG's eigen specificatietabel voor dit model, gekruist met de programmalijst in de
handleiding en een retailerspecificatie.

De drie bronnen noemen dezelfde programma's onder verschillende namen — "Quick 30"
tegenover "Korte was", "Fijne was" tegenover "Delicaat" tegenover "Delicate/silk" —
wat precies de reden is dat de lijst in de app bewerkbaar blijft. Wat op de knop
staat is wat telt, en dat weet alleen de eigenaar.

Twee dingen die de planner raken:

**Geen Donkere was.** LG's specificatietabel zet dit programma expliciet op `x` voor
dit model. Daarmee heeft `preferredColorGroups` geen gebruiker meer. Het veld blijft
in het datamodel omdat het niets kost en bij een volgende machine van pas kan komen,
maar er hoort geen interface rond gebouwd te worden. Verwijder het ook niet, want dan
moet de migratie later weer terug.

**Geen Handwas-programma.** Alleen Wol. Gevolg: een lading met
`fabricClass: 'handwash'` levert in §6.4 geen enkele kandidaat op, want de laagste
rang die de machine bedient is `wool` (1) en handwas is (0). De planner verwijst dan
door naar handwas in de wasbak.

Dat is het juiste antwoord, geen randgeval dat gerepareerd moet worden. De verleiding
zal zijn om Wol als handwas-programma te registreren omdat het er zacht genoeg
uitziet. Niet doen: een label dat handwas voorschrijft sluit machinewas uit, ook op
het zachtste programma dat de machine heeft.

### 2026-09-26 — Droger wel in het model, niet in de interface

De gebruiker heeft geen droger. Waslabels bevatten de informatie wel, en die
weggooien bij het scannen zou betekenen dat labels opnieuw gescand moeten worden
als er ooit een droger komt. Dus: veld vastleggen, geen schermruimte aan besteden.

### 2026-09-26 — Gewassen en Verschoond doen hetzelfde

Beide knoppen zetten `isDirty` op `false`, `wearCount` op 0 en `lastWashedAt` op nu
(`markWashed` in `src/lib/laundryState.ts`). Het zijn twee woorden voor één
gebeurtenis: het item is gewassen. "Verschoond" is alleen het natuurlijkere woord
voor handdoeken en beddengoed, en verschijnt bij items met een `refreshIntervalDays`.

Daarnaast bestaat **Terug naar kast**, en dat is iets anders: het haalt een item uit
de wasmand zonder dat het gewassen is, bijvoorbeeld als het er per ongeluk in lag.
Daarom blijven draagteller en wasdatum dan staan. Wie die twee samenvoegt, krijgt
een wasdatum die niet klopt en een verschoningsoverzicht dat liegt.

### 2026-09-26 — Draagteller en wasmand staan los van elkaar

"Gedragen +1" verhoogt alleen `wearCount`, "In wasmand" zet alleen `isDirty`. In de
wasmand leggen telt niet automatisch als een keer gedragen.

Een koppeling zou gokken naar gedrag: soms gaat iets de mand in na één keer dragen,
soms na vijf, soms zonder gedragen te zijn (gemorst, of het lag lang ongebruikt).
Losse handelingen houden de teller eerlijk. Moet het ooit samen, dan hoort dat een
expliciete keuze van de eigenaar te zijn.

### 2026-09-26 — Geen categorie voor theedoeken

SPEC §4.5 noemt een standaardritme van 4 dagen voor theedoeken, maar `Category` kent
geen theedoek. In plaats van het datamodel uit te breiden biedt het formulier 4, 7
en 14 dagen als snelkeuze. Een theedoek voer je in als Handdoek en je tikt op
"4 dagen". Alleen Handdoek (7) en Beddengoed (14) krijgen automatisch een voorstel.

Blijkt dat onhandig, dan is een categorie `teaTowel` een kleine wijziging:
`CATEGORIES` in `src/types.ts`, het label in `nl.ts` en een regel in
`suggestedRefreshInterval`. Geen databasemigratie nodig, want categorie is een
gewone string.

### 2026-09-26 — Verschoningsritme telt kalenderdagen

SPEC §4.5 schrijft `(nu - lastWashedAt) / dag`. Letterlijk genomen is een handdoek
die zondagavond om tien uur verschoond is de volgende zondagochtend pas 6,5 dag oud
en dus nog niet aan de beurt. Zo denkt niemand erover: het is dezelfde weekdag, dus
het is tijd.

Daarom telt `calendarDaysBetween` in `src/lib/refresh.ts` het aantal
kalenderovergangen in lokale tijd, via de UTC-waarde van de lokale datum zodat
zomer- en wintertijd het getal niet verschuiven. De drempels (1× en 1,5× het
interval) zijn ongewijzigd uit de SPEC overgenomen. Een handmatig ingevulde datum
wordt om 12:00 lokale tijd opgeslagen, zodat hij nooit naar een buurdag schuift.

### 2026-09-26 — Handmatig afvinken in de wasmand tot fase 5

De wasmand heeft per item een knop **Gewassen**, en nog geen knop "Ladingen
samenstellen". Die knop hoort bij de planner in fase 5, en de werkwijze is: niet
vooruitbouwen. Tot die tijd zet de gebruiker items met de hand op gewassen.

Zodra de planner er is, wordt een lading afvinken de hoofdroute. De losse knop per
item kan dan blijven voor wat buiten de planner om gewassen wordt, maar dat is een
beslissing voor fase 5, niet nu.

### 2026-09-26 — Foto's als bytes, niet als Blob

Oorspronkelijk stond `photo` als `Blob` op het item. Op de iPhone ging de foto
kapot zodra een item in de wasmand werd gelegd (`WebKitBlobResource error 1`), en
daarna faalde elke volgende schrijfactie op dat item met *"Error preparing
Blob/File data to be stored in object store"*. Het item zat dan vast.

De oorzaak zit in WebKit: een Blob die in IndexedDB staat, raakt af en toe
beschadigd als zijn record opnieuw wordt weggeschreven. Elke wasmandactie
(`db.items.update`) schrijft het hele record opnieuw, inclusief de foto. Is de Blob
eenmaal stuk, dan probeert elke volgende update die kapotte Blob terug te schrijven,
en dat mislukt. Het was toeval welk item het trof. Het had niets met beddengoed of
het verschoningsritme te maken, en ook niets met object-URL's: met intrekken
uitgeschakeld gebeurde het net zo vaak.

In een test in WebKit bleef ongeveer de helft van de foto's na een paar
wasmandacties onleesbaar. Dat geldt ook als de Blob eerst gekopieerd wordt.
Opgeslagen als `ArrayBuffer`: nul van dertig. WebKit slaat bytes op in het record
zelf, zonder de aparte bestandsopslag voor Blobs waar het misgaat.

Dus: foto's staan als JPEG-bytes in IndexedDB. Elk component dat een foto toont,
maakt er zelf een Blob en object-URL van en trekt die alleen zelf in, bij unmount.
Er staat nergens meer een Blob in de database, dus toekomstige code die records
herschrijft (import, planner) kan hier niet meer over struikelen.

Een foto in een aparte tabel had ook gewerkt, maar alleen zolang niemand ooit een
uit de database gelezen Blob terugschrijft. Die voorwaarde is te makkelijk te
schenden. Bestaande Blob-foto's worden bij het opstarten eenmalig omgezet
(`src/migrations.ts`). Een foto die al onleesbaar is, wordt daarbij verwijderd,
want anders blijft het item onbewerkbaar.

**Zet hier geen `Blob` terug**, ook niet als dat netter lijkt.

### 2026-09-26 — Startlijst eenmalig laden, controle expliciet afvinken

De startlijst uit SPEC §4.3 wordt bij het opstarten één keer in de database gezet,
gemarkeerd met `programs:seeded` in de `settings`-tabel. Er is bewust geen
controle "is de lijst leeg?": wie alle programma's verwijdert, krijgt de startlijst
niet ongevraagd terug. Dexie's `populate` is niet gebruikt, omdat die alleen draait
bij een nieuwe database en bestaande installaties (fase 1 tot 3) dan niets zouden
krijgen.

De melding *"Controleer deze lijst tegen de knop op je wasmachine"* blijft staan
tot de gebruiker op "Lijst gecontroleerd" tikt (`programs:checked`). Zo is het
fase 4-criterium "eigen machine ingevoerd en gecontroleerd" iets wat de app ook
echt weet, in plaats van een melding die na één keer tonen verdwijnt.

### 2026-09-26 — Programmalijst gesorteerd van ruw naar zacht

`WashProgram` heeft geen volgordeveld, en er is geen reden om er een toe te voegen.
De lijst wordt gesorteerd op stofklasse (Katoen, Synthetisch, Fijne was, Wol,
Handwas) en daarbinnen op naam. Dat volgt dezelfde rangorde als de planner (§6.2),
dus wat bovenaan staat is ook wat de planner als eerste overweegt.

Gevolg: "Baby Care" en "Eco 40-60" staan alfabetisch boven "Katoen". Wil de
eigenaar een eigen volgorde, dan is een `sortOrder`-veld een kleine uitbreiding
zonder migratie.

### 2026-09-26 — Handwas blijft kiesbaar in het programmaformulier

Het formulier biedt alle vijf stofklassen, ook Handwas. Een volgende machine kan
een echt handwasprogramma hebben, en het formulier mag dat niet onmogelijk maken.
De hint onder het veld zegt dat Handwas alleen gekozen moet worden als de knop op
de machine echt zo heet. Een unit test bewaakt dat de startlijst voor deze machine
geen handwasprogramma bevat (zie het item over de LG GC3M108N3 hierboven).

### 2026-09-27 — Programmalijst terugzetten naar de startlijst

Op verzoek van de eigenaar heeft Instellingen een knop "Terugzetten naar
startlijst". Die maakt het "eenmalig laden" uit het item van 2026-09-26 niet
ongedaan. Automatisch terugkomen gebeurt nog steeds niet, maar de gebruiker kan
er nu zelf bewust om vragen.

Keuzes daarbij:

- **Hele lijst vervangen, niet samenvoegen.** Terugzetten wist alle programma's en
  zet de startlijst terug, dus ook eigen toegevoegde programma's verdwijnen.
  Samenvoegen zou de vraag oproepen welke versie wint bij een aangepast programma,
  en "terug naar het begin" is wat de knop belooft.
- **Bevestiging verplicht** (harde regel 6), met een tekst die zegt wat er
  verloren gaat.
- **De controle wordt gewist.** Na terugzetten staat de lijst weer op de
  onbewerkte waarden uit SPEC §4.3. Die moet opnieuw tegen de knop van de machine
  gecontroleerd worden, dus de melding "Controleer deze lijst" komt terug.
- **Nieuwe id's.** De teruggezette programma's krijgen nieuwe id's. Voor fase 4
  maakt dat niet uit. Voor fase 5 wel: een `WashLoad` verwijst naar een
  `programId`, en na terugzetten (of na het verwijderen van één programma) kan die
  verwijzing leeg zijn. De planner moet een lading met een onbekend programma dus
  netjes afhandelen, niet ervan uitgaan dat het id altijd bestaat.

### 2026-09-27 — Drie aanvullingen op de planner, door de eigenaar beslist

Bij de start van fase 5 heeft de eigenaar drie aanvullingen op SPEC §6.3 en §6.4
vastgesteld. Ze staan nu in de SPEC.

1. **Waarschuwing met actie.** Bij overbescherming waarschuwt de app zoals §6.3
   beschrijft en biedt daarnaast een knop "Splits deze lading". Die zet het
   afwijkende item in een eigen lading. Het oorspronkelijke "splits niet
   automatisch" blijft staan: de knop is er, de keuze is van de gebruiker. Een
   waarschuwing zonder actie liet de gebruiker het werk zelf doen.
2. **Items uit een lading halen.** Per item een knop terug naar de wasmand, waarna
   temperatuur en programma opnieuw berekend worden. Het weghalen van precies dat
   ene item is vaak de reden om het te doen. Items tussen ladingen verplaatsen kan
   bewust niet, want dat zou de kleurscheiding kunnen doorbreken. Terug naar de
   wasmand en opnieuw laten plannen houdt de planner verantwoordelijk voor de
   regels.
3. **Waarschuwing bij een kleine lading.** Een neutrale melding, nooit blokkerend.
   Het aantal items is de maat, geen gewichten, want die houdt de app niet bij
   (zie SPEC §11 over vulgewicht). De drempel is één constante,
   `SMALL_LOAD_THRESHOLD` in `src/lib/planner.ts`. Geen melding als er beddengoed
   in zit, want één dekbedovertrek vult de trommel al.

### 2026-09-27 — Geplande ladingen rekenen live, vastleggen pas bij afvinken

`WashLoad` had in de SPEC een verplichte `tempC` en `programId`. Die zijn nu
optioneel en worden pas ingevuld als de lading op "Gewassen" gaat. Zolang een
lading gepland is, rekent het ladingenscherm temperatuur, programma en
waarschuwingen elke keer opnieuw uit met `analyzeLoad`.

Waarom: aanvulling 2 hierboven vraagt om herberekening na het weghalen van een
item, en de beslissing van 2026-09-27 over de programmalijst zegt dat een lading
niet mag vastlopen op een programma-id dat na terugzetten niet meer bestaat.
Live rekenen lost beide op zonder extra code. Wat wél vastligt, is wat er echt
gewassen is.

De keerzijde is een invariant die bewaakt moet worden: een geplande lading bevat
alleen items die vuil en ongewijzigd zijn sinds het plannen. `src/items.ts` haalt
een item uit zijn lading zodra het bewerkt, schoon gezet of verwijderd wordt. Een
bewerkt item gaat terug naar de wasmand, zodat een gewijzigde kleurgroep of
temperatuur nooit stil in een oude lading blijft hangen. Een nieuw `handwash`-veld
onthoudt of een lading voor de wasbak is.

### 2026-09-27 — Handwas-items gaan naar de handwaslading

SPEC §6.1 splitste alleen `maxTempC: null` af naar de handwaslading. Een item met
`fabricClass: 'handwash'` en een temperatuur zou dan in de machinelading
terechtkomen en de hele lading naar "geen programma, met de hand wassen" trekken.
Het item van 2026-09-26 over de LG zegt al dat een handwaslabel machinewas
uitsluit, ook op Wol. Die regel is nu consequent doorgetrokken: beide gevallen
gaan naar de handwaslading van hun kleurgroep. Aangepast in SPEC §6.1.

### 2026-09-27 — Volgorde bij gelijkwaardige programma's

§6.4 zegt "hoogste rank", maar de LG heeft drie katoenprogramma's (Katoen, Eco
40-60, Baby Care) en vier synthetische met gelijke temperaturen. Er is dus een
vaste tie-break nodig, anders hangt het advies af van de volgorde in de database.
De volgorde is:

1. `preferredColorGroups`, zoals §4.3 het bedoelt;
2. de hoogste haalbare temperatuur;
3. het programma met de meeste temperatuuropties, als maat voor "algemeen";
4. de naam.

Gevolg bij de startlijst: katoen wordt "Katoen" en niet Baby Care of Eco. Een
synthetische lading wordt "Easy Care", puur alfabetisch voor Gemengde stof,
Intensief en Sport. Dat laatste is willekeurig. De alternatieven staan er altijd
onder, dus de gebruiker ziet de keus. Wil de eigenaar liever Gemengde stof voor
gemengde ladingen, dan is een volgorde- of voorkeursveld op het programma de
nette oplossing, en niet een speciale regel in de planner.

### 2026-09-27 — Invulling van de waarschuwingen

- **Eén stap bij temperatuur** is één positie in 30 / 40 / 60 / 95, naar analogie
  van de stofklassen. Van 60 naar 30 waarschuwt dus (SPEC-voorbeeld), van 60 naar
  40 niet.
- **"Eén item trekt omlaag"** geldt alleen als de afwijkende items niet de
  meerderheid zijn. Anders is het geen uitschieter maar de lading zelf.
- **Kleine lading:** drempel 4, dus een melding bij 1 tot 3 items. Geen melding bij
  een `washSeparately`-item (dat moet toch alleen) en niet bij handwas (geen
  machine).
- De temperatuurwaarschuwing geldt voor elke lading, niet alleen als er handdoeken
  in zitten. Het handdoekvoorbeeld in §6.3 is een voorbeeld, geen voorwaarde.

### 2026-09-27 — Wasmand en ladingen apart, samenstellen is aanvullend

De wasmand toont alleen vuile items die nog niet in een geplande lading zitten.
"Ladingen samenstellen" plant alleen die items en laat bestaande ladingen,
inclusief splitsingen, met rust. Wie een item later in de wasmand gooit en het bij
de bestaande lading wil hebben, gebruikt "Alles opnieuw samenstellen". Die knop
zegt er zelf bij dat splitsingen dan vervallen. Stil opnieuw plannen bij elke
toevoeging zou de keuzes van de gebruiker ongedaan maken, en die zijn in de
aanvullingen hierboven juist expliciet van de gebruiker gemaakt.

Ladingen is een eigen tab (vijf in totaal) in plaats van een subscherm van de
wasmand. Het is het scherm dat je gebruikt staand bij de machine, en SPEC §5 noemt
het als apart scherm.

De losse knop "Gewassen" per item in de wasmand (zie "Handmatig afvinken in de
wasmand tot fase 5") blijft, maar minder prominent. Hij is voor wat buiten de
planner om gewassen wordt. De hoofdroute is nu een lading afvinken.

### 2026-09-27 — Programmatabel uit de handleiding als losse referentiedata

De eigenaar heeft de programmatabel uit de handleiding van de LG GC3M108N3
overgenomen. Die staat in `src/lib/programReference.ts` als vaste data, één rij per
meting, en niet als velden op `WashProgram`. Er is nog geen feature op gebouwd.

**Waarom los.** `WashProgram` is van de gebruiker: hij hernoemt, verwijdert,
voegt toe en kan de hele lijst terugzetten. De handleiding staat vast. Zouden de
metingen velden op het programma zijn, dan kon een bewerking ze overschrijven, en
na "Terugzetten naar startlijst" zou onduidelijk zijn wat uit de handleiding kwam
en wat de gebruiker zelf had ingevuld. Los houden maakt dat onderscheid
structureel. Om dezelfde reden blijft `durationMin` op `WashProgram` staan, als
eigen waarneming van het display, naast de duur uit de handleiding.

**Waarom koppelen via `referenceKey` en niet op naam.** De gebruiker kan
programma's hernoemen, en de namen verschillen nu al: de handleiding zegt
"Snelwas 30", de startlijst "Quick 30". Het veld staat op de startlijst en het
programmaformulier bewaart het bij opslaan (`updateProgram`). Dat laatste was
nodig, want de oude `updateProgram` schreef alleen de formuliervelden weg en zou de
koppeling bij de eerste bewerking gewist hebben. Een test controleert dat elke
`referenceKey` in de startlijst naar een bestaande rij wijst, zodat een tikfout de
koppeling niet stil kan breken.

**Waarom de ℃-kolom nooit een instelling mag worden.** De handleiding definieert
die kolom als "maximumtemperatuur in het behandelde wasgoed": wat het wasgoed
feitelijk bereikt, niet wat je op de knop zet. Eco 40-60 bereikt 45 °C maar wordt
ingesteld op 40 of 60; Katoen 60 bereikt 53 °C. Belandt zo'n waarde in `tempOptions`,
dan biedt de app instellingen aan die de machine niet heeft. Vergelijkt de planner
hem met een labelmaximum, dan klopt de grondregel "het label is een maximum" niet
meer: 53 lijkt onder een label van 60 te blijven terwijl het programma op 60 staat.
Daarom heet het veld `reachedTempC`, met commentaar erbij, en nooit `tempC`. De
planner importeert de referentiedata niet.

**Letterlijk en zonder interpolatie.** De 1360 rpm bij twee Eco-rijen, tegenover
1350 elders, is overgenomen zoals gedrukt, met een opmerking in de code. Een
waarde "verbeteren" zou een meting vervalsen. Katoen op 40 °C zonder Intensief
staat niet in de tabel en wordt niet uit 20 en 60 afgeleid: het verband tussen
temperatuur, duur en verbruik is niet lineair, en een verzonnen getal met de
uitstraling van een handleidingwaarde is erger dan geen getal.

**Twee bevindingen, nog niet verwerkt in de startlijst:** Intensief staat in de
handleiding als optie bovenop Katoen ("Katoen 40 ℃ + Intensief") en niet als eigen
programma, en Mix en Snelwas 30 hebben een kleinere belading dan 8 kg. Beide staan
in SPEC §11, met de vraag aan de eigenaar om Intensief op de machine te
controleren.

Let op: een programmalijst die al in de database stond vóór deze wijziging, heeft
nog geen `referenceKey`. De startlijst heeft ze wel, dus "Terugzetten naar
startlijst" geeft de koppelingen. Bestaande programma's alsnog koppelen zou op naam
moeten, en dat is precies wat hier vermeden wordt. Daarom is dat niet stil gedaan.

### 2026-09-27 — De startlijst komt van de knop van de machine, niet uit webshops

De eigenaar heeft de standen op de programmaknop van de LG GC3M108N3 zelf
afgelezen. De vorige startlijst klopte niet: die kwam uit specificatietabellen van
webshops, niet van de machine. Dit item vervangt de namen uit "Model is LG
GC3M108N3, lijst uit drie bronnen" hierboven.

Op de knop staat, in deze volgorde: Katoen · Eco 40-60 · Mix · Synthetisch · Extra
verzorging · Sportkleding · Delicaat · Wol · Snelwas 30 · Spoelen + Centrifugeren.

| Oud (webshop) | Nieuw (knop) |
|---|---|
| Gemengde stof (Mix) | Mix |
| Easy Care | Synthetisch |
| Baby Care | Extra verzorging (babysymbool op de knop) |
| Sport | Sportkleding |
| Fijne was / Zijde | Delicaat |
| Quick 30 | Snelwas 30 |
| Intensief / Outdoor | vervallen, staat niet op de knop |

**Zet de oude namen niet terug.** Ze staan op webshops en in specificatietabellen, en
zien er daardoor gezaghebbend uit. Maar wat telt is wat er op de knop staat, en dat
is nu vastgesteld door iemand die voor de machine stond. Een test legt de namen en
de volgorde vast.

`LG_GC3M108N3_PROGRAMS` staat in de code in knopvolgorde. De database bewaart geen
volgorde, en het instellingenscherm sorteert nog steeds op stofklasse en naam (zie
"Programmalijst gesorteerd van ruw naar zacht"). De sleutel `lg-gc3m108n3/quick-30` heet nu `lg-gc3m108n3/snelwas-30`,
zodat hij bij de echte naam past.

**Spoelen + Centrifugeren staat op de knop maar niet in de lijst.** Het is een
nabehandeling, net als Trommelreiniging, en geen wasprogramma. De planner mag het
nooit als kandidaat voorstellen, want het wast niet. Het staat daarom bewust niet
in de startlijst, ook niet "voor de volledigheid". Een test bewaakt dat.

**Wat vastligt en wat niet.** De namen komen van de knop. De temperatuurbereiken zijn
nog een aanname, behalve waar de referentiedata ze bevestigt (Katoen 20, 40 en 60).
De melding "Controleer deze lijst tegen de knop op je wasmachine" blijft daarom
staan, en de vraag blijft open in SPEC §11.

Gevolg voor de volgorde bij gelijkwaardige programma's (zie "Volgorde bij
gelijkwaardige programma's"): een synthetische lading krijgt nu "Mix", alfabetisch
vóór Sportkleding en Synthetisch. Katoen blijft winnen van Eco 40-60 en Extra
verzorging, want het heeft meer temperatuuropties.

### 2026-09-27 — Intensief is een optie bovenop Katoen

Beantwoordt de open vraag uit SPEC §11. De handleiding noemde Intensief alleen als
"Katoen 40 ℃ + Intensief", en de knop bevestigt het: er is geen aparte stand
Intensief of Outdoor. Intensief is een optie die je bij Katoen aanzet, geen
zelfstandig programma.

Daarom is "Intensief / Outdoor" uit de startlijst verdwenen. De vraag of het
`synthetic` of `cotton` moest zijn, vervalt daarmee. De referentierij "Katoen 40 ℃ +
Intensief" hoort bij Katoen (`option: 'intensive'`) en blijft zo staan.

Opties zoals Intensief zitten niet in het datamodel van `WashProgram`. De planner
adviseert een programma en een temperatuur, geen opties. Moet dat ooit wel, dan is
het een nieuwe beslissing.

### 2026-09-27 — Back-up: wat erin zit, wat niet, en waarom import alles of niets is

**Settings staan niet in de export.** De taak noemde items, programma's en ladingen,
en daar is het bij gebleven. Belangrijker: in fase 7 staat de Gemini API-key in de
`settings`-tabel. Een back-upbestand belandt in iCloud Drive, in een mail aan jezelf
of op een USB-stick. Een key hoort daar niet in. Vlaggen zoals "lijst
gecontroleerd" en de datum van de laatste export zijn van het apparaat, niet van de
data. Gevolg: na "Alles vervangen" op een nieuw apparaat verschijnt de melding
"Controleer deze lijst" weer. Eén tik, en eerlijk: dat apparaat heeft zelf niets
gecontroleerd.

**Eerst alles lezen, dan in één transactie schrijven.** `parseBackup` controleert het
hele bestand en decodeert de foto's voordat de database wordt aangeraakt. Elk record
wordt opnieuw opgebouwd uit bekende velden, zodat een aangepast of vreemd bestand
geen onbekende velden in de database kan zetten. Het schrijven gebeurt in één
Dexie-transactie over items, programma's en ladingen. Een fout halverwege, ook een
fout van de browser zelf, breekt de transactie af en rolt alles terug. Getest in
WebKit door een schrijfactie halverwege kunstmatig te laten mislukken: de database
bleef identiek.

**Eén slecht record wijst het hele bestand af.** Het alternatief, de goede records
importeren en de slechte overslaan, is precies het "half importeren" dat niet mag.
De melding noemt het record in een technisch detail (`items[3].colorGroup`), zodat
het bestand te repareren is.

**Twee uitzonderingen op "afwijzen".** Een `referenceKey` die de app niet meer kent,
vervalt, in plaats van de back-up af te wijzen. Een programma met een verouderde
koppeling is nog steeds een goed programma. Onbekende extra velden worden
genegeerd, want een oud bestand moet in een nieuwere app blijven werken.

**`schemaVersion` begint op 1.** Het datamodel is tijdens fase 5 veranderd
(`WashLoad`), maar er bestond toen nog geen export. Versie 1 is dus het model zoals
het nu is. Bij een volgende wijziging gaat het getal omhoog, en `parseBackup` moet
dan versie 1 blijven lezen.

**Na import de regels voor geplande ladingen opnieuw toepassen.** Samenvoegen kan
ladingen en items van verschillende momenten combineren: een lading die verwijst
naar een item dat hier al schoon is, of een item in twee ladingen.
`cleanPlannedLoads` herstelt de regel uit fase 5.

**Delen op de telefoon, downloaden op de computer.** Een `<a download>` in een
geïnstalleerde web-app op iOS opent het bestand in een voorbeeldscherm zonder
terugknop. Het deelmenu is daar de betrouwbare route naar Bestanden. Op de Mac
verwacht je een download. Het onderscheid gaat op `pointer: coarse`. De datum van de
laatste export wordt alleen vastgelegd als het delen niet geannuleerd is.

### 2026-09-27 — Labelscanner: hoe de AI-uitkomst een voorstel blijft

**Eén constante voor het model.** `GEMINI_MODEL` in `src/geminiModel.ts`, met
commentaar voor de eigenaar. Modelnamen van Google veranderen sneller dan de rest
van deze app. De startwaarde `gemini-2.5-flash` kon bij het bouwen niet
gecontroleerd worden; "Test de key" meldt het met een eigen boodschap als Google de
naam niet (meer) kent.

**"Test de key" vraagt model-informatie op, geen generatie.** `GET
models/{model}` kost geen quota en test in één keer de key, de verbinding én de
modelnaam. Een echte generatie-aanroep zou quota verbruiken en bij een fout minder
duidelijk zijn over de oorzaak.

**De key alleen in de header.** Google accepteert de key ook als `?key=` in de URL.
Maar URL's komen in browsergeschiedenis, logs en foutrapporten terecht. De header
`x-goog-api-key` niet. Fouten worden omgezet naar een eigen type met alleen een soort
en een HTTP-status. De originele fout en de tekst van de server worden bewust
weggegooid, zodat er langs die weg niets van de key of het verzoek in een melding
of log kan komen.

**`null` bij temperatuur is dubbelzinnig, dus conservatief.** Het schema uit §8.2
gebruikt `null` voor "niet machinewassen", en §8.3 gebruikt `null` voor "twijfel".
Die twee zijn in het antwoord niet uit elkaar te houden. "Niet in de machine" is een
echte keuze met gevolgen: het item gaat dan naar de handwaslading. Daarom wordt
`null` alleen zo overgenomen als de scan tegelijk `handwash` zegt met een
confidence die niet `low` is. In alle andere gevallen blijft het veld leeg en kiest
de gebruiker, wat het formulier toch al afdwingt.

**Waarden buiten het vocabulaire niet afronden.** Gemini's `responseSchema` kan een
integer niet tot 30/40/60/95 beperken. Een "50" afronden naar 40 zou veilig lijken,
want lager wassen mag. Maar dan vult de app een waarde in die niet van het label
komt, en markeert die ook nog als "uit scan". Zo'n veld blijft leeg en de
confidence gaat naar `low`, zodat de waarschuwing verschijnt.

**`washSeparately` wordt niet achteraf gecorrigeerd.** De regel over "wash dark
colors separately" zit letterlijk in de prompt (een test bewaakt dat), en het veld
wordt gemarkeerd als "uit scan", naast de uitleg die het formulier er al bij geeft.
Een eigen tekstcontrole op het antwoord van het model zou vrije tekst parsen, en dat
mag niet (§8.2). Bovendien kan de app niet betrouwbaar zien of een label ook nog
iets anders zegt.

**Labelfoto standaard niet bewaren.** §7.1 zegt standaard uit. Na een scan staat er
een vinkje "Labelfoto bij dit item bewaren". Een nieuwe scan vervangt de foto en zet
het vinkje weer uit. Een al bewaarde labelfoto is in het formulier te zien en te
verwijderen.

**Geen scanknop zonder key, ook geen verwijzing.** Het formulier toont zonder key
niets over scannen. Handmatig invoeren is het hoofdpad, en alleen Instellingen gaat
over de key.

### 2026-09-27 — Uitleg over de key zonder het woord "browseropslag"

Bij "Labels scannen" in Instellingen stond: *"De key staat in de browseropslag van
ahipwhale.github.io. Andere apps op hetzelfde adres kunnen daar ook bij."* Op
verzoek van de eigenaar is dat herschreven. Voor iemand die niet technisch is, klinkt
"browseropslag van ahipwhale.github.io" alsof de key in de cloud of op die website
staat. Dat is precies wat niet gebeurt.

De tekst zegt nu eerst waar de key wél staat (alleen op dit apparaat, in de browser
zelf) en waar hij níet heen gaat (niet naar ahipwhale.github.io of een andere
server, alleen naar Google bij het scannen). Daarna volgt de kanttekening uit
SPEC §10.2: andere apps op hetzelfde adres kunnen op dit apparaat bij de key.

De kanttekening is gebleven, want de gedeelde origin is een echt risico. Maar de
volgorde is omgedraaid: eerst de geruststelling die klopt, dan de beperking. Houd
teksten over opslag en privacy in dezelfde vorm: zeg in gewone woorden waar data
staat en waar hij heen gaat, en gebruik geen technische termen die een verkeerd
beeld geven.

### 2026-09-28 — Modelkeuze voor de labelscanner

Dit vervangt de vaste constante `GEMINI_MODEL` uit "Labelscanner: hoe de
AI-uitkomst een voorstel blijft". De eigenaar wil tussen een Flash- en een
Flash-Lite-model kunnen wisselen en het verschil zien, zonder in de code te duiken.
Instellingen heeft nu een keuzelijst: Gemini 3.5 Flash Lite (standaard), Gemini 3.8
Flash, en een vrij invoerveld. De bekende modellen staan in
`src/lib/geminiModels.ts`, de keuze in `settings` onder `gemini:model`, naast de key.

**Waarom de lijst uitbreidbaar is.** Google faseert modellen uit en brengt nieuwe
uit, sneller dan deze app wordt bijgewerkt. Een vaste lijst zonder vrij veld betekent
dat de scanner op de dag van een uitfasering stopt, en dan alleen met een
codewijziging en een nieuwe deploy weer werkt. Met het vrije veld typt de eigenaar
de nieuwe naam uit AI Studio in, en "Test de key" (die met het gekozen model test)
laat meteen zien of Google hem kent. Het veld accepteert alleen tekens waaruit een
model-id bestaat, omdat de naam in de URL van het verzoek komt. Een onbekend model
krijgt een eigen melding die naar de modelkeuze verwijst, en niet de algemene
netwerkfout: juist bij een zelf ingetypte naam moet duidelijk zijn dat de naam het
probleem is.

**Waarom limieten met een datum erbij staan.** De verschillen tussen de modellen
zitten vooral in de gratis limieten: 500 tegenover 20 scans per dag. Dat is
precies wat de eigenaar moet weten om te kiezen. Maar Google stelt die limieten per
project en per tier vast en past ze aan zonder aankondiging. Als vaststaand feit in
de interface zijn ze binnen een paar maanden onjuist, zonder dat iemand het merkt.
Met "per september 2026" erbij en een link naar AI Studio is een verouderd getal
herkenbaar als verouderd. Voor een zelf ingevuld model toont de app geen limieten:
een verzonnen getal is erger dan geen getal (zie ook de referentiedata uit de
handleiding). Om dezelfde reden staan er geen claims over hoe goed een model labels
leest, alleen wat bekend is.

**Waarom Flash Lite de standaard is.** Elke scan is een voorstel dat de gebruiker
nakijkt voordat hij opslaat. Een lichter model kost dus hooguit wat extra correcties,
geen verkeerde data. De daglimiet bepaalt of een garderobe in één avond of in vier
avonden ingevoerd is. Deze afweging staat in één regel in de interface.

**Waarom het gebruikte model níet per item wordt bewaard.** Bij elk scanvoorstel
staat klein welk model het heeft uitgelezen, maar dat wordt niet opgeslagen bij het
kledingstuk. De opdracht vroeg op één plek expliciet om het niet op te slaan, en op
een andere plek om vast te leggen "waarom het per item wordt bewaard". Die twee
spreken elkaar tegen; de expliciete en gedetailleerde instructie is gevolgd.
De reden: na het opslaan zijn de gegevens van de gebruiker, niet van het model. Hij
heeft ze nagekeken en misschien aangepast, dus "gescand met X" zou na opslaan iets
suggereren wat niet meer klopt. Het model tonen is bedoeld om direct na de scan het
verschil tussen de modellen te zien, en daarvoor is het voorstel de juiste plek.
Moet het ooit wel per item bewaard worden, dan is dat een nieuwe beslissing, en
hoort het ook in de export.

### 2026-09-28 — Duur en verbruik tonen, nooit ermee sorteren

Het ladingenscherm toont nu bij het aanbevolen programma en de alternatieven wat de
handleiding over duur, energie en water zegt. De eigenaar wil zien of hij onnodig
het lange programma kiest. De referentiedata werd tot nu toe door geen enkel scherm
gebruikt.

**Het is informatie, geen sorteerregel.** De volgorde van de kandidaten in §6.4
blijft precies zoals hij was: eerst veiligheid (rang en temperatuur), dan
reinigingskracht, en pas daarna tie-breaks die niets met snelheid te maken hebben.
Nu de cijfers op het scherm staan, zal het verleidelijk zijn om bij gelijke
kandidaten "de kortste eerst" te zetten, of om Eco 40-60 voorrang te geven omdat
het zuiniger is. Niet doen. Een sorteerregel op duur kan alleen werken voor de paar
programma's die gemeten zijn. De andere programma's hebben geen cijfer en zouden
dan onvoorspelbaar zakken of stijgen. Bovendien verschuift het de vraag van "wat is
veilig en schoon" naar "wat is snel", en dat is een productbeslissing die de
eigenaar niet genomen heeft. Een test bewaakt dat `rankPrograms` dezelfde volgorde
geeft, welke duur er ook bij de programma's staat.

**Alleen exacte metingen, onbekend blijft onbekend.** Dezelfde lijn als bij het
vastleggen van de referentiedata: niets interpoleren, niets afronden tot iets wat
op een meting lijkt. Katoen op 40 °C laat niets zien, ook al zijn 20 en 60 bekend.
"Katoen 40 ℃ + Intensief" is een andere wasbeurt en telt niet als Katoen op 40.
Een lege plek is eerlijker dan een getal dat uit de handleiding lijkt te komen maar
verzonnen is.

**Mix en Snelwas 30 blijven leeg.** De handleiding noemt voor die twee rijen geen
temperatuurinstelling. Eén meting bij een onbekende instelling tonen bij "Mix op
20 °C" is precies het afleiden dat niet mag. Eco 40-60 is anders: dat programma heeft
geen aparte instelling (het wast 40- en 60-graden-katoen in één cyclus) en is bij
drie beladingen gemeten. Die metingen gelden voor het programma als geheel en staan
er daarom als bereik, met de vulling erbij.

**Handleiding gaat voor eigen waarneming.** Staat bij een programma zelf een duur
ingevuld (`durationMin`), dan verschijnt die alleen als er geen meting uit de
handleiding is, met "eigen waarde, niet uit de handleiding" erbij. Zo blijven de
twee bronnen zichtbaar gescheiden, zoals afgesproken bij het vastleggen van de
referentiedata.

### 2026-09-28 — Geschiedenis zonder totalen, en leesbaar na verwijderen

Afgeronde ladingen werden al opgeslagen (`status: 'done'`, `completedAt`, `tempC`,
`programId`) maar nergens getoond. Er is nu een geschiedenisscherm onder Ladingen.

**Geen totalen of statistieken.** Verbruik optellen over wasbeurten lijkt voor de
hand te liggen nu de referentiedata op het ladingenscherm staat. Maar voor de meeste
programma's is niets gemeten (zie "Duur en verbruik tonen, nooit ermee sorteren").
Een totaal zou dus een getal zijn op basis van halve data, dat eruitziet als het
hele verhaal. Totalen kunnen later, als de eigenaar echte wasbeurten heeft gedraaid
en blijkt welke programma's hij werkelijk gebruikt. Dan kan ook eerlijk getoond
worden hoeveel wasbeurten wel en niet in het totaal zitten.

**Een ontbrekend item breekt niets.** Een lading bewaart de ids van de items, en
items kunnen na de wasbeurt verwijderd worden. De geschiedenis toont de items die
nog bestaan en noemt de rest als aantal ("1 item is inmiddels verwijderd"). Het
totaal aantal items van de wasbeurt blijft kloppen.

**Het programma: huidige naam, of een leesbare terugval.** Een lading bewaart
alleen het `programId`, niet de naam op het moment van wassen. Een hernoemd
programma staat er daarom met zijn huidige naam. Dat is meestal wat je wilt,
bijvoorbeeld na het corrigeren van "Quick 30" naar "Snelwas 30". Een verwijderd
programma wordt "Programma inmiddels verwijderd", met de vastgelegde temperatuur
erbij. Een lading zonder programma is met de hand gewassen. De naam alsnog per
lading opslaan kan, maar dat is een wijziging van het datamodel en de export. Dat
is niet gedaan zolang de huidige naam volstaat.

### 2026-09-28 — "Alle kleding en wasbeurten verwijderen" raakt alleen items en ladingen

Instellingen heeft onder Back-up een knop om alle kleding en wasbeurten te
verwijderen. De eigenaar heeft de app getest en wil met een lege kast beginnen
voordat hij zijn echte garderobe invoert.

**Alleen `items` en `loads`.** De programmalijst en de `settings` (API-key, gekozen
model, "lijst gecontroleerd", datum van de laatste export) blijven staan. Dat is het
hele punt van de functie: opnieuw beginnen met de kleding, niet met het opnieuw
instellen van de app. De programmalijst is afgestemd op de knop van de eigen machine
en misschien met de hand aangepast, en de key is aangemaakt in AI Studio. Dat is
configuratie die je bij opnieuw beginnen juist wilt houden. Het verschil is
hetzelfde als bij de export (zie "Back-up: wat erin zit, wat niet"): items en
ladingen zijn data, programma's en instellingen zijn inrichting. Wie echt alles kwijt
wil, kan de websitegegevens in de browser wissen.

**Eén transactie.** Items en ladingen worden samen geleegd, zodat je nooit
achterblijft met ladingen die naar verdwenen items verwijzen, of andersom. De logica
staat in `src/lib/freshStart.ts` en krijgt de database als parameter. Zo kan een
unit test zonder browser bewijzen welke tabellen geleegd worden en welke niet.
Een test op een echte IndexedDB zou `fake-indexeddb` vragen, een nieuwe
dependency. Die is niet toegevoegd. Het gedrag is daarnaast in WebKit gecontroleerd
op de echte database.

**Bevestiging met de export ernaast.** De bevestiging zegt precies wat verdwijnt en
wat blijft, en dat het niet ongedaan te maken is (harde regel 6). Tekst bij de knop
en in de bevestiging wijst naar "Back-up maken", die er direct boven staat. Na
afloop volgt een melding, omdat een lege kast anders niet van een fout te
onderscheiden is.

### 2026-09-28 — Kledingfoto mee in de labelscan, in één aanroep

De scan stuurt naast de labelfoto ook de foto van het kledingstuk mee, als het item
er een heeft. Daaruit komen voorstellen voor `category`, `colorGroup` en `name`. Dit
lost fase 8 (kleurgroep afleiden uit de itemfoto) op.

**Waarom één aanroep met twee foto's.** Gemini verwerkt meerdere afbeeldingen in één
request. Twee losse aanroepen zouden elke scan twee keer van de daglimiet laten
kosten. Bij 500 per dag op Flash Lite en 20 op Flash (zie "Modelkeuze voor de
labelscanner") is dat het verschil tussen een garderobe in één of in twee avonden
invoeren. Eén aanroep betekent ook één antwoord met één `confidence`, en één plek
waar het mis kan gaan.

**Waarom de prompt zegt wat uit welke foto komt.** Zonder die afspraak kan het model
een temperatuur "zien" aan de stof op de kledingfoto, of een categorie afleiden uit
de tekst op het label. Beide zijn gokken die eruitzien als uitlezen. Het label levert
de wasinstructies, de kledingfoto categorie, kleurgroep en naam, en de prompt
verbiedt elke kruising. De labelfoto blijft verplicht: zonder label zijn de
wasinstructies niet te lezen. Die zijn het doel van de scanner, dus een scan op
alleen de kledingfoto bestaat niet. Zonder kledingfoto negeert de app de drie velden
ook als het model ze toch invult, zodat er niets in het formulier komt wat niet
gezien is.

**Waarom `colorGroup` bij twijfel leeg blijft.** De kleurgroep bepaalt bij welke was
een kledingstuk terechtkomt, en de planner mengt kleurgroepen nooit (§6.1). Een
verkeerde kleurgroep is dus een verkeerde was, bijvoorbeeld een donker kledingstuk
tussen de witte. Een leeg veld kost de gebruiker één tik, want het formulier vraagt
er toch om. Kleur op een foto hangt ook af van licht en witbalans. Daarom zegt de
prompt dat bij twijfel `null` met een lage `confidence` beter is dan een gok, en
vult de app `null` niet in. Voor `category` is het omgekeerd: bij twijfel `other`,
omdat een verkeerde categorie niets aan de was verandert. Hij bepaalt alleen het
voorgestelde verschoningsritme, en dat is zelf ook een voorstel.

**De naam vult alleen een leeg veld.** Een naam die de gebruiker al typte, is beter
dan een voorstel. Bij opnieuw scannen van een bestaand item blijft de naam dus
staan. Categorie en kleurgroep worden wel overschreven en gemarkeerd, zoals de
andere scanvelden.

**Het ritme komt uit de app, niet uit de AI.** Stelt de scan een categorie voor, dan
volgt `refreshIntervalDays` via `suggestedRefreshInterval`, precies zoals bij het
zelf kiezen van de categorie. Het model levert geen ritme.

**De kledingfoto is de thumbnail van 320 px.** Het origineel wordt nooit bewaard
(harde regel 4), en voor categorie en kleur is 320 px voldoende. Blijkt de
kleurgroep in de praktijk vaak leeg of verkeerd, dan kan de kledingfoto op het
moment van kiezen ook op een groter formaat naar de scan gaan, zonder hem zo op te
slaan.

**Botsing met CLAUDE.md, harde regel 3.** Die zegt dat AI "uitsluitend" gebruikt
wordt voor het uitlezen van een foto van een waslabel. Met deze wijziging kijkt de
scan ook naar de kledingfoto. De geest van de regel blijft staan (geen AI in de
planner, AI levert alleen voorstellen), maar de formulering klopt niet meer. CLAUDE.md
is niet aangepast, omdat de eigenaar daarover beslist.

### 2026-10-03 — Foto vergroten in de kast, en de foto blijft 320 px

Na het invoeren van de echte kast wilde de eigenaar een foto in de kast kunnen
vergroten. Tikken op de thumbnail toont hem nu schermvullend. Tikken op de rest van
de rij opent zoals voorheen het detailscherm.

**De foto is een eigen knop, naast de link.** De thumbnail zat binnen de `<Link>` van
de rij. Een knop binnen een link is ongeldige HTML en gedraagt zich op iOS
onvoorspelbaar: soms opent de link, soms de knop, soms allebei. De rij is daarom
opnieuw ingedeeld. De fotoknop staat links en los, de link beslaat alleen nog het
tekstblok (met `flex-1`, zodat de rest van de rij aantikbaar blijft), en de
wasmandknop rechts is ongewijzigd. Een item zonder foto heeft geen fotoknop, alleen
de lege thumbnail.

**De vergroting is zacht, en dat is goed genoeg.** De opgeslagen foto is 320 px aan
de langste zijde (zie "Foto's naar 320px, labelfoto's naar 1024px"). Schermvullend
op een retinascherm is dat zichtbaar opgeschaald. Het doel is herkennen welk
kledingstuk het is, en daarvoor volstaat het. De thumbnailgrootte is bewust niet
verhoogd, vanwege het opslagquotum dat in die beslissing is doorgerekend, en omdat
de hele bestaande kast dan opnieuw gefotografeerd zou moeten worden. Blijkt de
scherpte in de praktijk te krap, dan is een tweede, grotere foto per item de
oplossing. Dat is een eigen beslissing met eigen gevolgen voor het quotum.

De vergroting is een eigen component (`PhotoViewer`) zonder nieuwe dependency, zodat
de groepskaart uit stap 5 van PLAN.md hem kan hergebruiken.

### 2026-10-03 — Verschoningsritme alleen bij handdoeken en beddengoed

Een verschoningsritme kan nu alleen bij de categorieën in `REFRESH_CATEGORIES`
(`towel` en `bedding`, in `src/lib/refresh.ts`). Daar staat het op één plek, zodat er
later een categorie bij kan zonder te zoeken. `suggestedRefreshInterval` volgt die
lijst.

**Waarom ritmes buiten de lijst gewist worden.** De eigenaar had tijdens het testen
ritmes op andere categorieën kunnen zetten. Na deze wijziging toont het formulier
daar geen ritmeveld meer. Zo'n item zou in het verschoningsoverzicht blijven staan,
met een ritme dat nergens meer te bewerken of uit te zetten is. Onzichtbare data
die gedrag stuurt, is erger dan data die weg is. Daarom:

- wist een migratie bij het opstarten (`clearDisallowedRefreshIntervals`) die ritmes
  in één transactie. Ze is idempotent en doet niets als er niets te wissen is;
- wist het formulier het ritme bij het wisselen naar een categorie zonder ritme, in
  plaats van het onzichtbaar te bewaren;
- maken het opslaan van een item en het terugzetten van een back-up een ritme
  buiten de lijst altijd leeg (`allowedRefreshInterval`). Dat is het vangnet: een oud
  exportbestand zou zulke ritmes anders terugbrengen.

Alleen `refreshIntervalDays` wordt gewist. `lastWashedAt` blijft staan, want dat is
ook gewoon de datum van de laatste wasbeurt.

**Waarom een eenmalige melding.** Hoeveel items dit raakt, hangt af van de data op
het apparaat van de eigenaar, en die is vanuit de code niet te zien. De migratie
onthoudt daarom de namen van de items die ze aanpaste, en de kast toont die één keer
("… is het ritme gewist bij 2 items: Badjas en Pyjama"), tot de eigenaar op
"Begrepen" tikt. Zonder melding zou een item stilletjes uit het
verschoningsoverzicht verdwijnen.

Een theedoek hoort volgens "Geen categorie voor theedoeken" als `towel` ingevoerd te
zijn, en blijft dus ongemoeid.

### 2026-10-03 — Automatisch naar de wasmand: afgeleid, niet gemigreerd

Sokken en ondergoed gaan na één keer dragen vanzelf naar de wasmand. Per item is dat
aan te passen met het nieuwe optionele veld `wearsBeforeWash`.

**De standaard wordt afgeleid, niet opgeslagen.** `wearsBeforeWash()` in
`src/lib/laundryState.ts` neemt de waarde van het item als die er is, en anders de
standaard van de categorie (sokken en ondergoed 1, de rest geen). Daardoor krijgen
de sokken en onderbroeken die de eigenaar al had ingevoerd het gedrag meteen, zonder
dat er iets aan zijn data verandert. Hier is bewust níet het patroon van
`refreshIntervalDays` gevolgd, dat bij het aanmaken een voorstel opslaat. Een
opgeslagen standaard is op bestaande items alleen met een migratie te krijgen, en
een latere wijziging van de standaard zou weer een migratie vragen. Een afgeleide
standaard verandert overal tegelijk.

**Leeg en "niet automatisch" zijn verschillende dingen.** Leeg betekent "gebruik de
standaard". Wie de automaat uit wil zetten op een item dat hem via de categorie zou
krijgen, kiest "Niet automatisch". Dat wordt opgeslagen als `0`. Een leeg veld
daarvoor gebruiken zou die twee betekenissen door elkaar halen.

**De beslissing zit in `markWorn`, niet in de interface.** `markWorn` blijft een
pure functie die een `LaundryPatch` teruggeeft, en zet `isDirty` alleen van `false`
naar `true`. Een item dat al in de wasmand ligt, blijft daar. Na `markWashed` staat
`wearCount` weer op 0, dus de automaat werkt elke wascyclus opnieuw.

**Het detailscherm meldt het.** Een item dat bij "Gedragen" vanzelf naar de wasmand
gaat, verdwijnt anders verrassend uit de kast. De melding zegt wat er gebeurde en
dat "Terug naar kast" het terugdraait.

**Exportschema versie 2.** Dit is het eerste nieuwe veld in de export, dus
`BACKUP_SCHEMA_VERSION` gaat van 1 naar 2. Een bestand met versie 1 importeert
gewoon: het veld ontbreekt en dan geldt de categoriestandaard. Een `wearsBeforeWash`
die geen geheel getal van 0 of meer is, maakt het bestand ongeldig.

### 2026-10-03 — "Instellingen overnemen van…": welke velden wel en niet

Bij veel onderbroeken van één merk in verschillende prints hoeven de wasinstructies
niet steeds opnieuw ingevuld te worden. Het itemformulier heeft daarvoor
"Instellingen overnemen van…": kies een bestaand item, en het formulier neemt een
deel van de velden over.

**Wel overgenomen:** `category`, `brand`, `material` en de wasinstructies
(`maxTempC`, `fabricClass`, `washSeparately`, `bleachAllowed`, `ironMaxDots`,
`tumbleDryAllowed`). Dat is wat bij hetzelfde kledingstuk in een andere print
gelijk is. Een leeg merk of materiaal bij het bronitem maakt dat veld ook leeg.

**Niet overgenomen:**

- `name`, `photo`, `labelPhoto`: die beschrijven juist dit ene exemplaar;
- `colorGroup`: de eigenaar noemt juist verschillende prints, en die kunnen in een
  andere kleurgroep vallen. De kleurgroep bepaalt bij welke was een kledingstuk
  terechtkomt, dus een verkeerde waarde is duurder dan een leeg veld. Dezelfde
  redenering als bij de scan (zie "Kledingfoto mee in de labelscan");
- `notes`: vrije tekst van het label of van de gebruiker, niet per se gelijk;
- toestand (`isDirty`, `wearCount`, `lastWashedAt`, `createdAt`) en keuzes per item
  (`refreshIntervalDays`, `wearsBeforeWash`, `groupId`). Wordt de categorie anders,
  dan volgt het verschoningsritme dezelfde app-logica als bij zelf kiezen; het
  ritme van het bronitem gaat niet mee.

**Een voorstel, net als de scan.** Overgenomen velden krijgen de markering
"overgenomen", naast "uit scan", via hetzelfde mechanisme in het formulier.
Wijzigt de gebruiker een veld zelf, dan verdwijnt de markering. Overnemen
overschrijft wat al ingevuld was. Daarom zegt de keuzelijst dat vooraf, en zet
"Ongedaan maken" het formulier daarna terug zoals het was. Overnemen voegt het item
niet toe aan een groep; dat is een andere handeling (stap 5 in PLAN.md).

### 2026-10-03 — Meerdere exemplaren: kopieën met een groep, geen aantalveld

De eigenaar heeft veel identieke witte sokken en wil die niet als twintig losse regels
in de kast. Hij wil ook kunnen aangeven hoeveel ervan gedragen zijn. Zijn eigen
voorstel was een aantalveld (`quantity`). Dat is niet gedaan.

**Waarom geen aantalveld.** `WashLoad.itemIds` is een lijst met id's. Met een
aantalveld kan één item gedeeltelijk vuil zijn: drie van de acht sokken. Dan moet een
lading niet "item X" maar "3 van item X" kunnen bevatten. Dat raakt `planLoads`,
`splitLoad`, `returnToBasket`, `completeLoad`, de geschiedenis, de export en de
regels voor geplande ladingen. Het zou de duurste wijziging in de app zijn geweest,
met het grootste risico voor de bestaande data van de eigenaar.

**Wat in plaats daarvan.** Eén record per fysiek exemplaar, en groeperen in de
weergave. Acht sokken zijn acht items met dezelfde `groupId`; de kast toont één
kaart "Witte sok ×8". De planner, de wasmand, de ladingen, de geschiedenis en de
export blijven precies zoals ze waren. Drie vuile sokken zijn gewoon drie vuile
items, en dat klopt: het zijn drie fysieke dingen die in de trommel gaan. De ladingen
en de geschiedenis tonen daarom ook losse exemplaren, één regel per stuk. Dit staat
nu ook als harde regel 9 in CLAUDE.md, zodat het aantalveld niet terugkomt.

**Kopiëren.** "Kopie maken" op het detailscherm maakt 1 tot 20 kopieën in één
transactie. Een kopie neemt alles over behalve de toestand. De foto's gaan mee als
bytes: een thumbnail is enkele tientallen KB, dus acht sokken passen ruim binnen het
budget uit "Foto's naar 320px". Vanaf 10 kopieën in één keer waarschuwt de app met de
opslag die het kost. Heeft het bronitem nog geen groep, dan krijgt het er een, en
zijn kopieën dezelfde.

**Eén tik is één exemplaar, en welk is vast.** Je draagt één paar sokken. "Gedragen"
werkt op het schone exemplaar met de laagste draagteller, en bij gelijke stand het
oudste. Zo slijten de sokken gelijkmatig, en is de keuze herhaalbaar en testbaar
(`pickForWear` en de andere pick-functies in `src/lib/groups.ts`). "Terug naar de
kast" slaat exemplaren in een geplande lading over: die horen bij de lading tot ze
gewassen zijn. "Gewassen" op een groepskaart in de wasmand werkt wel op alle
exemplaren van die kaart. Dat is een stapel sokken die buiten de planner om
gewassen is, geen draagbeurt.

**De kaart mag niet liegen.** Verschillen de exemplaren in kleurgroep, categorie,
temperatuur, stofklasse of "apart wassen", dan toont de kaart geen gedeelde waarde
maar "Instellingen verschillen per exemplaar". De planner gebruikt per item de eigen
waarden, dus wassen blijft correct. Een groep staat op de plek van zijn oudste
exemplaar bij "Op naam" en van zijn nieuwste bij "Nieuwste eerst", zodat hij niet
door de lijst springt zodra er een kopie bijkomt.

**Exportschema versie 3, niet 2.** PLAN.md wilde beide nieuwe velden
(`wearsBeforeWash` en `groupId`) onder één verhoging naar versie 2. Maar versie 2 was
al live sinds stap 3, en de eigenaar kan al een v2-export hebben. Zou `groupId` ook
onder v2 vallen, dan bestaan er twee v2-formaten. Een app die alleen het eerste kent,
zou de groepen dan stil laten vallen in plaats van het bestand te weigeren. Daarom
versie 3. Versies 1 en 2 importeren gewoon.
