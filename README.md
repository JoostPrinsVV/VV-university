# V&V University: klikbare mock-up

Front-end-mock-up van het leer- en ontwikkelplatform van Visser & Visser (werktitel V&V University). Alle schermen uit het schermoverzicht zijn klikbaar, met dummydata en een rolwisselaar. Er is geen back-end en er zijn geen echte koppelingen.

De mock-up volgt het ontwerpdocument "Architectuur en ontwerp V&V University-platform". Dat document en de samenvatting van de brainstorm staan lokaal in `docs/` en zitten niet in git.

## Starten

```
npm install
npm run dev
```

Open daarna http://localhost:5173. Andere commando's: `npm run build` (typecheck en productiebuild) en `npm run typecheck`.

**Online (GitHub Pages):** `npm run publiceer` bouwt de mock-up en zet de build op de branch `gh-pages`. De site staat dan op https://joostprinsvv.github.io/VV-university/. Zet daarvoor eenmalig in de repo-instellingen bij Pages de bron op "Deploy from a branch", branch `gh-pages`, map `/ (root)`. De site is openbaar.

- **Stack:** React 18 met TypeScript (Vite), Fluent UI React v9 met een V&V-thema, React Router.
- **Demodatum:** de mock-up rekent met een vaste datum, 7 december 2026 (`src/lib/datum.ts`). Zo kloppen termijnen als "verloopt over 14 dagen" altijd.
- **Data:** wijzigingen blijven bewaard in de browser (localStorage). Met **Reset de demo** in het menu Demo (kopbalk) zet je alles terug.

## Rolwisselaar

De rolwisselaar in de kopbalk wisselt van rol én van persona. Het menu past zich aan.

| Rol | Persona | Startscherm |
| --- | --- | --- |
| Medewerker | Sanne de Vries | S01 Start |
| Mentor | Mark Jansen (2 mentees) | S14 Teamoverzicht |
| Leidinggevende | Mark Jansen (8 teamleden) | S14 Teamoverzicht |
| Vestigingsleider | Jesse van Leeuwen (Leiden) | B01 Dashboard |
| Disciplineverantwoordelijke | Lisa Bakker (Accountancy) | B01 Dashboard |
| HR / L&O | Fatima El Amrani | B01 Dashboard |
| Functioneel beheerder | Fatima El Amrani | B04 Toewijzingsregels |
| Secretariaat | Noor Hendriks | B03 Events en sessies |
| Directie | Karin van den Berg | B01 Dashboard |
| Externe docent | Ellen Smit | E01 Sessieportaal |
| Nieuwe medewerker | Tom de Groot | E02 Pre-onboarding |

Een scherm is per rol afgeschermd, ook als je het adres rechtstreeks intypt. De regel staat in `magOpenen` (`src/app/navigatie.ts`) en volgt de rollen van het menu-item. Binnen Events en sessies beheert een vestiging of discipline alleen de sessies van het eigen aanbod; het organisatiebrede aanbod is daar alleen-lezen.

## Demo en demovideo

Voor de demovideo staat er een draaiboek met de klikroute en de gesproken tekst per scène: [DRAAIBOEK.md](DRAAIBOEK.md). Zet voor een opname de eisen-ID's uit via Demo → "Verberg de eisen-ID's"; dat verbergt ze in de kop en in de lopende tekst en blijft bewaard in de browser.

Er is ook een commercial van 65 seconden, opgebouwd uit echte schermen met animaties; hij loopt de modules bij naam langs. De bron en de uitleg staan in [video/](video/README.md); de video zelf staat lokaal in `video/uit/` en niet in de repo, omdat het logo en het kopfont erin zitten.

Drie kortere flows voor een live demo:

1. **Sanne (Medewerker):** Mijn ontwikkeling → open het doel "Bevindingen helder presenteren aan de klant" → vul de SMART-omschrijving in, koppel "Communicatie en presenteren" en stuur ter akkoord → Ontdekken → open de training en schrijf je in voor de sessie van vandaag → Check in → scan de QR-code (simulatie) → vul de evaluatie in → de voortgang op het doel staat op 1 van 1 → Bekijk je deelnamebewijs.
2. **Mark (Leidinggevende):** Teamoverzicht toont twee teamleden die te laat zijn (Daan Mulder, Ruben Kok) → Wijs toe bij Daan → kies een item en wijs toe → Plan gesprek bij Daan → het signaal "Startgesprek niet gepland" verdwijnt. Op het scherm van Sanne (S15) geeft Mark akkoord op het doel uit flow 1.
3. **Fatima (HR / L&O):** Toewijzingsregels → Maak een regel → het voorbeeld toont direct hoeveel personen eronder vallen → Activeer de regel. Daarna Studies en facturen → Geef vrij met override bij een aangehouden factuur → vul een reden in → de override staat in de audit trail.

## Schermen, routes en eisen

Elk scherm toont onder de titel zijn scherm-ID en de eisen-ID's uit het ontwerpdocument.

