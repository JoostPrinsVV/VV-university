import { useState } from 'react';
import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Tab, TabList, Textarea,
} from '@fluentui/react-components';
import { AiLabel, Kaart, Kpi, Leeg, Melding, Pagina, Staaf, Status, Tabel } from '../../components/ui';
import type { Factuur } from '../../data';
import { studiecijfers } from '../../data/rapportage';
import { pdfImport } from '../../data/studies';
import { fmtDatum, fmtEuro } from '../../lib/datum';
import { geefFactuurVrij, valideerDocument, zetStudiestatus } from '../../state/acties';
import { naamVan, persoonVan, studieActueel, studieSignalen } from '../../state/selectors';
import { useApp } from '../../state/store';
import { factuurToon, studieToon } from '../mijn-university/S12Studies';

type Tabblad = 'facturen' | 'nieuw' | 'actueel' | 'import' | 'budget';

export function B07StudiesFacturen() {
  const { db, ik, muteer, meld } = useApp();
  const [tab, setTab] = useState<Tabblad>('facturen');
  const [override, setOverride] = useState<Factuur | null>(null);
  const [reden, setReden] = useState('');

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
              </dl>
              <div className="rij">
                <Button appearance="primary" onClick={() => { muteer((d) => zetStudiestatus(d, studie.id, 'goedgekeurd', ik.id)); meld('De studie is goedgekeurd. De overeenkomst staat klaar ter ondertekening.'); }}>Keur goed</Button>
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
                    {!studieActueel(db, studie) && (
                      <Button size="small" appearance="outline" onClick={() => meld(`Herinnering verstuurd naar ${naamVan(db, studie.persoonId)} (simulatie).`)}>Stuur herinnering</Button>
                    )}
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
        <Kaart titel="Opleidingsbudget 2026">
          <Melding toon="info">Geaggregeerde dummycijfers. Bij overschrijding krijgt de verantwoordelijke manager automatisch een melding (SM-14).</Melding>
          <Staaf label="Besteed van het jaarbudget" waarde={studiecijfers.besteed} max={studiecijfers.budget} tekst={`${fmtEuro(studiecijfers.besteed)} van ${fmtEuro(studiecijfers.budget)}`} />
          <Tabel koppen={['Medewerker', 'Studie', 'Kosten per jaar', 'Gefactureerd dit studiejaar']}>
            {db.studies.filter((x) => x.status === 'actief').map((studie) => (
              <tr key={studie.id}>
                <td className="vet">{naamVan(db, studie.persoonId)}</td>
                <td>{studie.opleiding}</td>
                <td className="getal">{fmtEuro(studie.kostenPerJaar)}</td>
                <td className="getal">{fmtEuro(db.facturen.filter((f) => f.studieId === studie.id && f.periode.startsWith('2026-2027')).reduce((som, f) => som + f.bedrag, 0))}</td>
              </tr>
            ))}
          </Tabel>
        </Kaart>
      )}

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
