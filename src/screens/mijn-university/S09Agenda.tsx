import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Select, Tab, TabList, Textarea,
} from '@fluentui/react-components';
import { Datumtegel, Kaart, Label, Leeg, Melding, Pagina, Status } from '../../components/ui';
import type { Sessie } from '../../data';
import { fmtDatum, fmtEuro, fmtMoment, fmtTijd, isVandaag, VANDAAG } from '../../lib/datum';
import { meldAf } from '../../state/acties';
import { afmeldkosten, inschrijfToon, itemVan, mijnSessies } from '../../state/selectors';
import { useApp } from '../../state/store';

const REDENEN = ['Klantafspraak', 'Ziek', 'Werkdruk', 'Verlof', 'Anders'];

export function S09Agenda() {
  const { db, ik, muteer, meld } = useApp();
  const navigate = useNavigate();
  const [weergave, setWeergave] = useState<'lijst' | 'kalender'>('lijst');
  const [afmelden, setAfmelden] = useState<Sessie | null>(null);
  const [reden, setReden] = useState(REDENEN[0]);
  const [toelichting, setToelichting] = useState('');

  const alle = mijnSessies(db, ik.id);
  const komend = alle.filter((x) => x.sessie.start.slice(0, 10) >= VANDAAG);
  const geweest = alle.filter((x) => x.sessie.start.slice(0, 10) < VANDAAG).reverse();

  const impact = afmelden ? afmeldkosten(db, afmelden) : null;

  const bevestigAfmelden = () => {
    if (!afmelden) return;
    const sessieId = afmelden.id;
    muteer((d) => meldAf(d, sessieId, ik.id, toelichting ? `${reden}: ${toelichting}` : reden));
    meld(
      impact?.kosten
        ? `Je bent afgemeld. ${fmtEuro(impact.kosten)} wordt doorbelast aan ${ik.team}; je leidinggevende krijgt een melding.`
        : 'Je bent afgemeld, zonder kosten. De docent en het secretariaat krijgen een melding en je agenda-afspraak vervalt.',
      impact?.kosten ? 'warning' : 'info',
    );
    setAfmelden(null);
    setToelichting('');
  };

  // Kalender van de maand van de demodatum.
  const jaar = Number(VANDAAG.slice(0, 4));
  const maand = Number(VANDAAG.slice(5, 7));
  const dagenInMaand = new Date(jaar, maand, 0).getDate();
  const eersteWeekdag = (new Date(jaar, maand - 1, 1).getDay() + 6) % 7;
  const cellen = [...Array(eersteWeekdag).fill(null), ...Array.from({ length: dagenInMaand }, (_, i) => i + 1)] as (number | null)[];
  const iso = (dag: number) => `${jaar}-${String(maand).padStart(2, '0')}-${String(dag).padStart(2, '0')}`;
  const opDag = (dag: number) => alle.filter((x) => x.sessie.start.slice(0, 10) === iso(dag));

  const rij = ({ sessie, inschrijving }: (typeof alle)[number], verleden: boolean) => {
    const item = itemVan(db, sessie.itemId);
    const geevalueerd = db.evaluaties.some((e) => e.sessieId === sessie.id && e.persoonId === ik.id);
    return (
      <li key={sessie.id}>
        <div className="rij rij--boven" style={{ flexWrap: 'nowrap' }}>
          <Datumtegel iso={sessie.start} vandaag={isVandaag(sessie.start)} />
          <div className="stapel stapel--krap">
            <div className="rij">
              <Link to={`/ontdekken/item/${sessie.itemId}`} className="vet">{sessie.titel}</Link>
              {item?.type === 'event' && <Label>Onderdeel van {item.titel}</Label>}
              {item?.verplicht && <Label verplicht>Verplicht</Label>}
            </div>
            <span className="klein gedempt">{fmtMoment(sessie.start, sessie.eind)} · {sessie.locatie}{sessie.teamsLink ? ' · Teams-link in de uitnodiging' : ''}</span>
            <Status toon={inschrijfToon(inschrijving.status)}>{inschrijving.status}</Status>
          </div>
        </div>
        <div className="rij">
          {isVandaag(sessie.start) && inschrijving.status !== 'afgerond' && inschrijving.status !== 'wachtlijst' && (
            <Button size="small" appearance="primary" onClick={() => navigate(`/check-in/${sessie.id}`)}>
              {inschrijving.aanwezig ? 'Vul de evaluatie in' : 'Check in'}
            </Button>
          )}
          {verleden && inschrijving.aanwezig && !geevalueerd && (
            <Button size="small" appearance="primary" onClick={() => navigate(`/check-in/${sessie.id}`)}>Vul de evaluatie in</Button>
          )}
          {!verleden && (
            <>
              <Button size="small" appearance="outline" onClick={() => meld('De afspraak staat in je Outlook-agenda (simulatie).', 'info')}>Zet in Outlook</Button>
              {inschrijving.status !== 'aanwezig' && inschrijving.status !== 'afgerond' && (
                <Button size="small" appearance="subtle" onClick={() => setAfmelden(sessie)}>Meld je af</Button>
              )}
            </>
          )}
        </div>
      </li>
    );
  };

  return (
    <Pagina
      id="S09"
      titel="Wanneer leer je met collega's?"
      intro="Je sessies in een lijst of kalender. Afmelden doe je hier, met reden; een geweigerde agenda-afspraak meldt je niet af."
      eisen="LO-08, LO-09, LO-10, LO-14"
      acties={<Button appearance="outline" onClick={() => navigate('/check-in')}>Check-in en evaluatie</Button>}
    >
      <TabList selectedValue={weergave} onTabSelect={(_, d) => setWeergave(d.value as 'lijst' | 'kalender')}>
        <Tab value="lijst">Lijst</Tab>
        <Tab value="kalender">Kalender</Tab>
      </TabList>

      {weergave === 'lijst' ? (
        <>
          <Kaart titel="Komende sessies">
            {komend.length === 0 && <Leeg>Je hebt geen sessies gepland. <Link to="/ontdekken">Ontdek het aanbod</Link>.</Leeg>}
            <ul className="regels">{komend.map((x) => rij(x, false))}</ul>
          </Kaart>
          <Kaart inklapbaar dicht titel="Geweest">
            {geweest.length === 0 && <Leeg>Nog geen sessies gevolgd.</Leeg>}
            <ul className="regels">{geweest.map((x) => rij(x, true))}</ul>
          </Kaart>
        </>
      ) : (
        <Kaart titel={new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' }).format(new Date(jaar, maand - 1, 1))}>
          <div className="kalender" role="grid" aria-label="Kalender">
            {['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => (
              <div key={d} className="kalender__kop" role="columnheader">{d}</div>
            ))}
            {cellen.map((dag, i) => (
              <div key={i} role="gridcell" className={`kalender__dag${dag && iso(dag) === VANDAAG ? ' kalender__dag--nu' : ''}`}>
                {dag && (
                  <>
                    <span className="klein gedempt">{dag}</span>
                    {opDag(dag).map(({ sessie }) => (
                      <Link key={sessie.id} to={`/ontdekken/item/${sessie.itemId}`} className="kalender__sessie">
                        {fmtTijd(sessie.start)} {sessie.titel}
                      </Link>
                    ))}
                  </>
                )}
              </div>
            ))}
          </div>
        </Kaart>
      )}

      <Dialog open={!!afmelden} onOpenChange={(_, d) => !d.open && setAfmelden(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Meld je af voor {afmelden?.titel}</DialogTitle>
            <DialogContent>
              <div className="stapel">
                <p>Geef aan waarom je niet kunt komen.</p>
                {impact && (
                  <Melding toon={impact.kosten ? 'let-op' : 'goed'}>
                    {impact.kosten
                      ? `Kosteloos afmelden kon tot ${fmtDatum(impact.kosteloosTot)}. Nu wordt ${fmtEuro(impact.kosten)} doorbelast aan ${ik.team}.`
                      : `Je meldt je kosteloos af. Dat kan tot ${fmtDatum(impact.kosteloosTot)}; daarna wordt de prijs doorbelast aan ${ik.team}.`}
                  </Melding>
                )}
                <Field label="Reden" required>
                  <Select value={reden} onChange={(_, d) => setReden(d.value)}>
                    {REDENEN.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Toelichting">
                  <Textarea value={toelichting} onChange={(_, d) => setToelichting(d.value)} />
                </Field>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setAfmelden(null)}>Annuleer</Button>
              <Button appearance="primary" onClick={bevestigAfmelden}>Meld je af</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