| ID | Scherm | Route | Component | Eisen |
| --- | --- | --- | --- | --- |
| S01 | Start | `/start` | `S01Start.tsx` | LO-16, LO-19, PC-08, TW-02 |
| S02 | Mijn ontwikkeling | `/ontwikkeling` | `S02Ontwikkeling.tsx` | PC-01 t/m PC-06, PC-08 |
| S03 | Doel bewerken | `/ontwikkeling/doel/:id` (`nieuw` voor een nieuw doel) | `S03DoelBewerken.tsx` | PC-02, PC-03, PC-09, LO-02, LO-18 |
| S04 | Feedback | `/ontwikkeling/feedback` | `S04Feedback.tsx` | PC-05, PC-08, RR-01 |
| S05 | Gesprekken | `/ontwikkeling/gesprekken` | `S05Gesprekken.tsx` | PC-04, PC-06, PC-07, PC-08, SM-10 |
| S06 | Catalogus | `/ontdekken` | `S06Catalogus.tsx` | LO-01 t/m LO-06 |
| S07 | Itemdetail | `/ontdekken/item/:id` | `S07Itemdetail.tsx` | LO-01, LO-06, LO-08, LO-09, LO-18, LO-20, LO-22 |
| S08 | Leerlijn | `/ontdekken/leerlijn/:id` | `S08Leerlijn.tsx` | LO-03, TW-07 |
| S09 | Agenda | `/agenda` | `S09Agenda.tsx` | LO-08, LO-09, LO-10, LO-14 |
| S10 | Check-in en evaluatie | `/check-in`, `/check-in/:sessieId` | `S10CheckIn.tsx` | LO-11, LO-12, LO-17, LO-18 |
| S11 | Leerdossier en PE | `/leerdossier` | `S11Leerdossier.tsx` | LO-16, LO-17, PC-09, SM-04, SM-05, NF-10 |
| S12 | Mijn studies | `/studies` | `S12Studies.tsx` | SM-06, SM-08, SM-12 |
| S13 | Studie registreren | `/studies/nieuw` | `S13StudieRegistreren.tsx` | SM-01, SM-02, SM-03 |
| S14 | Teamoverzicht | `/team` | `S14Teamoverzicht.tsx` | PC-08, SM-09, RR-01, TW-03, LO-22 |
| S15 | Teamlid | `/team/:persoonId` | `S15Teamlid.tsx` | PC-03, PC-08, SM-09, RR-01 |
| S16 | Toewijzen | `/toewijzen` | `S16Toewijzen.tsx` | TW-01, TW-02, TW-03 |
| S17 | Certificaat (aanvulling) | `/leerdossier/certificaat/:id` | `S17Certificaat.tsx` | LO-03, LO-16, LO-17, LO-19, LO-20 |
| S18 | Profiel en instellingen (aanvulling) | `/profiel`, `/profiel/:tab` | `S18Profiel.tsx` | RR-01, RR-03, TW-03, NF-04, NF-05, NF-10, AVG |
| S19 | Functie en loopbaan (aanvulling) | `/ontwikkeling/loopbaan`, `/ontwikkeling/loopbaan/:tab` | `S19Loopbaan.tsx` | PC-02, PC-04, PC-07, LO-02, RR-01 |
| S20 | Zelfreflectie (aanvulling) | `/ontwikkeling/reflectie` | `S20Zelfreflectie.tsx` | PC-06, PC-08, PC-10, RR-01 |
| B13 | Cyclus en mentoren (aanvulling) | `/beheer/cyclus` | `B13Cyclusbeheer.tsx` | PC-01, PC-03, RR-01, RR-03, RR-06 |
| B01 | Beheerdashboard | `/beheer` | `B01Beheerdashboard.tsx` | RP-01 t/m RP-04 |
| B02 | Catalogusbeheer | `/beheer/catalogus` | `B02Catalogusbeheer.tsx` | LO-01 t/m LO-07 |
| B03 | Events en sessies | `/beheer/events` | `B03Events.tsx` | LO-08 t/m LO-15 |
| B04 | Toewijzingsregels | `/beheer/toewijzingsregels` | `B04Toewijzingsregels.tsx` | TW-01 t/m TW-04, TW-07, TW-08 |
| B05 | Rollen en groepen | `/beheer/rollen-en-groepen` | `B05RollenGroepen.tsx` | RR-03, RR-05, RR-06, TW-04 |
| B06 | Onboarding | `/beheer/onboarding` | `B06Onboarding.tsx` | TW-05, TW-06, TW-07 |
| B07 | Studies en facturen | `/beheer/studies` | `B07StudiesFacturen.tsx` | SM-07, SM-11 t/m SM-14 |
| B08 | Rapportages | `/beheer/rapportages` | `B08Rapportages.tsx` | RP-01 t/m RP-08, RR-02 |
| B09 | Interesselijsten | `/beheer/interesselijsten` | `B09Interesselijsten.tsx` | LO-05 |
| B10 | Instellingen en integraties | `/beheer/instellingen` | `B10Instellingen.tsx` | TO-01 t/m TO-08, PC-01, TW-03, LO-19, RR-06, NF-09 |
| B11 | Bewijzen per medewerker (aanvulling) | `/beheer/bewijzen` | `B11Bewijzen.tsx` | LO-16, LO-17, LO-19, RR-01, CO-02 |
| B12 | Functies en competenties (aanvulling) | `/beheer/functies` | `B12Functies.tsx` | PC-02, TW-04, RR-06 |
| E01 | Sessieportaal externe docent | `/extern/sessie` | `E01Sessieportaal.tsx` | LO-13, LO-11, RR-05 |
| E02 | Pre-onboarding | `/welkom` | `E02PreOnboarding.tsx` | TW-05, TW-06 |

S17, S18, S19, S20, B11, B12 en B13 staan niet in het schermoverzicht van het ontwerpdocument. S17 en B11 zijn toegevoegd voor de diploma's, certificaten en deelnamebewijzen; S18 voor het profiel en de persoonlijke instellingen; S19 en B12 voor het functieprofiel en het loopbaanpad; S20 voor de zelfreflectie in de cyclus; B13 voor de mentoren en de jaarovergang.

De routes gebruiken een hash (`/#/start`), zodat de build ook als statische bestanden werkt.

## Mappenstructuur

