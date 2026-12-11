import { useRef, useState } from 'react';
import { Button, Field, Input, Select, Tab, TabList, Textarea } from '@fluentui/react-components';
import { Niveaumeter } from '../../components/Loopbaan';
import { Kaart, Label, Leeg, Melding, Pagina, Tabel, Zweefbalk } from '../../components/ui';
import { NIVEAUS, type Competentie, type Db, type Functie, type Functieeis, type Id, type Niveau } from '../../data';
import { bewaarFunctieprofiel, bewaarNiveaubeschrijvingen, nieuwId } from '../../state/acties';
import { functiesPerDiscipline, functieVan } from '../../state/loopbaan';
import { inDienst, itemVan } from '../../state/selectors';
import { useApp } from '../../state/store';

const EISSOORT: Record<Functieeis['soort'], string> = { studie: 'Studie', titel: 'Titel', training: 'Training of leerlijn' };
const STUDIEKEUZES = [
  { waarde: 'HBO-bachelor|WO-bachelor', naam: 'Bachelor (hbo of wo)' },
  { waarde: 'Post-hbo', naam: 'Post-hbo' },
  { waarde: 'WO-master', naam: 'Master (wo)' },
  { waarde: 'Post-master', naam: 'Post-master' },
];

/** Loopt het pad vanaf `vanId` ergens langs `doelId`? Dan zou een koppeling een kring maken. */
function leidtNaar(db: Db, vanId: Id, doelId: Id): boolean {
  const gezien = new Set<Id>();
  for (let f = functieVan(db, vanId); f && !gezien.has(f.id); f = functieVan(db, f.volgendeFunctieId)) {
    if (f.id === doelId) return true;
    gezien.add(f.id);
  }
  return false;
}

/**
 * Functies en competenties (B12). HR beheert hier wat elke functie vraagt: het niveau per competentie,
 * de volgende stap in het pad en de overige eisen. De functies zelf komen uit AFAS.
 */
