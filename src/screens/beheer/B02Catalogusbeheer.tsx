import { useState } from 'react';
import {
  Button, Checkbox, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Select, Textarea,
} from '@fluentui/react-components';
import { Kaart, Label, Leeg, Pagina, Status, Tabel, Vinkgroep } from '../../components/ui';
import type { Catalogusitem, Itemtype } from '../../data';
import { fmtDatum, NU, VANDAAG } from '../../lib/datum';
import { bewaarItem, nieuwId } from '../../state/acties';
import { competentieNaam, itemVan, naamVan, type Toon, inDienst } from '../../state/selectors';
import { beheerScope, bewerkbaarInScope, zichtbaarInScope } from '../../state/scope';
import { useApp } from '../../state/store';

const TYPES: Itemtype[] = ['training', 'event', 'e-learning', 'video', 'document', 'kennisbank', 'bundel', 'leerlijn'];
const statusToon = (s: Catalogusitem['status']): Toon => (s === 'gepubliceerd' ? 'goed' : s === 'concept' ? 'neutraal' : 'info');

export function B02Catalogusbeheer() {
  const { db, ik, rol, muteer, meld } = useApp();
  const scope = beheerScope(rol, ik);
  const hr = scope.alles;
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [bewerk, setBewerk] = useState<Catalogusitem | null>(null);
  const [leerlijnId, setLeerlijnId] = useState<string | null>(null);
  const [nieuweStap, setNieuweStap] = useState('');

  // Disciplineverantwoordelijken en vestigingsleiders beheren hun eigen aanbod.
  const magBewerken = (c: Catalogusitem) => bewerkbaarInScope(scope, c.discipline);
  const items = db.catalogus.filter((c) => (!type || c.type === type) && (!status || c.status === status) && zichtbaarInScope(scope, c.discipline));

  const nieuw = (): Catalogusitem => ({
    id: nieuwId('c'), aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: ik.id, type: 'training', titel: '',
    metadata: { doel: '', doelgroep: 'Alle medewerkers', omschrijving: '', duurUren: 2, taal: 'nl', locatie: 'Dordrecht', docent: '', prijs: 0, kostenplaats: hr ? 'L&O centraal' : `L&O ${scope.aanbod}`, minDeelnemers: 6, maxDeelnemers: 12 },
    discipline: hr ? 'Organisatie' : scope.aanbod, competentieIds: [], peRelevant: false, verplicht: false, geldigheidMaanden: null, bron: 'Intern', bronUrl: '',
    eigenaarId: ik.id, reviewdatum: '2027-12-01', status: 'concept', alleenGroepId: null, evaluatieVerplicht: true, goedkeuringNodig: false, afrondingAantal: null, toets: null,
  });

  const zet = (velden: Partial<Catalogusitem>) => setBewerk((b) => (b ? { ...b, ...velden } : b));
  const zetMeta = (velden: Partial<Catalogusitem['metadata']>) => setBewerk((b) => (b ? { ...b, metadata: { ...b.metadata, ...velden } } : b));

  const bewaar = (nieuweStatus?: Catalogusitem['status']) => {
    if (!bewerk) return;
    const item = { ...bewerk, status: nieuweStatus ?? bewerk.status, metadata: { ...bewerk.metadata, doel: bewerk.metadata.doel || bewerk.metadata.omschrijving } };
    muteer((d) => bewaarItem(d, item, ik.id));
    meld(nieuweStatus === 'gepubliceerd' ? 'Het item is gepubliceerd en staat in de catalogus.' : 'Het item is opgeslagen.');
    setBewerk(null);
  };

  const zetStatus = (c: Catalogusitem, nieuweStatus: Catalogusitem['status']) => {
    muteer((d) => bewaarItem(d, { ...c, status: nieuweStatus }, ik.id));
    meld(nieuweStatus === 'gearchiveerd' ? 'Het item is gearchiveerd.' : 'Het item is gepubliceerd.');
  };

  const leerlijn = itemVan(db, leerlijnId);
  const stappen = db.leerlijnstappen.filter((x) => x.leerlijnId === leerlijnId).sort((a, b) => a.volgorde - b.volgorde);

  const verplaats = (stapId: string, richting: -1 | 1) =>
    muteer((d) => {
      const rij = d.leerlijnstappen.filter((x) => x.leerlijnId === leerlijnId).sort((a, b) => a.volgorde - b.volgorde);
      const i = rij.findIndex((x) => x.id === stapId);
      const j = i + richting;
      if (j < 0 || j >= rij.length) return;
      [rij[i].volgorde, rij[j].volgorde] = [rij[j].volgorde, rij[i].volgorde];
    });

  return (
    <Pagina
      id="B02"
      titel="Welk aanbod zet je klaar?"
      intro="Beheer items, metadata en leerlijnen zonder ontwikkelaar. Ieder item heeft een eigenaar en een reviewdatum; verlopen content krijgt een signaal."
      eisen="LO-01, LO-02, LO-03, LO-04, LO-05, LO-06, LO-07"
      acties={<Button appearance="primary" onClick={() => setBewerk(nieuw())}>Maak een item</Button>}
    >
      <div className="rij rij--boven">
        <Field label="Type">
          <Select value={type} onChange={(_, d) => setType(d.value)}>
            <option value="">Alle types</option>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={status} onChange={(_, d) => setStatus(d.value)}>
            <option value="">Alle statussen</option>
            <option>concept</option>
            <option>gepubliceerd</option>
            <option>gearchiveerd</option>
          </Select>
        </Field>
      </div>

      <Kaart titel={`${items.length} items`}>
        <Tabel koppen={['Titel', 'Type', 'Discipline', 'Competenties', 'Eigenaar', 'Review', 'Status', 'Acties']}>
          {items.map((c) => {
            const verlopen = c.reviewdatum < VANDAAG && c.status === 'gepubliceerd';
            return (
              <tr key={c.id}>
                <td>
                  <span className="vet">{c.titel}</span>
                  <div className="rij klein">
                    {c.verplicht && <Label verplicht>Verplicht</Label>}
                    {c.peRelevant && <Label>PE</Label>}
                    {c.alleenGroepId && <Label>Alleen {db.groepen.find((g) => g.id === c.alleenGroepId)?.naam}</Label>}
                  </div>
                </td>
                <td>{c.type}</td>
                <td>{c.discipline}</td>
                <td>{c.competentieIds.map((k) => competentieNaam(db, k)).join(', ')}</td>
                <td>{naamVan(db, c.eigenaarId)}</td>
                <td>{verlopen ? <Status toon="let-op">Verlopen op {fmtDatum(c.reviewdatum)}</Status> : fmtDatum(c.reviewdatum)}</td>
                <td><Status toon={statusToon(c.status)}>{c.status}</Status></td>
                <td>
                  {magBewerken(c) ? (
                    <div className="rij">
                      <Button size="small" appearance="outline" onClick={() => setBewerk(c)}>Bewerk</Button>
                      {c.type === 'leerlijn' && <Button size="small" appearance="outline" onClick={() => setLeerlijnId(c.id)}>Stappen</Button>}
                      {c.status !== 'gepubliceerd' && <Button size="small" appearance="subtle" onClick={() => zetStatus(c, 'gepubliceerd')}>Publiceer</Button>}
                      {c.status === 'gepubliceerd' && <Button size="small" appearance="subtle" onClick={() => zetStatus(c, 'gearchiveerd')}>Archiveer</Button>}
                    </div>
                  ) : (
                    <span className="klein gedempt">Beheer door HR / L&amp;O</span>
                  )}
                </td>
              </tr>
            );
          })}
        </Tabel>
      </Kaart>

      <Dialog open={!!bewerk} onOpenChange={(_, d) => !d.open && setBewerk(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>{bewerk && db.catalogus.some((c) => c.id === bewerk.id) ? 'Bewerk het item' : 'Maak een item'}</DialogTitle>
            <DialogContent>
              {bewerk && (
                <div className="stapel">
                  <Field label="Titel" required>
                    <Input value={bewerk.titel} onChange={(_, d) => zet({ titel: d.value })} />
                  </Field>
                  <div className="rij rij--boven">
                    <Field label="Type">
                      <Select value={bewerk.type} onChange={(_, d) => zet({ type: d.value as Itemtype })}>
                        {TYPES.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Bron">
                      <Select value={bewerk.bron} onChange={(_, d) => zet({ bron: d.value as Catalogusitem['bron'] })}>
                        <option>Intern</option>
                        <option>Studytube</option>
                        <option>SharePoint</option>
                      </Select>
                    </Field>
                    <Field label="Duur in uren">
                      <Input type="number" style={{ width: 96 }} value={String(bewerk.metadata.duurUren)} onChange={(_, d) => zetMeta({ duurUren: Number(d.value) })} />
                    </Field>
                  </div>
                  <Field label="Omschrijving">
                    <Textarea rows={3} value={bewerk.metadata.omschrijving} onChange={(_, d) => zetMeta({ omschrijving: d.value })} />
                  </Field>
                  <Field label="Doel" hint="Wat kan iemand na afloop?">
                    <Input value={bewerk.metadata.doel} onChange={(_, d) => zetMeta({ doel: d.value })} />
                  </Field>
                  <Field label="Doelgroep">
                    <Input value={bewerk.metadata.doelgroep} onChange={(_, d) => zetMeta({ doelgroep: d.value })} />
                  </Field>
                  <div className="rij rij--boven">
                    <Field label="Taal">
                      <Select value={bewerk.metadata.taal} onChange={(_, d) => zetMeta({ taal: d.value as 'nl' | 'en' })}>
                        <option value="nl">Nederlands</option>
                        <option value="en">Engels</option>
                      </Select>
                    </Field>
                    <Field label="Locatie" hint="Of: Online">
                      <Input value={bewerk.metadata.locatie} onChange={(_, d) => zetMeta({ locatie: d.value })} />
                    </Field>
                    <Field label="Docent">
                      <Input value={bewerk.metadata.docent} onChange={(_, d) => zetMeta({ docent: d.value })} />
                    </Field>
                  </div>
                  <div className="rij rij--boven">
                    <Field label="Eigenaar" hint="Krijgt het signaal bij een verlopen reviewdatum">
                      <Select value={bewerk.eigenaarId} onChange={(_, d) => zet({ eigenaarId: d.value })}>
                        {inDienst(db).map((p) => (
                          <option key={p.id} value={p.id}>{p.naam}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Kostenplaats">
                      <Input value={bewerk.metadata.kostenplaats} onChange={(_, d) => zetMeta({ kostenplaats: d.value })} />
                    </Field>
                    <Field label="Deelnemers, minimaal">
                      <Input type="number" style={{ width: 96 }} value={String(bewerk.metadata.minDeelnemers)} onChange={(_, d) => zetMeta({ minDeelnemers: Number(d.value) })} />
                    </Field>
                    <Field label="Deelnemers, maximaal">
                      <Input type="number" style={{ width: 96 }} value={String(bewerk.metadata.maxDeelnemers)} onChange={(_, d) => zetMeta({ maxDeelnemers: Number(d.value) })} />
                    </Field>
                  </div>
                  <Vinkgroep label="Competenties" hint="Met deze tags wordt het item voorgesteld bij leerdoelen.">
                    <div className="raster raster--3" style={{ gap: 0 }}>
                      {db.competenties.map((k) => (
                        <Checkbox
                          key={k.id}
                          label={k.naam}
                          checked={bewerk.competentieIds.includes(k.id)}
                          onChange={(_, d) => zet({ competentieIds: d.checked ? [...bewerk.competentieIds, k.id] : bewerk.competentieIds.filter((x) => x !== k.id) })}
                        />
                      ))}
                    </div>
                  </Vinkgroep>
                  <div className="rij">
                    <Checkbox label="PE-relevant" checked={bewerk.peRelevant} onChange={(_, d) => zet({ peRelevant: d.checked === true })} />
                    <Checkbox label="Verplicht" checked={bewerk.verplicht} onChange={(_, d) => zet({ verplicht: d.checked === true })} />
                    <Checkbox label="Evaluatie verplicht" checked={bewerk.evaluatieVerplicht} onChange={(_, d) => zet({ evaluatieVerplicht: d.checked === true })} />
                    <Checkbox label="Akkoord leidinggevende nodig" checked={bewerk.goedkeuringNodig} onChange={(_, d) => zet({ goedkeuringNodig: d.checked === true })} />
                  </div>
                  <div className="rij rij--boven">
                    <Field label="Geldigheid in maanden" hint="Leeg = onbeperkt">
                      <Input type="number" style={{ width: 96 }} value={bewerk.geldigheidMaanden ? String(bewerk.geldigheidMaanden) : ''} onChange={(_, d) => zet({ geldigheidMaanden: Number(d.value) || null })} />
                    </Field>
                    <Field label="Reviewdatum">
                      <Input type="date" value={bewerk.reviewdatum} onChange={(_, d) => zet({ reviewdatum: d.value })} />
                    </Field>
                    <Field label="Prijs in euro">
                      <Input type="number" style={{ width: 96 }} value={String(bewerk.metadata.prijs)} onChange={(_, d) => zetMeta({ prijs: Number(d.value) })} />
                    </Field>
                  </div>
                </div>
              )}
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setBewerk(null)}>Annuleer</Button>
              <Button appearance="outline" disabled={!bewerk?.titel.trim()} onClick={() => bewaar()}>Sla op</Button>
              <Button appearance="primary" disabled={!bewerk?.titel.trim()} onClick={() => bewaar('gepubliceerd')}>Publiceer</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>

      <Dialog open={!!leerlijn} onOpenChange={(_, d) => !d.open && setLeerlijnId(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Leerlijnbouwer: {leerlijn?.titel}</DialogTitle>
            <DialogContent>
              <div className="stapel">
                {stappen.length === 0 && <Leeg>Deze leerlijn heeft nog geen stappen.</Leeg>}
                <ol className="regels">
                  {stappen.map((stap, i) => (
                    <li key={stap.id}>
                      <div className="stapel stapel--krap">
                        <span className="vet">{i + 1}. {itemVan(db, stap.itemId)?.titel}</span>
                        <Checkbox
                          label="Verplichte stap"
                          checked={stap.verplicht}
                          onChange={(_, x) => muteer((d) => { const s = d.leerlijnstappen.find((y) => y.id === stap.id); if (s) s.verplicht = x.checked === true; })}
                        />
                      </div>
                      <div className="rij">
                        <Button size="small" appearance="subtle" disabled={i === 0} onClick={() => verplaats(stap.id, -1)}>Omhoog</Button>
                        <Button size="small" appearance="subtle" disabled={i === stappen.length - 1} onClick={() => verplaats(stap.id, 1)}>Omlaag</Button>
                        <Button size="small" appearance="subtle" onClick={() => muteer((d) => { d.leerlijnstappen = d.leerlijnstappen.filter((y) => y.id !== stap.id); })}>Verwijder</Button>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="rij rij--boven">
                  <Field label="Voeg een stap toe">
                    <Select value={nieuweStap} onChange={(_, d) => setNieuweStap(d.value)}>
                      <option value="">Kies een item</option>
                      {db.catalogus.filter((c) => c.type !== 'leerlijn' && !stappen.some((x) => x.itemId === c.id)).map((c) => (
                        <option key={c.id} value={c.id}>{c.titel}</option>
                      ))}
                    </Select>
                  </Field>
                  <Button
                    appearance="outline"
                    disabled={!nieuweStap}
                    onClick={() => {
                      muteer((d) => {
                        d.leerlijnstappen.push({ id: nieuwId('ls'), aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: ik.id, leerlijnId: leerlijnId!, itemId: nieuweStap, volgorde: stappen.length + 1, verplicht: true });
                      });
                      setNieuweStap('');
                    }}
                  >
                    Voeg toe
                  </Button>
                </div>
                <Field label="Afrondingscriterium: aantal stappen dat nodig is">
                  <Input
                    type="number"
                    style={{ width: 96 }}
                    value={String(leerlijn?.afrondingAantal ?? stappen.length)}
                    onChange={(_, x) => muteer((d) => { const l = d.catalogus.find((c) => c.id === leerlijnId); if (l) l.afrondingAantal = Number(x.value) || null; })}
                  />
                </Field>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="primary" onClick={() => setLeerlijnId(null)}>Klaar</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
