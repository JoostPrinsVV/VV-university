import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Radio, RadioGroup, Select, Tab, TabList, Textarea,
} from '@fluentui/react-components';
import { Eisenlijst, Looppad, Niveaumeter } from '../../components/Loopbaan';
import { Kaart, Label, Leeg, Melding, Pagina, Status, Zweefbalk } from '../../components/ui';
import { NIVEAUS, niveauNaam, type Id, type Niveau } from '../../data';
import { fmtDatum, VANDAAG } from '../../lib/datum';
import { bewaarInschatting, kiesRichting, vulVoorbereidingAan } from '../../state/acties';
import {
  competentiebeeld, doelfunctieVan, eisStatus, functiesPerDiscipline, functieVan, LOOPBAAN_PAD, loopbaanpad, loopbaanprofielVan, openAanbod,
  vergelijkFuncties, VERSCHILTITEL, volgendGesprek, type Verschil, type Verschilsoort,
} from '../../state/loopbaan';
import { competentieNaam } from '../../state/selectors';
import { useApp } from '../../state/store';
import { GESPREKSNAAM } from '../../state/cyclus';

const TABS = [
  { id: 'functie', label: 'Mijn functie' },
  { id: 'stap', label: 'Volgende stap' },
];

const itemPad = (type: string, id: Id) => (type === 'leerlijn' ? `/ontdekken/leerlijn/${id}` : `/ontdekken/item/${id}`);

