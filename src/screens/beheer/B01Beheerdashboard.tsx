import { Link } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { Kaart, Kpi, Pagina, Staaf, Status } from '../../components/ui';
import { compliance as complianceCijfers, gebruik } from '../../data/rapportage';
import { fmtDatum, fmtMoment, VANDAAG } from '../../lib/datum';
import { verwerkCorrectie } from '../../state/acties';
import { bezetting, naamVan, studieActueel, type Toon } from '../../state/selectors';
import { beheerScope, bewerkbaarInScope, zichtbaarInScope } from '../../state/scope';
import { useApp } from '../../state/store';

export function B01Beheerdashboard() {
  const { db, ik, rol, muteer, meld } = useApp();
  const scope = beheerScope(rol, ik);
  const hr = rol === 'hrLo';
  // De directie ziet de cijfers, maar heeft geen eigen werkvoorraad.
  const metSignalen = rol !== 'directie';
  const maand = VANDAAG.slice(0, 7);
  const sessiesDezeMaand = db.sessies.filter((x) => x.start.startsWith(maand) && x.status !== 'geannuleerd').sort((a, b) => a.start.localeCompare(b.start));
  const compliant = complianceCijfers.reduce((som, c) => som + c.compliant, 0);
  const totaal = complianceCijfers.reduce((som, c) => som + c.compliant + c.teLaat + c.binnenkort, 0);

  const drempel = db.instellingen.interesseDrempel;
  const bovenDrempel = db.catalogus.filter((c) => metSignalen && zichtbaarInScope(scope, c.discipline) && db.interesses.filter((i) => i.itemId === c.id).length >= drempel);
  const aangehouden = db.facturen.filter((f) => f.status === 'aangehouden');
  const nietActueel = db.studies.filter((x) => !studieActueel(db, x));
  const nieuweStudies = db.studies.filter((x) => x.status === 'aangevraagd');
  const teReviewen = db.catalogus.filter((c) => c.status === 'gepubliceerd' && c.reviewdatum < VANDAAG && metSignalen && bewerkbaarInScope(scope, c.discipline));
  // Correctieverzoeken uit het profiel (S18): HR voert ze door in AFAS.
  const correcties = hr ? db.correctieverzoeken.filter((c) => c.status === 'ingediend') : [];
  const teValideren = db.studiedocumenten.filter((x) => x.type === 'voortgang' && !x.gevalideerdDoor && db.studies.find((s) => s.id === x.studieId)?.contractpartij === 'werkgever');

  const signalen: { tekst: string; naar: string; toon: Toon }[] = [
    ...bovenDrempel.map((c) => ({ tekst: `Interesselijst boven de drempel: ${c.titel} (${db.interesses.filter((i) => i.itemId === c.id).length} geïnteresseerden)`, naar: '/beheer/interesselijsten', toon: 'info' as Toon })),
    ...teReviewen.map((c) => ({ tekst: `Reviewdatum verlopen: ${c.titel}`, naar: '/beheer/catalogus', toon: 'let-op' as Toon })),
    ...(hr
      ? [
          ...(aangehouden.length ? [{ tekst: `${aangehouden.length} facturen aangehouden omdat de studie niet actueel is`, naar: '/beheer/studies', toon: 'te-laat' as Toon }] : []),
          ...(nietActueel.length ? [{ tekst: `${nietActueel.length} studies zonder actuele voortgang`, naar: '/beheer/studies', toon: 'let-op' as Toon }] : []),
          ...(nieuweStudies.length ? [{ tekst: `${nieuweStudies.length} nieuwe studieaanvraag ter beoordeling`, naar: '/beheer/studies', toon: 'info' as Toon }] : []),
          ...(teValideren.length ? [{ tekst: `${teValideren.length} voortgangsrapportage (pdf) wacht op controle`, naar: '/beheer/studies', toon: 'info' as Toon }] : []),
        ]
      : []),
  ];

  return (
    <Pagina
      hero
      id="B01"
      titel="Wordt er geleerd, en voldoen we?"
      intro={scope.alles ? 'Kerncijfers over gebruik en compliance, de events van deze maand en de signalen die om actie vragen.' : `Kerncijfers en signalen voor ${scope.label}. Cijfers zijn geaggregeerd; je ziet geen namen (RR-02).`}
      eisen="RP-01, RP-02, RP-03, RP-04"
    >
      <div className="raster raster--4">
        <Kpi waarde={`${Math.round((gebruik.actiefMaand / gebruik.medewerkers) * 100)}%`} label="Maandelijks actieve gebruikers" naar="/beheer/rapportages" />
        <Kpi waarde={`${Math.round((compliant / totaal) * 100)}%`} label="Compliant op verplichte items" naar="/beheer/rapportages" />
        <Kpi waarde={`${gebruik.zelfGestartPct}%`} label="Zelf gestarte activiteiten" naar="/beheer/rapportages" />
        <Kpi waarde={sessiesDezeMaand.length} label="Sessies deze maand" naar="/beheer/events" />
      </div>

      {correcties.length > 0 && (
        <Kaart titel="Correctieverzoeken" extra={<span className="klein gedempt">{correcties.length} open</span>}>
          <p className="gedempt">Medewerkers vragen hier een correctie van hun gegevens uit AFAS. Voer de wijziging door in AFAS en meld het verzoek daarna af.</p>
          <ul className="regels">
            {correcties.map((c) => (
              <li key={c.id}>
                <div className="stapel stapel--krap">
                  <span className="vet">{naamVan(db, c.persoonId)}: {c.veld}</span>
                  <span className="klein gedempt">{fmtDatum(c.datum)} · {c.toelichting}</span>
                </div>
                <Button
                  size="small"
                  appearance="outline"
                  onClick={() => {
                    muteer((d) => verwerkCorrectie(d, c.id, ik.id));
                    meld('Het verzoek is afgemeld. De medewerker krijgt een melding.');
                  }}
                >
                  Verwerkt in AFAS
                </Button>
              </li>
            ))}
          </ul>
        </Kaart>
      )}

      <div className="raster raster--2">
        <Kaart titel="Signalen" extra={<span className="klein gedempt">{signalen.length} open</span>}>
          <ul className="regels">
            {signalen.map((s) => (
              <li key={s.tekst}>
                <Status toon={s.toon}><span style={{ whiteSpace: 'normal' }}>{s.tekst}</span></Status>
                <Link to={s.naar} className="klein">Bekijk</Link>
              </li>
            ))}
          </ul>
        </Kaart>

        <Kaart titel="Events en sessies deze maand">
          <ul className="regels">
            {sessiesDezeMaand.map((x) => (
              <li key={x.id}>
                <div className="stapel stapel--krap">
                  <span className="vet">{x.titel}</span>
                  <span className="klein gedempt">{fmtMoment(x.start, x.eind)} · {x.locatie}</span>
                </div>
                <span className="klein">{bezetting(db, x.id)} van {x.capaciteit}</span>
              </li>
            ))}
          </ul>
          <Link to="/beheer/events" className="klein">Open events en sessies</Link>
        </Kaart>
      </div>

      <Kaart inklapbaar titel="Compliance per verplicht item">
        {complianceCijfers.map((c) => {
          const som = c.compliant + c.teLaat + c.binnenkort;
          return <Staaf key={c.item} label={c.item} waarde={c.compliant} max={som} tekst={`${Math.round((c.compliant / som) * 100)}% compliant, ${c.teLaat} te laat`} />;
        })}
      </Kaart>
    </Pagina>
  );
}
