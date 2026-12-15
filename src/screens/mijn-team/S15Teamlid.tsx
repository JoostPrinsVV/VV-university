import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Checkbox, Field, Input, Select, Textarea } from '@fluentui/react-components';
import { Stappenlijst } from '../../components/Cyclus';
import { Eisenlijst, Looppad, Niveaumeter } from '../../components/Loopbaan';
import { Kaart, Label, Leeg, Pagina, Status, Tabel, Voortgang } from '../../components/ui';
import { niveauNaam, type Leerdoel } from '../../data';
import { REFLECTIEVRAGEN } from '../../data/ontwikkeling';
import { dagenTot, fmtDatum } from '../../lib/datum';
import { beoordeelDoel, legVerslagVast, sluitDoelAf, wijsMentorToe, zetBeoordelingAfgerond } from '../../state/acties';
import { cyclusstappen, GESPREKSNAAM, isAfgesloten, openCycli, RONDENAAM, verslagBevestigd } from '../../state/cyclus';
import {
  actieveCyclus, competentieNaam, compliance, doelToon, doelVoortgang, faseLabel, functieNaam, inDienst, itemVan, naamVan, pogingLabel, studieSignalen,
  teamVan, termijnLabel, termijnstatus, termijnToon, toewijzingenVan,
} from '../../state/selectors';
import { certificaatPad, heeftBewijs } from '../../state/certificaten';
import { competentiebeeld, doelfunctieVan, functieVan, loopbaanpad, loopbaanprofielVan, magLoopbaanZien, vergelijkFuncties } from '../../state/loopbaan';
import { useApp } from '../../state/store';

type Uitkomst = 'akkoord' | 'afgerond' | 'niet behaald';

/** De uitkomst van één leerdoel na het evaluatiegesprek. De leidinggevende legt vast; de mentor leest mee. */
function Doeluitkomst({ doel, jaar, magVastleggen }: { doel: Leerdoel; jaar: number; magVastleggen: boolean }) {
  const { db, ik, muteer, meld } = useApp();
  const [keuze, setKeuze] = useState<Uitkomst>(isAfgesloten(doel) ? (doel.status as Uitkomst) : 'akkoord');
  const [toelichting, setToelichting] = useState(doel.uitkomstToelichting);
  const [meenemen, setMeenemen] = useState(doel.meenemen);
  const v = doelVoortgang(db, doel);
  const nogNietAkkoord = doel.status === 'concept' || doel.status === 'ter akkoord';
  const gewijzigd = keuze !== (isAfgesloten(doel) ? doel.status : 'akkoord') || toelichting !== doel.uitkomstToelichting || (keuze === 'niet behaald' && meenemen !== doel.meenemen);

  return (
    <div className="stapel stapel--krap">
      <div className="rij rij--tussen">
        <span>{doel.titel} <span className="klein gedempt">· {v.gedaan} van {v.nodig} activiteiten</span></span>
        <Status toon={doelToon(doel.status)}>{doel.status === 'afgerond' ? 'Behaald' : doel.status === 'niet behaald' ? 'Niet behaald' : nogNietAkkoord ? doel.status : 'Nog open'}</Status>
      </div>
      {!magVastleggen && isAfgesloten(doel) && (
        <span className="klein gedempt">{doel.uitkomstToelichting}{doel.meenemen ? ` Gaat mee naar ${jaar + 1}.` : ''}</span>
      )}
      {magVastleggen && nogNietAkkoord && <span className="klein gedempt">Dit doel heeft nog geen akkoord; een uitkomst leg je vast na het akkoord.</span>}
      {magVastleggen && !nogNietAkkoord && (
        <div className="rij rij--boven">
          <Field label="Uitkomst">
            <Select aria-label={`Uitkomst van ${doel.titel}`} value={keuze} onChange={(_, d) => setKeuze(d.value as Uitkomst)}>
              <option value="akkoord">Nog open</option>
              <option value="afgerond">Behaald</option>
              <option value="niet behaald">Niet behaald</option>
            </Select>
          </Field>
          <Field label="Toelichting" style={{ flex: 1, minWidth: 200 }}>
            <Input value={toelichting} disabled={keuze === 'akkoord'} onChange={(_, d) => setToelichting(d.value)} />
          </Field>
          {keuze === 'niet behaald' && <Checkbox label={`Neem mee naar ${jaar + 1}`} checked={meenemen} onChange={(_, d) => setMeenemen(d.checked === true)} />}
          <Button
            appearance="outline"
            disabled={!gewijzigd}
            onClick={() => {
              muteer((d) => sluitDoelAf(d, doel.id, keuze, toelichting.trim(), meenemen, ik.id));
              meld(keuze === 'akkoord' ? 'Het doel staat weer open.' : `De uitkomst is vastgelegd${keuze === 'niet behaald' && meenemen ? `; het doel gaat als concept mee naar ${jaar + 1}` : ''}.`);
            }}
          >
            Leg de uitkomst vast
          </Button>
        </div>
      )}
    </div>
  );
}

