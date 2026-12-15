# Visser & Visser huisstijl in dit project

Bron: het V&V-design system (https://claude.ai/artifact/9XNHBtvUztRjwhvEoDXKbp). `tokens.css` en de fonts in `fonts/` zijn daar ongewijzigd uit overgenomen. Pas ze hier niet aan; wijzig het design system en neem ze opnieuw over.

## Huisstijl 2026

Sinds december 2026 ligt er een laag bovenop deze tokens: `src/theme/vv-2026.css`. De bron is de stijllaag van Opmaat, afgeleid van het presentatietemplate, de rapportagetemplates en de bedrijfspresentatie van 2026. Het design system in Claude is daar nog niet op bijgewerkt; `tokens.css` blijft daarom ongewijzigd en de laag zet er de nieuwe waarden overheen.

- **Verloop:** donkerblauw naar pruim, met een turquoise gloed rechtsboven en een rode gloed linksonder. Op het menu (staand), het contrastblok bovenaan een startscherm, de omslag van een training, de zwevende balk, meldingen en de band van een bewijs.
- **Lijnvormen:** dunne afgeronde lijnen in turquoise en rood, alleen in het contrastblok.
- **De hoek linksonder:** grote vlakken (kaarten, contrastblok, dialoog, menu) hebben een grotere ronding linksonder. Kleine vlakken blijven gelijkmatig rond.
- **Koppen:** de paginatitel, de titel van een dialoog, een grote omslag en de naam op een bewijs staan in het kopfont. Alle andere tekst blijft IBM Plex Sans.
- **Vervallen:** de rode pilaar in het contrastblok en op het bewijs, en de regel "geen verlopen". Schaduwen gebruiken we nog steeds niet.
- **Licentie:** het kopfont en het beeldmerk staan niet in deze openbare repo. Zie de README in de hoofdmap.

De regels hieronder gelden nog, behalve waar de laag 2026 ze vervangt (verloop, kopfont, rode pilaar).

## Regels die de mock-up volgt

- **Kleur:** alleen de merkkleuren uit `tokens.css`. Tekst in `--ink`; het menu en de contrastblokken in `--surface-inverse` met witte tekst; turquoise (`--accent`) voor het actieve menu-item, voortgang en knoppen op donkerblauw.
- **Rood:** spaarzaam, op twee manieren. Als **rode pilaar** op donkerblauw: in het contrastblok bovenaan een startscherm en op het blad van een bewijs. En als **signaal** (te laat, aangehouden, verlopen). Nooit voor lopende tekst of gewone knoppen.
- **Tinten:** statussen en meldingen gebruiken een merkkleur gemengd met wit (`color-mix`), afgeleid van de tokens.
- **Geen schaduwen en geen verlopen:** diepte komt uit kleurvlakken (witte kaarten op `--surface-subtle`). Zwevende onderdelen (menu, kopbalk, actiebalk, onderbalk) staan los van de rand en vallen op door contrast; de kopbalk is licht doorschijnend met vervaging.
- **Omslagen zonder foto's:** een item krijgt een kleurvlak in merkkleur met een groot woord (de eerste competentie). De kleur volgt het type: donkerblauw voor trainingen, petrolblauw voor events, turquoise voor e-learnings en lichte tinten voor leerlijnen en kennisbronnen.
- **Bewijzen:** een diploma, certificaat of deelnamebewijs is een wit blad (A4 liggend) met een donkerblauwe band, het merk als tekst, de soort als groot woord en één rode pilaar. Geen sierranden, zegels of handtekeningen.
- **Typografie:** alle tekst in IBM Plex Sans. Blacker Pro Display wordt in de applicatie niet gebruikt (alleen marketing en PowerPoint-titels).
- **Pilaarvorm als echo:** knoppen, tabs, statuslabels, voortgangsbalken en het actieve menu-item zijn pill-vormig, altijd even dik en alleen in de lengte variërend.
- **Opsommingen** met ronde bullets. Je/jij-vorm, actieve knopteksten, geen emoji.

## Beweging

- Pagina's en kaarten komen rustig in beeld (320 ms); voortgangsbalken en ringen groeien en kerncijfers tellen op.
- Menu, menugroepen en inklapbare kaarten vouwen vloeiend open en dicht.
- Knoppen en klikbare kaarten reageren op aanwijzen en indrukken; het grote woord op een omslag schuift mee.
- Wie in het besturingssysteem "minder beweging" heeft ingesteld, krijgt geen animaties.

## Afwijkingen van het design system en open punten

- **Ronde kaarten en velden:** het design system schrijft rechte hoeken voor blokken voor (`--radius-none`). Op verzoek heeft de applicatie een ronde afwerking: kaarten 24 px, blokken 16 px, velden 12 px. De maten komen uit de spacing-tokens. Neem dit op in het design system als het de standaard voor applicaties wordt.
- **Logo:** het logo uit het design system komt zonder kleurdefinities uit de export en kan zo niet exact worden getoond. Het menu gebruikt daarom platte tekst. Zet het officiële logo (diapositief, voor op donkerblauw) als `logo/vv-logo-diapositief.svg` in deze map om het te tonen.
- **Geen pilaarcomposities:** de briefing vraagt om geen eigen composities van de drie pilaren te maken. De applicatie gebruikt daarom alleen de losse pilaarvorm.
- **Statuskleur oranje:** het design system kent geen oranje. "Binnenkort verlopen" gebruikt de waarschuwingskleur van Fluent UI (`--colorStatusWarningBackground3`). Statussen hebben altijd ook een tekstlabel.
- **Iconen:** het merk heeft geen iconenset; de applicatie gebruikt tekstlabels en eenvoudige lijnvormen (menuknop, vouwpijl).
