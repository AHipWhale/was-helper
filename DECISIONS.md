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

### 2026-09-26 — Droger wel in het model, niet in de interface

De gebruiker heeft geen droger. Waslabels bevatten de informatie wel, en die
weggooien bij het scannen zou betekenen dat labels opnieuw gescand moeten worden
als er ooit een droger komt. Dus: veld vastleggen, geen schermruimte aan besteden.
