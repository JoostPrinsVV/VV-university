# Visser & Visser huisstijl in dit project

Bron: het V&V-design system (https://claude.ai/artifact/9XNHBtvUztRjwhvEoDXKbp). `tokens.css` en de fonts in `fonts/` zijn daar ongewijzigd uit overgenomen. Pas ze hier niet aan; wijzig het design system en neem ze opnieuw over.

## Regels die de mock-up volgt

- Gebruik kleur, spacing, radius en fonts alleen via de CSS-variabelen uit `tokens.css`.
- Alle tekst in `--ink` op `--surface` of `--surface-subtle`. Contrastblokken in `--surface-inverse` met `--ink-inverse`.
- Blokken hebben rechte hoeken (`--radius-none`). Rond is voorbehouden aan knoppen en pilaarvormen (`--radius-pill`).
- Geen schaduwen en geen verlopen.
- `--vv-rood` alleen als signaal (te laat, aangehouden). Nooit voor lopende tekst.
- Alle tekst in IBM Plex Sans. Blacker Pro Display wordt in de applicatie niet gebruikt (alleen marketing en PowerPoint-titels).
- Opsommingen met ronde bullets.
- Je/jij-vorm, actieve knopteksten, geen emoji.

## Afwijkingen en open punten

- **Logo:** het logo uit het design system komt zonder kleurdefinities uit de export en kan zo niet exact worden getoond. De kopbalk gebruikt daarom platte tekst. Zet het officiële logo als `logo/vv-logo-algemeen-kleur.svg` in deze map om het te tonen.
- **Statuskleur oranje:** het design system kent geen oranje. "Binnenkort verlopen" gebruikt de waarschuwingskleur van Fluent UI (`--colorStatusWarningBackground3`). Statussen hebben altijd ook een tekstlabel.
- **Iconen:** het merk heeft geen iconenset; de mock-up gebruikt tekstlabels in plaats van iconen.
