import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Checkbox, Field, Input, Select, Tab, TabList } from '@fluentui/react-components';
import { ItemKaart, itemPad, Omslag } from '../../components/ItemKaart';
import { Carrousel, Kaart, Label, Leeg, Pagina, Status, Zweefbalk } from '../../components/ui';
import type { Itemtype } from '../../data';
import { wisselInteresse } from '../../state/acties';
import {
  actieveCyclus, afrondstatus, competentieNaam, heeftAfgerond, itemVan, matchendeItems, openTaken, voorkeurenVan, zichtbareItems,
} from '../../state/selectors';
import { doelfunctieVan, groeicompetenties } from '../../state/loopbaan';
import { useApp } from '../../state/store';

const TABS: { id: string; label: string; types: Itemtype[] }[] = [
  { id: 'alles', label: 'Alles', types: [] },
  { id: 'training', label: 'Trainingen en events', types: ['training', 'event'] },
  { id: 'online', label: 'Online', types: ['e-learning', 'video', 'document'] },
  { id: 'leerlijn', label: 'Leerlijnen en bundels', types: ['leerlijn', 'bundel'] },
  { id: 'kennisbank', label: 'Kennisbanken', types: ['kennisbank'] },
];

export function S06Catalogus() {
  const { db, ik, muteer, meld } = useApp();
  const [zoek, setZoek] = useState('');
  const [tab, setTab] = useState('alles');
  const voorkeur = voorkeurenVan(db, ik.id);
  const [weergave, setWeergave] = useState<'galerij' | 'lijst'>(voorkeur.catalogusWeergave);
  const [competentie, setCompetentie] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [taal, setTaal] = useState('');
  const [pe, setPe] = useState(false);
  const [verplicht, setVerplicht] = useState(false);

  const alle = useMemo(() => zichtbareItems(db, ik), [db, ik]);
  const disciplines = [...new Set(alle.map((c) => c.discipline))].sort();
  const types = TABS.find((t) => t.id === tab)!.types;
  const term = zoek.trim().toLowerCase();
  const aantalFilters = [term, competentie, discipline, taal, pe, verplicht].filter(Boolean).length;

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

  const wisFilters = () => {
    setZoek('');
    setCompetentie('');
    setDiscipline('');
    setTaal('');
    setPe(false);
    setVerplicht(false);
  };

  // Galerijen bovenaan: wat moet, wat past bij je doelen en waar je in één keer een pad volgt.
  const uitgelicht = alle.find((c) => c.type === 'event');
  const moet = openTaken(db, ik.id).filter((t) => t.verplicht).map((t) => itemVan(db, t.itemId)).filter((c) => !!c);
  const cyclus = actieveCyclus(db, ik.id);
  const doelen = cyclus ? db.leerdoelen.filter((d) => d.cyclusId === cyclus.id) : [];
  const past = doelen
    .flatMap((d) => matchendeItems(db, d.competentieId, ik).map((item) => ({ item, reden: `Past bij je doel: ${competentieNaam(db, d.competentieId)}` })))
    .filter((x, i, lijst) => !heeftAfgerond(db, ik.id, x.item.id) && lijst.findIndex((y) => y.item.id === x.item.id) === i);
  const paden = alle.filter((c) => c.type === 'leerlijn' || c.type === 'bundel');
  // Eigen interesses uit je profiel (S18), los van je doelen.
  const boeit = voorkeur.interesseIds
    .flatMap((k) => matchendeItems(db, k, ik).map((item) => ({ item, reden: `Je interesse: ${competentieNaam(db, k)}` })))
    .filter((x, i, lijst) => !heeftAfgerond(db, ik.id, x.item.id) && !past.some((y) => y.item.id === x.item.id) && lijst.findIndex((y) => y.item.id === x.item.id) === i);
  // Wat de volgende functie meer vraagt dan je huidige (S19).
  const stapfunctie = doelfunctieVan(db, ik).functie;
  const stap = groeicompetenties(db, ik)
    .flatMap((k) => matchendeItems(db, k, ik).map((item) => ({ item, reden: `Volgende stap: ${competentieNaam(db, k)}` })))
    .filter((x, i, lijst) => !heeftAfgerond(db, ik.id, x.item.id) && ![...past, ...boeit].some((y) => y.item.id === x.item.id) && lijst.findIndex((y) => y.item.id === x.item.id) === i);

  return (
    <Pagina
      id="S06"
      titel="Wat wil je ontdekken?"
      intro="Alle trainingen, events, online content, leerlijnen en kennisbanken in één catalogus. Blader door de galerijen of zoek gericht op de competentie waar je aan werkt."
      eisen="LO-01, LO-02, LO-03, LO-04, LO-05, LO-06"
    >
      {aantalFilters === 0 && tab === 'alles' && (
        <>
          {uitgelicht && (
            <Link to={itemPad(uitgelicht)} className="itemkaart" aria-label={`Uitgelicht: ${uitgelicht.titel}`}>
              <Omslag item={uitgelicht} groot>
                <div className="stapel stapel--krap">
                  <span className="klein vet">Uitgelicht</span>
                  <span className="omslag__titel">{uitgelicht.titel}</span>
                  <p>{uitgelicht.metadata.omschrijving}</p>
                </div>
              </Omslag>
            </Link>
          )}

          {moet.length > 0 && (
            <Carrousel titel="Verplicht voor jou" extra={<span className="klein gedempt">{moet.length} open</span>}>
              {moet.map((item) => <ItemKaart key={item.id} item={item} />)}
            </Carrousel>
          )}
          {past.length > 0 && (
            <Carrousel titel="Past bij je doelen">
              {past.map(({ item, reden }) => <ItemKaart key={item.id} item={item} reden={reden} />)}
            </Carrousel>
          )}
          {boeit.length > 0 && (
            <Carrousel titel="Past bij je interesses" extra={<Link to="/profiel/voorkeuren" className="klein">Pas je interesses aan</Link>}>
              {boeit.map(({ item, reden }) => <ItemKaart key={item.id} item={item} reden={reden} />)}
            </Carrousel>
          )}
          {stap.length > 0 && stapfunctie && (
            <Carrousel titel={`Past bij je volgende stap: ${stapfunctie.naam}`} extra={<Link to="/ontwikkeling/loopbaan/stap" className="klein">Bekijk de vergelijking</Link>}>
              {stap.map(({ item, reden }) => <ItemKaart key={item.id} item={item} reden={reden} />)}
            </Carrousel>
          )}
          {paden.length > 0 && (
            <Carrousel titel="Leerlijnen en bundels">
              {paden.map((item) => <ItemKaart key={item.id} item={item} />)}
            </Carrousel>
          )}
        </>
      )}

      <Kaart inklapbaar titel="Zoek en filter" extra={aantalFilters > 0 ? <Status toon="info">{aantalFilters} actief</Status> : undefined}>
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
      </Kaart>

      <div className="rij rij--tussen">
        <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as string)}>
          {TABS.map((t) => (
            <Tab key={t.id} value={t.id}>{t.label}</Tab>
          ))}
        </TabList>
        <TabList size="small" selectedValue={weergave} onTabSelect={(_, d) => setWeergave(d.value as 'galerij' | 'lijst')} aria-label="Weergave">
          <Tab value="galerij">Galerij</Tab>
          <Tab value="lijst">Lijst</Tab>
        </TabList>
      </div>

      {items.length === 0 && <Leeg>Geen aanbod gevonden. Pas je filters aan of zoek op een ander woord.</Leeg>}

      {weergave === 'galerij' ? (
        <div className="galerij">
          {items.map((c) => <ItemKaart key={c.id} item={c} />)}
        </div>
      ) : (
        <Kaart>
          <ul className="regels">
            {items.map((c) => {
              const klaar = afrondstatus(db, ik.id, c.id);
              const zonderData = c.type === 'training' && !db.sessies.some((x) => x.itemId === c.id && x.status !== 'geannuleerd');
              const interesse = db.interesses.some((x) => x.itemId === c.id && x.persoonId === ik.id);
              return (
                <li key={c.id}>
                  <div className="stapel stapel--krap">
                    <div className="rij">
                      <Label>{c.type}</Label>
                      {c.verplicht && <Label verplicht>Verplicht</Label>}
                      <Link to={itemPad(c)} className="vet">{c.titel}</Link>
                    </div>
                    <span className="klein gedempt">
                      {c.competentieIds.map((k) => competentieNaam(db, k)).join(', ') || 'Algemeen'} · {c.metadata.duurUren} uur · {c.bron}
                    </span>
                  </div>
                  <div className="rij">
                    {klaar && <Status toon={klaar.toon}>{klaar.label}</Status>}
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
                </li>
              );
            })}
          </ul>
        </Kaart>
      )}

      {aantalFilters > 0 && (
        <Zweefbalk tekst={`${items.length} ${items.length === 1 ? 'resultaat' : 'resultaten'} met ${aantalFilters} ${aantalFilters === 1 ? 'filter' : 'filters'}`}>
          <Button className="primair" onClick={wisFilters}>Wis de filters</Button>
        </Zweefbalk>
      )}
    </Pagina>
  );
}