```
design/vv/            V&V-tokens, lettertype en huisstijlregels (uit het design system)
docs/                 ontwerp.md en samenvatting.md (lokaal, niet in git)
src/
  app/                AppShell (kopbalk, menu, rolwisselaar), routes, navigatie per rol
  theme/              Fluent-thema op V&V-tokens, global.css
  data/               types.ts (datamodel) en de dummydata per domein
  state/              store (context en localStorage), acties (mutaties), selectors (afleidingen)
  lib/                datum- en bedragfuncties, vaste demodatum
  components/         gedeelde bouwstenen (Pagina, Kaart, Status, Voortgang, Tabel)
  screens/            één bestand per scherm, met de scherm-ID in de naam
```

**Hergebruik voor optie 2 (Azure-webapp):** schermen lezen alleen via `state/selectors.ts` en schrijven alleen via `state/acties.ts`. Die twee bestanden zijn de plek waar later de API-aanroepen komen; de schermen hoeven daarvoor niet te veranderen. `data/types.ts` volgt de entiteit- en veldnamen uit het ontwerpdocument.

## Huisstijl

De mock-up gebruikt het V&V-design system (`design/vv/tokens.css`) met daar bovenop de huisstijl 2026 (`src/theme/vv-2026.css`). Zie `design/vv/README.md` voor de regels.

- **Huisstijl 2026:** het verloop (donkerblauw naar pruim, met een turquoise gloed rechtsboven en een rode gloed linksonder) op het menu, de contrastblokken, de omslagen van trainingen en het bewijsblad; dunne lijnvormen in het contrastblok; de grote ronde hoek linksonder op grote vlakken; een schreefletter voor koppen. De stijl komt uit de laag die voor Opmaat is gemaakt op basis van de templates van 2026.
- **Kopfont en beeldmerk staan niet in de repo:** het kopfont (VV Serif, Blacker Pro Display) is een licentiefont en het beeldmerk is huisstijlmateriaal. Ze staan lokaal in `huisstijl-lokaal/` (in `.gitignore`) en laden alleen in de ontwikkelserver. In de openbare build valt de kop terug op Georgia en is het woordmerk tekst. Zet `vv-serif.woff2` en het logo van de University in die map om lokaal de volledige stijl te zien. Het menu zoekt het logo als `logo-university-wit.svg` of `.png` (wit, direct op het verloop) en anders als `logo-university.svg` of `.png` (in kleur; dat staat dan transparant boven het menu op de lichte werkruimte, omdat de donkerblauwe letters op het verloop niet te lezen zijn). Zonder logo toont het menu het beeldmerk `logo-vv.png` met de naam als tekst.

- **Opbouw:** een zwevend menu op het verloop dat je in- en uitklapt, een zwevende kopbalk met zoeken (Ctrl+K), meldingen en het demomenu, en een lichte werkruimte met witte kaarten. Op een smal scherm komt er een onderbalk.
- **Galerij:** de catalogus toont het aanbod als galerij met omslagen en horizontale carrousels (verplicht voor jou, past bij je doelen, leerlijnen), met een lijstweergave ernaast. Een omslag is een kleurvlak in merkkleur met een groot woord; er zijn geen foto's.
- **Per onderdeel:** voortgang als ring, een leerlijn als pad, de agenda met datumtegels, het leerdossier als tijdlijn of tabel, het team als kaarten of tabel, en een zwevende actiebalk onderaan de formulieren.
- **Vorm:** knoppen, tabs, statuslabels en voortgangsbalken zijn pill-vormig, als echo van de pilaren. Kaarten en velden zijn rond afgewerkt. Dat wijkt af van het design system, dat rechte hoeken voor blokken voorschrijft.
- **Kleur:** de merkkleuren, aangevuld met pruim en diepblauw uit het verloop. Rood zit in het verloop en de lijnvormen en is verder alleen een signaal. Knoppen blijven donkerblauw; in Opmaat is de hoofdknop rood, hier niet, omdat rood in deze applicatie "te laat" betekent.
- **Beweging:** pagina's en kaarten komen rustig in beeld, menu en kaarten vouwen vloeiend open en dicht, voortgangsbalken en ringen groeien, kerncijfers tellen op en omslagen bewegen mee bij aanwijzen. Bij de systeeminstelling "minder beweging" staan animaties uit.
- **Eisen-ID's:** via het menu Demo in de kopbalk verberg je de scherm- en eisen-ID's, bijvoorbeeld voor een presentatie. Daar staat ook het resetten van de demo.
- **Logo:** het menu toont het woordmerk als tekst, lokaal aangevuld met het beeldmerk.
- **Oranje:** het design system kent geen oranje. "Binnenkort verlopen" gebruikt de waarschuwingskleur van Fluent UI. Elke status heeft ook een tekstlabel.
- **Iconen:** het merk heeft geen iconenset; de mock-up gebruikt tekstlabels en eenvoudige lijnvormen.

## Automatisch gedrag

Dit draait in de browser, op de demodata. In productie wordt het een achtergrondtaak. De code staat in `src/state/automatisering.ts`.

