import { useState } from 'react';
import { Button, Checkbox, Field, Input, Radio, RadioGroup, Select, Switch } from '@fluentui/react-components';
import { Kaart, Label, Leeg, Pagina, Status, Tabel, Vinkgroep, Zweefbalk } from '../../components/ui';
import type { Criterium, CriteriumVeld, Db, Regeltrigger, Toewijzingsregel } from '../../data';
import { NU } from '../../lib/datum';
import { bewaarRegel, nieuwId, zetRegelActief } from '../../state/acties';
import { huidigeDoelgroep, wijsRegelToe } from '../../state/automatisering';
import { doelgroep, itemVan } from '../../state/selectors';
import { useApp } from '../../state/store';

const TRIGGERS: Regeltrigger[] = ['contract getekend', 'indiensttreding', 'item afgerond', 'jaarlijks op 1 januari', 'functiewijziging', 'geldigheid verlopen', 'uitdienst'];

const VELDEN: { id: CriteriumVeld; label: string }[] = [
  { id: 'discipline', label: 'Discipline' },
  { id: 'functie', label: 'Functie' },
  { id: 'loopbaanniveau', label: 'Loopbaanniveau' },
  { id: 'team', label: 'Team' },
  { id: 'vestiging', label: 'Vestiging' },
  { id: 'werkgever', label: 'Werkgever' },
  { id: 'rol', label: 'Rol' },
  { id: 'pePlichtig', label: 'PE-plichtig' },
  { id: 'groep', label: 'Eigen groep' },
  { id: 'nieuw', label: 'Nieuwe medewerker' },
  { id: 'eMaildomein', label: 'E-maildomein' },
];

const uniek = (waarden: string[]) => [...new Set(waarden)].sort();

/** Keuzes per criteriumveld; null betekent vrije invoer. */
function waardenVoor(db: Db, veld: CriteriumVeld): { waarde: string; label: string }[] | null {
  const medewerkers = db.personen.filter((p) => p.personeelsnummer);
  const plat = (w: string[]) => uniek(w).map((x) => ({ waarde: x, label: x }));
  switch (veld) {
    case 'discipline': return plat(medewerkers.map((p) => p.discipline));
    case 'team': return plat(medewerkers.map((p) => p.team));
    case 'vestiging': return plat(medewerkers.map((p) => p.vestiging));
    case 'werkgever': return plat(medewerkers.map((p) => p.werkgever));
    case 'functie': return db.functies.map((f) => ({ waarde: f.id, label: f.naam }));
    case 'loopbaanniveau': return plat(db.functies.map((f) => f.loopbaanniveau));
    case 'rol': return plat(db.rolbezettingen.map((r) => r.rol));
    case 'groep': return db.groepen.map((g) => ({ waarde: g.id, label: g.naam }));
    case 'pePlichtig': return [{ waarde: 'ja', label: 'Ja' }, { waarde: 'nee', label: 'Nee' }];
    case 'nieuw': return [{ waarde: 'ja', label: 'In dienst sinds minder dan 90 dagen, of nog niet gestart' }];
    case 'eMaildomein': return null;
  }
}

export function criteriumTekst(db: Db, c: Criterium): string {
  const veld = VELDEN.find((v) => v.id === c.veld)?.label ?? c.veld;
  const waarde = waardenVoor(db, c.veld)?.find((w) => w.waarde === c.waarde)?.label ?? c.waarde;
  return c.veld === 'nieuw' ? 'Nieuwe medewerker' : `${veld}: ${waarde}`;
}

