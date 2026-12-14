import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { ItemKaart } from '../../components/ItemKaart';
import { Carrousel, Kaart, Label, Leeg, Pagina, Ring, Status, Teller } from '../../components/ui';
import { fmtDatum, fmtMoment, fmtTermijn, isVandaag, VANDAAG } from '../../lib/datum';
import {
  actieveCyclus, competentieNaam, doelVoortgang, heeftAfgerond, itemVan, matchendeItems, mijnSessies, naamVan, openTaken,
  studieActueel, termijnLabel, termijnstatus, termijnToon,
} from '../../state/selectors';
import { cyclustaken } from '../../state/cyclus';
import { useApp } from '../../state/store';

export function S01Start() {
  const { db, ik } = useApp();
  const navigate = useNavigate();
  const taken = openTaken(db, ik.id);
  const cyclus = actieveCyclus(db, ik.id);
  const doelen = cyclus ? db.leerdoelen.filter((d) => d.cyclusId === cyclus.id) : [];
  const sessies = mijnSessies(db, ik.id).filter((x) => x.sessie.start.slice(0, 10) >= VANDAAG && x.inschrijving.status !== 'afgerond');
  const feedback = db.feedbackverzoeken.filter((f) => f.gevraagdAanId === ik.id && f.status === 'open');
  // Verplichte stappen uit de cyclus waar je nu zelf iets voor moet doen (PC-08).
  const stappen = cyclustaken(db, ik.id);
  const aantalTaken = taken.length + feedback.length + stappen.length;
  const studies = db.studies.filter((x) => x.persoonId === ik.id);
  const peUren = db.leerrecords.filter((r) => r.persoonId === ik.id && r.peRelevant && r.datum.startsWith('2026')).reduce((som, r) => som + r.duur, 0);

  const aanbevolen = doelen
    .flatMap((d) => matchendeItems(db, d.competentieId, ik).map((item) => ({ item, doel: d })))
    .filter((x, i, alle) => !x.doel.itemIds.includes(x.item.id) && !heeftAfgerond(db, ik.id, x.item.id) && alle.findIndex((y) => y.item.id === x.item.id) === i)
    .slice(0, 8);
  const voortgangen = doelen.map((d) => doelVoortgang(db, d).pct);
  const gemiddeld = voortgangen.length ? Math.round(voortgangen.reduce((som, p) => som + p, 0) / voortgangen.length) : 0;
  const verplichtOpen = taken.filter((t) => t.verplicht).length + stappen.length;

  return (
    <Pagina
      hero
      id="S01"
      titel={`Wat ga je vandaag leren, ${ik.naam.split(' ')[0]}?`}
      intro="Je taken, je doelen en je komende sessies op één plek. Verplichte items staan bovenaan."
      eisen="LO-16, LO-19, PC-08, TW-02"
      heroInhoud={
        <div className="herocijfers">
          <div className="herocijfer">
            <span className="herocijfer__getal"><Teller waarde={aantalTaken} /></span>
            <span className="klein">open taken, waarvan {verplichtOpen} verplicht</span>
          </div>
          <Link className="herocijfer" to="/ontwikkeling">
            <Ring pct={gemiddeld} grootte={56} label="Gemiddelde voortgang op je doelen" />
            <span className="klein">gemiddelde voortgang op {doelen.length} {doelen.length === 1 ? 'doel' : 'doelen'}</span>
          </Link>
          <Link className="herocijfer" to="/agenda">
            <span className="herocijfer__getal"><Teller waarde={sessies.length} /></span>
            <span className="klein">{sessies.length === 1 ? 'sessie' : 'sessies'} gepland{sessies[0] ? `, eerstvolgende ${fmtDatum(sessies[0].sessie.start)}` : ''}</span>
          </Link>
        </div>
      }
    >
      <div className="raster raster--zij">
        <Kaart titel="Je takenlijst" extra={<span className="klein gedempt">{aantalTaken} open</span>}>
          {aantalTaken === 0 && <Leeg>Je bent helemaal bij. Ontdek wat je nog meer kunt leren.</Leeg>}
          <ul className="regels">
            {taken.map((t) => {
              const item = itemVan(db, t.itemId)!;
              const status = termijnstatus(t);
              return (
                <li key={t.id}>
                  <div className="stapel stapel--krap">
                    <div className="rij">
                      <Label verplicht={t.verplicht}>{t.verplicht ? 'Verplicht' : 'Aanbevolen'}</Label>
                      <Link to={item.type === 'leerlijn' ? `/ontdekken/leerlijn/${item.id}` : `/ontdekken/item/${item.id}`} className="vet">{item.titel}</Link>
                    </div>
                    <div className="rij klein">
                      <Status toon={termijnToon(status)}>{termijnLabel(status)}</Status>
                      {t.deadline && <span className="gedempt">Deadline {fmtDatum(t.deadline)} ({fmtTermijn(t.deadline)})</span>}
                      {t.toegewezenDoorId && <span className="gedempt">Van {naamVan(db, t.toegewezenDoorId)}</span>}
                    </div>
                  </div>
                  <Button appearance={t.verplicht ? 'primary' : 'outline'} size="small" onClick={() => navigate(item.type === 'leerlijn' ? `/ontdekken/leerlijn/${item.id}` : `/ontdekken/item/${item.id}`)}>
                    {t.status === 'gestart' ? 'Ga verder' : 'Start'}
                  </Button>
                </li>
              );
            })}
            {stappen.map((stap) => (
              <li key={`${stap.cyclusId}-${stap.id}`}>
                <div className="stapel stapel--krap">
                  <div className="rij">
                    <Label verplicht>Cyclus {stap.jaar}</Label>
                    <Link to={stap.actie!.pad} className="vet">{stap.actie!.tekst}</Link>
                  </div>
                  <div className="rij klein">
                    <Status toon={stap.status === 'te laat' ? 'te-laat' : 'info'}>{stap.status === 'te laat' ? 'Te laat' : 'Open'}</Status>
                    <span className="gedempt">Uiterlijk {fmtDatum(stap.termijn)} ({fmtTermijn(stap.termijn)})</span>
                  </div>
                </div>
                <Button appearance="primary" size="small" onClick={() => navigate(stap.actie!.pad)}>{stap.actie!.knop}</Button>
              </li>
            ))}
            {feedback.map((f) => (
              <li key={f.id}>
                <div className="stapel stapel--krap">
                  <div className="rij">
                    <Label>Feedback</Label>
                    <Link to="/ontwikkeling/feedback" className="vet">Geef feedback aan {naamVan(db, f.aanvragerId)}</Link>
                  </div>
                  <span className="klein gedempt">Vóór {fmtDatum(f.deadline)}</span>
                </div>
                <Button appearance="outline" size="small" onClick={() => navigate('/ontwikkeling/feedback')}>Geef feedback</Button>
              </li>
            ))}
          </ul>
        </Kaart>

        <div className="stapel">
          <Kaart titel="Komende sessies">
            {sessies.length === 0 && <Leeg>Je hebt geen sessies gepland.</Leeg>}
            <ul className="regels">
              {sessies.slice(0, 3).map(({ sessie }) => (
                <li key={sessie.id}>
                  <div className="stapel stapel--krap">
                    <Link to="/agenda" className="vet">{sessie.titel}</Link>
                    <span className="klein gedempt">{fmtMoment(sessie.start, sessie.eind)} · {sessie.locatie}</span>
                  </div>
                  {isVandaag(sessie.start) && (
                    <Button appearance="primary" size="small" onClick={() => navigate(`/check-in/${sessie.id}`)}>Check in</Button>
                  )}
                </li>
              ))}
            </ul>
            <Link to="/agenda" className="klein">Bekijk je agenda</Link>
          </Kaart>

          {ik.pePlichtig && (
            <Kaart titel="PE-status 2026">
              <div className="kpi">{peUren} uur</div>
              <Status toon="let-op">Reflectieverslag nog open, deadline 31 jan 2027</Status>
              <Link to="/leerdossier" className="klein">Open je PE-overzicht</Link>
            </Kaart>
          )}

          {studies.map((studie) => (
            <Kaart titel="Je studie" key={studie.id}>
              <div className="vet">{studie.opleiding}</div>
              <span className="klein gedempt">{studie.instelling}</span>
              {studie.status === 'actief' ? (
                <Status toon={studieActueel(db, studie) ? 'goed' : 'te-laat'}>
                  {studieActueel(db, studie) ? 'Voortgang actueel' : `Niet actueel sinds ${fmtDatum(studie.laatsteUpdate)}`}
                </Status>
              ) : (
                <Status toon="info">{studie.status}</Status>
              )}
              <Link to="/studies" className="klein">Werk je voortgang bij</Link>
            </Kaart>
          ))}
        </div>
      </div>

      <Kaart titel="Voortgang op je doelen" extra={cyclus && <span className="klein gedempt">Cyclus {cyclus.jaar}</span>}>
        {doelen.length === 0 && <Leeg>Je hebt nog geen doelen voor deze cyclus. Kies één of twee competenties om aan te werken.</Leeg>}
        <div className="raster raster--2">
          {doelen.map((d) => {
            const v = doelVoortgang(db, d);
            return (
              <Link to={`/ontwikkeling/doel/${d.id}`} className="kaart kaart--klik" key={d.id}>
                <div className="rij" style={{ flexWrap: 'nowrap' }}>
                  <Ring pct={v.pct} label={d.titel} />
                  <div className="stapel stapel--krap">
                    <span className="klein gedempt">{competentieNaam(db, d.competentieId)}</span>
                    <span className="vet">{d.titel}</span>
                    <span className="klein">{v.gedaan} van {v.nodig} activiteiten afgerond</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
        <div>
          <Button appearance="outline" onClick={() => navigate('/ontwikkeling')}>Open je ontwikkeling</Button>
        </div>
      </Kaart>

      {aanbevolen.length > 0 && (
        <Carrousel titel="Aanbevolen voor jou" extra={<Link to="/ontdekken" className="klein">Bekijk alles</Link>}>
          {aanbevolen.map(({ item, doel }) => (
            <ItemKaart key={item.id} item={item} reden={`Past bij je doel: ${competentieNaam(db, doel.competentieId)}`} />
          ))}
        </Carrousel>
      )}
    </Pagina>
  );
}
