import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { Stappenlijst } from '../../components/Cyclus';
import { Kaart, Label, Leeg, Melding, Pagina, Ring, Status } from '../../components/ui';
import { fmtDatum } from '../../lib/datum';
import { cyclusstappen, openCycli, regelsVoor, termijnVan } from '../../state/cyclus';
import { actieveCyclus, competentieNaam, doelToon, doelVoortgang, FASEN, naamVan } from '../../state/selectors';
import { doelfunctieVan, functieVan, LOOPBAAN_PAD } from '../../state/loopbaan';
import { useApp } from '../../state/store';

export function S02Ontwikkeling() {
  const { db, ik } = useApp();
  const navigate = useNavigate();
  const cyclus = actieveCyclus(db, ik.id);

  if (!cyclus) {
    return (
      <Pagina id="S02" titel="Mijn ontwikkeling" eisen="PC-01 t/m PC-06">
        <Leeg>Voor jou is nog geen cyclus gestart. HR zet de cyclus per jaar klaar.</Leeg>
      </Pagina>
    );
  }

  const doelen = db.leerdoelen.filter((d) => d.cyclusId === cyclus.id);
  const faseIndex = FASEN.findIndex((f) => f.id === cyclus.fase);
  const stappen = cyclusstappen(db, cyclus);
  const klaar = stappen.filter((s) => s.status === 'klaar').length;
  // Een eerdere cyclus die nog niet is afgesloten, meestal het evaluatiegesprek van vorig jaar.
  const eerdere = openCycli(db, ik.id).filter((c) => c.id !== cyclus.id);
  const functie = functieVan(db, ik.functieId);
  const stap = doelfunctieVan(db, ik);

  return (
    <Pagina
      id="S02"
      titel="Waar wil jij dit jaar in groeien?"
      intro={`Je cyclus ${cyclus.jaar}: van startgesprek en doelen naar feedback, voortgang en evaluatie. Hieronder zie je per stap wat klaar is en wat je nog moet doen. De formele beoordeling blijft in AFAS.`}
      eisen="PC-01, PC-02, PC-03, PC-04, PC-05, PC-06, PC-08"
      acties={
        <>
          <Button appearance="outline" onClick={() => navigate('/ontwikkeling/feedback')}>Vraag feedback</Button>
          <Button appearance="outline" onClick={() => navigate('/ontwikkeling/gesprekken')}>Bereid je gesprek voor</Button>
          <Button appearance="primary" onClick={() => navigate('/ontwikkeling/doel/nieuw')}>Voeg een doel toe</Button>
        </>
      }
    >
      {eerdere.map((c) => {
        const open = cyclusstappen(db, c).filter((s) => s.status !== 'klaar');
        return (
          <Kaart key={c.id} titel={`Cyclus ${c.jaar}: nog af te ronden`} extra={<Status toon={open.some((s) => s.status === 'te laat') ? 'te-laat' : 'info'}>{open.length} {open.length === 1 ? 'stap' : 'stappen'} open</Status>}>
            <Stappenlijst stappen={open} metActies />
          </Kaart>
        );
      })}

      <Kaart titel={`Cyclus ${cyclus.jaar}`} extra={
          <span className="klein gedempt">
            {[cyclus.mentorId && `Mentor: ${naamVan(db, cyclus.mentorId)}`, cyclus.leidinggevendeId && `Leidinggevende: ${naamVan(db, cyclus.leidinggevendeId)}`].filter(Boolean).join(' · ')}
          </span>
        }>
        <ol className="tijdlijn">
          {FASEN.map((f, i) => (
            <li key={f.id} className={i < faseIndex ? 'klaar' : i === faseIndex ? 'nu' : ''}>
              <strong>{f.label}</strong>
              {/* Termijnen die HR voor dit cyclusjaar heeft ingesteld (PC-01). */}
              <span className="gedempt">uiterlijk {fmtDatum(termijnVan(db, cyclus, f.id))}</span>
            </li>
          ))}
        </ol>
      </Kaart>

      <Kaart inklapbaar titel="Stap voor stap" extra={<span className="klein gedempt">{klaar} van {stappen.length} klaar</span>}>
        <Stappenlijst stappen={stappen} metActies />
        {regelsVoor(db, ik.id).uitzondering && (
          <span className="klein">Voor jou gelden de afwijkende regels van de groep {regelsVoor(db, ik.id).uitzondering}.</span>
        )}
        <span className="klein gedempt">
          Je krijgt een herinnering vóór elke termijn. Je mentor en leidinggevende zien welke stappen openstaan. Een gesprek gaat altijd door, ook als er nog iets ontbreekt.
        </span>
      </Kaart>

      {doelen.length > 2 && (
        <Melding toon="let-op">Je hebt {doelen.length} doelen. Kies er bij voorkeur één of twee, zodat je er echt aan toekomt.</Melding>
      )}

      <div className="stapel">
        <h2 className="subheading">Je leerdoelen</h2>
        {doelen.length === 0 && <Leeg>Je hebt nog geen doelen. Kies een competentie uit je functie en maak je doel concreet.</Leeg>}
        <div className="raster raster--2">
          {doelen.map((d) => {
            const v = doelVoortgang(db, d);
            return (
              <Link to={`/ontwikkeling/doel/${d.id}`} className="kaart kaart--klik" key={d.id}>
                <div className="rij rij--tussen">
                  <Label>{competentieNaam(db, d.competentieId)}</Label>
                  <Status toon={doelToon(d.status)}>{d.status}</Status>
                </div>
                <div className="rij rij--boven" style={{ flexWrap: 'nowrap' }}>
                  <Ring pct={v.pct} grootte={84} label={d.titel} />
                  <div className="stapel stapel--krap">
                    <span className="subheading">{d.titel}</span>
                    <span className="klein gedempt">{d.smartOmschrijving || 'Nog niet uitgewerkt. Maak je doel concreet en stuur het ter akkoord.'}</span>
                  </div>
                </div>
                <span className="klein">{d.afrondingscriterium}: {v.gedaan} van {v.nodig}</span>
                <span className="klein gedempt">
                  {d.itemIds.length} gekoppelde {d.itemIds.length === 1 ? 'activiteit' : 'activiteiten'}{d.isPeDoel ? ' · PE-doel' : ''}{d.voortgezetVan ? ' · meegenomen uit je vorige cyclus' : ''}
                </span>
                {d.opmerkingLeidinggevende && <span className="klein">Opmerking leidinggevende: {d.opmerkingLeidinggevende}</span>}
              </Link>
            );
          })}
        </div>
      </div>

      {functie && (
        <Link to={LOOPBAAN_PAD} className="kaart kaart--klik">
          <div className="rij rij--tussen">
            <span className="subheading">Je functie en loopbaan</span>
            <Label>{functie.loopbaanniveau}</Label>
          </div>
          <span>
            {functie.naam}: {functie.competentieIds.length} competenties.{' '}
            {stap.functie ? `${stap.vastgelegd ? 'Je richting' : 'Volgende stap in je pad'}: ${stap.functie.naam}.` : 'Voor je functie is geen pad vastgelegd.'}
          </span>
          <span className="klein gedempt">Bekijk wat je functie vraagt en leg een volgende functie ernaast.</span>
        </Link>
      )}

    </Pagina>
  );
}