export function B04Toewijzingsregels() {
  const { db, ik, muteer, meld } = useApp();
  const [regel, setRegel] = useState<Toewijzingsregel | null>(null);
  // Bij activeren ook direct toewijzen aan wie nu al onder de regel valt.
  const [direct, setDirect] = useState(true);

  const leeg = (): Toewijzingsregel => ({
    id: nieuwId('tr'), aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: ik.id, naam: '', trigger: 'indiensttreding',
    doelgroepcriteria: { combinatie: 'en', criteria: [{ veld: 'discipline', waarde: 'Audit' }] }, uitsluitingen: [],
    itemId: db.catalogus.some((c) => c.id === 'c-dataviz') ? 'c-dataviz' : db.catalogus[0]?.id ?? '', verplicht: true, termijnDagen: 30, herhalingMaanden: null, naItemId: null, actief: false,
  });

  const zet = (velden: Partial<Toewijzingsregel>) => setRegel((r) => (r ? { ...r, ...velden } : r));
  const zetCriterium = (index: number, c: Criterium) =>
    setRegel((r) => (r ? { ...r, doelgroepcriteria: { ...r.doelgroepcriteria, criteria: r.doelgroepcriteria.criteria.map((x, i) => (i === index ? c : x)) } } : r));

  const voorbeeld = regel ? doelgroep(db, regel.doelgroepcriteria, regel.uitsluitingen) : [];
  const bestaat = regel ? db.toewijzingsregels.some((r) => r.id === regel.id) : false;

  const nuInDienst = regel ? huidigeDoelgroep(db, regel) : [];

  const bewaar = (actief: boolean) => {
    if (!regel) return;
    const nieuw = { ...regel, actief };
    // Eerst op een kopie tellen hoeveel toewijzingen erbij komen, dan echt uitvoeren.
    const aantal = actief && direct ? wijsRegelToe(structuredClone(db), nieuw, nuInDienst) : 0;
    muteer((d) => {
      bewaarRegel(d, nieuw, ik.id);
      if (actief && direct) wijsRegelToe(d, nieuw, huidigeDoelgroep(d, nieuw));
    });
    meld(
      !actief ? 'De regel is opgeslagen als concept.'
      : direct ? `De regel is actief. ${aantal} ${aantal === 1 ? 'persoon heeft' : 'personen hebben'} het item nu in de takenlijst.`
      : `De regel is actief. ${voorbeeld.length} personen vallen eronder; toewijzen gebeurt bij de trigger.`,
    );
    setRegel(null);
  };

  const voerUit = (r: Toewijzingsregel) => {
    const aantal = wijsRegelToe(structuredClone(db), r, huidigeDoelgroep(db, r));
    muteer((d) => {
      wijsRegelToe(d, r, huidigeDoelgroep(d, r));
    });
    meld(aantal ? `${aantal} nieuwe ${aantal === 1 ? 'toewijzing' : 'toewijzingen'} aangemaakt.` : 'Iedereen in de doelgroep heeft dit item al, of heeft het nog geldig afgerond.', aantal ? 'success' : 'info');
  };

  return (
    <Pagina
      id="B04"
      titel="Wie krijgt wat, en wanneer?"
      intro="Regels wijzen automatisch toe op basis van functie, discipline, team, vestiging, groep of indiensttreding. Bekijk vóór activatie wie er onder een regel valt."
      eisen="TW-01, TW-02, TW-03, TW-04, TW-07, TW-08"
      acties={<Button appearance="primary" onClick={() => setRegel(leeg())}>Maak een regel</Button>}
    >
      {regel && (
        <div className="raster raster--zij">
          <Kaart titel={bestaat ? 'Bewerk de regel' : 'Nieuwe regel'}>
            <Field label="Naam van de regel" required>
              <Input value={regel.naam} placeholder="Bijvoorbeeld Data-analyse voor assistenten Audit" onChange={(_, d) => zet({ naam: d.value })} />
            </Field>
            <Field label="Wanneer (trigger)">
              <Select value={regel.trigger} onChange={(_, d) => zet({ trigger: d.value as Regeltrigger })}>
                {TRIGGERS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </Field>
            {regel.trigger === 'item afgerond' && (
              <Field label="Na afronding van" hint="Triggerketen: de afronding van dit item start de regel.">
                <Select value={regel.naItemId ?? ''} onChange={(_, d) => zet({ naItemId: d.value || null })}>
                  <option value="">Kies een item</option>
                  {db.catalogus.filter((c) => c.status === 'gepubliceerd').map((c) => (
                    <option key={c.id} value={c.id}>{c.titel} ({c.type})</option>
                  ))}
                </Select>
              </Field>
            )}

            <div className="kaart kaart--subtiel">
              <span className="vet">Als: doelgroep</span>
              {regel.doelgroepcriteria.criteria.length === 0 && <span className="klein gedempt">Geen criteria: de regel geldt voor alle medewerkers.</span>}
              {regel.doelgroepcriteria.criteria.map((c, i) => {
                const keuzes = waardenVoor(db, c.veld);
                return (
                  <div className="rij rij--boven" key={i}>
                    <Field label="Kenmerk">
                      <Select value={c.veld} onChange={(_, d) => { const veld = d.value as CriteriumVeld; zetCriterium(i, { veld, waarde: waardenVoor(db, veld)?.[0]?.waarde ?? '' }); }}>
                        {VELDEN.map((v) => (
                          <option key={v.id} value={v.id}>{v.label}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Is">
                      {keuzes ? (
                        <Select value={c.waarde} onChange={(_, d) => zetCriterium(i, { ...c, waarde: d.value })}>
                          {keuzes.map((k) => (
                            <option key={k.waarde} value={k.waarde}>{k.label}</option>
                          ))}
                        </Select>
                      ) : (
                        <Input value={c.waarde} placeholder="@voorbeeld.nl" onChange={(_, d) => zetCriterium(i, { ...c, waarde: d.value })} />
                      )}
                    </Field>
                    <Button
                      appearance="subtle"
                      style={{ alignSelf: 'end' }}
                      onClick={() => zet({ doelgroepcriteria: { ...regel.doelgroepcriteria, criteria: regel.doelgroepcriteria.criteria.filter((_x, j) => j !== i) } })}
                    >
                      Verwijder
                    </Button>
                  </div>
                );
              })}
              <div className="rij">
                <Button
                  size="small"
                  appearance="outline"
                  onClick={() => zet({ doelgroepcriteria: { ...regel.doelgroepcriteria, criteria: [...regel.doelgroepcriteria.criteria, { veld: 'functie', waarde: db.functies[0].id }] } })}
                >
                  Voeg een kenmerk toe
                </Button>
                {regel.doelgroepcriteria.criteria.length > 1 && (
                  <RadioGroup layout="horizontal" value={regel.doelgroepcriteria.combinatie} onChange={(_, d) => zet({ doelgroepcriteria: { ...regel.doelgroepcriteria, combinatie: d.value as 'en' | 'of' } })}>
                    <Radio value="en" label="Alle kenmerken (en)" />
                    <Radio value="of" label="Een van de kenmerken (of)" />
                  </RadioGroup>
                )}
              </div>
              <Vinkgroep label="Behalve deze groepen">
                <div className="rij">
                  {db.groepen.map((g) => (
                    <Checkbox
                      key={g.id}
                      label={g.naam}
                      checked={regel.uitsluitingen.includes(g.id)}
                      onChange={(_, d) => zet({ uitsluitingen: d.checked ? [...regel.uitsluitingen, g.id] : regel.uitsluitingen.filter((x) => x !== g.id) })}
                    />
                  ))}
                </div>
              </Vinkgroep>
            </div>

            <div className="kaart kaart--subtiel">
              <span className="vet">Dan: toewijzen</span>
              <Field label="Item">
                <Select value={regel.itemId} onChange={(_, d) => zet({ itemId: d.value })}>
                  {db.catalogus.filter((c) => c.status === 'gepubliceerd').map((c) => (
                    <option key={c.id} value={c.id}>{c.titel} ({c.type})</option>
                  ))}
                </Select>
              </Field>
              <div className="rij rij--boven">
                <Field label="Soort">
                  <RadioGroup layout="horizontal" value={regel.verplicht ? 'verplicht' : 'aanbevolen'} onChange={(_, d) => zet({ verplicht: d.value === 'verplicht' })}>
                    <Radio value="verplicht" label="Verplicht" />
                    <Radio value="aanbevolen" label="Aanbevolen" />
                  </RadioGroup>
                </Field>
                <Field label="Termijn in dagen">
                  <Input type="number" style={{ width: 96 }} value={regel.termijnDagen ? String(regel.termijnDagen) : ''} onChange={(_, d) => zet({ termijnDagen: Number(d.value) || null })} />
                </Field>
                <Field label="Herhaal na (maanden)" hint="Leeg = eenmalig">
                  <Input type="number" style={{ width: 96 }} value={regel.herhalingMaanden ? String(regel.herhalingMaanden) : ''} onChange={(_, d) => zet({ herhalingMaanden: Number(d.value) || null })} />
                </Field>
              </div>
            </div>

            <Checkbox
              label={`Wijs bij activeren ook direct toe aan wie nu onder de regel valt (${nuInDienst.length} in dienst)`}
              checked={direct}
              onChange={(_, d) => setDirect(d.checked === true)}
            />
          </Kaart>

          <Kaart titel="Voorbeeld: wie valt onder deze regel?" variant="inverse">
            <div className="kpi">{voorbeeld.length} {voorbeeld.length === 1 ? 'persoon' : 'personen'}</div>
            <span className="klein">
              Waarvan {nuInDienst.length} nu in dienst. Berekend op de huidige gegevens uit AFAS. In het platform wordt de regel opnieuw toegepast bij een functie-, team- of vestigingswijziging; in de mock-up gebeurt dat alleen bij activeren en met "Voer nu uit".
            </span>
            {voorbeeld.length === 0 && <span>Niemand voldoet aan deze kenmerken.</span>}
            <ul className="lijst klein">
              {voorbeeld.slice(0, 14).map((p) => (
                <li key={p.id}>{p.naam}, {p.team}</li>
              ))}
            </ul>
            {voorbeeld.length > 14 && <span className="klein">en {voorbeeld.length - 14} anderen</span>}
          </Kaart>
        </div>
      )}

      <Kaart inklapbaar titel="Regels">
        {db.toewijzingsregels.length === 0 && <Leeg>Er zijn nog geen regels.</Leeg>}
        <Tabel koppen={['Regel', 'Trigger', 'Doelgroep', 'Item', 'Termijn', 'Bereik', 'Actief', '']}>
          {db.toewijzingsregels.map((r) => (
            <tr key={r.id}>
              <td>
                <span className="vet">{r.naam}</span>
                <div><Label verplicht={r.verplicht}>{r.verplicht ? 'Verplicht' : 'Aanbevolen'}</Label></div>
              </td>
              <td>{r.trigger}{r.naItemId ? `: ${itemVan(db, r.naItemId)?.titel}` : ''}</td>
              <td>
                {r.doelgroepcriteria.criteria.length === 0 ? 'Alle medewerkers' : r.doelgroepcriteria.criteria.map((c) => criteriumTekst(db, c)).join(r.doelgroepcriteria.combinatie === 'en' ? ' en ' : ' of ')}
                {r.uitsluitingen.length > 0 && <div className="klein gedempt">Behalve: {r.uitsluitingen.map((g) => db.groepen.find((x) => x.id === g)?.naam).join(', ')}</div>}
              </td>
              <td>{itemVan(db, r.itemId)?.titel}</td>
              <td>{r.termijnDagen ? `${r.termijnDagen} dagen` : 'Geen'}{r.herhalingMaanden ? `, elke ${r.herhalingMaanden} maanden` : ''}</td>
              <td>{doelgroep(db, r.doelgroepcriteria, r.uitsluitingen).length} personen</td>
              <td>
                <Switch
                  checked={r.actief}
                  aria-label={`${r.naam} actief`}
                  onChange={(_, d) => { muteer((x) => zetRegelActief(x, r.id, d.checked, ik.id)); meld(d.checked ? 'De regel is geactiveerd.' : 'De regel is gedeactiveerd.', 'info'); }}
                />
                <Status toon={r.actief ? 'goed' : 'neutraal'}>{r.actief ? 'Actief' : 'Concept'}</Status>
              </td>
              <td>
                <div className="stapel stapel--krap">
                  <Button size="small" appearance="outline" onClick={() => { setRegel(r); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Bewerk</Button>
                  {r.actief && <Button size="small" appearance="subtle" onClick={() => voerUit(r)}>Voer nu uit</Button>}
                </div>
              </td>
            </tr>
          ))}
        </Tabel>
      </Kaart>

      {regel && (
        <Zweefbalk tekst={voorbeeld.length + (voorbeeld.length === 1 ? ' persoon valt' : ' personen vallen') + ' onder de regel'}>
          <Button onClick={() => setRegel(null)}>Annuleer</Button>
          <Button disabled={!regel.naam.trim() || !regel.itemId} onClick={() => bewaar(false)}>Sla op als concept</Button>
          <Button className="primair" disabled={!regel.naam.trim() || !regel.itemId} onClick={() => bewaar(true)}>Activeer de regel</Button>
        </Zweefbalk>
      )}
    </Pagina>
  );
}
