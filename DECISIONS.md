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
