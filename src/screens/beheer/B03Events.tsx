import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Button, Checkbox, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Radio, RadioGroup, Select,
} from '@fluentui/react-components';
import { Eis, Kaart, Label, Leeg, Pagina, Status, Tabel } from '../../components/ui';
import type { Sessie } from '../../data';
import { dagenTot, fmtDatum, fmtEuro, fmtMoment, NU } from '../../lib/datum';
import { bewaarSessie, nieuwId, voegExternToe, zetAanwezigheid } from '../../state/acties';
import { bezetting, inschrijfToon, itemVan, naamVan, sessieToon, voorkeurenVan, wachtlijst } from '../../state/selectors';
import { beheerScope, bewerkbaarInScope, zichtbaarInScope } from '../../state/scope';
import { useApp } from '../../state/store';

export function B03Events() {
  const { db, ik, rol, muteer, meld } = useApp();
  const [params] = useSearchParams();
  const planItem = params.get('plan');
  const secretariaat = rol === 'secretariaat';
  const scope = beheerScope(rol, ik);
  const [gekozenId, setGekozenId] = useState<string | null>(null);
  const [extern, setExtern] = useState(false);
  const [externNaam, setExternNaam] = useState('');
  const [externMail, setExternMail] = useState('');
  const [externRol, setExternRol] = useState('deelnemer');
  const [externTot, setExternTot] = useState('2027-01-31');

  const planbaar = db.catalogus.filter((c) => (c.type === 'training' || c.type === 'event') && bewerkbaarInScope(scope, c.discipline));
  const leeg = (itemId: string): Sessie => ({
    id: nieuwId('s'), aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: ik.id, itemId, titel: itemVan(db, itemId)?.titel ?? '',
    start: '2027-01-26T09:00:00', eind: '2027-01-26T13:00:00', locatie: 'Dordrecht, Wantij 2.01', teamsLink: null, docentIds: [], capaciteit: 12,
    status: 'gepland', logistiek: { lunch: true, ruimte: 'Wantij 2.01', middelen: 'Scherm' },
  });
  const [plan, setPlan] = useState<Sessie | null>(() => (planItem ? leeg(planItem) : null));

  // Het secretariaat regelt de logistiek voor alle sessies; een vestiging of discipline ziet het eigen en het organisatiebrede aanbod.
  const disciplineVan = (x: Sessie) => itemVan(db, x.itemId)?.discipline ?? '';
  const zichtbaar = (x: Sessie) => secretariaat || zichtbaarInScope(scope, disciplineVan(x));
  /** Beheren kan alleen binnen de eigen scope (LO-15, TW-01). */
  const magBeheren = (x: Sessie) => !secretariaat && bewerkbaarInScope(scope, disciplineVan(x));
  const sessies = db.sessies.filter(zichtbaar).sort((a, b) => a.start.localeCompare(b.start));
  const dezeWeek = sessies.filter((x) => dagenTot(x.start) >= 0 && dagenTot(x.start) <= 6 && x.status !== 'geannuleerd');
  const gekozen = sessies.find((x) => x.id === gekozenId);
  const beheerbaar = !!gekozen && magBeheren(gekozen);
  const deelnemers = db.inschrijvingen.filter((i) => i.sessieId === gekozenId);
  const evaluaties = db.evaluaties.filter((e) => e.sessieId === gekozenId);
  const gem = (veld: 'inhoud' | 'docent' | 'toepasbaarheid') =>
    evaluaties.length ? (evaluaties.reduce((som, e) => som + e.scores[veld], 0) / evaluaties.length).toFixed(1) : 'geen';

  const zetStatus = (sessie: Sessie, status: Sessie['status'], melding: string) => {
    muteer((d) => bewaarSessie(d, { ...sessie, status }, ik.id));
    meld(melding);
  };

  const bewaarPlan = () => {
    if (!plan) return;
    muteer((d) => bewaarSessie(d, plan, ik.id));
    meld('De sessie is gepland. Open de inschrijving om uitnodigingen te versturen.');
    setGekozenId(plan.id);
    setPlan(null);
  };

  return (
    <Pagina
      id="B03"
      titel={secretariaat ? 'Wat moet er deze week klaarstaan?' : 'Welke sessies organiseer je?'}
      intro="Planning, deelnemers, wachtlijst, logistiek, aanwezigheid en evaluatie per sessie. Een event bestaat uit sessies; alles werkt per sessie."
      eisen="LO-08, LO-09, LO-10, LO-11, LO-12, LO-13, LO-14, LO-15"
      acties={!secretariaat && planbaar.length > 0 && <Button appearance="primary" onClick={() => setPlan(leeg(planbaar[0].id))}>Plan een sessie</Button>}
    >
      <Kaart titel="Deze week: logistiek voor het secretariaat" variant="subtiel">
        {dezeWeek.length === 0 && <Leeg>Deze week zijn er geen sessies.</Leeg>}
        <Tabel koppen={['Sessie', 'Wanneer', 'Ruimte', 'Deelnemers', 'Lunch', 'Middelen']}>
          {dezeWeek.map((x) => (
            <tr key={x.id}>
              <td className="vet">{x.titel}</td>
              <td>{fmtMoment(x.start, x.eind)}</td>
              <td>{x.logistiek.ruimte}</td>
              <td>{bezetting(db, x.id)}</td>
              <td>{x.logistiek.lunch ? `${bezetting(db, x.id) + x.docentIds.length} lunches` : 'Geen lunch'}</td>
              <td>{x.logistiek.middelen}</td>
            </tr>
          ))}
        </Tabel>
      </Kaart>

      <Kaart inklapbaar titel="Alle sessies">
        <Tabel koppen={['Sessie', 'Wanneer', 'Locatie', 'Bezetting', 'Status', '']}>
          {sessies.map((x) => {
            const item = itemVan(db, x.itemId);
            return (
              <tr key={x.id}>
                <td>
                  <span className="vet">{x.titel}</span>
                  {item?.type === 'event' && <div className="klein gedempt">Onderdeel van {item.titel}</div>}
                </td>
                <td>{fmtMoment(x.start, x.eind)}</td>
                <td>{x.locatie}</td>
                <td>{bezetting(db, x.id)} van {x.capaciteit}{wachtlijst(db, x.id) ? `, ${wachtlijst(db, x.id)} wachtlijst` : ''}</td>
                <td><Status toon={sessieToon(x.status)}>{x.status}</Status></td>
                <td><Button size="small" appearance={gekozenId === x.id ? 'primary' : 'outline'} onClick={() => setGekozenId(x.id)}>Open</Button></td>
              </tr>
            );
          })}
        </Tabel>
      </Kaart>

      {gekozen && (
        <Kaart titel={gekozen.titel} extra={<Status toon={sessieToon(gekozen.status)}>{gekozen.status}</Status>}>
          <dl className="dl">
            <dt>Wanneer</dt><dd>{fmtMoment(gekozen.start, gekozen.eind)}</dd>
            <dt>Locatie</dt><dd>{gekozen.locatie}{gekozen.teamsLink ? ' (ook via Teams)' : ''}</dd>
            <dt>Docent</dt><dd>{gekozen.docentIds.map((p) => naamVan(db, p)).join(', ') || 'Nog niet gekoppeld'}</dd>
            <dt>Logistiek</dt><dd>{gekozen.logistiek.ruimte} · {gekozen.logistiek.lunch ? 'met lunch' : 'zonder lunch'} · {gekozen.logistiek.middelen}</dd>
          </dl>

          {!beheerbaar && !secretariaat && (
            <span className="klein gedempt">Deze sessie hoort bij het organisatiebrede aanbod. Je ziet de deelnemers en de evaluatie; beheren kan alleen binnen {scope.label}.</span>
          )}
          {beheerbaar && (
            <div className="rij">
              {(gekozen.status === 'gepland' || gekozen.status === 'concept') && (
                <Button appearance="primary" onClick={() => zetStatus(gekozen, 'inschrijving open', 'De inschrijving is open. Uitnodigingen gaan via Outlook (simulatie).')}>Open de inschrijving</Button>
              )}
              {(gekozen.status === 'inschrijving open' || gekozen.status === 'vol') && (
                <>
                  <Button appearance="outline" onClick={() => meld(`Outlook-uitnodiging verstuurd naar ${bezetting(db, gekozen.id)} deelnemers, met locatie${gekozen.teamsLink ? ' en Teams-link' : ''} (simulatie).`)}>Stuur uitnodigingen</Button>
                  <Button appearance="outline" onClick={() => zetStatus(gekozen, 'uitgevoerd', 'De sessie is uitgevoerd. Deelnemers krijgen na 24 uur een herinnering voor de evaluatie.')}>Markeer als uitgevoerd</Button>
                  <Button appearance="subtle" onClick={() => zetStatus(gekozen, 'geannuleerd', 'De sessie is geannuleerd. Deelnemers en secretariaat krijgen een melding.')}>Annuleer de sessie</Button>
                </>
              )}
              {gekozen.status === 'uitgevoerd' && <Button appearance="outline" onClick={() => zetStatus(gekozen, 'geëvalueerd', 'De evaluatie is afgesloten.')}>Sluit de evaluatie</Button>}
              <Button appearance="outline" onClick={() => setExtern(true)}>Voeg een externe toe</Button>
            </div>
          )}

          <h3 className="vet">Deelnemers ({bezetting(db, gekozen.id)} van {gekozen.capaciteit})</h3>
          {deelnemers.length === 0 && <Leeg>Nog geen inschrijvingen.</Leeg>}
          {deelnemers.length > 0 && (
            <Tabel koppen={['Naam', 'Team', 'Status', 'Aanwezig', 'Afmeldreden', ...(gekozen.logistiek.lunch ? ['Dieetwensen'] : [])]}>
              {deelnemers.map((i) => {
                const p = db.personen.find((x) => x.id === i.persoonId);
                return (
                  <tr key={i.id}>
                    <td className="vet">{p?.naam}{p && !p.personeelsnummer ? <> <Label>Extern</Label></> : null}</td>
                    <td>{p?.team}</td>
                    <td><Status toon={inschrijfToon(i.status)}>{i.status}</Status></td>
                    <td>
                      {i.status !== 'afgemeld' && i.status !== 'wachtlijst' && (
                        <Checkbox
                          aria-label={`${p?.naam} aanwezig`}
                          disabled={!beheerbaar}
                          checked={i.aanwezig === true}
                          onChange={(_, d) => muteer((x) => zetAanwezigheid(x, i.id, d.checked === true, ik.id))}
                        />
                      )}
                    </td>
                    <td>{i.afmeldreden ?? ''}{i.afmeldkosten ? <div className="klein">{fmtEuro(i.afmeldkosten)} doorbelast</div> : null}</td>
                    {gekozen.logistiek.lunch && <td>{p ? voorkeurenVan(db, p.id).dieetwensen : ''}</td>}
                  </tr>
                );
              })}
            </Tabel>
          )}
          <span className="klein gedempt">Deelnemers kunnen ook zelf inchecken met de QR-code. Correcties op aanwezigheid worden gelogd.</span>

          <h3 className="vet">Evaluatie ({evaluaties.length} ingevuld)</h3>
          {evaluaties.length === 0 ? <Leeg>Nog geen evaluaties.</Leeg> : (
            <>
              <div className="raster raster--3">
                <div className="kaart kaart--subtiel"><div className="kpi">{gem('inhoud')}</div><span className="klein">Inhoud (van 5)</span></div>
                <div className="kaart kaart--subtiel"><div className="kpi">{gem('docent')}</div><span className="klein">Docent (van 5)</span></div>
                <div className="kaart kaart--subtiel"><div className="kpi">{gem('toepasbaarheid')}</div><span className="klein">Toepasbaarheid (van 5)</span></div>
              </div>
              <ul className="lijst klein">
                {evaluaties.filter((e) => e.opmerkingen).map((e) => (
                  <li key={e.id}>{e.opmerkingen}</li>
                ))}
              </ul>
            </>
          )}
        </Kaart>
      )}

      <Dialog open={!!plan} onOpenChange={(_, d) => !d.open && setPlan(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Plan een sessie</DialogTitle>
            <DialogContent>
              {plan && (
                <div className="stapel">
                  <Field label="Training of event">
                    <Select value={plan.itemId} onChange={(_, d) => setPlan({ ...plan, itemId: d.value, titel: itemVan(db, d.value)?.titel ?? plan.titel })}>
                      {planbaar.map((c) => (
                        <option key={c.id} value={c.id}>{c.titel}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Titel van de sessie">
                    <Input value={plan.titel} onChange={(_, d) => setPlan({ ...plan, titel: d.value })} />
                  </Field>
                  <div className="rij rij--boven">
                    <Field label="Datum">
                      <Input type="date" value={plan.start.slice(0, 10)} onChange={(_, d) => setPlan({ ...plan, start: `${d.value}${plan.start.slice(10)}`, eind: `${d.value}${plan.eind.slice(10)}` })} />
                    </Field>
                    <Field label="Van">
                      <Input type="time" value={plan.start.slice(11, 16)} onChange={(_, d) => setPlan({ ...plan, start: `${plan.start.slice(0, 11)}${d.value}:00` })} />
                    </Field>
                    <Field label="Tot">
                      <Input type="time" value={plan.eind.slice(11, 16)} onChange={(_, d) => setPlan({ ...plan, eind: `${plan.eind.slice(0, 11)}${d.value}:00` })} />
                    </Field>
                  </div>
                  <div className="rij rij--boven">
                    <Field label="Locatie">
                      <Input value={plan.locatie} onChange={(_, d) => setPlan({ ...plan, locatie: d.value, logistiek: { ...plan.logistiek, ruimte: d.value } })} />
                    </Field>
                    <Field label="Capaciteit">
                      <Input type="number" style={{ width: 96 }} value={String(plan.capaciteit)} onChange={(_, d) => setPlan({ ...plan, capaciteit: Number(d.value) })} />
                    </Field>
                  </div>
                  <div className="rij">
                    <Checkbox label="Met lunch" checked={plan.logistiek.lunch} onChange={(_, d) => setPlan({ ...plan, logistiek: { ...plan.logistiek, lunch: d.checked === true } })} />
                    <Checkbox label="Ook via Teams" checked={!!plan.teamsLink} onChange={(_, d) => setPlan({ ...plan, teamsLink: d.checked ? `https://teams.example/meet/${plan.id}` : null })} />
                  </div>
                  {db.interesses.filter((i) => i.itemId === plan.itemId).length > 0 && (
                    <span className="klein gedempt">{db.interesses.filter((i) => i.itemId === plan.itemId).length} geïnteresseerden krijgen een melding zodra de inschrijving opent.</span>
                  )}
                </div>
              )}
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setPlan(null)}>Annuleer</Button>
              <Button appearance="primary" disabled={!plan?.itemId || !plan.titel.trim()} onClick={bewaarPlan}>Plan de sessie</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>

      <Dialog open={extern} onOpenChange={(_, d) => setExtern(d.open)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Nodig een externe uit</DialogTitle>
            <DialogContent>
              <div className="stapel">
                <p className="klein gedempt">Externen krijgen toegang tot alleen deze training, tot de einddatum. Daarna wordt het account automatisch gedeactiveerd<Eis>RR-05</Eis>.</p>
                <Field label="Naam" required><Input value={externNaam} onChange={(_, d) => setExternNaam(d.value)} /></Field>
                <Field label="E-mailadres" required><Input type="email" value={externMail} onChange={(_, d) => setExternMail(d.value)} /></Field>
                <Field label="Rol">
                  <RadioGroup layout="horizontal" value={externRol} onChange={(_, d) => setExternRol(d.value)}>
                    <Radio value="deelnemer" label="Externe deelnemer" />
                    <Radio value="docent" label="Externe docent (ziet de deelnemerslijst)" />
                  </RadioGroup>
                </Field>
                <Field label="Toegang tot en met"><Input type="date" value={externTot} onChange={(_, d) => setExternTot(d.value)} /></Field>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setExtern(false)}>Annuleer</Button>
              <Button
                appearance="primary"
                disabled={!externNaam.trim() || !externMail.includes('@') || !gekozen}
                onClick={() => {
                  muteer((d) => voegExternToe(d, gekozen!.id, externNaam, externMail, externRol === 'docent', externTot, ik.id));
                  meld(`${externNaam} is uitgenodigd met toegang tot ${fmtDatum(externTot)}.`);
                  setExtern(false);
                  setExternNaam('');
                  setExternMail('');
                }}
              >
                Verstuur de uitnodiging
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
