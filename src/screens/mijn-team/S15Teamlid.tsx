import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Field, Textarea } from '@fluentui/react-components';
import { Kaart, Label, Leeg, Pagina, Status, Tabel, Voortgang } from '../../components/ui';
import { fmtDatum } from '../../lib/datum';
import { beoordeelDoel } from '../../state/acties';
import {
  actieveCyclus, competentieNaam, compliance, doelToon, doelVoortgang, faseLabel, functieNaam, itemVan, naamVan, pogingLabel, studieSignalen,
  teamVan, termijnLabel, termijnstatus, termijnToon, toewijzingenVan,
} from '../../state/selectors';
import { certificaatPad, heeftBewijs } from '../../state/certificaten';
import { useApp } from '../../state/store';
import { GESPREKSNAAM } from '../mijn-university/S05Gesprekken';

export function S15Teamlid() {
  const { persoonId } = useParams();
  const { db, ik, rol, muteer, meld } = useApp();
  const navigate = useNavigate();
  const [opmerking, setOpmerking] = useState<Record<string, string>>({});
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
  const toewijzingen = toewijzingenVan(db, persoon.id);
  const records = db.leerrecords.filter((r) => r.persoonId === persoon.id).sort((a, b) => b.datum.localeCompare(a.datum));
  const studies = db.studies.filter((x) => x.persoonId === persoon.id);
  const comp = compliance(db, persoon.id);

  const beoordeel = (doelId: string, akkoord: boolean) => {
    muteer((d) => beoordeelDoel(d, doelId, akkoord, opmerking[doelId] ?? '', ik.id));
    meld(akkoord ? 'Het doel is akkoord. De medewerker krijgt een melding.' : 'Het doel is teruggestuurd met je opmerking.');
  };

  return (
    <Pagina
      id="S15"
      titel={persoon.naam}
      intro={`${functieNaam(db, persoon)}, ${persoon.team}. ${cyclus ? `Cyclus ${cyclus.jaar}: ${faseLabel(cyclus.fase)}.` : 'Nog geen cyclus gestart.'}`}
      eisen="PC-03, PC-08, SM-09, RR-01"
      acties={
        <>
          <Status toon={comp.toon}>{comp.label}</Status>
          <Button appearance="outline" onClick={() => navigate('/team')}>Terug naar het overzicht</Button>
          <Button appearance="primary" onClick={() => navigate(`/toewijzen?persoon=${persoon.id}`)}>Wijs een item toe</Button>
        </>
      }
    >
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

      <div className="raster raster--2">
        <Kaart inklapbaar titel="Feedback">
          {feedback.length === 0 && <Leeg>Nog geen feedback gevraagd.</Leeg>}
          <ul className="regels">
            {feedback.map((f) => (
              <li key={f.id}>
                <div className="stapel stapel--krap">
                  <span className="vet">Van {naamVan(db, f.gevraagdAanId)}</span>
                  {f.status === 'beantwoord' ? f.antwoorden.map((a, i) => <span className="klein" key={i}>{a}</span>) : <span className="klein gedempt">Nog niet beantwoord</span>}
                </div>
                <Status toon={f.status === 'beantwoord' ? 'goed' : 'info'}>{f.status}</Status>
              </li>
            ))}
          </ul>
        </Kaart>

        <Kaart inklapbaar titel="Gesprekken">
          {gesprekken.length === 0 && <Leeg>Nog geen gesprekken gepland.</Leeg>}
          <ul className="regels">
            {gesprekken.map((g) => (
              <li key={g.id}>
                <div className="stapel stapel--krap">
                  <span className="vet">{GESPREKSNAAM[g.type]}</span>
                  <span className="klein gedempt">{g.verslag || 'Nog geen verslag'}</span>
                </div>
                <span className="klein">{fmtDatum(g.datum)}</span>
              </li>
            ))}
          </ul>
        </Kaart>
      </div>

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
