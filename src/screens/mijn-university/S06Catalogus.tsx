import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Checkbox, Field, Input, Select, Tab, TabList } from '@fluentui/react-components';
import { Label, Leeg, Pagina, Status } from '../../components/ui';
import type { Catalogusitem, Itemtype } from '../../data';
import { wisselInteresse } from '../../state/acties';
import { afrondstatus, competentieNaam, zichtbareItems } from '../../state/selectors';
import { useApp } from '../../state/store';

const TABS: { id: string; label: string; types: Itemtype[] }[] = [
  { id: 'alles', label: 'Alles', types: [] },
  { id: 'training', label: 'Trainingen en events', types: ['training', 'event'] },
  { id: 'online', label: 'Online', types: ['e-learning', 'video', 'document'] },
  { id: 'leerlijn', label: 'Leerlijnen en bundels', types: ['leerlijn', 'bundel'] },
  { id: 'kennisbank', label: 'Kennisbanken', types: ['kennisbank'] },
];

export const itemPad = (item: Catalogusitem): string =>
  item.type === 'leerlijn' ? `/ontdekken/leerlijn/${item.id}` : `/ontdekken/item/${item.id}`;

export function S06Catalogus() {
  const { db, ik, muteer, meld } = useApp();
  const [zoek, setZoek] = useState('');
  const [tab, setTab] = useState('alles');
  const [competentie, setCompetentie] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [taal, setTaal] = useState('');
  const [pe, setPe] = useState(false);
  const [verplicht, setVerplicht] = useState(false);

  const alle = useMemo(() => zichtbareItems(db, ik), [db, ik]);
  const disciplines = [...new Set(alle.map((c) => c.discipline))].sort();
  const types = TABS.find((t) => t.id === tab)!.types;
  const term = zoek.trim().toLowerCase();

  const items = alle.filter(
    (c) =>
      (!types.length || types.includes(c.type)) &&
      (!competentie || c.competentieIds.includes(competentie)) &&
      (!discipline || c.discipline === discipline) &&
      (!taal || c.metadata.taal === taal) &&
      (!pe || c.peRelevant) &&
      (!verplicht || c.verplicht) &&
      (!term || `${c.titel} ${c.metadata.omschrijving}`.toLowerCase().includes(term)),
  );

  return (
    <Pagina
      id="S06"
      titel="Wat wil je ontdekken?"
      intro="Alle trainingen, events, online content, leerlijnen en kennisbanken in één catalogus. Filter op de competentie waar je aan werkt."
      eisen="LO-01, LO-02, LO-03, LO-04, LO-05, LO-06"
    >
      <div className="kaart kaart--subtiel">
        <Field label="Zoek in de catalogus">
          <Input type="search" placeholder="Bijvoorbeeld data-analyse of Wwft" value={zoek} onChange={(_, d) => setZoek(d.value)} />
        </Field>
        <div className="rij rij--boven">
          <Field label="Competentie">
            <Select value={competentie} onChange={(_, d) => setCompetentie(d.value)}>
              <option value="">Alle competenties</option>
              {db.competenties.map((k) => (
                <option key={k.id} value={k.id}>{k.naam}</option>
              ))}
            </Select>
          </Field>
          <Field label="Discipline">
            <Select value={discipline} onChange={(_, d) => setDiscipline(d.value)}>
              <option value="">Alle disciplines</option>
              {disciplines.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </Select>
          </Field>
          <Field label="Taal">
            <Select value={taal} onChange={(_, d) => setTaal(d.value)}>
              <option value="">Alle talen</option>
              <option value="nl">Nederlands</option>
              <option value="en">Engels</option>
            </Select>
          </Field>
          <Checkbox label="PE-relevant" checked={pe} onChange={(_, d) => setPe(d.checked === true)} />
          <Checkbox label="Verplicht" checked={verplicht} onChange={(_, d) => setVerplicht(d.checked === true)} />
        </div>
      </div>

      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as string)}>
        {TABS.map((t) => (
          <Tab key={t.id} value={t.id}>{t.label}</Tab>
        ))}
      </TabList>

      {items.length === 0 && <Leeg>Geen aanbod gevonden. Pas je filters aan of zoek op een ander woord.</Leeg>}

      <div className="raster raster--3">
        {items.map((c) => {
          const klaar = afrondstatus(db, ik.id, c.id);
          const sessies = db.sessies.filter((x) => x.itemId === c.id && x.status !== 'geannuleerd').length;
          const interesse = db.interesses.some((x) => x.itemId === c.id && x.persoonId === ik.id);
          const zonderData = c.type === 'training' && sessies === 0;
          return (
            <article className="kaart" key={c.id}>
              <div className="rij">
                <Label>{c.type}</Label>
                {c.verplicht && <Label verplicht>Verplicht</Label>}
                {c.peRelevant && <Label>PE</Label>}
              </div>
              <Link to={itemPad(c)} className="subheading">{c.titel}</Link>
              <span className="klein gedempt">{c.metadata.omschrijving}</span>
              <span className="klein">
                {c.competentieIds.map((k) => competentieNaam(db, k)).join(', ') || 'Algemeen'} · {c.metadata.duurUren} uur · {c.bron}
              </span>
              <div className="rij rij--tussen">
                {klaar ? <Status toon={klaar.toon}>{klaar.label}</Status> : zonderData ? <Status toon="neutraal">Nog geen data gepland</Status> : <span />}
                {zonderData && (
                  <Button
                    size="small"
                    appearance={interesse ? 'outline' : 'primary'}
                    onClick={() => {
                      muteer((d) => wisselInteresse(d, c.id, ik.id));
                      meld(interesse ? 'Je staat niet meer op de interesselijst.' : 'Je staat op de interesselijst. Bij genoeg belangstelling plannen we een groep.', 'info');
                    }}
                  >
                    {interesse ? 'Trek interesse in' : 'Toon interesse'}
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </Pagina>
  );
}
