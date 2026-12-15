import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Field, Radio, RadioGroup, Textarea } from '@fluentui/react-components';
import { Omslag } from '../../components/ItemKaart';
import { Eis, Kaart, Leeg, Melding, Pagina, Status } from '../../components/ui';
import { fmtEuro, fmtMoment, isVandaag } from '../../lib/datum';
import { registreerAfronding, schrijfIn, vraagAkkoord, wisselInteresse, wisselKoppeling } from '../../state/acties';
import {
  actieveCyclus, afrondstatus, bezetting, competentieNaam, inschrijfToon, inschrijvingVan, itemVan, naamVan, sessieToon, wachtlijst, zichtbareItems,
} from '../../state/selectors';
import { certificaatPad, laatsteBewijs } from '../../state/certificaten';
import { useApp } from '../../state/store';

export function S07Itemdetail() {
  const { id } = useParams();
  const { db, ik, muteer, meld } = useApp();
  const navigate = useNavigate();
  const [gestart, setGestart] = useState(false);
  const [antwoorden, setAntwoorden] = useState<Record<number, number>>({});
  const [uitslag, setUitslag] = useState<{ pct: number; geslaagd: boolean } | null>(null);
  const [motivatie, setMotivatie] = useState('');
  const item = itemVan(db, id);

  if (!item || !zichtbareItems(db, ik).some((c) => c.id === item.id)) {
    return (
      <Pagina id="S07" titel="Dit item is niet beschikbaar" eisen="LO-04">
        <Leeg>Het item bestaat niet of is alleen zichtbaar voor een specifieke groep. <Link to="/ontdekken">Ga terug naar de catalogus</Link>.</Leeg>
      </Pagina>
    );
  }

  const sessies = db.sessies.filter((x) => x.itemId === item.id).sort((a, b) => a.start.localeCompare(b.start));
  const metSessies = item.type === 'training' || item.type === 'event';
  const klaar = afrondstatus(db, ik.id, item.id);
  const cyclus = actieveCyclus(db, ik.id);
  const doelen = cyclus ? db.leerdoelen.filter((d) => d.cyclusId === cyclus.id) : [];
  const interesse = db.interesses.some((x) => x.itemId === item.id && x.persoonId === ik.id);
  const aantalInteresse = db.interesses.filter((x) => x.itemId === item.id).length;
  const m = item.metadata;
  // Akkoord van de leidinggevende, waar het item dat vraagt (LO-22).
  const aanvraag = db.aanvragen.filter((a) => a.itemId === item.id && a.persoonId === ik.id).at(-1);
  const magInschrijven = !item.goedkeuringNodig || aanvraag?.status === 'akkoord';
  const toets = item.toets;
  const bewijs = laatsteBewijs(db, ik.id, item.id);

  /** Kennistoets nakijken; bij een voldoende volgt de afronding (LO-20). */
  const leverToetsIn = () => {
    if (!toets) return;
    const goed = toets.vragen.filter((v, i) => antwoorden[i] === v.juist).length;
    const pct = Math.round((goed / toets.vragen.length) * 100);
    const geslaagd = pct >= toets.normPct;
    setUitslag({ pct, geslaagd });
    if (geslaagd) {
      muteer((d) => registreerAfronding(d, ik.id, item.id, pct));
      setGestart(false);
      meld(`Geslaagd met ${pct}%. Je certificaat staat klaar.`);
    }
  };

  const schrijfMeIn = (sessieId: string) => {
    const vol = bezetting(db, sessieId) >= db.sessies.find((x) => x.id === sessieId)!.capaciteit;
    muteer((d) => {
      schrijfIn(d, sessieId, ik.id);
    });
    meld(vol ? 'De sessie is vol. Je staat op de wachtlijst.' : 'Je bent ingeschreven. De Outlook-uitnodiging is verstuurd (simulatie).', vol ? 'info' : 'success');
  };

  return (
    <Pagina
      id="S07"
      titel={item.titel}
      intro={m.omschrijving}
      eisen="LO-01, LO-06, LO-08, LO-09, LO-18, LO-20, LO-22"
      boven={<Omslag item={item} groot />}
      acties={
        (klaar || bewijs) && (
          <>
            {klaar && <Status toon={klaar.toon}>{klaar.label}</Status>}
            {bewijs && <Button appearance="outline" onClick={() => navigate(certificaatPad(bewijs.id))}>Bekijk je bewijs</Button>}
          </>
        )
      }
    >
      <div className="raster raster--zij">
        <div className="stapel">
          {metSessies ? (
            <Kaart titel={item.type === 'event' ? 'Sessies van dit event' : 'Data en beschikbaarheid'}>
              {item.type === 'event' && <span className="klein gedempt">Je schrijft je per sessie in. Aanwezigheid en evaluatie werken ook per sessie.</span>}
              {item.goedkeuringNodig && !aanvraag && (
                <div className="kaart kaart--subtiel">
                  <span className="vet">Vraag eerst akkoord aan je leidinggevende</span>
                  <span className="klein gedempt">Dit item valt buiten het vaste aanbod of boven de kostendrempel ({fmtEuro(m.prijs)}). Na akkoord schrijf je je in.</span>
                  <Field label="Waarom wil je dit volgen?" required>
                    <Textarea rows={2} value={motivatie} onChange={(_, d) => setMotivatie(d.value)} />
                  </Field>
                  <div>
                    <Button
                      appearance="primary"
                      disabled={!motivatie.trim()}
                      onClick={() => {
                        muteer((d) => vraagAkkoord(d, item.id, ik.id, motivatie));
                        meld('Je aanvraag ligt bij je leidinggevende.');
                      }}
                    >
                      Vraag akkoord
                    </Button>
                  </div>
                </div>
              )}
              {aanvraag?.status === 'aangevraagd' && <Melding toon="info">Je aanvraag ligt bij {naamVan(db, ik.leidinggevendeId)}. Je krijgt een melding zodra er een besluit is.</Melding>}
              {aanvraag?.status === 'akkoord' && <Melding toon="goed">Je leidinggevende heeft akkoord gegeven. Je kunt je inschrijven.</Melding>}
              {aanvraag?.status === 'afgewezen' && <Melding toon="te-laat">Je aanvraag is afgewezen{aanvraag.opmerking ? `: ${aanvraag.opmerking}` : '.'}</Melding>}
              {sessies.length === 0 && (
                <>
                  <Leeg>
                    Er zijn nog geen data gepland. {aantalInteresse} {aantalInteresse === 1 ? 'collega heeft' : 'collega’s hebben'} interesse; bij {db.instellingen.interesseDrempel} plannen we een groep.
                  </Leeg>
                  <div>
                    <Button
                      appearance={interesse ? 'outline' : 'primary'}
                      onClick={() => {
                        muteer((d) => wisselInteresse(d, item.id, ik.id));
                        meld(interesse ? 'Je staat niet meer op de interesselijst.' : 'Je staat op de interesselijst.', 'info');
                      }}
                    >
                      {interesse ? 'Trek interesse in' : 'Toon interesse'}
                    </Button>
                  </div>
                </>
              )}
              <ul className="regels">
                {sessies.map((sessie) => {
                  const bezet = bezetting(db, sessie.id);
                  const mijn = inschrijvingVan(db, sessie.id, ik.id);
                  const open = sessie.status === 'inschrijving open' || sessie.status === 'vol';
                  const vol = bezet >= sessie.capaciteit;
                  return (
                    <li key={sessie.id}>
                      <div className="stapel stapel--krap">
                        <span className="vet">{item.type === 'event' ? sessie.titel : fmtMoment(sessie.start, sessie.eind)}</span>
                        <span className="klein gedempt">
                          {item.type === 'event' ? `${fmtMoment(sessie.start, sessie.eind)} · ` : ''}
                          {sessie.locatie}
                          {sessie.teamsLink ? ' · ook via Teams' : ''}
                          {sessie.docentIds.length ? ` · ${sessie.docentIds.map((p) => naamVan(db, p)).join(', ')}` : ''}
                        </span>
                        <span className="rij klein">
                          <Status toon={sessieToon(vol && open ? 'vol' : sessie.status)}>{vol && open ? 'vol' : sessie.status}</Status>
                          <span className="gedempt">{bezet} van {sessie.capaciteit} plekken bezet{wachtlijst(db, sessie.id) ? `, ${wachtlijst(db, sessie.id)} op de wachtlijst` : ''}</span>
                        </span>
                      </div>
                      {mijn ? (
                        <div className="rij">
                          <Status toon={inschrijfToon(mijn.status)}>{mijn.status}</Status>
                          {isVandaag(sessie.start) && mijn.status !== 'afgerond' ? (
                            <Button size="small" appearance="primary" onClick={() => navigate(`/check-in/${sessie.id}`)}>Check in</Button>
                          ) : (
                            <Button size="small" appearance="outline" onClick={() => navigate('/agenda')}>Bekijk in je agenda</Button>
                          )}
                        </div>
                      ) : !magInschrijven ? (
                        <span className="klein gedempt">Inschrijven kan na akkoord</span>
                      ) : open ? (
                        <Button size="small" appearance={vol ? 'outline' : 'primary'} onClick={() => schrijfMeIn(sessie.id)}>
                          {vol ? 'Zet me op de wachtlijst' : 'Schrijf je in'}
                        </Button>
                      ) : (
                        <span className="klein gedempt">Inschrijving nog niet open</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {item.verplicht && (
                <Melding toon="info">Dit is een verplichte activiteit. De agenda-afspraak kun je niet weigeren; afmelden kan alleen hier, met reden.</Melding>
              )}
            </Kaart>
          ) : (
            <Kaart titel="Volg dit item">
              <p>
                {item.bron === 'Intern' ? 'Dit item staat in V&V University.' : `Dit item staat bij ${item.bron}. Je start het hier; je voltooiing komt terug in je leerdossier.`}
              </p>
              {klaar && <Status toon={klaar.toon}>{klaar.label}</Status>}
              <div className="rij">
                <Button
                  appearance="primary"
                  onClick={() => {
                    setGestart(true);
                    meld(`In de mock-up opent ${item.bron === 'Intern' ? 'de content' : item.bron} niet. Rond het item hieronder af om de terugkoppeling te zien.`, 'info');
                  }}
                >
                  {klaar ? 'Volg opnieuw' : item.type === 'kennisbank' || item.type === 'document' ? 'Open' : 'Start'}
                </Button>
                {gestart && !toets && (
                  <Button
                    appearance="outline"
                    onClick={() => {
                      muteer((d) => registreerAfronding(d, ik.id, item.id));
                      setGestart(false);
                      meld(item.type === 'e-learning' || item.type === 'bundel' ? 'Afgerond. Je deelnamebewijs staat klaar.' : 'Afgerond. Het item staat in je leerdossier.');
                    }}
                  >
                    Rond af (simulatie van de terugkoppeling)
                  </Button>
                )}
              </div>
              {toets && !gestart && !klaar && <span className="klein gedempt">Je rondt dit item af met een korte kennistoets. Slagingsnorm: {toets.normPct}%.</span>}
              {toets && gestart && (
                <div className="stapel">
                  <span className="vet">Kennistoets: {toets.vragen.length} vragen, slagingsnorm {toets.normPct}%</span>
                  {toets.vragen.map((v, i) => (
                    <div className="toetsvraag" key={v.vraag}>
                      <span id={`vraag-${i}`}>{i + 1}. {v.vraag}</span>
                      <RadioGroup aria-labelledby={`vraag-${i}`} value={antwoorden[i] === undefined ? '' : String(antwoorden[i])} onChange={(_, d) => { setAntwoorden((a) => ({ ...a, [i]: Number(d.value) })); setUitslag(null); }}>
                        {v.opties.map((optie, j) => (
                          <Radio key={optie} value={String(j)} label={optie} />
                        ))}
                      </RadioGroup>
                    </div>
                  ))}
                  {uitslag && !uitslag.geslaagd && (
                    <Melding toon="let-op">Je scoorde {uitslag.pct}%. Dat is onder de norm van {toets.normPct}%. Bekijk je antwoorden en lever opnieuw in.</Melding>
                  )}
                  <div>
                    <Button appearance="primary" disabled={Object.keys(antwoorden).length < toets.vragen.length} onClick={leverToetsIn}>Lever de toets in</Button>
                  </div>
                </div>
              )}
              {item.bronUrl && <span className="klein gedempt">Bron: {item.bronUrl}</span>}
            </Kaart>
          )}

          <Kaart titel="Koppel aan je leerdoel" variant="subtiel">
            {doelen.length === 0 && <Leeg>Je hebt nog geen doelen. <Link to="/ontwikkeling/doel/nieuw">Voeg een doel toe</Link>.</Leeg>}
            <ul className="regels">
              {doelen.map((d) => {
                const gekoppeld = d.itemIds.includes(item.id);
                return (
                  <li key={d.id}>
                    <div className="stapel stapel--krap">
                      <span className="vet">{d.titel}</span>
                      <span className="klein gedempt">{competentieNaam(db, d.competentieId)}{item.competentieIds.includes(d.competentieId) ? ' · past bij deze competentie' : ''}</span>
                    </div>
                    <Button
                      size="small"
                      appearance={gekoppeld ? 'subtle' : 'outline'}
                      onClick={() => {
                        muteer((x) => {
                          wisselKoppeling(x, d.id, item.id);
                        });
                        meld(gekoppeld ? 'De koppeling is verwijderd.' : 'Gekoppeld. Als je dit afrondt, telt het mee voor je doel.');
                      }}
                    >
                      {gekoppeld ? 'Ontkoppel' : 'Koppel aan dit doel'}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Kaart>
        </div>

        <Kaart inklapbaar titel="Over dit item">
          <dl className="dl">
            <dt>Doel</dt><dd>{m.doel}</dd>
            <dt>Doelgroep</dt><dd>{m.doelgroep}</dd>
            <dt>Competenties</dt><dd>{item.competentieIds.map((k) => competentieNaam(db, k)).join(', ') || 'Algemeen'}</dd>
            <dt>Duur</dt><dd>{m.duurUren} uur</dd>
            <dt>Taal</dt><dd>{m.taal === 'nl' ? 'Nederlands' : 'Engels'}</dd>
            <dt>Locatie</dt><dd>{m.locatie}</dd>
            <dt>Docent</dt><dd>{m.docent}</dd>
            <dt>PE-relevant</dt><dd>{item.peRelevant ? 'Ja' : 'Nee'}</dd>
            <dt>Geldigheid</dt><dd>{item.geldigheidMaanden ? `${item.geldigheidMaanden} maanden, daarna opnieuw toegewezen` : 'Onbeperkt'}</dd>
            <dt>Prijs</dt><dd>{m.prijs ? fmtEuro(m.prijs) : 'Geen kosten'}</dd>
            <dt>Kostenplaats</dt><dd>{m.kostenplaats}</dd>
            {metSessies && (<><dt>Deelnemers</dt><dd>{m.minDeelnemers} tot {m.maxDeelnemers}</dd></>)}
            <dt>Eigenaar</dt><dd>{naamVan(db, item.eigenaarId)}</dd>
            <dt>Bron</dt><dd>{item.bron}</dd>
          </dl>
          {item.goedkeuringNodig && (
            <Melding toon="let-op">Voor dit item is akkoord van je leidinggevende nodig<Eis>LO-22</Eis>.</Melding>
          )}
        </Kaart>
      </div>
    </Pagina>
  );
}