export function S15Teamlid() {
  const { persoonId } = useParams();
  const { db, ik, rol, muteer, meld } = useApp();
  const navigate = useNavigate();
  const [opmerking, setOpmerking] = useState<Record<string, string>>({});
  const [verslag, setVerslag] = useState<Record<string, string>>({});
  const alsMentor = rol === 'mentor';
  const persoon = teamVan(db, ik.id, alsMentor ? 'mentor' : 'leidinggevende').find((p) => p.id === persoonId);

  if (!persoon) {
    return (
      <Pagina id="S15" titel="Geen toegang tot deze persoon" eisen="RR-01">
        <Leeg>Je ziet alleen personen binnen je eigen scope. <Link to="/team">Ga terug naar je teamoverzicht</Link>.</Leeg>
      </Pagina>
    );
  }

  const cyclus = actieveCyclus(db, persoon.id);
  const cyclusIds = db.cycli.filter((c) => c.persoonId === persoon.id).map((c) => c.id);
  const doelen = db.leerdoelen.filter((d) => d.cyclusId === cyclus?.id);
  const feedback = db.feedbackverzoeken.filter((f) => cyclusIds.includes(f.cyclusId) && f.aanvragerId === persoon.id);
  const gesprekken = db.gesprekken.filter((g) => cyclusIds.includes(g.cyclusId)).sort((a, b) => (b.datum ?? '').localeCompare(a.datum ?? ''));
  // Alleen wat de medewerker heeft ingediend; een concept blijft van de medewerker.
  const reflecties = db.zelfreflecties
    .filter((z) => cyclusIds.includes(z.cyclusId) && z.ingediendOp)
    .sort((a, b) => (b.ingediendOp ?? '').localeCompare(a.ingediendOp ?? ''));
  const jaarVan = (cyclusId: string) => db.cycli.find((c) => c.id === cyclusId)?.jaar ?? '';
  const toewijzingen = toewijzingenVan(db, persoon.id);
  const records = db.leerrecords.filter((r) => r.persoonId === persoon.id).sort((a, b) => b.datum.localeCompare(a.datum));
  const studies = db.studies.filter((x) => x.persoonId === persoon.id);
  const comp = compliance(db, persoon.id);
  // Functie en loopbaan: alleen voor de mentor en de leidinggevende van deze medewerker.
  const functie = magLoopbaanZien(db, rol, ik, persoon.id) ? functieVan(db, persoon.functieId) : undefined;
  const loopbaan = functie ? loopbaanpad(db, functie.id) : [];
  const richting = doelfunctieVan(db, persoon);
  const verschillen = functie && richting.functie ? vergelijkFuncties(db, functie, richting.functie) : [];
  const namen = (soort: 'nieuw' | 'zwaarder') => verschillen.filter((v) => v.soort === soort).map((v) => competentieNaam(db, v.competentieId)).join(', ');
  const voornaam = persoon.naam.split(' ')[0];

  const beoordeel = (doelId: string, akkoord: boolean) => {
    muteer((d) => beoordeelDoel(d, doelId, akkoord, opmerking[doelId] ?? '', ik.id));
    meld(akkoord ? 'Het doel is akkoord. De medewerker krijgt een melding.' : 'Het doel is teruggestuurd met je opmerking.');
  };

  return (
    <Pagina
      id="S15"
      titel={persoon.naam}
      intro={`${functieNaam(db, persoon)}, ${persoon.team}. ${cyclus ? `Cyclus ${cyclus.jaar}: ${faseLabel(cyclus.fase)}.` : 'Nog geen cyclus gestart.'}`}
      eisen="PC-03, PC-04, PC-05, PC-06, PC-07, PC-08, SM-09, RR-01"
      acties={
        <>
          <Status toon={comp.toon}>{comp.label}</Status>
          <Button appearance="outline" onClick={() => navigate('/team')}>Terug naar het overzicht</Button>
          <Button appearance="primary" onClick={() => navigate(`/toewijzen?persoon=${persoon.id}`)}>Wijs een item toe</Button>
        </>
      }
    >
      <Kaart titel="Begeleiding" variant="subtiel">
        <div className="rij rij--boven">
          <Field label="Leidinggevende" hint="Uit AFAS">
            <span>{naamVan(db, persoon.leidinggevendeId)}</span>
          </Field>
          <Field label="Mentor" hint={alsMentor ? undefined : 'Een nieuwe mentor ziet de lopende cyclus; de vorige niet meer.'}>
            {alsMentor || !cyclus ? (
              <span>{cyclus?.mentorId ? naamVan(db, cyclus.mentorId) : 'Geen mentor'}</span>
            ) : (
              <Select
                aria-label={`Mentor van ${persoon.naam}`}
                value={cyclus.mentorId ?? ''}
                onChange={(_, d) => {
                  muteer((x) => wijsMentorToe(x, persoon.id, d.value || null, ik.id));
                  meld(d.value ? `${naamVan(db, d.value)} is nu mentor van ${voornaam}. Beiden krijgen een melding.` : `${voornaam} heeft nu geen mentor.`);
                }}
              >
                <option value="">Geen mentor</option>
                {inDienst(db).filter((p) => p.id !== persoon.id).map((p) => (
                  <option key={p.id} value={p.id}>{p.naam}</option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      </Kaart>

      {openCycli(db, persoon.id).map((c) => {
        const stappen = cyclusstappen(db, c);
        const klaar = stappen.filter((s) => s.status === 'klaar').length;
        const teLaat = stappen.filter((s) => s.verplicht && s.status === 'te laat').length;
        return (
          <Kaart
            key={c.id}
            inklapbaar
            dicht={c.id !== cyclus?.id && klaar === stappen.length}
            titel={`Cyclus ${c.jaar}: ${faseLabel(c.fase)}`}
            extra={teLaat ? <Status toon="te-laat">{teLaat} te laat</Status> : <span className="klein gedempt">{klaar} van {stappen.length} stappen klaar</span>}
          >
            <Stappenlijst stappen={stappen} />
          </Kaart>
        );
      })}

      <Kaart titel="Leerdoelen">
        {doelen.length === 0 && <Leeg>Nog geen doelen opgesteld in deze cyclus.</Leeg>}
        {doelen.map((d) => {
          const v = doelVoortgang(db, d);
          return (
            <div className="kaart kaart--subtiel" key={d.id}>
              <div className="rij rij--tussen">
                <div className="rij">
                  <Label>{competentieNaam(db, d.competentieId)}</Label>
                  <span className="vet">{d.titel}</span>
                </div>
                <Status toon={doelToon(d.status)}>{d.status}</Status>
              </div>
              <span>{d.smartOmschrijving || 'Nog niet uitgewerkt.'}</span>
              <Voortgang pct={v.pct} label={d.afrondingscriterium} detail={`${v.gedaan} van ${v.nodig}`} />
              <span className="klein gedempt">Gekoppeld: {d.itemIds.map((i) => itemVan(db, i)?.titel).join(', ') || 'nog niets'}</span>
              {d.status === 'ter akkoord' && !alsMentor && (
                <>
                  <Field label="Opmerking voor de medewerker">
                    <Textarea rows={2} value={opmerking[d.id] ?? ''} onChange={(_, x) => setOpmerking((o) => ({ ...o, [d.id]: x.value }))} />
                  </Field>
                  <div className="rij">
                    <Button appearance="primary" onClick={() => beoordeel(d.id, true)}>Geef akkoord</Button>
                    <Button appearance="outline" disabled={!(opmerking[d.id] ?? '').trim()} onClick={() => beoordeel(d.id, false)}>Stuur terug met opmerking</Button>
                  </div>
                </>
              )}
              {d.status === 'ter akkoord' && alsMentor && <span className="klein gedempt">Bespreek dit doel met je mentee; de leidinggevende geeft akkoord.</span>}
            </div>
          );
        })}
      </Kaart>

      {functie && (
        <Kaart inklapbaar titel="Functie en loopbaan" extra={<Label>{functie.loopbaanniveau} · {functie.discipline}</Label>}>
          {loopbaan.length > 1 && <Looppad pad={loopbaan} huidigId={functie.id} richtingId={loopbaanprofielVan(db, persoon.id)?.doelFunctieId} richtingLabel={`Richting van ${voornaam}`} />}
          <span>
            {richting.functie
              ? richting.vastgelegd
                ? `${voornaam} heeft ${richting.functie.naam} vastgelegd als richting.`
                : `${voornaam} heeft geen richting vastgelegd. De volgende stap in het pad is ${richting.functie.naam}.`
              : 'Voor deze functie is geen pad vastgelegd.'}
          </span>
          <Tabel koppen={['Competentie', 'Functie vraagt', 'Eigen inschatting', 'Doel in deze cyclus', 'Afgerond']}>
            {functie.competentieIds.map((id) => {
              const beeld = competentiebeeld(db, persoon, id);
              return (
                <tr key={id}>
                  <td className="vet">{competentieNaam(db, id)}</td>
                  <td>
                    <div>{niveauNaam(functie.niveaus[id])}</div>
                    <Niveaumeter niveau={functie.niveaus[id]} label="Functie vraagt" />
                  </td>
                  <td>
                    {beeld.inschatting ? (
                      <>
                        <div>{niveauNaam(beeld.inschatting.niveau)}</div>
                        {beeld.inschatting.toelichting && <div className="klein gedempt">{beeld.inschatting.toelichting}</div>}
                      </>
                    ) : (
                      <span className="gedempt">Niet ingevuld</span>
                    )}
                  </td>
                  <td>{beeld.doelen.map((d) => d.titel).join(', ') || <span className="gedempt">Geen doel</span>}</td>
                  <td className="getal">{beeld.afgerond.length}</td>
                </tr>
              );
            })}
          </Tabel>
          {richting.functie && (
            <div className="kaart kaart--subtiel">
              <span className="vet">Wat {richting.functie.naam} meer vraagt</span>
              {namen('nieuw') && <span className="klein">Komt erbij: {namen('nieuw')}</span>}
              {namen('zwaarder') && <span className="klein">Wordt zwaarder: {namen('zwaarder')}</span>}
              <Eisenlijst db={db} functie={richting.functie} persoon={persoon} />
            </div>
          )}
          <span className="klein gedempt">
            Een hulpmiddel voor het gesprek. De inschatting is van {voornaam} zelf; de beoordeling en de ontwikkelscores staan in AFAS.
          </span>
        </Kaart>
      )}

      <div className="raster raster--2">
        <Kaart inklapbaar titel="Feedback">
          {feedback.length === 0 && <Leeg>Nog geen feedback gevraagd.</Leeg>}
          <ul className="regels">
            {feedback.map((f) => (
              <li key={f.id}>
                <div className="stapel stapel--krap">
                  <span className="vet">Van {naamVan(db, f.gevraagdAanId)}</span>
                  <span className="klein gedempt">{RONDENAAM[f.ronde]} {jaarVan(f.cyclusId)}</span>
                  {f.status === 'beantwoord' ? f.antwoorden.map((a, i) => <span className="klein" key={i}>{a}</span>) : <span className="klein gedempt">Nog niet beantwoord</span>}
                </div>
                <Status toon={f.status === 'beantwoord' ? 'goed' : 'info'}>{f.status}</Status>
              </li>
            ))}
          </ul>
        </Kaart>

        <Kaart inklapbaar titel="Zelfreflectie">
          {reflecties.length === 0 && <Leeg>{voornaam} heeft nog geen zelfreflectie ingediend.</Leeg>}
          {reflecties.map((z) => (
            <div className="stapel stapel--krap" key={z.id}>
              <span className="vet">Voor het {GESPREKSNAAM[z.moment].toLowerCase()} {jaarVan(z.cyclusId)}</span>
              <span className="klein gedempt">Ingediend op {fmtDatum(z.ingediendOp)}</span>
              {REFLECTIEVRAGEN[z.moment].map((vraag, i) => (
                <div key={vraag}>
                  <div className="klein gedempt">{vraag}</div>
                  <div className="klein">{z.antwoorden[i]}</div>
                </div>
              ))}
            </div>
          ))}
        </Kaart>
      </div>

      <Kaart inklapbaar titel="Gesprekken" extra={<span className="klein gedempt">Jij legt het verslag vast, {voornaam} bevestigt</span>}>
        {gesprekken.length === 0 && <Leeg>Nog geen gesprekken gepland. Plan een gesprek vanuit het teamoverzicht.</Leeg>}
        {gesprekken.map((g) => {
          const gesprekCyclus = db.cycli.find((c) => c.id === g.cyclusId);
          const tekst = verslag[g.id] ?? g.verslag;
          const bevestigd = verslagBevestigd(db, g);
          const komt = !!g.datum && dagenTot(g.datum) > 0;
          return (
            <div className="kaart kaart--subtiel" key={g.id}>
              <div className="rij rij--tussen">
                <span className="vet">{GESPREKSNAAM[g.type]} {gesprekCyclus?.jaar}</span>
                <Status toon={bevestigd ? 'goed' : g.verslag || !komt ? 'let-op' : 'info'}>
                  {bevestigd
                    ? `Gehouden op ${fmtDatum(g.datum)}, verslag bevestigd`
                    : g.verslag
                      ? `Verslag wacht op bevestiging van ${voornaam}`
                      : komt
                        ? `Gepland op ${fmtDatum(g.datum)}`
                        : `Gehouden op ${fmtDatum(g.datum)}, verslag nog vastleggen`}
                </Status>
              </div>
              {g.voorbereiding && (
                <div>
                  <div className="klein gedempt">Voorbereiding van {voornaam}</div>
                  <div className="klein">{g.voorbereiding}</div>
                </div>
              )}
              <Field
                label="Verslag"
                hint={g.bevestigdOp ? `Bevestigd door ${voornaam} op ${fmtDatum(g.bevestigdOp)}. Als je het verslag aanpast, vraagt het platform opnieuw om bevestiging.` : undefined}
              >
                <Textarea rows={3} value={tekst} onChange={(_, x) => setVerslag((v) => ({ ...v, [g.id]: x.value }))} />
              </Field>
              <div className="rij">
                <Button
                  appearance={g.verslag ? 'outline' : 'primary'}
                  disabled={!tekst.trim() || tekst === g.verslag}
                  onClick={() => {
                    muteer((d) => legVerslagVast(d, g.id, tekst.trim(), ik.id));
                    meld(`Het verslag is vastgelegd. ${voornaam} krijgt een melding om het te bevestigen.`);
                  }}
                >
                  {g.verslag ? 'Pas het verslag aan' : 'Leg het verslag vast'}
                </Button>
                {g.verslag && <span className="klein gedempt">Vastgelegd door {naamVan(db, g.vastgelegdDoor)}</span>}
                {g.type === 'eind' && gesprekCyclus && (
                  gesprekCyclus.beoordelingAfgerond ? (
                    <Status toon="goed">Beoordeling in AFAS afgerond</Status>
                  ) : !alsMentor && g.verslag ? (
                    <Button
                      appearance="outline"
                      onClick={() => {
                        muteer((d) => zetBeoordelingAfgerond(d, gesprekCyclus.id, ik.id));
                        meld('In het platform komt deze status uit AFAS. In de mock-up is de beoordeling nu afgerond.', 'info');
                      }}
                    >
                      Zet de beoordeling in AFAS op afgerond (simulatie)
                    </Button>
                  ) : (
                    <Status toon="neutraal">Beoordeling in AFAS nog niet afgerond</Status>
                  )
                )}
              </div>
              {g.type === 'eind' && gesprekCyclus && (
                <div className="stapel">
                  <div>
                    <div className="vet">Uitkomst per leerdoel</div>
                    <div className="klein gedempt">
                      {alsMentor
                        ? 'De leidinggevende legt na het gesprek per doel vast of het is behaald.'
                        : `Leg na het gesprek per doel vast of het is behaald. ${voornaam} krijgt een melding. Een doel dat niet is behaald, kan als concept mee naar ${gesprekCyclus.jaar + 1}.`}
                    </div>
                  </div>
                  {db.leerdoelen.filter((d) => d.cyclusId === gesprekCyclus.id).length === 0 && <span className="klein gedempt">Geen doelen in deze cyclus.</span>}
                  {db.leerdoelen.filter((d) => d.cyclusId === gesprekCyclus.id).map((d) => (
                    <Doeluitkomst key={`${d.id}-${d.status}`} doel={d} jaar={gesprekCyclus.jaar} magVastleggen={!alsMentor && gesprekCyclus.fase !== 'afgerond'} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </Kaart>

      <Kaart inklapbaar titel="Toewijzingen en activiteiten">
        <Tabel koppen={['Item', 'Soort', 'Deadline', 'Status']}>
          {toewijzingen.map((t) => {
            const s = termijnstatus(t);
            return (
              <tr key={t.id}>
                <td className="vet">{itemVan(db, t.itemId)?.titel}</td>
                <td>{t.verplicht ? 'Verplicht' : 'Aanbevolen'} ({t.bron})</td>
                <td>{fmtDatum(t.deadline)}</td>
                <td><Status toon={termijnToon(s)}>{termijnLabel(s)}</Status></td>
              </tr>
            );
          })}
        </Tabel>
        <h3 className="vet">Afgerond</h3>
        {records.length === 0 && <Leeg>Nog niets afgerond.</Leeg>}
        <ul className="regels">
          {records.slice(0, 6).map((r) => (
            <li key={r.id}>
              <span>{r.titel}</span>
              <span className="klein gedempt">
                {fmtDatum(r.datum)} · {r.duur} uur
                {heeftBewijs(r) && <> · <Link to={certificaatPad(r.id)}>Bekijk het bewijs</Link></>}
              </span>
            </li>
          ))}
        </ul>
      </Kaart>

      {studies.map((studie) => {
        const signalen = studieSignalen(db, studie);
        const vakken = db.studievakken.filter((v) => v.studieId === studie.id);
        return (
          <Kaart key={studie.id} titel={`Studie: ${studie.opleiding}`} extra={<span className="klein gedempt">{studie.instelling} · verwacht einde {fmtDatum(studie.verwachtEind)}</span>}>
            <div className="rij">
              {signalen.length === 0 ? <Status toon="goed">Geen signalen</Status> : signalen.map((s) => <Status key={s} toon="te-laat">{s}</Status>)}
            </div>
            {studie.leerdoelId && <span className="klein">Telt mee voor het doel: {db.leerdoelen.find((d) => d.id === studie.leerdoelId)?.titel}</span>}
            {vakken.length > 0 && (
              <Tabel koppen={['Vak', 'Status', 'Poging', 'Resultaat']}>
                {vakken.map((v) => (
                  <tr key={v.id}>
                    <td>{v.naam}</td>
                    <td>{v.status}</td>
                    <td>{pogingLabel(v.poging)}</td>
                    <td>{v.resultaat ?? ''}</td>
                  </tr>
                ))}
              </Tabel>
            )}
          </Kaart>
        );
      })}
    </Pagina>
  );
}