- **Regels wijzen toe:** bij het activeren van een regel krijgt iedereen die nu onder de regel valt het item, tenzij je dat uitvinkt. Per regel is er ook "Voer nu uit". Wie het item al heeft of nog geldig heeft afgerond, wordt overgeslagen.
- **Gebeurtenissen starten regels:** een indiensttreding (B06) start de regels met die trigger. De afronding van een item of leerlijn start de regel die erop volgt (triggerketen), bijvoorbeeld Onboarding V&V en daarna de discipline-onboarding.
- **Dagelijkse verwerking (B10):** verplichte items waarvan de geldigheid binnen 30 dagen verloopt, worden opnieuw toegewezen. Herinneringen gaan 14 en 3 dagen voor de deadline; na de deadline volgt escalatie naar de leidinggevende en HR. Opnieuw draaien geeft geen dubbele meldingen.
- **Ook in de dagelijkse verwerking:** een herinnering richting de PE-deadline van 31 januari (60, 30, 14 en 3 dagen vooraf, PC-09); een herinnering voor de evaluatie vanaf 24 uur na een sessie, zolang de evaluatie openstaat (LO-12); externe accounts waarvan de einddatum voorbij is, worden gedeactiveerd (RR-05); een studie met een getekende overeenkomst wordt actief op de startdatum.
- **Mutatie uit AFAS (B10, simulatie):** bij een wijziging van functie, team, vestiging of leidinggevende worden de regels opnieuw toegepast. Wat nu bij de medewerker hoort, wordt toegewezen; toewijzingen waar geen regel meer bij hoort, blijven staan tot HR ze afsluit of laat staan; de lopende cyclus en geplande gesprekken volgen de nieuwe leidinggevende. Bij uitdienst sluiten open toewijzingen, inschrijvingen en de cyclus (TW-08, RR-04).
- **Onboardingketen (E02):** na de indiensttreding ziet de nieuwe collega elk volgend programma. De afronding van Onboarding V&V start de discipline-onboarding (TW-07).
- **Cyclus:** de dagelijkse verwerking herinnert de medewerker aan een verplichte stap in de cyclus en meldt een verlopen termijn aan mentor en leidinggevende. Na elke wijziging schuift de fase van een cyclus door als alle verplichte stappen van die fase klaar zijn.
- **Meldingen:** de knop Meldingen in de kopbalk toont herinneringen, escalaties, toewijzingen, akkoorden, feedbackverzoeken en studiesignalen van de gekozen persona.
- **Wachtlijst:** bij een afmelding schuift de eerste op de wachtlijst door en krijgt een melding; docent en secretariaat horen van de afmelding.
- **Leerlijn:** een leerlijn is afgerond zodra het afrondingscriterium is gehaald.
- **Bewijzen:** bij elke afronding van een training, event, e-learning, bundel of leerlijn geeft het platform een bewijs uit met een eigen nummer, en krijgt de medewerker een melding. Zie hieronder.

## Diploma's, certificaten en deelnamebewijzen

- **Drie soorten:** een **diploma** voor een afgeronde leerlijn (met de afgeronde onderdelen), een **certificaat** na een kennistoets (met het resultaat) en een **deelnamebewijs** voor de rest. Een video, document of kennisbankartikel geeft alleen een regel in het dossier.
- **Waar:** het leerdossier (S11) toont ze als galerij, met wat verloopt vooraan. De itempagina, de leerlijn, de check-in, het doel en het scherm van een teamlid linken naar het bewijs.
- **Het blad (S17):** A4 liggend in huisstijl. Met "Druk af of bewaar als pdf" druk je alleen het blad af.
- **Geldigheid:** een bewijs volgt de geldigheidsduur van het item. Het is geldig, verloopt binnenkort (30 dagen), is verlopen of is vervangen door een nieuwer bewijs.
- **Afgeschermd:** een bewijs is alleen zichtbaar voor de medewerker zelf, de mentor, de leidinggevende en HR (besloten december 2026). Collega's en andere beheerrollen krijgen "niet beschikbaar". Er is geen openbare pagina om een bewijs op te zoeken; de medewerker deelt een bewijs zelf als afdruk of pdf. Elk bewijs heeft wel een eigen nummer, bijvoorbeeld `VVU-2026-0004-LRXB`.
- **Overzicht voor HR (B11):** HR ziet onder Beheer alle bewijzen per medewerker, met wat verloopt vooraan. Zoeken kan op naam, aanbod of nummer; filteren op soort, geldigheid en team. Zo toont HR per medewerker aan wat is afgerond (CO-02). Andere rollen zien dit scherm niet.
- **Externe certificaten:** een eigen upload staat in dezelfde galerij, zonder nummer.
- **Afgeleid, niet opgeslagen:** een bewijs is geen eigen entiteit maar volgt uit het leerrecord (`src/state/certificaten.ts`).

## Profiel en instellingen

Je opent het scherm (S18) door onderin het menu op je naam te klikken. Het heeft vier tabs.

- **Profiel:** je basisgegevens uit AFAS (alleen-lezen), je accounts, je rollen met scope en je correctieverzoeken. Met "Vraag een correctie aan" gaat een verzoek naar HR; HR meldt het af op het beheerdashboard (B01) en je krijgt bericht.
- **Meldingen:** per soort melding kies je het kanaal: in het platform, Teams en e-mail. Alles is aan te passen, behalve meldingen over agenda-afspraken, gesprekken en events: die staan op elk kanaal aan. Zet je een soort uit, dan maakt het platform die melding niet meer voor je aan.
- **Voorkeuren:** taal (volgt standaard AFAS, je mag zelf iets anders kiezen), minder beweging, de standaardweergave van de catalogus, je leerinteresses en je dieetwensen (vrijwillig, en zelf weer te verwijderen). Interesses geven bij Ontdekken een rij "Past bij je interesses"; dieetwensen staan in de deelnemerslijst van een sessie met lunch (B03).
- **Privacy en gegevens:** wie wat van jou ziet (RR-01, RR-02), dat je bewijzen zijn afgeschermd, een volledige export van je gegevens en de bewaartermijnen.

Instellingen bewaar je direct, zonder knop. Ze staan los van AFAS in de entiteit `Voorkeuren`.

**Besloten (december 2026):** dieetwensen mogen worden vastgelegd als de medewerker dat zelf wil; alle meldingen zijn aanpasbaar behalve die over agenda-afspraken, gesprekken en events; de taal volgt AFAS en is zelf aan te passen.

