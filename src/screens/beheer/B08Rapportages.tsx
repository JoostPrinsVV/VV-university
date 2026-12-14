import { useState } from 'react';
import { Button, Tab, TabList } from '@fluentui/react-components';
import { Kaart, Kpi, Melding, Pagina, Staaf, Tabel } from '../../components/ui';
import { compliance, cyclusfasen, effect, events, gebruik, kosten, leerbehoefte, studiecijfers } from '../../data/rapportage';
import { fmtEuro } from '../../lib/datum';
import { stappentelling } from '../../state/cyclus';
import { beheerScope } from '../../state/scope';
import { useApp } from '../../state/store';

type Tabblad = 'gebruik' | 'compliance' | 'leerbehoefte' | 'events' | 'studies' | 'effect' | 'kosten';

export function B08Rapportages() {
  const { db, ik, rol, meld } = useApp();
  const hr = beheerScope(rol, ik).alles;
  const [tab, setTab] = useState<Tabblad>(hr ? 'gebruik' : 'leerbehoefte');
  const minimum = db.instellingen.minimaleGroepsgrootte;
  const disciplines = hr ? ['Accountancy', 'Audit', 'Belastingadvies', 'Diensten'] : [ik.discipline];
  const pct = (deel: number, totaal: number) => `${Math.round((deel / totaal) * 100)}%`;
  const cyclusjaar = db.instellingen.cyclusJaar;
  const inCyclus = db.cycli.filter((c) => c.jaar === cyclusjaar).length;

  return (
    <Pagina
      id="B08"
      titel="Wat levert leren op?"
      intro={`Standaardrapporten over gebruik, compliance en leerbehoefte. Cijfers zijn geaggregeerd: geen namen en geen groepen kleiner dan ${minimum} personen (RR-02). Verdieping doe je in Power BI.`}
      eisen="RP-01, RP-02, RP-03, RP-04, RP-05, RP-06, RP-07, RP-08, RR-02"
      acties={
        <>
          <Button appearance="outline" onClick={() => meld('Het rapport wordt als Excel-bestand geëxporteerd (simulatie).', 'info')}>Exporteer</Button>
          <Button appearance="outline" onClick={() => meld('In het platform opent hier het Power BI-rapport met rijbeveiliging per rol.', 'info')}>Open in Power BI</Button>
        </>
      }
    >
      <Melding toon="info">Dit zijn dummycijfers op organisatieniveau, los van de persona&rsquo;s in de mock-up.</Melding>

      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as Tabblad)}>
        {hr && <Tab value="gebruik">Gebruik</Tab>}
        <Tab value="compliance">Compliance</Tab>
        <Tab value="leerbehoefte">Leerbehoefte</Tab>
        <Tab value="events">Events</Tab>
        {hr && <Tab value="studies">Studies</Tab>}
        {hr && <Tab value="effect">Effect</Tab>}
        {hr && <Tab value="kosten">Kosten</Tab>}
      </TabList>

      {tab === 'gebruik' && (
        <>
          <div className="raster raster--4">
            <Kpi waarde={gebruik.actiefDag} label="Unieke gebruikers per dag" />
            <Kpi waarde={gebruik.actiefWeek} label="Per week" />
            <Kpi waarde={`${gebruik.actiefMaand} (${pct(gebruik.actiefMaand, gebruik.medewerkers)})`} label="Per maand" />
            <Kpi waarde={`${gebruik.zelfGestartPct}%`} label="Zelf gestart, tegenover toegewezen" />
          </div>
          <Kaart titel="Actieve gebruikers per discipline (maand)">
            {gebruik.perDiscipline.map((d) => (
              <Staaf key={d.naam} label={d.naam} waarde={d.actief} max={d.totaal} tekst={`${d.actief} van ${d.totaal} (${pct(d.actief, d.totaal)})`} />
            ))}
          </Kaart>
          <Kaart titel="Starts en afrondingen dit jaar">
            <Staaf label="Gestart" waarde={gebruik.starts} max={gebruik.starts} tekst={String(gebruik.starts)} />
            <Staaf label="Afgerond" waarde={gebruik.afrondingen} max={gebruik.starts} tekst={`${gebruik.afrondingen} (${pct(gebruik.afrondingen, gebruik.starts)})`} />
          </Kaart>
        </>
      )}

      {tab === 'compliance' && (
        <>
          <Kaart inklapbaar titel="Compliance per verplicht item">
            <Tabel koppen={['Item', 'Compliant', 'Verloopt binnen 30 dagen', 'Te laat', 'Percentage']}>
              {compliance.map((c) => {
                const som = c.compliant + c.binnenkort + c.teLaat;
                return (
                  <tr key={c.item}>
                    <td className="vet">{c.item}</td>
                    <td className="getal">{c.compliant}</td>
                    <td className="getal">{c.binnenkort}</td>
                    <td className="getal">{c.teLaat}</td>
                    <td className="getal">{pct(c.compliant, som)}</td>
                  </tr>
                );
              })}
            </Tabel>
          </Kaart>
          <Kaart titel="Performancecyclus 2027">
            {cyclusfasen.map((f) => (
              <Staaf key={f.fase} label={f.fase} waarde={f.aantal} max={gebruik.medewerkers} tekst={`${f.aantal} (${pct(f.aantal, gebruik.medewerkers)})`} />
            ))}
          </Kaart>
          {hr && (
            <Kaart inklapbaar titel={`Verplichte stappen in de cyclus ${cyclusjaar}`} extra={<span className="klein gedempt">{inCyclus} medewerkers uit de demodata</span>}>
              {inCyclus < minimum ? (
                <p className="gedempt">Te weinig medewerkers om te tonen (minimaal {minimum}).</p>
              ) : (
                <Tabel koppen={['Stap', 'Klaar', 'Open', 'Te laat', 'Komt later']}>
                  {stappentelling(db, cyclusjaar).filter((rij) => rij.klaar + rij.open + rij.teLaat + rij.later >= minimum).map((rij) => (
                    <tr key={rij.label}>
                      <td className="vet">{rij.label}</td>
                      <td className="getal">{rij.klaar}</td>
                      <td className="getal">{rij.open}</td>
                      <td className="getal">{rij.teLaat}</td>
                      <td className="getal">{rij.later}</td>
                    </tr>
                  ))}
                </Tabel>
              )}
              <span className="klein gedempt">
                Geteld uit de persona&rsquo;s van de mock-up, zonder namen. Welke stap bij wie openstaat, zien alleen de mentor en de leidinggevende; HR ziet per medewerker alleen de fase (Cyclus en mentoren).
              </span>
            </Kaart>
          )}
        </>
      )}

      {tab === 'leerbehoefte' && (
        <Kaart titel="Gekozen competenties in leerdoelen 2027">
          <p className="gedempt">Basis voor het jaarlijkse aanbod: waar kiezen medewerkers voor, en is er aanbod bij?</p>
          <Tabel koppen={['Competentie', ...disciplines, 'Items in de catalogus', 'Signaal']}>
            {leerbehoefte.map((rij) => {
              const totaal = disciplines.reduce((som, d) => som + (rij.perDiscipline[d] ?? 0), 0);
              return (
                <tr key={rij.competentie}>
                  <td className="vet">{rij.competentie}</td>
                  {disciplines.map((d) => (
                    <td className="getal" key={d}>{rij.perDiscipline[d] ?? `< ${minimum}`}</td>
                  ))}
                  <td className="getal">{rij.aanbod}</td>
                  <td>{totaal / rij.aanbod > 80 / (hr ? 1 : 3) ? 'Veel vraag per item: overweeg extra aanbod' : ''}</td>
                </tr>
              );
            })}
          </Tabel>
        </Kaart>
      )}

      {tab === 'events' && (
        <>
          <div className="raster raster--4">
            <Kpi waarde={events.ingepland} label="Sessies ingepland" />
            <Kpi waarde={events.uitgevoerd} label="Uitgevoerd" />
            <Kpi waarde={`${events.bezettingPct}%`} label="Bezetting" />
            <Kpi waarde={events.evaluatiescore.toLocaleString('nl-NL')} label="Gemiddelde evaluatiescore (van 5)" />
          </div>
          <Kaart titel="Afmeldingen met reden en kosten">
            <Tabel koppen={['Reden', 'Aantal', 'Kosten']}>
              {events.afmeldingen.map((a) => (
                <tr key={a.reden}>
                  <td className="vet">{a.reden}</td>
                  <td className="getal">{a.aantal}</td>
                  <td className="getal">{fmtEuro(a.kosten)}</td>
                </tr>
              ))}
            </Tabel>
          </Kaart>
        </>
      )}

      {tab === 'studies' && (
        <>
          <div className="raster raster--4">
            <Kpi waarde={studiecijfers.lopend} label="Lopende studies" />
            <Kpi waarde={studiecijfers.nietActueel} label="Niet actueel" toon="let-op" />
            <Kpi waarde={studiecijfers.herkansing3} label="Herkansing 3 of meer" toon="te-laat" />
            <Kpi waarde={studiecijfers.aangehoudenFacturen} label="Aangehouden facturen" toon="te-laat" />
          </div>
          <Kaart titel="Budget tegenover besteding">
            <Staaf label="Besteed" waarde={studiecijfers.besteed} max={studiecijfers.budget} tekst={`${fmtEuro(studiecijfers.besteed)} van ${fmtEuro(studiecijfers.budget)}`} />
          </Kaart>
        </>
      )}

      {tab === 'effect' && (
        <>
          <div className="raster raster--3">
            <Kpi waarde={effect.doelenAfgerondPct + '%'} label="Leerdoelen afgerond in de cyclus" toon="goed" />
            <Kpi waarde={effect.doelenMetActiviteitPct + '%'} label="Doelen met minimaal één gekoppelde activiteit" />
            <Kpi waarde={effect.evaluatieGemiddeld.toLocaleString('nl-NL')} label="Gemiddelde evaluatiescore (van 5)" />
          </div>
          <Kaart titel="Doelrealisatie met en zonder leerlijn">
            <p className="gedempt">Aandeel medewerkers dat het leerdoel afrondde, voor wie de leerlijn volgde en voor wie dat niet deed. Geaggregeerd; dit toont een verband, geen oorzaak.</p>
            <Tabel koppen={['Leerlijn', 'Deelnemers', 'Met leerlijn', 'Zonder leerlijn', 'Verschil']}>
              {effect.perLeerlijn.map((l) => (
                <tr key={l.leerlijn}>
                  <td className="vet">{l.leerlijn}</td>
                  <td className="getal">{l.deelnemers}</td>
                  <td className="getal">{l.met}%</td>
                  <td className="getal">{l.zonder}%</td>
                  <td className="getal">+{l.met - l.zonder} punten</td>
                </tr>
              ))}
            </Tabel>
          </Kaart>
          <Kaart titel="Evaluatiescore per item">
            {effect.topItems.map((i) => (
              <Staaf key={i.item} label={i.item} waarde={i.score} max={5} tekst={i.score.toLocaleString('nl-NL') + ' (' + i.deelnemers + ' deelnemers)'} />
            ))}
          </Kaart>
        </>
      )}

      {tab === 'kosten' && (
        <Kaart titel="Kosten per post">
          <Tabel koppen={['Post', 'Bedrag', 'Toelichting']}>
            {kosten.map((k) => (
              <tr key={k.post}>
                <td className="vet">{k.post}</td>
                <td className="getal">{fmtEuro(k.bedrag)}</td>
                <td>{k.toelichting}</td>
              </tr>
            ))}
          </Tabel>
        </Kaart>
      )}
    </Pagina>
  );
}
