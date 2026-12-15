import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Checkbox, Field, Input, Radio, RadioGroup, Select, Textarea } from '@fluentui/react-components';
import { Kaart, Leeg, Pagina, Vinkgroep, Zweefbalk } from '../../components/ui';
import type { Persoon, Toewijzing } from '../../data';
import { fmtDatum, plusDagen, VANDAAG } from '../../lib/datum';
import { wijsToe } from '../../state/acties';
import { functieNaam, groepsleden, inDienst, teamVan } from '../../state/selectors';
import { beheerScope, zichtbaarInScope } from '../../state/scope';
import { useApp } from '../../state/store';

type Doelgroepkeuze = 'personen' | 'discipline' | 'vestiging' | 'groep';

export function S16Toewijzen() {
  const { db, ik, rol, muteer, meld } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const voorkeuze = params.get('persoon');

  const alsTeamrol = rol === 'mentor' || rol === 'leidinggevende';
  const bron: Toewijzing['bron'] = rol === 'mentor' ? 'mentor' : rol === 'leidinggevende' ? 'leidinggevende' : rol === 'disciplineverantwoordelijke' ? 'discipline' : 'organisatie';

  // Scope volgt uit de rol (TW-01): team of mentees, de eigen discipline, of iedereen.
  const scope: Persoon[] = useMemo(() => {
    if (rol === 'mentor') return teamVan(db, ik.id, 'mentor');
    if (rol === 'leidinggevende') return teamVan(db, ik.id, 'leidinggevende');
    if (rol === 'disciplineverantwoordelijke') return inDienst(db).filter((p) => p.discipline === ik.discipline);
    if (rol === 'vestigingsleider') return inDienst(db).filter((p) => p.vestiging === ik.vestiging);
    return inDienst(db);
  }, [db, ik, rol]);

  const items = db.catalogus.filter((c) => c.status === 'gepubliceerd' && zichtbaarInScope(beheerScope(rol, ik), c.discipline));
  const [itemId, setItemId] = useState(params.get('item') ?? items[0]?.id ?? '');
  const [keuze, setKeuze] = useState<Doelgroepkeuze>('personen');
  const [gekozen, setGekozen] = useState<string[]>(voorkeuze ? [voorkeuze] : []);
  const [waarde, setWaarde] = useState('');
  const [verplicht, setVerplicht] = useState('aanbevolen');
  const [deadline, setDeadline] = useState(plusDagen(VANDAAG, 30));
  const [bericht, setBericht] = useState('');

  const opties =
    keuze === 'discipline' ? [...new Set(scope.map((p) => p.discipline))]
    : keuze === 'vestiging' ? [...new Set(scope.map((p) => p.vestiging))]
    : keuze === 'groep' ? db.groepen.map((g) => g.id)
    : [];

  const doelgroep: Persoon[] =
    keuze === 'personen' ? scope.filter((p) => gekozen.includes(p.id))
    : keuze === 'discipline' ? scope.filter((p) => p.discipline === waarde)
    : keuze === 'vestiging' ? scope.filter((p) => p.vestiging === waarde)
    : groepsleden(db, waarde).filter((p) => scope.some((x) => x.id === p.id));

  const dienIn = () => {
    muteer((d) => {
      wijsToe(d, { itemId, persoonIds: doelgroep.map((p) => p.id), verplicht: verplicht === 'verplicht', deadline: deadline || null, bericht, bron, door: ik.id });
    });
    meld(`Toegewezen aan ${doelgroep.length} ${doelgroep.length === 1 ? 'persoon' : 'personen'}. Ze zien het item in hun takenlijst.`);
    navigate(alsTeamrol ? '/team' : '/beheer');
  };

  return (
    <Pagina
      id="S16"
      titel="Wie help je verder met dit item?"
      intro="Wijs een item toe binnen je eigen scope. Verplichte items staan bovenaan de takenlijst; herinneringen gaan 14 en 3 dagen voor de deadline, daarna volgt escalatie naar de leidinggevende en HR."
      eisen="TW-01, TW-02, TW-03"
    >
      <div className="raster raster--zij">
        <Kaart titel="Toewijzing">
          <Field label="Item" required>
            <Select value={itemId} onChange={(_, d) => setItemId(d.value)}>
              {items.map((c) => (
                <option key={c.id} value={c.id}>{c.titel} ({c.type})</option>
              ))}
            </Select>
          </Field>

          {!alsTeamrol && (
            <Field label="Doelgroep">
              <RadioGroup layout="horizontal" value={keuze} onChange={(_, d) => { setKeuze(d.value as Doelgroepkeuze); setWaarde(''); }}>
                <Radio value="personen" label="Personen" />
                <Radio value="discipline" label="Discipline" />
                <Radio value="vestiging" label="Vestiging" />
                <Radio value="groep" label="Groep" />
              </RadioGroup>
            </Field>
          )}

          {keuze === 'personen' ? (
            <Vinkgroep label={alsTeamrol ? (rol === 'mentor' ? 'Je mentees' : 'Je teamleden') : 'Personen'}>
              <div className="raster raster--2" style={{ gap: 0 }}>
                {scope.map((p) => (
                  <Checkbox
                    key={p.id}
                    label={`${p.naam}, ${functieNaam(db, p)}`}
                    checked={gekozen.includes(p.id)}
                    onChange={(_, d) => setGekozen((g) => (d.checked ? [...g, p.id] : g.filter((x) => x !== p.id)))}
                  />
                ))}
              </div>
            </Vinkgroep>
          ) : (
            <Field label={keuze === 'groep' ? 'Groep' : keuze === 'discipline' ? 'Discipline' : 'Vestiging'}>
              <Select value={waarde} onChange={(_, d) => setWaarde(d.value)}>
                <option value="">Maak een keuze</option>
                {opties.map((o) => (
                  <option key={o} value={o}>{keuze === 'groep' ? db.groepen.find((g) => g.id === o)?.naam : o}</option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="Soort toewijzing">
            <RadioGroup layout="horizontal" value={verplicht} onChange={(_, d) => setVerplicht(d.value)}>
              <Radio value="aanbevolen" label="Aanbevolen" />
              <Radio value="verplicht" label="Verplicht" />
            </RadioGroup>
          </Field>
          <Field label="Deadline" hint="Optioneel bij aanbevolen items.">
            <Input type="date" value={deadline} onChange={(_, d) => setDeadline(d.value)} />
          </Field>
          <Field label="Bericht aan de ontvanger">
            <Textarea rows={2} value={bericht} onChange={(_, d) => setBericht(d.value)} />
          </Field>
        </Kaart>

        <Kaart titel="Voorbeeld van de doelgroep" variant="subtiel">
          <div className="kpi">{doelgroep.length}</div>
          <span className="klein gedempt">{doelgroep.length === 1 ? 'persoon krijgt' : 'personen krijgen'} dit item{deadline ? `, met deadline ${fmtDatum(deadline)}` : ''}.</span>
          {doelgroep.length === 0 && <Leeg>Kies eerst een doelgroep.</Leeg>}
          <ul className="lijst klein">
            {doelgroep.slice(0, 12).map((p) => (
              <li key={p.id}>{p.naam}, {p.team}</li>
            ))}
          </ul>
          {doelgroep.length > 12 && <span className="klein gedempt">en {doelgroep.length - 12} anderen</span>}
        </Kaart>
      </div>

      <Zweefbalk tekst={doelgroep.length === 0 ? 'Kies eerst een doelgroep' : doelgroep.length + (doelgroep.length === 1 ? ' persoon gekozen' : ' personen gekozen')}>
        <Button onClick={() => navigate(-1)}>Annuleer</Button>
        <Button className="primair" disabled={!itemId || doelgroep.length === 0} onClick={dienIn}>Wijs toe</Button>
      </Zweefbalk>
    </Pagina>
  );
}
