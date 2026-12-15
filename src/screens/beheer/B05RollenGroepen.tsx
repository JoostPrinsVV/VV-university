import { useState } from 'react';
import { Button, Checkbox, Field, Input, Select, Tab, TabList } from '@fluentui/react-components';
import { Kaart, Label, Melding, Pagina, Status, Tabel } from '../../components/ui';
import type { Rol, ScopeType } from '../../data';
import { fmtDatum, VANDAAG } from '../../lib/datum';
import { kenRolToe, maakGroep, trekRolIn, wisselGroepslid } from '../../state/acties';
import { groepsleden, inDienst, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';
import { criteriumTekst } from './B04Toewijzingsregels';

export const ROLNAAM: Record<Rol, string> = {
  medewerker: 'Medewerker',
  nieuweMedewerker: 'Nieuwe medewerker (pre-onboarding)',
  mentor: 'Mentor',
  leidinggevende: 'Leidinggevende',
  vestigingsleider: 'Vestigingsleider',
  disciplineverantwoordelijke: 'Disciplineverantwoordelijke',
  hrLo: 'HR / L&O-beheer',
  secretariaat: 'Secretariaat',
  externeDocent: 'Externe docent',
  externeDeelnemer: 'Externe deelnemer',
  functioneelBeheerder: 'Functioneel beheerder',
  technischBeheerder: 'Technisch beheerder',
  directie: 'Directie',
};

// Rollen die in het platform worden beheerd; leidinggevende relaties komen uit AFAS (RR-03).
const TOEKENBAAR: { rol: Rol; scope: ScopeType }[] = [
  { rol: 'mentor', scope: 'mentees' },
  { rol: 'vestigingsleider', scope: 'vestiging' },
  { rol: 'disciplineverantwoordelijke', scope: 'discipline' },
  { rol: 'hrLo', scope: 'alle' },
  { rol: 'secretariaat', scope: 'vestiging' },
  { rol: 'functioneelBeheerder', scope: 'alle' },
  { rol: 'technischBeheerder', scope: 'alle' },
  { rol: 'directie', scope: 'alle' },
];

export function B05RollenGroepen() {
  const { db, ik, muteer, meld } = useApp();
  const [tab, setTab] = useState<'rollen' | 'groepen'>('rollen');
  const medewerkers = inDienst(db);
  const [persoonId, setPersoonId] = useState(medewerkers[0]?.id ?? '');
  const [rol, setRol] = useState<Rol>('mentor');
  const [scopeId, setScopeId] = useState('');
  const [groepsnaam, setGroepsnaam] = useState('');

  const scope = TOEKENBAAR.find((t) => t.rol === rol)!.scope;
  const scopeOpties = scope === 'vestiging' ? [...new Set(medewerkers.map((p) => p.vestiging))] : scope === 'discipline' ? [...new Set(medewerkers.map((p) => p.discipline))] : [];

  return (
    <Pagina
      id="B05"
      titel="Wie mag wat zien en doen?"
      intro="Rechten volgen uit rollen, niet uit functies. Eén persoon kan meerdere rollen hebben; de rechten worden opgeteld. Eigen groepen gebruik je als doelgroep in toewijzingsregels."
      eisen="RR-03, RR-05, RR-06, TW-04"
    >
      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as 'rollen' | 'groepen')}>
        <Tab value="rollen">Rollen ({db.rolbezettingen.length})</Tab>
        <Tab value="groepen">Groepen ({db.groepen.length})</Tab>
      </TabList>

      {tab === 'rollen' && (
        <>
          <Melding toon="info">Leidinggevende relaties komen uit AFAS en zijn hier alleen-lezen. Mentoren, vestigingsleiders en disciplineverantwoordelijken beheer je in het platform. Alle wijzigingen worden gelogd.</Melding>

          <Kaart titel="Ken een rol toe" variant="subtiel">
            <div className="rij rij--boven">
              <Field label="Persoon">
                <Select value={persoonId} onChange={(_, d) => setPersoonId(d.value)}>
                  {medewerkers.map((p) => (
                    <option key={p.id} value={p.id}>{p.naam}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Rol">
                <Select value={rol} onChange={(_, d) => { setRol(d.value as Rol); setScopeId(''); }}>
                  {TOEKENBAAR.map((t) => (
                    <option key={t.rol} value={t.rol}>{ROLNAAM[t.rol]}</option>
                  ))}
                </Select>
              </Field>
              {scopeOpties.length > 0 && (
                <Field label={scope === 'vestiging' ? 'Vestiging' : 'Discipline'}>
                  <Select value={scopeId} onChange={(_, d) => setScopeId(d.value)}>
                    <option value="">Maak een keuze</option>
                    {scopeOpties.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </Select>
                </Field>
              )}
              <Button
                appearance="primary"
                style={{ alignSelf: 'end' }}
                disabled={!persoonId || (scopeOpties.length > 0 && !scopeId)}
                onClick={() => {
                  muteer((d) => kenRolToe(d, persoonId, rol, scope, scopeId || null, ik.id));
                  meld(`${naamVan(db, persoonId)} heeft nu de rol ${ROLNAAM[rol]}.`);
                }}
              >
                Ken de rol toe
              </Button>
            </div>
          </Kaart>

          <Kaart inklapbaar titel="Externe accounts" extra={<span className="klein gedempt">Na de einddatum vervalt de toegang bij de dagelijkse verwerking</span>}>
            <Tabel koppen={['Naam', 'E-mailadres', 'Rol', 'Toegang tot en met', 'Status']}>
              {db.identiteiten.filter((i) => i.type === 'extern').map((i) => {
                const rol = db.rolbezettingen.find((r) => r.persoonId === i.persoonId && (r.rol === 'externeDocent' || r.rol === 'externeDeelnemer'));
                const verlopen = !!i.geldigTot && i.geldigTot < VANDAAG;
                return (
                  <tr key={i.id}>
                    <td className="vet">{naamVan(db, i.persoonId)}</td>
                    <td>{i.eMail}</td>
                    <td>{rol ? ROLNAAM[rol.rol] : 'Geen'}</td>
                    <td>{fmtDatum(i.geldigTot)}</td>
                    <td><Status toon={!rol ? 'neutraal' : verlopen ? 'te-laat' : 'goed'}>{!rol ? 'Gedeactiveerd' : verlopen ? 'Verlopen, wordt gedeactiveerd' : 'Actief'}</Status></td>
                  </tr>
                );
              })}
            </Tabel>
          </Kaart>

          <Kaart titel="Personen met rollen">
            <Tabel koppen={['Persoon', 'Rol', 'Scope', 'Geldig', 'Bron', '']}>
              {db.rolbezettingen.map((r) => {
                const uitAfas = r.rol === 'leidinggevende';
                return (
                  <tr key={r.id}>
                    <td className="vet">{naamVan(db, r.persoonId)}</td>
                    <td>{ROLNAAM[r.rol]}</td>
                    <td>{r.scopeType}{r.scopeId ? `: ${r.scopeId}` : ''}</td>
                    <td>{fmtDatum(r.van)}{r.tot ? ` tot ${fmtDatum(r.tot)}` : ''}</td>
                    <td><Label>{uitAfas ? 'AFAS' : 'Platform'}</Label></td>
                    <td>
                      {!uitAfas && (
                        <Button size="small" appearance="subtle" onClick={() => { muteer((d) => trekRolIn(d, r.id, ik.id)); meld('De rol is ingetrokken.', 'info'); }}>Trek in</Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </Tabel>
          </Kaart>
        </>
      )}

      {tab === 'groepen' && (
        <>
          <Kaart titel="Maak een groep" variant="subtiel">
            <div className="rij rij--boven">
              <Field label="Naam van de groep" hint="Bijvoorbeeld een team dat niet als eenheid in AFAS staat.">
                <Input value={groepsnaam} onChange={(_, d) => setGroepsnaam(d.value)} />
              </Field>
              <Button
                appearance="primary"
                style={{ alignSelf: 'center' }}
                disabled={!groepsnaam.trim()}
                onClick={() => { muteer((d) => maakGroep(d, groepsnaam, [], ik.id)); meld(`De groep ${groepsnaam} is gemaakt. Voeg hieronder leden toe.`); setGroepsnaam(''); }}
              >
                Maak de groep
              </Button>
            </div>
          </Kaart>

          <div className="raster raster--2">
            {db.groepen.map((g) => {
              const leden = groepsleden(db, g.id);
              return (
                <Kaart key={g.id} titel={g.naam} extra={<Label>{g.type === 'handmatig' ? 'Handmatig' : 'Afgeleid'}</Label>}>
                  <span className="klein gedempt">{leden.length} leden</span>
                  {g.type === 'afgeleid' ? (
                    <>
                      <span className="klein">Wordt automatisch gevuld: {g.criteria.map((c) => criteriumTekst(db, c)).join(' en ')}</span>
                      <ul className="lijst klein">
                        {leden.map((p) => (
                          <li key={p.id}>{p.naam}</li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <div className="raster raster--2" style={{ gap: 0 }}>
                      {medewerkers.map((p) => (
                        <Checkbox key={p.id} label={p.naam} checked={g.leden.includes(p.id)} onChange={() => muteer((d) => wisselGroepslid(d, g.id, p.id))} />
                      ))}
                    </div>
                  )}
                </Kaart>
              );
            })}
          </div>
        </>
      )}
    </Pagina>
  );
}
