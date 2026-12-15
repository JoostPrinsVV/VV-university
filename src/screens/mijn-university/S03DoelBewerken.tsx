import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button, Checkbox, Field, Input, Select, Slider, Textarea } from '@fluentui/react-components';
import { AiLabel, Eis, Kaart, Label, Leeg, Melding, Pagina, Status, Voortgang, Zweefbalk } from '../../components/ui';
import type { Leerdoel } from '../../data';
import { fmtDatum, NU } from '../../lib/datum';
import { bewaarDoel, nieuwId } from '../../state/acties';
import { isAfgesloten } from '../../state/cyclus';
import { actieveCyclus, competentieNaam, doelToon, doelVoortgang, heeftAfgerond, itemVan, matchendeItems } from '../../state/selectors';
import { certificaatPad, heeftBewijs } from '../../state/certificaten';
import { doelfunctieVan, groeicompetenties } from '../../state/loopbaan';
import { useApp } from '../../state/store';

export function S03DoelBewerken() {
  const { id } = useParams();
  const { db, ik, muteer, meld } = useApp();
  const navigate = useNavigate();
  const cyclus = actieveCyclus(db, ik.id);
  const functie = db.functies.find((f) => f.id === ik.functieId);
  const bestaand = db.leerdoelen.find((d) => d.id === id);
  // Vanuit Functie en loopbaan (S19) kom je binnen met een competentie in de link.
  const [zoek] = useSearchParams();
  const gevraagd = db.competenties.find((k) => k.id === zoek.get('competentie'))?.id;
  const doelfunctie = doelfunctieVan(db, ik).functie;
  const uitStap = groeicompetenties(db, ik).filter((k) => !functie?.competentieIds.includes(k));

  const [doel, setDoel] = useState<Leerdoel>(
    () =>
      bestaand ?? {
        id: nieuwId('ld'),
        aangemaaktOp: NU,
        gewijzigdOp: NU,
        gewijzigdDoor: ik.id,
        cyclusId: cyclus?.id ?? '',
        competentieId: gevraagd ?? functie?.competentieIds[0] ?? '',
        titel: '',
        smartOmschrijving: '',
        status: 'concept',
        voortgang: 0,
        afrondingscriterium: 'Eén van de gekoppelde activiteiten afgerond',
        benodigdAantal: 1,
        reflectie: '',
        isPeDoel: false,
        itemIds: [],
        opmerkingLeidinggevende: '',
        afgeslotenOp: null,
        uitkomstToelichting: '',
        meenemen: false,
        voortgezetVan: null,
      },
  );

  if (!cyclus || !functie) {
    return (
      <Pagina id="S03" titel="Kies een doel voor dit jaar" eisen="PC-02">
        <Leeg>Voor jou is nog geen cyclus gestart. HR zet de cyclus per jaar klaar.</Leeg>
      </Pagina>
    );
  }

  const zet = (velden: Partial<Leerdoel>) => setDoel((d) => ({ ...d, ...velden }));
  const aantalDoelen = db.leerdoelen.filter((d) => d.cyclusId === cyclus.id && d.id !== doel.id).length;
  const voortgang = doelVoortgang(db, doel);
  const bewijs = db.leerrecords.filter((r) => r.leerdoelId === doel.id);
  const studies = db.studies.filter((x) => x.leerdoelId === doel.id);
  const suggesties = matchendeItems(db, doel.competentieId, ik).filter((c) => !doel.itemIds.includes(c.id));
  // Voorbeeld van een latere AI-suggestie: aanbod dat niet op competentie matcht maar wel bij het doel past.
  const aiSuggestie = db.catalogus.find((c) => c.id === 'c-boost' && !doel.itemIds.includes(c.id) && doel.competentieId === 'k-communicatie');
  const compleet = doel.titel.trim() && doel.smartOmschrijving.trim();
  const afgesloten = isAfgesloten(doel);
  const vergrendeld = doel.status === 'ter akkoord' || afgesloten;
  const vorigDoel = db.leerdoelen.find((d) => d.id === doel.voortgezetVan);

  const zetAantal = (n: number) =>
    zet({ benodigdAantal: n, afrondingscriterium: `${n === 1 ? 'Eén' : n} van de gekoppelde activiteiten afgerond` });

  const opslaan = (status: Leerdoel['status']) => {
    muteer((d) => bewaarDoel(d, { ...doel, status }, ik.id));
    meld(status === 'ter akkoord' ? 'Je doel is ter akkoord gestuurd naar je leidinggevende.' : 'Je doel is opgeslagen.');
    navigate('/ontwikkeling');
  };

  return (
    <Pagina
      id="S03"
      titel={bestaand ? 'Maak je doel concreet' : 'Kies een doel voor dit jaar'}
      intro="Kies een competentie uit je functie of je volgende stap, beschrijf je doel SMART en koppel de activiteiten die je erbij gaat volgen."
      eisen="PC-02, PC-03, PC-09, LO-02, LO-18"
      acties={<Status toon={doelToon(doel.status)}>{doel.status}</Status>}
    >
      {!bestaand && aantalDoelen >= 2 && (
        <Melding toon="let-op">Je hebt al {aantalDoelen} doelen in deze cyclus. Eén of twee doelen werkt het best.</Melding>
      )}
      {afgesloten && (
        <Melding toon={doel.status === 'afgerond' ? 'goed' : 'let-op'}>
          Dit doel is op {fmtDatum(doel.afgeslotenOp)} afgesloten als {doel.status === 'afgerond' ? 'behaald' : 'niet behaald'}. {doel.uitkomstToelichting}
          {doel.meenemen ? ' Het gaat als concept mee naar je volgende cyclus.' : ''}
        </Melding>
      )}
      {vorigDoel && doel.status === 'concept' && (
        <Melding toon="info">Dit doel gaat verder op je doel uit je vorige cyclus. Pas het aan waar nodig en stuur het opnieuw ter akkoord.</Melding>
      )}
      {vergrendeld && !afgesloten && (
        <Melding toon="info">Dit doel ligt ter akkoord bij je leidinggevende. Je kunt het weer aanpassen als het is beoordeeld.</Melding>
      )}
      {doel.opmerkingLeidinggevende && (
        <Melding toon="info">Opmerking van je leidinggevende: {doel.opmerkingLeidinggevende}</Melding>
      )}

      <div className="raster raster--zij">
        <Kaart titel="Je doel">
          <Field label="Competentie" hint={<>Uit je functie of uit je volgende stap. Kies er bij voorkeur één of twee per jaar. <Link to="/ontwikkeling/loopbaan">Bekijk wat je functie vraagt</Link></>}>
            <Select value={doel.competentieId} disabled={vergrendeld} onChange={(_, d) => zet({ competentieId: d.value })}>
              <optgroup label="Uit je functie">
                {functie.competentieIds.map((k) => (
                  <option key={k} value={k}>{competentieNaam(db, k)}</option>
                ))}
              </optgroup>
              {uitStap.length > 0 && (
                <optgroup label={`Komt erbij als ${doelfunctie?.naam ?? 'volgende stap'}`}>
                  {uitStap.map((k) => (
                    <option key={k} value={k}>{competentieNaam(db, k)}</option>
                  ))}
                </optgroup>
              )}
              {![...functie.competentieIds, ...uitStap].includes(doel.competentieId) && (
                <option value={doel.competentieId}>{competentieNaam(db, doel.competentieId)}</option>
              )}
            </Select>
          </Field>
          <Field label="Titel van je doel" required>
            <Input value={doel.titel} disabled={vergrendeld} onChange={(_, d) => zet({ titel: d.value })} />
          </Field>
          <Field label="SMART-omschrijving" required hint="Wat ga je doen, wanneer is het klaar en hoe weet je dat het gelukt is?">
            <Textarea rows={4} value={doel.smartOmschrijving} disabled={vergrendeld} onChange={(_, d) => zet({ smartOmschrijving: d.value })} />
          </Field>
          <Field label="Afrondingscriterium" hint={doel.afrondingscriterium}>
            <Select value={String(doel.benodigdAantal)} disabled={vergrendeld} onChange={(_, d) => zetAantal(Number(d.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n} {n === 1 ? 'activiteit' : 'activiteiten'} afronden</option>
              ))}
            </Select>
          </Field>
          {ik.pePlichtig && (
            <Checkbox label="Dit is ook een PE-doel" checked={doel.isPeDoel} onChange={(_, d) => zet({ isPeDoel: d.checked === true })} />
          )}
          <Field label={`Je eigen inschatting van je voortgang: ${doel.voortgang}%`}>
            <Slider min={0} max={100} step={10} value={doel.voortgang} onChange={(_, d) => zet({ voortgang: d.value })} />
          </Field>
          <Field label="Notities en reflectie" hint={<>Wat heb je geleerd en wat neem je mee? Alleen zichtbaar voor jou, je mentor en je leidinggevende<Eis>RR-01</Eis>.</>}>
            <Textarea rows={3} value={doel.reflectie} onChange={(_, d) => zet({ reflectie: d.value })} />
          </Field>
        </Kaart>

        <div className="stapel">
          <Kaart titel="Voortgang">
            <Voortgang pct={voortgang.pct} label={doel.afrondingscriterium} detail={`${voortgang.gedaan} van ${voortgang.nodig}`} />
            <span className="klein gedempt">Elke afgeronde gekoppelde activiteit telt automatisch mee.</span>
          </Kaart>

          <Kaart titel="Gekoppelde activiteiten">
            {doel.itemIds.length === 0 && studies.length === 0 && <Leeg>Nog niets gekoppeld. Kies hieronder uit het passende aanbod.</Leeg>}
            <ul className="regels">
              {studies.map((studie) => {
                const vakken = db.studievakken.filter((v) => v.studieId === studie.id);
                const punten = (alleen: boolean) => vakken.filter((v) => !alleen || v.status === 'behaald').reduce((som, v) => som + v.studiepunten, 0);
                return (
                  <li key={studie.id}>
                    <div className="stapel stapel--krap">
                      <Link to="/studies" className="vet">Studie: {studie.opleiding}</Link>
                      <Status toon={studie.status === 'afgerond' ? 'goed' : 'info'}>
                        {studie.status === 'afgerond' ? 'Afgerond' : `${punten(true)} van ${punten(false)} studiepunten behaald`}
                      </Status>
                    </div>
                    <span className="klein gedempt">Koppelen doe je bij Mijn studies</span>
                  </li>
                );
              })}
              {doel.itemIds.map((itemId) => {
                const item = itemVan(db, itemId);
                if (!item) return null;
                const klaar = heeftAfgerond(db, ik.id, itemId) || bewijs.some((r) => r.bronId === itemId);
                return (
                  <li key={itemId}>
                    <div className="stapel stapel--krap">
                      <Link to={`/ontdekken/item/${itemId}`} className="vet">{item.titel}</Link>
                      <Status toon={klaar ? 'goed' : 'neutraal'}>{klaar ? 'Afgerond' : 'Nog te volgen'}</Status>
                    </div>
                    <Button size="small" appearance="subtle" disabled={vergrendeld} onClick={() => zet({ itemIds: doel.itemIds.filter((x) => x !== itemId) })}>
                      Ontkoppel
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Kaart>

          <Kaart titel={`Passend aanbod bij ${competentieNaam(db, doel.competentieId)}`} variant="subtiel">
            {suggesties.length === 0 && !aiSuggestie && <Leeg>Al het passende aanbod is al gekoppeld.</Leeg>}
            <ul className="regels">
              {suggesties.map((item) => (
                <li key={item.id}>
                  <div className="stapel stapel--krap">
                    <span className="vet">{item.titel}</span>
                    <span className="rij klein">
                      <Label>{item.type}</Label>
                      <span className="gedempt">Competentie-match</span>
                    </span>
                  </div>
                  <Button size="small" appearance="outline" disabled={vergrendeld} onClick={() => zet({ itemIds: [...doel.itemIds, item.id] })}>Koppel</Button>
                </li>
              ))}
              {aiSuggestie && !suggesties.some((x) => x.id === aiSuggestie.id) && (
                <li>
                  <div className="stapel stapel--krap">
                    <span className="vet">{aiSuggestie.titel}</span>
                    <span className="rij klein">
                      <AiLabel />
                      <span className="gedempt">De sessie &ldquo;Klantgesprekken die blijven hangen&rdquo; sluit aan op je doel</span>
                    </span>
                  </div>
                  <Button size="small" appearance="outline" disabled={vergrendeld} onClick={() => zet({ itemIds: [...doel.itemIds, aiSuggestie.id] })}>Koppel</Button>
                </li>
              )}
            </ul>
            {suggesties.length > 0 && (
              <div className="rij klein">
                <AiLabel />
                <span className="gedempt">Later vult AI dit aan met suggesties op basis van je doelomschrijving. Jij beslist wat je koppelt.</span>
              </div>
            )}
          </Kaart>

          <Kaart inklapbaar titel="Bewijs">
            {bewijs.length === 0 && <Leeg>Nog geen afgeronde activiteiten bij dit doel.</Leeg>}
            <ul className="regels">
              {bewijs.map((r) => (
                <li key={r.id}>
                  <span>{r.titel}</span>
                  <span className="klein gedempt">
                    {fmtDatum(r.datum)}
                    {heeftBewijs(r) && <> · <Link to={certificaatPad(r.id)}>Bekijk het bewijs</Link></>}
                  </span>
                </li>
              ))}
            </ul>
          </Kaart>
        </div>
      </div>

      <Zweefbalk tekst={afgesloten ? 'Dit doel is afgesloten' : vergrendeld ? 'Dit doel ligt ter akkoord' : compleet ? 'Klaar om te versturen' : 'Vul de titel en de SMART-omschrijving in'}>
        <Button onClick={() => navigate('/ontwikkeling')}>Annuleer</Button>
        <Button disabled={!doel.titel.trim() || afgesloten} onClick={() => opslaan(doel.status)}>Sla op</Button>
        <Button className="primair" disabled={!compleet || vergrendeld} onClick={() => opslaan('ter akkoord')}>
          {doel.status === 'akkoord' ? 'Stuur opnieuw ter akkoord' : 'Stuur ter akkoord'}
        </Button>
      </Zweefbalk>
    </Pagina>
  );
}