## Functieprofiel en loopbaanpad

Je opent het scherm (S19) onder Mijn ontwikkeling, bij Functie en loopbaan.

- **Uitgangspunt:** het platform beoordeelt niet. Er is geen score van de leidinggevende, geen percentage "klaar voor de volgende stap", geen rangorde en geen AI die inschat. De beoordeling en de ontwikkelscores blijven in AFAS (PC-07). Het scherm is een hulpmiddel voor het gesprek.
- **Je loopbaanpad:** de functies van je discipline op een rij, met jouw plek erop. Een stap aanklikken legt die functie naast de jouwe.
- **Mijn functie:** per competentie het niveau dat je functie vraagt (basis, zelfstandig, ervaren of richtinggevend), wat je op dat niveau laat zien, en wat jij ermee doet: je doelen, wat je hebt afgerond en je eigen inschatting. De inschatting is vrijwillig en zelf weer te verwijderen.
- **Volgende stap:** je legt een functie naast de jouwe, standaard de volgende in je pad. Je ziet wat erbij komt, wat zwaarder wordt, wat gelijk blijft en wat de functie niet vraagt, met passend aanbod en "Maak hier een doel van". Daaronder staan de overige eisen (studie, titel, training) met je status uit Mijn studies, je leerdossier en AFAS.
- **Richting:** rondkijken wordt niet bewaard. Pas als je een functie vastlegt als je richting, zien je mentor en leidinggevende die.
- **Naar het gesprek:** "Zet in je gespreksvoorbereiding" zet de vergelijking in de voorbereiding van je eerstvolgende gesprek (S05).
- **Mentor en leidinggevende:** het scherm van een teamlid (S15) toont hetzelfde profiel, alleen-lezen: het pad, de richting, de eigen inschatting, de doelen en wat is afgerond.
- **Zichtbaarheid:** functieprofielen zijn open voor iedereen. De eigen inschatting en de richting zijn er voor de medewerker, de mentor en de leidinggevende; HR ziet ze niet.
- **Koppelingen:** bij een doel (S03) kies je ook een competentie uit je volgende stap, en de catalogus (S06) heeft een rij "Past bij je volgende stap".
- **Beheer (B12):** HR beheert per functie het niveau per competentie, de volgende stap in het pad en de overige eisen, en per competentie de beschrijving van de vier niveaus. Functienamen, disciplines en loopbaanniveaus komen uit AFAS. Andere rollen zien dit scherm niet.
- **Fictief:** de niveaus, paden, eisen en niveaubeschrijvingen in de mock-up zijn verzonnen. Vervang ze door het functiehuis van Visser & Visser.
- **Bewust niet:** geen ervaringsjaren als eis, geen promotieaanvraag of -besluit, geen teamvergelijking en geen rapportage per persoon.

**Besloten (december 2026):** de mock-up krijgt fictieve niveaus die HR later vervangt; een medewerker mag zichzelf inschatten, vrijwillig en zichtbaar voor mentor en leidinggevende; het pad toont de lijn omhoog en elke andere functie is ernaast te leggen; overige eisen zijn studie, titel en training, zonder ervaringsjaren.

## De cyclus stap voor stap

De cyclus bestaat uit vaste stappen met een termijn. Elke verplichte stap is een taak voor de medewerker (Start en Mijn ontwikkeling) en een signaal voor mentor en leidinggevende (Mijn team). De logica staat in `src/state/cyclus.ts`; alle schermen lezen dezelfde stappen.

| Stap | Wie | Klaar als |
| --- | --- | --- |
| Startgesprek | Medewerker plant, begeleider legt vast | Verslag vastgelegd en bevestigd |
| Leerdoelen | Medewerker stelt op, leidinggevende geeft akkoord | Minimaal één doel, alle doelen akkoord |
| Mentorgesprek (twee per jaar) | Medewerker en mentor | Verslag vastgelegd en bevestigd |
| Tussentijdse feedback | Medewerker | Aan minimaal drie collega's gevraagd |
| Zelfreflectie voor het voortgangsgesprek | Medewerker | Ingediend |
| Voortgangsgesprek | Medewerker, mentor, leidinggevende | Verslag vastgelegd en bevestigd |
| Eindfeedback | Medewerker | Aan minimaal drie collega's gevraagd |
| Zelfreflectie voor het evaluatiegesprek | Medewerker | Ingediend |
| Evaluatiegesprek | Medewerker, mentor, leidinggevende | Verslag vastgelegd en bevestigd |
| Uitkomst per leerdoel | Leidinggevende | Elk doel is behaald of niet behaald |
| Beoordeling | Leidinggevende, in AFAS | Status uit AFAS (in de mock-up een knop bij het evaluatiegesprek) |

