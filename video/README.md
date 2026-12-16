# Commercial V&V University

Een video van 65 seconden, opgebouwd uit echte schermen van de mock-up met animaties eromheen. Hij loopt de modules uit het ontwerp bij naam langs: Performancecyclus, Leren en ontwikkelen, Studie- en opleidingsmonitor, Toewijzing en automatisering, en Rollen en rechten. Alles in deze map staat los van de app.

## Wat staat waar

| Bestand | Wat het doet |
|---|---|
| `commercial.html` | De video zelf: dertien scènes op één tijdlijn. Open het in de browser voor een voorvertoning met een schuifbalk. |
| `maak-schermen.mjs` | Legt de schermen van de mock-up vast als lagen (menu, kopbalk, inhoud, losse kaarten) in `schermen/`. |
| `render.mjs` | Tekent de video beeld voor beeld in Edge en schrijft een mp4 naar `uit/`. |
| `encoder.html` | Codeert de beelden naar H.264 met de encoder van de browser. Er is geen ffmpeg nodig. |
| `geluid.js` | De soundtrack, volledig gegenereerd: geen samples en geen muziek van derden. |

## Zo maak je de video opnieuw

1. Start de mock-up in de hoofdmap met `npm run dev`.
2. Installeer in deze map eenmalig de hulpmiddelen met `npm install`. Edge moet op de machine staan.
3. Leg de schermen vast met `npm run schermen`. Doe dit opnieuw als de app is veranderd.
4. Render met `npm run render`. Dat duurt ongeveer een kwartier (met `--fps 60` ruim twintig minuten) en levert twee bestanden op in `uit/`: met en zonder geluid.

Handig tijdens het bijstellen:

- `node render.mjs --stills 2.9,9.6,25.8` schrijft losse beelden als png.
- `node render.mjs --van 8 --tot 14` rendert alleen een stuk, zonder geluid.
- `node render.mjs --fps 60` geeft vloeiender beweging en duurt twee keer zo lang.

## Tekst en tempo aanpassen

De teksten staan bovenaan in `commercial.html`, per scène. De tijden staan in het script eronder, in seconden. Elke scène heeft `data-van` en `data-tot`. Scènes die na een later ingevoegde scène komen, hebben daarnaast `data-plus`: het aantal seconden dat ze zijn opgeschoven. Verschuif je een scène, pas dan ook de inzetten in `geluid.js` aan (`VOL`, `RITME`, `MONTAGE`, `SLOT` en de lijst met wissels).

## Huisstijl en licentie

De video gebruikt het kopfont en het logo uit `huisstijl-lokaal/`. Die staan niet in de repo, en daarom staan `schermen/` en `uit/` ook in `.gitignore`. Het logo wordt niet bewerkt. Staat er een scherpere versie als `logo-university.svg` of `logo-university-groot.png` in `huisstijl-lokaal/`, dan pakt het slotbeeld die vanzelf.

Alle namen, cijfers en bedragen in beeld zijn fictief.