export function B12Functies() {
  const { db, ik, rol, muteer, meld } = useApp();
  const [tab, setTab] = useState<'functies' | 'competenties'>('functies');
  const [concept, setConcept] = useState<Functie | null>(null);
  const [eisSoort, setEisSoort] = useState<Functieeis['soort']>('training');
  const [eisTekst, setEisTekst] = useState('');
  const [eisItem, setEisItem] = useState('');
  const [eisStudie, setEisStudie] = useState(STUDIEKEUZES[0].waarde);
  const [teksten, setTeksten] = useState<Record<Id, Competentie['niveaubeschrijvingen']>>({});
  const bewerkkaart = useRef<HTMLDivElement>(null);

  if (rol !== 'hrLo') {
    return (
      <Pagina id="B12" titel="Dit scherm is alleen voor HR" eisen="RR-06">
        <Leeg>HR beheert wat elke functie vraagt. Je eigen functieprofiel vind je onder Mijn ontwikkeling, bij Functie en loopbaan.</Leeg>
      </Pagina>
    );
  }

  const medewerkers = inDienst(db);
  const aantal = (functieId: Id) => medewerkers.filter((p) => p.functieId === functieId).length;
  const trainingen = db.catalogus.filter((c) => c.status === 'gepubliceerd' && ['training', 'e-learning', 'leerlijn'].includes(c.type));

  const bewerk = (f: Functie) => {
    setConcept(structuredClone(f));
    setEisTekst('');
    window.setTimeout(() => bewerkkaart.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const zetNiveau = (competentieId: Id, waarde: string) =>
    setConcept((c) => {
      if (!c) return c;
      const niveaus = { ...c.niveaus };
      if (waarde === '') delete niveaus[competentieId];
      else niveaus[competentieId] = Number(waarde) as Niveau;
      return { ...c, niveaus };
    });

  const voegEisToe = () => {
    if (!concept) return;
    const item = itemVan(db, eisItem);
    const omschrijving = eisTekst.trim() || (eisSoort === 'training' && item ? `${item.titel} afgerond` : '');
    if (!omschrijving) return;
    const eis: Functieeis = {
      id: nieuwId('fe'), soort: eisSoort, omschrijving,
      itemId: eisSoort === 'training' ? item?.id ?? null : null,
      studieNiveaus: eisSoort === 'studie' ? eisStudie.split('|') : [],
    };
    setConcept({ ...concept, eisen: [...concept.eisen, eis] });
    setEisTekst('');
  };

  const slaOp = () => {
    if (!concept) return;
    muteer((d) => bewaarFunctieprofiel(d, concept, ik.id));
    meld(`Het profiel van ${concept.naam} is opgeslagen.`);
    setConcept(null);
  };

  return (
    <Pagina
      id="B12"
      titel="Wat vraagt elke functie?"
      intro="Beheer per functie het niveau per competentie, de volgende stap in het loopbaanpad en de overige eisen. Medewerkers zien dit bij Functie en loopbaan; het is een hulpmiddel voor het gesprek en geen beoordeling."
      eisen="PC-02, TW-04, RR-06"
    >
      <Melding toon="info">
        Functienamen, disciplines en loopbaanniveaus komen uit AFAS. De niveaus, paden en eisen in deze mock-up zijn fictief: vervang ze door het functiehuis van Visser &amp; Visser.
      </Melding>

      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as 'functies' | 'competenties')}>
        <Tab value="functies">Functies ({db.functies.length})</Tab>
        <Tab value="competenties">Competenties ({db.competenties.length})</Tab>
      </TabList>

      {tab === 'functies' && (
        <>
          {functiesPerDiscipline(db).map((groep) => (
            <Kaart key={groep.discipline} titel={groep.discipline} extra={<span className="klein gedempt">{groep.functies.length} {groep.functies.length === 1 ? 'functie' : 'functies'}, in de volgorde van het pad</span>}>
              <Tabel koppen={['Functie', 'Loopbaanniveau', 'Medewerkers', 'Competenties', 'Overige eisen', 'Volgende stap', '']}>
                {groep.functies.map((f) => (
                  <tr key={f.id}>
                    <td className="vet">{f.naam}</td>
                    <td>{f.loopbaanniveau}</td>
                    <td className="getal">{aantal(f.id)}</td>
                    <td className="getal">{f.competentieIds.length}</td>
                    <td className="getal">{f.eisen.length}</td>
                    <td>{functieVan(db, f.volgendeFunctieId)?.naam ?? <span className="gedempt">Geen</span>}</td>
                    <td><Button size="small" appearance={concept?.id === f.id ? 'primary' : 'outline'} onClick={() => bewerk(f)}>Bewerk het profiel</Button></td>
                  </tr>
                ))}
              </Tabel>
            </Kaart>
          ))}

          {concept && (
            <div ref={bewerkkaart} className="stapel stapel--ruim" style={{ scrollMarginTop: 96 }}>
              <Kaart titel={`Profiel van ${concept.naam}`} extra={<Label>{concept.loopbaanniveau} · {concept.discipline} · bron: AFAS</Label>}>
                <Field label="Omschrijving" hint="Eén of twee zinnen over de kern van de functie.">
                  <Textarea rows={2} value={concept.omschrijving} onChange={(_, d) => setConcept({ ...concept, omschrijving: d.value })} />
                </Field>
                <Field label="Volgende stap in het pad" hint="De functie die hierop volgt. Medewerkers mogen elke functie naast hun eigen functie leggen.">
                  <Select value={concept.volgendeFunctieId ?? ''} onChange={(_, d) => setConcept({ ...concept, volgendeFunctieId: d.value || null })}>
                    <option value="">Geen: einde van het pad</option>
                    {db.functies.filter((f) => f.id !== concept.id && !leidtNaar(db, f.id, concept.id)).map((f) => (
                      <option key={f.id} value={f.id}>{f.naam}</option>
                    ))}
                  </Select>
                </Field>
              </Kaart>

              <Kaart titel="Niveau per competentie">
                <Tabel koppen={['Competentie', 'Niveau', '', 'Wat je op dit niveau laat zien']}>
                  {db.competenties.map((k) => {
                    const niveau = concept.niveaus[k.id] ?? null;
                    return (
                      <tr key={k.id}>
                        <td className="vet">{k.naam}</td>
                        <td>
                          <Select aria-label={`Niveau voor ${k.naam}`} value={niveau ? String(niveau) : ''} onChange={(_, d) => zetNiveau(k.id, d.value)}>
                            <option value="">Niet gevraagd</option>
                            {NIVEAUS.map((n) => (
                              <option key={n.niveau} value={n.niveau}>{n.niveau}. {n.naam}</option>
                            ))}
                          </Select>
                        </td>
                        <td><Niveaumeter niveau={niveau} label={k.naam} /></td>
                        <td className={niveau ? '' : 'gedempt'}>{niveau ? k.niveaubeschrijvingen[niveau - 1] : 'Deze functie vraagt deze competentie niet.'}</td>
                      </tr>
                    );
                  })}
                </Tabel>
              </Kaart>

              <Kaart titel="Overige eisen">
                {concept.eisen.length === 0 && <Leeg>Nog geen overige eisen.</Leeg>}
                <ul className="regels">
                  {concept.eisen.map((eis) => (
                    <li key={eis.id}>
                      <div className="rij">
                        <Label>{EISSOORT[eis.soort]}</Label>
                        <span>{eis.omschrijving}</span>
                      </div>
                      <Button size="small" appearance="subtle" onClick={() => setConcept({ ...concept, eisen: concept.eisen.filter((e) => e.id !== eis.id) })}>Verwijder</Button>
                    </li>
                  ))}
                </ul>
                <div className="kaart kaart--subtiel">
                  <span className="vet">Voeg een eis toe</span>
                  <div className="rij rij--boven">
                    <Field label="Soort">
                      <Select value={eisSoort} onChange={(_, d) => setEisSoort(d.value as Functieeis['soort'])}>
                        {(Object.keys(EISSOORT) as Functieeis['soort'][]).map((x) => (
                          <option key={x} value={x}>{EISSOORT[x]}</option>
                        ))}
                      </Select>
                    </Field>
                    {eisSoort === 'training' && (
                      <Field label="Uit de catalogus">
                        <Select value={eisItem} onChange={(_, d) => setEisItem(d.value)}>
                          <option value="">Maak een keuze</option>
                          {trainingen.map((c) => (
                            <option key={c.id} value={c.id}>{c.titel}</option>
                          ))}
                        </Select>
                      </Field>
                    )}
                    {eisSoort === 'studie' && (
                      <Field label="Niveau van de studie">
                        <Select value={eisStudie} onChange={(_, d) => setEisStudie(d.value)}>
                          {STUDIEKEUZES.map((x) => (
                            <option key={x.waarde} value={x.waarde}>{x.naam}</option>
                          ))}
                        </Select>
                      </Field>
                    )}
                    <Field label="Omschrijving" hint={eisSoort === 'training' ? 'Leeg laten mag: dan volgt de tekst uit het gekozen item.' : eisSoort === 'titel' ? 'De status volgt uit de PE-plicht in AFAS.' : 'De status volgt uit Mijn studies.'}>
                      <Input value={eisTekst} onChange={(_, d) => setEisTekst(d.value)} />
                    </Field>
                    <Button style={{ alignSelf: 'center' }} appearance="outline" disabled={eisSoort === 'training' ? !eisItem : !eisTekst.trim()} onClick={voegEisToe}>Voeg toe</Button>
                  </div>
                  <span className="klein gedempt">Geen aantal ervaringsjaren: dat wekt de verwachting dat een volgende stap daarna vanzelf volgt.</span>
                </div>
              </Kaart>

              <Zweefbalk tekst={`${aantal(concept.id)} ${aantal(concept.id) === 1 ? 'medewerker heeft' : 'medewerkers hebben'} deze functie`}>
                <Button onClick={() => setConcept(null)}>Annuleer</Button>
                <Button className="primair" onClick={slaOp}>Sla het profiel op</Button>
              </Zweefbalk>
            </div>
          )}
        </>
      )}

      {tab === 'competenties' && (
        <>
          <Kaart titel="De vier niveaus" variant="subtiel">
            <ul className="regels">
              {NIVEAUS.map((n) => (
                <li key={n.niveau}>
                  <div className="rij">
                    <Niveaumeter niveau={n.niveau} label={n.naam} />
                    <span className="vet">{n.niveau}. {n.naam}</span>
                  </div>
                  <span className="klein gedempt">{n.uitleg}</span>
                </li>
              ))}
            </ul>
          </Kaart>

          {db.competenties.map((k, index) => {
            const tekst = teksten[k.id] ?? k.niveaubeschrijvingen;
            const gewijzigd = !!teksten[k.id] && teksten[k.id].some((x, i) => x !== k.niveaubeschrijvingen[i]);
            const gebruikt = db.functies.filter((f) => k.id in f.niveaus);
            return (
              <Kaart key={k.id} inklapbaar dicht={index > 0} titel={k.naam} extra={<span className="klein gedempt">In {gebruikt.length} {gebruikt.length === 1 ? 'functie' : 'functies'}</span>}>
                <p>{k.omschrijving}</p>
                <span className="klein gedempt">Gedragsvoorbeelden: {k.gedragsindicatoren.join(', ').toLowerCase()}.</span>
                <div className="raster raster--2">
                  {NIVEAUS.map((n) => (
                    <Field key={n.niveau} label={`${n.niveau}. ${n.naam}`} hint={gebruikt.filter((f) => f.niveaus[k.id] === n.niveau).map((f) => f.naam).join(', ') || 'Geen functie op dit niveau'}>
                      <Textarea
                        rows={2}
                        value={tekst[n.niveau - 1]}
                        onChange={(_, d) => setTeksten((t) => {
                          const nieuw = [...(t[k.id] ?? k.niveaubeschrijvingen)] as Competentie['niveaubeschrijvingen'];
                          nieuw[n.niveau - 1] = d.value;
                          return { ...t, [k.id]: nieuw };
                        })}
                      />
                    </Field>
                  ))}
                </div>
                <div className="rij">
                  <Button
                    appearance="primary"
                    disabled={!gewijzigd || tekst.some((x) => !x.trim())}
                    onClick={() => {
                      muteer((d) => bewaarNiveaubeschrijvingen(d, k.id, tekst, ik.id));
                      setTeksten((t) => {
                        const rest = { ...t };
                        delete rest[k.id];
                        return rest;
                      });
                      meld(`De niveaus van ${k.naam.toLowerCase()} zijn opgeslagen.`);
                    }}
                  >
                    Sla op
                  </Button>
                  {gewijzigd && <span className="klein gedempt">Nog niet opgeslagen</span>}
                </div>
              </Kaart>
            );
          })}
        </>
      )}
    </Pagina>
  );
}