- **Verslag:** de mentor of leidinggevende legt het verslag vast op het scherm van het teamlid (S15). De medewerker bevestigt het bij Gesprekken (S05). Een gewijzigd verslag vraagt opnieuw om bevestiging. Wie in het platform geen mentor of leidinggevende heeft, legt het verslag zelf vast.
- **Zelfreflectie (S20):** vier vaste vragen per moment. Een concept ziet alleen de medewerker. Na het indienen lezen de mentor en de leidinggevende mee; HR ziet de inhoud niet.
- **Feedback (S04):** twee rondes per cyclus. De verplichting is het vragen; een collega herinneren kan één keer per dag.
- **Waarschuwen, niet blokkeren:** bij het voortgangs- en evaluatiegesprek staat wat nog ontbreekt. Het gesprek gaat altijd door.
- **In beeld:** een stap komt in beeld als de termijn binnen 60 dagen valt. Daarvoor staat hij op "Later", zonder taak en zonder signaal.
- **Instellen (B10):** HR stelt in hoeveel mentorgesprekken er zijn en wanneer, het aantal feedbackgevers, hoeveel dagen vóór het gesprek de voorbereiding klaar moet zijn, en of zelfreflectie, feedback en de bevestiging van het verslag verplicht zijn.
- **Overzicht voor HR (B08):** per stap het aantal medewerkers dat klaar, open of te laat is, zonder namen.
- **Uitkomst per leerdoel (S15):** na het evaluatiegesprek legt de leidinggevende per doel vast of het is behaald, met een toelichting. Daarna ligt het doel vast voor de medewerker. Een doel dat niet is behaald, kan mee naar de volgende cyclus en komt daar terug als concept. De mentor leest mee.
- **Mentor (S15, B13):** HR of de leidinggevende koppelt een mentor. De nieuwe mentor ziet vanaf dat moment de lopende cyclus, de vorige niet meer. Geplande gesprekken gaan mee; vastgelegde verslagen blijven zoals ze waren. De leidinggevende volgt uit AFAS.
- **Jaarovergang (B13):** HR start het nieuwe cyclusjaar. De termijnen schuiven een jaar op en iedereen in dienst krijgt een cyclus; de mentor en de doelen die meegaan, gaan mee. Een klaargezette cyclus gaat lopen als het startgesprek in beeld komt, tot die tijd blijft de vorige de actieve cyclus.
- **Instroom (B13, B06):** wie instroomt terwijl de cyclus loopt, krijgt een eigen termijn voor het startgesprek (30 dagen) en de doelen (60 dagen). Stappen met een termijn vóór de instroom vervallen.
- **Afsluiten door HR (B13):** HR kan een cyclus met een reden afsluiten, bijvoorbeeld bij uitdiensttreding. Open stappen vervallen; doelen, feedback en verslagen blijven bewaard.
- **Wat HR ziet:** per medewerker de fase en de begeleiders, niet de inhoud van doelen, feedback, reflecties of verslagen.

**Besloten (december 2026):** de regels hierboven zijn een voorstel waarmee is gebouwd, omdat de echte regels nog niet zijn aangeleverd. Het platform waarschuwt en signaleert en houdt geen gesprek tegen.

## Aangevuld na de toetsing

Op 15 december 2026 zijn alle 60 functionele eisen in de browser nagelopen. De 14 eisen die deels werkten, zijn daarna aangevuld. De bedragen en termijnen hieronder zijn een voorstel.

| Eis | Wat erbij is gekomen | Waar |
| --- | --- | --- |
| PC-01 | Uitzonderingen per groep op de cyclusregels: aantal mentorgesprekken, feedbackgevers, en of zelfreflectie en feedback verplicht zijn | B10, `regelsVoor` in `state/cyclus.ts` |
| PC-09 | Herinnering richting de PE-deadline | Dagelijkse verwerking |
| LO-01 | Doel, taal, locatie, docent, eigenaar, kostenplaats en deelnemers bewerken | B02 |
| LO-12 | Herinnering voor de evaluatie vanaf 24 uur na de sessie | Dagelijkse verwerking |
| LO-14 | Kosten bij afmelden: kosteloos tot 7 dagen voor de sessie, daarna wordt de prijs doorbelast aan het team; de leidinggevende krijgt een melding | S09, B03, B10 |
| SM-02 | De medewerker tekent bij het indienen, HR bij de goedkeuring; de overeenkomst staat bij de documenten | S13, S12, B07 |
| SM-03 | Terugbetaling bij uitdienst: per factuur vervalt elke maand een gelijk deel, na 36 maanden niets meer; verplichte scholing is vrijgesteld | B07, S12, `state/studies.ts` |
| SM-04 | Een studie koppelen aan een leerdoel; een afgeronde studie telt als één activiteit | S12, S03, S15 |
| SM-09 | Signalen bij een nieuw studiejaar zonder voortgangsgesprek en bij achterstand op de planning | S14, S15, B07 |
| SM-11 | Een factuur registreren (HR) en een declaratie indienen (medewerker); zonder actuele voortgang aangehouden | B07, S12 |
| SM-14 | Budget per discipline en per medewerker, berekend uit de facturen; melding bij overschrijding aan de manager en HR | B07 |
| TW-07 | De nieuwe collega doorloopt de hele keten van onboardingprogramma's | E02 |
| TW-08, RR-04 | Mutatie uit AFAS past regels en rechten opnieuw toe; HR beoordeelt wat niet meer onder een regel valt | B10 |
| RR-05 | Extern account vervalt na de einddatum; overzicht van externe accounts | Dagelijkse verwerking, B05, E01 |

## Wat is gesimuleerd

- **Koppelingen:** Outlook-uitnodigingen, Teams-meldingen, AFAS, Studytube en Power BI tonen alleen een melding.
- **AI-functies:** gelabeld als "AI-suggestie" (aanbod bij een doel in S03, pdf-extractie in B07). Er draait geen model.
- **QR-check-in, bestandsuploads en het afronden van online content:** een knop bootst de terugkoppeling na.
- **Bewijzen:** de pdf maak je met de afdrukfunctie van de browser; er wordt geen bestand opgeslagen. De controlecode in het nummer wordt in de mock-up berekend uit de inhoud; in productie is dat een willekeurige code.
- **Rapportages (B01, B08):** losse geaggregeerde dummycijfers op organisatieniveau, niet berekend uit de persona's.
- **Profiel en instellingen:** Teams en e-mail worden niet verstuurd, dus alleen het kanaal "in het platform" heeft effect. De Engelse interface bestaat nog niet; de taalkeuze wordt wel bewaard. Een correctie wordt niet echt in AFAS doorgevoerd.
- **Indiensttreding (B06):** een knop simuleert het AFAS-signaal: het zakelijke account wordt aan hetzelfde dossier gekoppeld en de onboarding wordt toegewezen.

