# CLAUDE.md

Projectinstructies voor Claude Code. Kort houden — dit wordt elke sessie ingelezen.
Voor het volledige ontwerp: zie `SPEC.md`. Voor het waarom achter keuzes: `DECISIONS.md`.

## Wat dit is

Wasbeheer-PWA voor één gebruiker. Je legt je kleding en textiel eenmalig vast
(foto, kleurgroep, max. wastemperatuur, programma), en de app stelt daarna
wasladingen samen en vertelt welk programma op de eigen wasmachine gedraaid moet worden.

Draait volledig client-side. Geen backend, geen accounts, geen server.

## Stack

- Vite + React + TypeScript (strict mode aan)
- Tailwind CSS
- Dexie 4 als wrapper om IndexedDB
- vite-plugin-pwa (Workbox) voor manifest + service worker
- Deploy: statische build naar GitHub Pages
- AI: Gemini Flash via de AI Studio API, rechtstreeks vanuit de browser aangeroepen

Geen andere dependencies toevoegen zonder dit te overleggen. Elke extra library is
onderhoud dat de eigenaar er niet bij wil.

## Harde regels

1. **Geen backend.** Geen server, geen externe database, geen authenticatie.
   Alle data blijft in IndexedDB op het apparaat van de gebruiker.
2. **De API-key staat in IndexedDB**, ingevoerd door de gebruiker in het
   instellingenscherm. Nooit hardcoden, nooit in een `.env` die mee gebuild wordt,
   nooit committen.
3. **De wasplanner bevat geen AI.** Groeperen, temperatuur en programmakeuze zijn
   deterministische logica in pure functies. AI wordt uitsluitend gebruikt voor het
   uitlezen van een foto van een waslabel.
4. **Foto's worden altijd geschaald voor opslag.** Nooit een originele
   camera-afbeelding in IndexedDB. Zie SPEC voor de exacte maten.
5. **Wastemperatuur op een label is een maximum, nooit een minimum.** Lager mag
   altijd. Deze regel zit in de kern van de planner; niet omdraaien.
6. **Destructieve acties vragen bevestiging.** Verwijderen van een item of het
   importeren van een back-up overschrijft data en moet expliciet bevestigd worden.
7. **De app draait op een subpad**, niet op de root. Zie SPEC §10.1. `base` in
   `vite.config.ts`, `start_url` en `scope` in het manifest moeten alle drie
   `/was-helper/` zijn. Gebruik `HashRouter`, geen `BrowserRouter`.
8. **De origin wordt gedeeld met andere GitHub Pages-projecten.** Zie SPEC §10.2.
   De Dexie-database heet `wasbeheer-db`, alles in localStorage krijgt het prefix
   `wasbeheer:`. Nooit generieke sleutelnamen gebruiken.
9. **De planner en de ladingen werken met losse exemplaren, nooit met aantallen.**
   Acht gelijke sokken zijn acht items met dezelfde `groupId`. Groeperen is alleen
   weergave in de kast en de wasmand. Voeg geen aantalveld toe. Zie DECISIONS.md.

## Deployment

Project site op GitHub Pages: `https://ahipwhale.github.io/was-helper/`.
Build op push naar `main` via GitHub Actions.

## De wasmachine

LG GC3M108N3, 8 kg, 1400 toeren. De programmalijst staat in SPEC §4.3 en is de
standaardinhoud van de instellingen. Belangrijk: deze machine heeft **geen**
Donkere was, Dekbed, Anti-Allergie, Stoom of Handwas-programma. Verzin die niet.

## Taal

- **Interface in het Nederlands.** Alle knoppen, labels, foutmeldingen en teksten
  die de gebruiker ziet.
- **Code in het Engels.** Variabelen, functienamen, types, commentaar, commit messages.
  Dus: `item.colorGroup === 'dark'` met een UI-label `"Donker"`.
- Vertalingen staan gecentraliseerd in `src/i18n/nl.ts`, niet verspreid door componenten.

## Commando's

```bash
npm run dev              # lokaal ontwikkelen
npm run dev -- --host    # bereikbaar op het LAN, om op de iPhone te testen
npm run build            # productiebuild
npm run preview          # productiebuild lokaal serveren
npm run typecheck        # tsc --noEmit
npm run lint
```

## Werkwijze

- Werk per fase zoals beschreven in SPEC.md. Bouw niet vooruit op latere fases.
- Eén logische wijziging per commit.
- Draai `npm run typecheck` voordat je een fase als af beschouwt.
- Pure logica (planner, kleurindeling, schaalberekeningen) komt in `src/lib/` en
  krijgt unit tests. UI-code niet.
- Bij twijfel over een productbeslissing: vraag het, ga niet gokken.

## Testen op de iPhone

Service workers vereisen een secure context. `localhost` is vrijgesteld, een
LAN-adres als `http://192.168.x.x` niet. PWA-gedrag (installeren, offline, opslag)
test je dus op de gedeployde GitHub Pages-URL, niet op de dev-server.
De camera-input werkt wél gewoon over HTTP op het LAN.
