import { useState } from 'react';
import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Select, Tab, TabList, Textarea,
} from '@fluentui/react-components';
import { AiLabel, Eis, Kaart, Kpi, Leeg, Melding, Pagina, Status, Tabel } from '../../components/ui';
import type { Factuur, Studie } from '../../data';
import { pdfImport } from '../../data/studies';
import { fmtDatum, fmtEuro, VANDAAG } from '../../lib/datum';
import { bewaarInstellingen, geefFactuurVrij, keurStudieGoed, registreerFactuur, valideerDocument, zetStudiestatus } from '../../state/acties';
import { budgetPerDiscipline, budgetPerStudie, terugbetaling } from '../../state/studies';
import { naamVan, persoonVan, studieActueel, studieSignalen } from '../../state/selectors';
import { useApp } from '../../state/store';
import { factuurToon, studieToon } from '../mijn-university/S12Studies';

type Tabblad = 'facturen' | 'nieuw' | 'actueel' | 'import' | 'budget';

export function B07StudiesFacturen() {
  const { db, ik, muteer, meld } = useApp();
  const [tab, setTab] = useState<Tabblad>('facturen');
  const [override, setOverride] = useState<Factuur | null>(null);
  const [reden, setReden] = useState('');
  const [nieuweFactuur, setNieuweFactuur] = useState({ studieId: '', soort: 'factuur' as Factuur['soort'], periode: '', bedrag: '' });
  const [uitdienst, setUitdienst] = useState<{ studie: Studie; datum: string } | null>(null);
  const jaar = Number(VANDAAG.slice(0, 4));

  const studieVan = (studieId: string) => db.studies.find((x) => x.id === studieId)!;
  const openFacturen = db.facturen.filter((f) => f.status === 'aangehouden' || f.status === 'ontvangen');
  const aangehouden = db.facturen.filter((f) => f.status === 'aangehouden');
  const afgehandeld = db.facturen.filter((f) => f.status === 'vrijgegeven' || f.status === 'betaald');
  const nieuw = db.studies.filter((x) => x.status === 'aangevraagd');
  const lopend = db.studies.filter((x) => x.status === 'actief');
  const nietActueel = lopend.filter((x) => !studieActueel(db, x));
  const importDoc = db.studiedocumenten.find((x) => x.id === pdfImport.documentId);
  const importOpen = !!importDoc && !importDoc.gevalideerdDoor;
  const overrides = db.auditlog.filter((a) => a.entiteit === 'Factuur');

  const geefVrij = (f: Factuur) => {
    if (!studieActueel(db, studieVan(f.studieId))) {
      setOverride(f);
      return;
    }
    muteer((d) => {
      geefFactuurVrij(d, f.id, ik.id, null);
    });
    meld('De factuur is vrijgegeven voor betaling.');
  };

  const bevestigOverride = () => {
    if (!override) return;
    const factuurId = override.id;
    muteer((d) => {
      geefFactuurVrij(d, factuurId, ik.id, reden);
    });
    meld('De factuur is vrijgegeven met override. De reden is vastgelegd in de audit trail.');
    setOverride(null);
    setReden('');
  };

  return (
    <Pagina
      id="B07"
      titel="Welke studies vragen je aandacht?"
      intro="Je werkvoorraad: nieuwe studies, studies zonder actuele voortgang, facturen en ingelezen voortgangsrapportages. Een factuur geef je alleen vrij bij actuele voortgang, of gemotiveerd met een override."
      eisen="SM-07, SM-11, SM-12, SM-13, SM-14"
    >
      <div className="raster raster--4">
        <Kpi waarde={aangehouden.length} label="Aangehouden facturen" toon={aangehouden.length ? 'te-laat' : 'goed'} />
        <Kpi waarde={nietActueel.length} label="Studies niet actueel" toon={nietActueel.length ? 'let-op' : 'goed'} />
        <Kpi waarde={nieuw.length} label="Nieuwe aanvragen" toon={nieuw.length ? 'info' : 'goed'} />
        <Kpi waarde={importOpen ? 1 : 0} label="Pdf-import ter controle" toon={importOpen ? 'info' : 'goed'} />
      </div>

      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as Tabblad)}>
        <Tab value="facturen">Facturen ({openFacturen.length})</Tab>
        <Tab value="nieuw">Nieuwe studies ({nieuw.length})</Tab>
        <Tab value="actueel">Lopende studies ({lopend.length})</Tab>
        <Tab value="import">Pdf-import ({importOpen ? 1 : 0})</Tab>
        <Tab value="budget">Budget</Tab>
      </TabList>

      {tab === 'facturen' && (
        <>
          <Kaart titel="Te beoordelen">
            {openFacturen.length === 0 && <Leeg>Er staan geen facturen open.</Leeg>}
            <ul className="regels">
              {openFacturen.map((f) => {
                const studie = studieVan(f.studieId);
                const actueel = studieActueel(db, studie);
                return (
                  <li key={f.id}>
                    <div className="stapel stapel--krap">
                      <span className="vet">{naamVan(db, studie.persoonId)} · {fmtEuro(f.bedrag)}</span>
                      <span className="klein gedempt">{studie.opleiding}, {studie.instelling} · {f.periode}</span>
                      <div className="rij klein">
                        <Status toon={factuurToon(f.status)}>{f.status}</Status>
                        <Status toon={actueel ? 'goed' : 'te-laat'}>{actueel ? 'Voortgang actueel' : 'Voortgang niet actueel'}</Status>
                        <span className="gedempt">Laatste update {fmtDatum(studie.laatsteUpdate)}</span>
                      </div>
                    </div>
                    <div className="rij">
                      {!actueel && (
                        <Button size="small" appearance="subtle" onClick={() => meld(`Herinnering verstuurd naar ${naamVan(db, studie.persoonId)}: upload je voortgang (simulatie).`)}>Stuur herinnering</Button>
                      )}
                      <Button size="small" appearance={actueel ? 'primary' : 'outline'} onClick={() => geefVrij(f)}>
                        {actueel ? 'Geef vrij' : 'Geef vrij met override'}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Kaart>

          <Kaart titel="Registreer een factuur of declaratie" variant="subtiel">
            <div className="rij rij--boven">
              <Field label="Studie">
                <Select value={nieuweFactuur.studieId} onChange={(_, d) => setNieuweFactuur((x) => ({ ...x, studieId: d.value }))}>
                  <option value="">Kies een studie</option>
                  {lopend.map((x) => (
                    <option key={x.id} value={x.id}>{naamVan(db, x.persoonId)}: {x.opleiding}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Soort">
                <Select value={nieuweFactuur.soort} onChange={(_, d) => setNieuweFactuur((x) => ({ ...x, soort: d.value as Factuur['soort'] }))}>
                  <option value="factuur">Factuur van de instelling</option>
                  <option value="declaratie">Declaratie van de medewerker</option>
                </Select>
              </Field>
              <Field label="Periode">
                <Input placeholder="2026-2027 semester 2" value={nieuweFactuur.periode} onChange={(_, d) => setNieuweFactuur((x) => ({ ...x, periode: d.value }))} />
              </Field>
              <Field label="Bedrag in euro">
                <Input type="number" style={{ width: 120 }} value={nieuweFactuur.bedrag} onChange={(_, d) => setNieuweFactuur((x) => ({ ...x, bedrag: d.value }))} />
              </Field>
            </div>
            <div className="rij">
              <Button
                appearance="primary"
                disabled={!nieuweFactuur.studieId || !nieuweFactuur.periode.trim() || !(Number(nieuweFactuur.bedrag) > 0)}
                onClick={() => {
                  const actueel = studieActueel(db, studieVan(nieuweFactuur.studieId));
                  muteer((d) => {
                    registreerFactuur(d, nieuweFactuur.studieId, nieuweFactuur.soort, Number(nieuweFactuur.bedrag), nieuweFactuur.periode.trim(), ik.id);
                  });
                  meld(actueel ? 'Geregistreerd. De factuur staat klaar om te beoordelen.' : 'Geregistreerd en aangehouden: de voortgang van deze studie is niet actueel. De medewerker krijgt een melding.', actueel ? 'success' : 'warning');
                  setNieuweFactuur({ studieId: '', soort: 'factuur', periode: '', bedrag: '' });
                }}
              >
                Registreer
              </Button>
              <span className="klein gedempt">Zonder actuele voortgang wordt de factuur aangehouden<Eis>SM-12</Eis>.</span>
            </div>
          </Kaart>

          <Kaart inklapbaar dicht titel="Afgehandeld">
            <Tabel koppen={['Medewerker', 'Periode', 'Bedrag', 'Status', 'Override']}>
              {afgehandeld.map((f) => (
                <tr key={f.id}>
                  <td className="vet">{naamVan(db, studieVan(f.studieId).persoonId)}</td>
                  <td>{f.periode}</td>
                  <td className="getal">{fmtEuro(f.bedrag)}</td>
                  <td><Status toon={factuurToon(f.status)}>{f.status}</Status></td>
                  <td>{f.override ? `Ja: ${f.overrideReden}` : 'Nee'}</td>
                </tr>
              ))}
            </Tabel>
          </Kaart>

          <Kaart inklapbaar dicht titel="Audit trail facturen" variant="subtiel">
            <ul className="regels">
              {overrides.map((a) => (
                <li key={a.id}>
                  <span><span className="vet">{a.actie}</span> door {naamVan(db, a.actorId)}{a.nieuweWaarde ? ` (${a.nieuweWaarde})` : ''}</span>
                  <span className="klein gedempt">{fmtDatum(a.tijdstip)}</span>
                </li>
              ))}
            </ul>
          </Kaart>
        </>
      )}

      {tab === 'nieuw' && (
        <Kaart titel="Nieuwe studieaanvragen">
          {nieuw.length === 0 && <Leeg>Er zijn geen nieuwe aanvragen.</Leeg>}
          {nieuw.map((studie) => (
            <div className="kaart kaart--subtiel" key={studie.id}>
              <div className="rij rij--tussen">
                <span className="vet">{naamVan(db, studie.persoonId)}: {studie.opleiding}</span>
                <Status toon={studieToon(studie.status)}>{studie.status}</Status>
              </div>
              <dl className="dl">
                <dt>Instelling</dt><dd>{studie.instelling}, {studie.niveau}</dd>
                <dt>Looptijd</dt><dd>{fmtDatum(studie.start)} tot {fmtDatum(studie.verwachtEind)}</dd>
                <dt>Kosten</dt><dd>{fmtEuro(studie.kostenPerJaar)} per jaar</dd>
                <dt>Contractpartij</dt><dd>{studie.contractpartij}</dd>
                <dt>Verplicht voor de functie</dt><dd>{studie.verplichtVoorFunctie ? 'Ja: geen studiekostenbeding toegestaan' : 'Nee: studiekostenbeding van toepassing'}</dd>
                <dt>Overeenkomst</dt><dd>{studie.getekendDoorMedewerker ? `Getekend door de medewerker op ${fmtDatum(studie.getekendDoorMedewerker)}` : 'Nog niet getekend door de medewerker'}</dd>
              </dl>
              <div className="rij">
                <Button appearance="primary" onClick={() => { muteer((d) => keurStudieGoed(d, studie.id, ik.id)); meld('De studie is goedgekeurd en de overeenkomst is namens Visser & Visser getekend. De medewerker krijgt een melding.'); }}>Keur goed en teken</Button>
                <Button appearance="outline" onClick={() => { muteer((d) => zetStudiestatus(d, studie.id, 'gestopt', ik.id)); meld('De aanvraag is afgewezen.', 'info'); }}>Wijs af</Button>
              </div>
            </div>
          ))}
        </Kaart>
      )}

      {tab === 'actueel' && (
        <Kaart titel="Lopende studies">
          <Tabel koppen={['Medewerker', 'Studie', 'Contractpartij', 'Laatste update', 'Signalen', '']}>
            {lopend.map((studie) => {
              const signalen = studieSignalen(db, studie);
              return (
                <tr key={studie.id}>
                  <td className="vet">{naamVan(db, studie.persoonId)}<div className="klein gedempt">{persoonVan(db, studie.persoonId)?.team}</div></td>
                  <td>{studie.opleiding}<div className="klein gedempt">{studie.instelling}</div></td>
                  <td>{studie.contractpartij}</td>
                  <td>{fmtDatum(studie.laatsteUpdate)}</td>
                  <td>
                    {signalen.length === 0 ? <Status toon="goed">Geen</Status> : (
                      <div className="stapel stapel--krap">
                        {signalen.map((s) => (
                          <Status key={s} toon={s.startsWith('Studie niet') || s.startsWith('Herkansing') ? 'te-laat' : 'let-op'}>{s}</Status>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="stapel stapel--krap">
                      {!studieActueel(db, studie) && (
                        <Button size="small" appearance="outline" onClick={() => meld(`Herinnering verstuurd naar ${naamVan(db, studie.persoonId)} (simulatie).`)}>Stuur herinnering</Button>
                      )}
                      <Button size="small" appearance="subtle" onClick={() => setUitdienst({ studie, datum: VANDAAG })}>Bereken terugbetaling</Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </Tabel>
        </Kaart>
      )}

      {tab === 'import' && (
        <Kaart titel="Voortgangsrapportage ter controle" extra={<AiLabel />}>
          {!importOpen ? <Leeg>Er wacht geen import op controle.</Leeg> : (
            <>
              <p>
                {importDoc!.bestand} voor {naamVan(db, studieVan(pdfImport.studieId).persoonId)} ({studieVan(pdfImport.studieId).instelling}). De regels hieronder zijn door AI uit de pdf gelezen.
                Ze gelden pas nadat jij ze hebt gecontroleerd.
              </p>
              <Tabel koppen={['Vak', 'Status', 'Poging', 'Resultaat', 'Zekerheid']}>
                {pdfImport.regels.map((r) => (
                  <tr key={r.vak}>
                    <td className="vet">{r.vak}</td>
                    <td>{r.status}</td>
                    <td>{r.poging}</td>
                    <td>{r.resultaat ?? ''}</td>
                    <td><Status toon={r.zekerheid === 'hoog' ? 'goed' : 'let-op'}>{r.zekerheid === 'hoog' ? 'Hoog' : 'Laag: controleer in de pdf'}</Status></td>
                  </tr>
                ))}
              </Tabel>
              <div className="rij">
                <Button
                  appearance="primary"
                  onClick={() => {
                    const bestaand = pdfImport.regels.filter((r) => db.studievakken.some((v) => v.studieId === pdfImport.studieId && v.naam.toLowerCase() === r.vak.toLowerCase())).length;
                    muteer((d) => {
                      valideerDocument(d, pdfImport.documentId, pdfImport.regels, ik.id);
                    });
                    meld(`De voortgang is overgenomen in het curriculum: ${bestaand} ${bestaand === 1 ? 'vak' : 'vakken'} bijgewerkt, ${pdfImport.regels.length - bestaand} toegevoegd. De medewerker krijgt een melding.`);
                  }}
                >
                  Valideer en neem over
                </Button>
                <Button appearance="outline" onClick={() => meld('In het platform opent hier de pdf naast de uitgelezen regels.', 'info')}>Bekijk de pdf</Button>
              </div>
            </>
          )}
        </Kaart>
      )}

      {tab === 'budget' && (
        <>
          <Kaart titel={`Studiebudget ${jaar} per discipline`}>
            <p className="gedempt">Wat er dit jaar is vrijgegeven of betaald, tegenover het jaarbudget. Bij een overschrijding krijgen de verantwoordelijke manager en HR een melding<Eis>SM-14</Eis>. De bedragen zijn een voorstel.</p>
            <Tabel koppen={['Discipline', 'Jaarbudget', 'Besteed', 'Resteert', 'Status']}>
              {budgetPerDiscipline(db, jaar).map((b) => (
                <tr key={b.naam}>
                  <td className="vet">{b.naam}</td>
                  <td>
                    <Input
                      size="small"
                      type="number"
                      style={{ width: 120 }}
                      aria-label={`Jaarbudget ${b.naam}`}
                      value={String(b.budget)}
                      onChange={(_, d) => Number(d.value) >= 0 && d.value !== '' && muteer((x) => bewaarInstellingen(x, { studie: { ...x.instellingen.studie, budgetPerDiscipline: { ...x.instellingen.studie.budgetPerDiscipline, [b.naam]: Number(d.value) } } }, ik.id))}
                    />
                  </td>
                  <td className="getal">{fmtEuro(b.besteed)}</td>
                  <td className="getal">{fmtEuro(b.budget - b.besteed)}</td>
                  <td><Status toon={b.over ? 'te-laat' : b.besteed > b.budget * 0.8 ? 'let-op' : 'goed'}>{b.over ? 'Overschreden' : b.besteed > b.budget * 0.8 ? 'Bijna op' : 'Binnen budget'}</Status></td>
                </tr>
              ))}
            </Tabel>
          </Kaart>
          <Kaart titel={`Per medewerker in ${jaar}`}>
            <Tabel koppen={['Medewerker', 'Studie', 'Afgesproken per jaar', 'Besteed', 'Status']}>
              {budgetPerStudie(db, jaar).map((b) => (
                <tr key={b.studie.id}>
                  <td className="vet">{b.persoon?.naam}<div className="klein gedempt">{b.persoon?.discipline}</div></td>
                  <td>{b.naam}</td>
                  <td className="getal">{fmtEuro(b.budget)}</td>
                  <td className="getal">{fmtEuro(b.besteed)}</td>
                  <td><Status toon={b.over ? 'te-laat' : 'goed'}>{b.over ? `${fmtEuro(b.besteed - b.budget)} boven afspraak` : 'Binnen afspraak'}</Status></td>
                </tr>
              ))}
            </Tabel>
          </Kaart>
        </>
      )}

      <Dialog open={!!uitdienst} onOpenChange={(_, d) => !d.open && setUitdienst(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Terugbetaling bij uitdienst: {uitdienst ? naamVan(db, uitdienst.studie.persoonId) : ''}</DialogTitle>
            <DialogContent>
              {uitdienst && (() => {
                const uitkomst = terugbetaling(db, uitdienst.studie, uitdienst.datum);
                return (
                  <div className="stapel">
                    <Field label="Datum uit dienst">
                      <Input type="date" value={uitdienst.datum} onChange={(_, d) => d.value && setUitdienst({ ...uitdienst, datum: d.value })} />
                    </Field>
                    {uitkomst.vrijgesteld ? (
                      <Melding toon="info">{uitkomst.vrijgesteld}</Melding>
                    ) : (
                      <>
                        {uitkomst.regels.length === 0 && <Leeg>Er zijn nog geen betaalde of vrijgegeven facturen.</Leeg>}
                        {uitkomst.regels.length > 0 && (
                          <Tabel koppen={['Factuur', 'Bedrag', 'Maanden geleden', 'Terug te betalen']}>
                            {uitkomst.regels.map((r) => (
                              <tr key={r.factuur.id}>
                                <td>{r.factuur.periode}<div className="klein gedempt">{fmtDatum(r.factuur.datum)}</div></td>
                                <td className="getal">{fmtEuro(r.factuur.bedrag)}</td>
                                <td className="getal">{r.maanden}</td>
                                <td className="getal">{fmtEuro(r.terug)}</td>
                              </tr>
                            ))}
                          </Tabel>
                        )}
                        <p className="vet">Totaal terug te betalen: {fmtEuro(uitkomst.totaal)}</p>
                      </>
                    )}
                    <p className="klein gedempt">
                      Glijdende schaal: per factuur vervalt elke maand een gelijk deel; na {db.instellingen.studie.terugbetaalMaanden} maanden staat er niets meer open.
                      Dit is een voorstel voor de regeling; de overeenkomst en een juridische toets zijn leidend.
                    </p>
                  </div>
                );
              })()}
            </DialogContent>
            <DialogActions>
              <Button appearance="primary" onClick={() => setUitdienst(null)}>Sluit</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>

      <Dialog open={!!override} onOpenChange={(_, d) => !d.open && setOverride(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Geef de factuur vrij met override</DialogTitle>
            <DialogContent>
              {override && (
                <div className="stapel">
                  <Melding toon="let-op">De studie van {naamVan(db, studieVan(override.studieId).persoonId)} is niet actueel (laatste update {fmtDatum(studieVan(override.studieId).laatsteUpdate)}). Vrijgave kan alleen met een reden; die wordt gelogd.</Melding>
                  <dl className="dl">
                    <dt>Factuur</dt><dd>{override.periode}, {fmtEuro(override.bedrag)}</dd>
                  </dl>
                  <Field label="Reden voor de override" required hint="Minimaal tien tekens.">
                    <Textarea rows={3} value={reden} onChange={(_, d) => setReden(d.value)} />
                  </Field>
                </div>
              )}
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setOverride(null)}>Annuleer</Button>
              <Button appearance="primary" disabled={reden.trim().length < 10} onClick={bevestigOverride}>Geef vrij met override</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