## Niet gebouwd

- **Rollen:** externe deelnemer en technisch beheerder hebben geen eigen ingang in de rolwisselaar.
- **Automatisch gedrag:** meldingen gaan niet echt via Teams of e-mail. Een uitdienstdatum in de toekomst wordt vastgelegd, maar pas verwerkt als je de mutatie op die dag opnieuw aanbiedt.
- **Losse eisen:** een gekwalificeerde elektronische handtekening onder de studieovereenkomst (SM-02): de mock-up legt vast wie wanneer tekent, zonder ondertekendienst.
- **Rapportages:** de cijfers in B01 en B08, ook het effectrapport, zijn dummycijfers en worden niet uit de data berekend. Alleen de tabel met verplichte stappen in de cyclus (B08, Compliance) is geteld uit de demodata.
- **Cyclus:** een eigen vragenlijst per zelfreflectie of feedbackronde, een doel bijstellen na akkoord met een nieuw akkoord, en waarneming als een leidinggevende afwezig is.
- **Niet-functioneel:** Engels (NF-04) is een placeholder; toegankelijkheid (NF-05) is niet getoetst; er zijn geen geautomatiseerde tests.

## Aanvullingen op het datamodel

Voor de schermen waren een paar velden nodig die niet in het ontwerpdocument staan. Neem ze mee bij de volgende versie van het datamodel.

| Entiteit | Toegevoegd | Waarom |
| --- | --- | --- |
| Leerdoel | `itemIds`, `benodigdAantal`, `opmerkingLeidinggevende` | Koppeling met catalogusitems, telbaar afrondingscriterium, terugsturen met opmerking |
| Catalogusitem | `discipline`, `alleenGroepId`, `evaluatieVerplicht`, `goedkeuringNodig`, `afrondingAantal` | Scope per discipline, groepsgebonden aanbod, LO-12, LO-22, LO-03 |
| Leerrecord | `titel` | Externe certificaten hebben geen catalogusitem |
| Leerrecord | `certificaatnummer`, `score` | Nummer van het uitgegeven bewijs en het toetsresultaat (LO-17, LO-20) |
| Gesprek | `voorbereiding`, `vastgelegdDoor`, `bevestigdOp`; type `mentor` | Voorbereidingsformulier (PC-04), verslag door de begeleider met bevestiging door de medewerker, tussentijds mentorgesprek |
| Feedbackverzoek | `ronde`, `herinnerdOp` | Tussentijdse ronde en eindronde (PC-05); herinnering door de aanvrager |
| Zelfreflectie | nieuwe entiteit | Vaste vragen vóór het voortgangs- en het evaluatiegesprek (PC-10) |
| Cyclus | `beoordelingAfgerond`, `startdatum`, `afsluitreden` | Status van de beoordeling uit AFAS (PC-07); instroom tijdens het jaar; afsluiten door HR |
| Studie | `leerdoelId`, `getekendDoorMedewerker`, `getekendDoorWerkgever` | Koppeling met een leerdoel (SM-04); wie de overeenkomst wanneer tekende (SM-02) |
| Factuur | `soort`, `datum` | Factuur of declaratie (SM-11); de datum waar de terugbetaling vanaf rekent (SM-03) |
| Inschrijving | `afmeldkosten` | Doorbelaste kosten bij een late afmelding (LO-14) |
| Toewijzing | `herbeoordelen` | Valt na een mutatie niet meer onder een regel; HR beslist (RR-04) |
| Leerdoel | `afgeslotenOp`, `uitkomstToelichting`, `meenemen`, `voortgezetVan` | Uitkomst na het evaluatiegesprek en een doel dat meegaat naar de volgende cyclus |
| Toewijzing | `bericht` | Bericht bij toewijzen (TW-02) |
| Studie | `kostenPerJaar` | SM-01 |
| Instellingen | nieuwe entiteit, met `cyclusJaar`, `cyclusTermijnen`, `cyclusregels`, `cyclusuitzonderingen`, `studie` en `annuleringDagen` | Termijnen en drempels uit B10; cyclus per jaar, wat daarin verplicht is en voor welke groep het afwijkt (PC-01, PC-08); terugbetaaltermijn en budgetten (SM-03, SM-14); annuleringstermijn (LO-14) |
| Catalogusitem | `toets` (vragen en slagingsnorm) | Kennistoets (LO-20) |
| Toewijzingsregel | `naItemId` | Triggerketen: welk item de regel start (TW-07) |
| Aanvraag | nieuwe entiteit | Akkoord van de leidinggevende per item (LO-22) |
| Notificatie | nieuwe entiteit | Herinneringen, escalaties en signalen (TW-03, PC-08, SM-09) |
| Functie | `omschrijving`, `niveaus`, `volgendeFunctieId`, `eisen` | Verwacht niveau per competentie, het loopbaanpad en de overige eisen (studie, titel, training) |
| Competentie | `niveaubeschrijvingen` | Wat je laat zien op elk van de vier niveaus |
| Loopbaanprofiel | nieuwe entiteit | De richting en de eigen inschatting per competentie, van de medewerker zelf |
| Voorkeuren | nieuwe entiteit | Persoonlijke instellingen per medewerker: taal, meldingen per kanaal, weergave, interesses en dieetwensen |
| Correctieverzoek | nieuwe entiteit | Verzoek om een gegeven uit AFAS te corrigeren (AVG, correctierecht) |

## Open vragen uit het bouwen