export function S19Loopbaan() {
  const { tab: tabParam } = useParams();
  const tab = TABS.some((t) => t.id === tabParam) ? tabParam! : 'functie';
  const { db, ik, muteer, meld } = useApp();
  const navigate = useNavigate();
  const functie = functieVan(db, ik.functieId);
  const profiel = loopbaanprofielVan(db, ik.id);
  const doel = doelfunctieVan(db, ik);
  // Rondkijken is van jou alleen: pas wat je vastlegt als richting, wordt bewaard.
  const [vergelijkId, setVergelijkId] = useState<Id>(doel.functie?.id ?? '');
  const [bewerk, setBewerk] = useState<Id | null>(null);
  const [niveau, setNiveau] = useState<Niveau>(1);
  const [toelichting, setToelichting] = useState('');

  if (!functie) {
    return (
      <Pagina id="S19" titel="Functie en loopbaan" eisen="PC-02">
        <Leeg>Voor jou is in AFAS geen functie bekend. Zonder functie is er geen profiel om te tonen.</Leeg>
      </Pagina>
    );
  }

  const pad = loopbaanpad(db, functie.id);
  const naar = functieVan(db, vergelijkId);
  const verschillen = naar ? vergelijkFuncties(db, functie, naar) : [];
  const gesprek = volgendGesprek(db, ik.id);
  const richtingVast = !!naar && profiel?.doelFunctieId === naar.id;
  const bewerkCompetentie = db.competenties.find((k) => k.id === bewerk);
  const bestaandeInschatting = profiel?.inschattingen.find((i) => i.competentieId === bewerk);

  const kies = (id: Id) => {
    setVergelijkId(id);
    if (tab !== 'stap') navigate(`${LOOPBAAN_PAD}/stap`, { replace: true });
  };

  const openInschatting = (competentieId: Id) => {
    const huidig = profiel?.inschattingen.find((i) => i.competentieId === competentieId);
    setNiveau(huidig?.niveau ?? functie.niveaus[competentieId] ?? 1);
    setToelichting(huidig?.toelichting ?? '');
    setBewerk(competentieId);
  };

  const bewaar = (n: Niveau | null) => {
    if (!bewerk) return;
    muteer((d) => bewaarInschatting(d, ik.id, bewerk, n, toelichting));
    meld(n ? 'Je inschatting is bewaard.' : 'Je inschatting is verwijderd.', n ? 'success' : 'info');
    setBewerk(null);
  };

  const naarVoorbereiding = () => {
    if (!naar || !gesprek) return;
    // Twee keer klikken zet de tekst er niet twee keer in.
    if (gesprek.voorbereiding.includes(`de stap naar ${naar.naam}.`)) {
      meld('Deze vergelijking staat al in je voorbereiding.', 'info');
      return;
    }
    const namen = (soort: Verschilsoort) => verschillen.filter((v) => v.soort === soort).map((v) => competentieNaam(db, v.competentieId)).join(', ');
    const regels = [
      `Functie en loopbaan (${fmtDatum(VANDAAG)}): ik wil het hebben over de stap naar ${naar.naam}.`,
      namen('nieuw') && `Komt erbij: ${namen('nieuw')}.`,
      namen('zwaarder') && `Wordt zwaarder: ${namen('zwaarder')}.`,
      naar.eisen.length > 0 && `Overige eisen: ${naar.eisen.map((e) => `${e.omschrijving} (${eisStatus(db, ik, e).label.toLowerCase()})`).join('; ')}.`,
    ].filter(Boolean);
    muteer((d) => vulVoorbereidingAan(d, gesprek.id, regels.join(' ')));
    meld(`De vergelijking staat in de voorbereiding van je ${GESPREKSNAAM[gesprek.type].toLowerCase()}.`);
  };

  const groep = (soort: Verschilsoort) => verschillen.filter((v) => v.soort === soort);

  const verschilkaart = (v: Verschil) => {
    const competentie = db.competenties.find((k) => k.id === v.competentieId)!;
    const beeld = competentiebeeld(db, ik, v.competentieId);
    const aanbod = openAanbod(db, ik, v.competentieId).slice(0, 3);
    return (
      <div className="kaart kaart--subtiel" key={v.competentieId}>
        <div className="rij rij--tussen">
          <span className="vet">{competentie.naam}</span>
          <span className="rij klein">
            <span className="gedempt">{v.van ? `Nu ${niveauNaam(v.van).toLowerCase()}, straks` : 'Nieuw, op niveau'}</span>
            <Label verplicht>{niveauNaam(v.naar)}</Label>
          </span>
        </div>
        <Niveaumeter niveau={v.naar} vanaf={v.van} label={`Niveau in ${naar!.naam}`} />
        <span>{v.naar ? competentie.niveaubeschrijvingen[v.naar - 1] : ''}</span>
        {aanbod.length > 0 && (
          <span className="klein">
            Passend aanbod:{' '}
            {aanbod.map((item, i) => (
              <span key={item.id}>{i > 0 && ', '}<Link to={itemPad(item.type, item.id)}>{item.titel}</Link></span>
            ))}
          </span>
        )}
        <div className="rij">
          {beeld.doelen.length > 0 ? (
            <span className="klein">Je werkt hier al aan: <Link to={`/ontwikkeling/doel/${beeld.doelen[0].id}`}>{beeld.doelen[0].titel}</Link></span>
          ) : (
            <Button size="small" appearance="outline" onClick={() => navigate(`/ontwikkeling/doel/nieuw?competentie=${v.competentieId}`)}>Maak hier een doel van</Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <Pagina
      id="S19"
      titel="Waar sta je, en wat is je volgende stap?"
      intro="Wat je functie van je vraagt en wat een volgende functie daaraan toevoegt. Een hulpmiddel voor het gesprek met je mentor en leidinggevende; de beoordeling blijft in AFAS."
      eisen="PC-02, PC-04, PC-07, LO-02, RR-01"
    >
      <Kaart
        titel="Je loopbaanpad"
        extra={<span className="klein gedempt">{ik.discipline} · in dienst sinds {fmtDatum(ik.indienstdatum)}</span>}
      >
        {pad.length > 1 ? (
          <>
            <Looppad pad={pad} huidigId={functie.id} richtingId={profiel?.doelFunctieId} gekozenId={tab === 'stap' ? vergelijkId : null} opKies={(f) => kies(f.id)} />
            <span className="klein gedempt">Kies een stap om die naast je eigen functie te leggen. Het pad is een richting, geen tijdschema.</span>
          </>
        ) : (
          <Leeg>Voor jouw functie is geen pad vastgelegd. Bij Volgende stap leg je elke andere functie naast de jouwe.</Leeg>
        )}
      </Kaart>

      <TabList selectedValue={tab} onTabSelect={(_, d) => navigate(`${LOOPBAAN_PAD}/${d.value as string}`, { replace: true })} aria-label="Onderdelen van functie en loopbaan">
        {TABS.map((t) => (
          <Tab key={t.id} value={t.id}>{t.label}</Tab>
        ))}
      </TabList>

      {tab === 'functie' && (
        <>
          <Kaart titel={functie.naam} extra={<Label>{functie.loopbaanniveau} · {functie.discipline}</Label>}>
            <p>{functie.omschrijving}</p>
            <h3 className="vet">Overige eisen van je functie</h3>
            <Eisenlijst db={db} functie={functie} persoon={ik} metLinks />
          </Kaart>

          <div className="stapel">
            <h2 className="subheading">Wat je functie vraagt</h2>
            <div className="raster raster--2">
              {functie.competentieIds.map((id) => {
                const competentie = db.competenties.find((k) => k.id === id)!;
                const verwacht = functie.niveaus[id];
                const beeld = competentiebeeld(db, ik, id);
                return (
                  <Kaart key={id} titel={competentie.naam} extra={<Label>Verwacht: {niveauNaam(verwacht)}</Label>}>
                    <Niveaumeter niveau={verwacht} label="Verwacht niveau" />
                    <span>{competentie.niveaubeschrijvingen[verwacht - 1]}</span>
                    <ul className="lijst klein">
                      {competentie.gedragsindicatoren.map((g) => (
                        <li key={g}>{g}</li>
                      ))}
                    </ul>
                    <div className="kaart kaart--subtiel">
                      <span className="vet">Wat jij ermee doet</span>
                      <span className="klein">
                        {beeld.doelen.length > 0 ? (
                          <>Doel: {beeld.doelen.map((d, i) => <span key={d.id}>{i > 0 && ', '}<Link to={`/ontwikkeling/doel/${d.id}`}>{d.titel}</Link></span>)}</>
                        ) : (
                          <>Geen doel in deze cyclus. <Link to={`/ontwikkeling/doel/nieuw?competentie=${id}`}>Maak een doel</Link></>
                        )}
                      </span>
                      <span className="klein">
                        {beeld.afgerond.length > 0 ? (
                          <>{beeld.afgerond.length} afgerond, laatst {beeld.afgerond[0].titel} ({fmtDatum(beeld.afgerond[0].datum)}). <Link to="/leerdossier">Bekijk je leerdossier</Link></>
                        ) : (
                          'Nog niets afgerond bij deze competentie.'
                        )}
                      </span>
                      {beeld.inschatting ? (
                        <>
                          <div className="rij klein">
                            <span>Jouw inschatting: {niveauNaam(beeld.inschatting.niveau)}</span>
                            <Niveaumeter niveau={beeld.inschatting.niveau} eigen label="Jouw inschatting" />
                          </div>
                          {beeld.inschatting.toelichting && <span className="klein gedempt">{beeld.inschatting.toelichting}</span>}
                        </>
                      ) : (
                        <span className="klein gedempt">Je hebt jezelf hier nog niet ingeschat.</span>
                      )}
                      <div>
                        <Button size="small" appearance="outline" onClick={() => openInschatting(id)}>
                          {beeld.inschatting ? 'Pas je inschatting aan' : 'Schat jezelf in'}
                        </Button>
                      </div>
                    </div>
                  </Kaart>
                );
              })}
            </div>
            <p className="klein gedempt">
              Je eigen inschatting is vrijwillig en geen beoordeling. Jij, je mentor en je leidinggevende zien haar; HR niet.
            </p>
          </div>
        </>
      )}

      {tab === 'stap' && (
        <>
          <Melding toon="info">
            Dit overzicht helpt je het gesprek te voeren. Of en wanneer je een volgende stap zet, bespreek je met je leidinggevende. Het platform rekent daar niets voor uit.
          </Melding>

          <Kaart titel="Leg een functie naast de jouwe" variant="subtiel">
            <div className="rij rij--boven">
              <Field label="Vergelijk met">
                <Select value={vergelijkId} onChange={(_, d) => setVergelijkId(d.value)}>
                  <option value="">Maak een keuze</option>
                  {functiesPerDiscipline(db).map((g) => (
                    <optgroup key={g.discipline} label={g.discipline}>
                      {g.functies.filter((f) => f.id !== functie.id).map((f) => (
                        <option key={f.id} value={f.id}>{f.naam}</option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
              {naar && (
                <div className="rij" style={{ alignSelf: 'end' }}>
                  {richtingVast ? (
                    <>
                      <Status toon="goed">Vastgelegd als je richting</Status>
                      <Button appearance="subtle" onClick={() => { muteer((d) => kiesRichting(d, ik.id, null)); meld('Je richting is gewist.', 'info'); }}>Wis je richting</Button>
                    </>
                  ) : (
                    <Button appearance="outline" onClick={() => { muteer((d) => kiesRichting(d, ik.id, naar.id)); meld(`${naar.naam} is vastgelegd als je richting.`); }}>
                      Leg vast als je richting
                    </Button>
                  )}
                </div>
              )}
            </div>
            <span className="klein gedempt">
              Rondkijken blijft bij jou. Pas als je een richting vastlegt, zien je mentor en leidinggevende die. HR ziet haar niet.
            </span>
          </Kaart>

          {!naar && <Leeg>Kies een functie om te zien wat die vraagt naast je eigen functie.</Leeg>}

          {naar && (
            <>
              <Kaart titel={naar.naam} extra={<Label>{naar.loopbaanniveau} · {naar.discipline}</Label>}>
                <p>{naar.omschrijving}</p>
              </Kaart>

              {(['nieuw', 'zwaarder'] as const).map((soort) => groep(soort).length > 0 && (
                <Kaart key={soort} titel={`${VERSCHILTITEL[soort]} (${groep(soort).length})`}>
                  {groep(soort).map(verschilkaart)}
                </Kaart>
              ))}

              {(['gelijk', 'lichter', 'vervalt'] as const).map((soort) => groep(soort).length > 0 && (
                <Kaart key={soort} inklapbaar dicht={soort !== 'lichter'} titel={`${VERSCHILTITEL[soort]} (${groep(soort).length})`}>
                  <ul className="regels">
                    {groep(soort).map((v) => (
                      <li key={v.competentieId}>
                        <span>{competentieNaam(db, v.competentieId)}</span>
                        <span className="klein gedempt">
                          {soort === 'vervalt' ? `Je functie vraagt ${niveauNaam(v.van).toLowerCase()}` : soort === 'gelijk' ? niveauNaam(v.naar) : `Van ${niveauNaam(v.van).toLowerCase()} naar ${niveauNaam(v.naar).toLowerCase()}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Kaart>
              ))}

              <Kaart titel={`Overige eisen van ${naar.naam}`}>
                <Eisenlijst db={db} functie={naar} persoon={ik} metLinks />
              </Kaart>

              <Zweefbalk tekst={gesprek ? `Je volgende gesprek: ${GESPREKSNAAM[gesprek.type].toLowerCase()} op ${fmtDatum(gesprek.datum)}` : 'Je hebt nog geen gesprek gepland'}>
                <Button onClick={() => navigate('/ontwikkeling/gesprekken')}>{gesprek ? 'Bekijk je gesprekken' : 'Plan een gesprek'}</Button>
                <Button className="primair" disabled={!gesprek} onClick={naarVoorbereiding}>Zet in je gespreksvoorbereiding</Button>
              </Zweefbalk>
            </>
          )}
        </>
      )}

      <Dialog open={!!bewerk} onOpenChange={(_, d) => { if (!d.open) setBewerk(null); }}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Hoe schat je jezelf in op {bewerkCompetentie?.naam.toLowerCase()}?</DialogTitle>
            <DialogContent>
              <div className="stapel">
                <RadioGroup value={String(niveau)} onChange={(_, d) => setNiveau(Number(d.value) as Niveau)} aria-label="Niveau">
                  {NIVEAUS.map((n) => (
                    <Radio key={n.niveau} value={String(n.niveau)} label={`${n.naam}: ${bewerkCompetentie?.niveaubeschrijvingen[n.niveau - 1] ?? n.uitleg}`} />
                  ))}
                </RadioGroup>
                <Field label="Toelichting" hint="Bijvoorbeeld een situatie waarin je dit liet zien, of waar je nog hulp bij vraagt.">
                  <Textarea rows={3} value={toelichting} onChange={(_, d) => setToelichting(d.value)} />
                </Field>
                <span className="klein gedempt">Vrijwillig en geen beoordeling. Jij, je mentor en je leidinggevende zien je inschatting.</span>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setBewerk(null)}>Annuleer</Button>
              {bestaandeInschatting && <Button appearance="outline" onClick={() => bewaar(null)}>Verwijder</Button>}
              <Button appearance="primary" onClick={() => bewaar(niveau)}>Bewaar</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