1. **Start van de cyclus:** op de demodatum (december 2026) werkt Sanne al aan doelen voor cyclus 2027, en een training in december telt mee voor een doel van 2027. Wanneer start een cyclusjaar en welke activiteiten tellen mee?
2. **Voortgang op een doel:** de automatische telling en de eigen inschatting staan nu naast elkaar. Hoe wegen ze samen tot één voortgang?
3. **Akkoord op doelen:** de mentor ziet een doel maar alleen de leidinggevende geeft akkoord. Klopt dat, ook als mentor en leidinggevende dezelfde persoon zijn?
4. **Deelnamebewijs:** het leerrecord ontstaat pas na aanwezigheid plus evaluatie (LO-17). Wat gebeurt er bij items waar de evaluatie niet verplicht is?
5. **Wachtlijst:** schuift de eerste op de wachtlijst automatisch door bij een afmelding, of beslist de organisator?
6. **Aangehouden factuur:** na een upload van de voortgang zet de mock-up de factuur terug op "ontvangen". Moet HR dan nog apart vrijgeven, of mag dat automatisch?
7. **Override:** welke minimale motivering is nodig, en moet een tweede persoon een override bevestigen?
8. **Reflectie voor iedereen (PC-10):** het reflectieveld staat nu bij elk doel; het verslag is alleen voor PE-plichtigen. Is dat de gewenste tussenvorm?
9. **Mentor en leidinggevende als één persoon:** Mark is beide voor Sanne. Welke weergave en rechten gelden dan?
10. **Kleine groepen (RR-02):** hoe werkt de ondergrens van vijf personen voor een vestigingsleider of disciplineverantwoordelijke met een klein team?
11. **Scope disciplineverantwoordelijke:** mag Lisa ook organisatiebreed aanbod toewijzen binnen haar discipline, zoals nu?
12. **Huisstijl:** neem de ronde afwerking voor applicaties op in het design system, en lever het officiële logo en een statuskleur voor "binnenkort verlopen" aan.
13. **Ondertekening van een bewijs:** het blad noemt nu de eigenaar van het aanbod. Wie tekent een diploma of certificaat, en hoort er een handtekening of functie bij?
14. **Echtheid voor derden:** bewijzen zijn afgeschermd en er is geen openbare controle. HR kan een bewijs op nummer opzoeken (B11). Bevestigt HR op verzoek de echtheid aan een nieuwe werkgever of toezichthouder, en hoe wordt dat vastgelegd?
15. **Bewijs en PE:** moet een deelnamebewijs voldoen aan een vast format voor de PE-verantwoording (NBA), en hoe lang blijft een verlopen of vervangen bewijs zichtbaar?
16. **Functiehuis:** heeft Visser & Visser functies met competentieniveaus, en kloppen vier niveaus en deze namen? Wie beheert het functiehuis: HR in het platform, of komt het uit AFAS?
17. **Functie en loopbaan langs de OR en de AI Act:** het scherm rekent niets uit en weegt niet mee in beoordeling of promotie. Leg het toch voor aan de ondernemingsraad (CO-05) en toets of de AI Act van toepassing is zodra er een teambeeld of AI-suggesties bij komen.
18. **Titel uit AFAS:** de eis "ingeschreven als RA of AA" volgt nu uit de PE-plicht. Staat de titel als eigen gegeven in AFAS?
19. **Regels van de cyclus:** hoeveel mentorgesprekken per jaar en wanneer, hoeveel feedbackgevers per ronde, en zijn zelfreflectie en de bevestiging van het verslag verplicht? Er is gebouwd met een voorstel: twee mentorgesprekken, drie feedbackgevers, alles verplicht.
20. **Wie legt het verslag vast:** nu de mentor of de leidinggevende, met bevestiging door de medewerker. Klopt dat voor elk gesprek, ook als mentor en leidinggevende beiden aanschuiven?
21. **Zelfreflectie voor iedereen (PC-10):** het ontwerp noemt dit een open discussiepunt. In de mock-up geldt de zelfreflectie voor alle medewerkers, naast het reflectieverslag voor PE-plichtigen.
22. **Wie legt de uitkomst van een doel vast:** nu de leidinggevende, na het evaluatiegesprek. Klopt dat, en hoort een niet-behaald doel standaard mee te gaan naar het volgende jaar?
23. **Wie koppelt de mentor:** nu HR en de leidinggevende. Mag een medewerker zelf een mentor voorstellen, en is er een maximum aan mentees per mentor?
24. **Instroom tijdens het jaar:** de termijnen van 30 en 60 dagen na instroom zijn een voorstel. Vanaf welk moment in het jaar start iemand pas in de volgende cyclus?
25. **Terugbetaling van studiekosten (SM-03):** gebouwd is een glijdende schaal over 36 maanden per factuur. Wat zegt jullie studieovereenkomst, en is die juridisch getoetst?
26. **Kosten bij afmelden (LO-14):** gebouwd is kosteloos tot 7 dagen voor de sessie, daarna de volle prijs voor het team. Klopt dat, en geldt het ook bij ziekte?
27. **Studiebudget (SM-14):** de jaarbudgetten per discipline zijn verzonnen. Wie stelt ze vast, en wie is de verantwoordelijke manager bij een overschrijding?
28. **Uitzonderingen in de cyclus (PC-01):** voor welke groepen gelden andere regels, bijvoorbeeld partners, stagiairs of trainees?
29. **Mutaties uit AFAS (RR-04):** wie beslist over een toewijzing die niet meer onder een regel valt: HR, of de nieuwe leidinggevende?
30. **Zichtbaarheid van de repo:** de GitHub-repo is openbaar. Maak hem privé voordat `docs/` of echte gegevens worden toegevoegd.
