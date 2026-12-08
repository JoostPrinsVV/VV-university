import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Field, Textarea } from '@fluentui/react-components';
import { Kaart, Leeg, Pagina, Status, Voortgang } from '../../components/ui';
import { fmtMoment, isVandaag } from '../../lib/datum';
import { checkIn, evalueer } from '../../state/acties';
import { doelVoortgang, doelenVan, inschrijvingVan, itemVan, mijnSessies } from '../../state/selectors';
import { certificaatPad, laatsteBewijs } from '../../state/certificaten';
import { useApp } from '../../state/store';

const VRAGEN = [
  { id: 'inhoud', label: 'Hoe waardeer je de inhoud?' },
  { id: 'docent', label: 'Hoe waardeer je de docent?' },
  { id: 'toepasbaarheid', label: 'Hoe goed kun je dit toepassen in je werk?' },
] as const;

type Scores = { inhoud: number; docent: number; toepasbaarheid: number };

/** Mobiel-eerst: QR-check-in en korte evaluatie per sessie. */
export function S10CheckIn() {
  const { sessieId } = useParams();
  const { db, ik, muteer, meld } = useApp();
  const navigate = useNavigate();
  const [scores, setScores] = useState<Scores>({ inhoud: 0, docent: 0, toepasbaarheid: 0 });
  const [opmerkingen, setOpmerkingen] = useState('');

  const sessie = db.sessies.find((x) => x.id === sessieId);
  const inschrijving = sessie && inschrijvingVan(db, sessie.id, ik.id);
  const evaluatie = sessie && db.evaluaties.find((e) => e.sessieId === sessie.id && e.persoonId === ik.id);

  if (!sessie) {
    const mijn = mijnSessies(db, ik.id);
    const vandaag = mijn.filter((x) => isVandaag(x.sessie.start) && x.inschrijving.status !== 'afgerond' && x.inschrijving.status !== 'wachtlijst');
    const openEvaluaties = mijn.filter(
      (x) => x.inschrijving.aanwezig && !isVandaag(x.sessie.start) && !db.evaluaties.some((e) => e.sessieId === x.sessie.id && e.persoonId === ik.id),
    );
    return (
      <div className="smal">
        <Pagina id="S10" titel="Check in bij je sessie" intro="Scan op locatie de QR-code en vul na afloop de korte evaluatie in." eisen="LO-11, LO-12">
          <Kaart titel="Vandaag">
            {vandaag.length === 0 && <Leeg>Je hebt vandaag geen sessies. <Link to="/agenda">Bekijk je agenda</Link>.</Leeg>}
            <ul className="regels">
              {vandaag.map(({ sessie: x, inschrijving: i }) => (
                <li key={x.id}>
                  <div className="stapel stapel--krap">
                    <span className="vet">{x.titel}</span>
                    <span className="klein gedempt">{fmtMoment(x.start, x.eind)}</span>
                  </div>
                  <Button appearance="primary" onClick={() => navigate(`/check-in/${x.id}`)}>{i.aanwezig ? 'Evalueer' : 'Check in'}</Button>
                </li>
              ))}
            </ul>
          </Kaart>
          {openEvaluaties.length > 0 && (
            <Kaart titel="Evaluaties die nog openstaan">
              <ul className="regels">
                {openEvaluaties.map(({ sessie: x }) => (
                  <li key={x.id}>
                    <span className="vet">{x.titel}</span>
                    <Button appearance="outline" onClick={() => navigate(`/check-in/${x.id}`)}>Evalueer</Button>
                  </li>
                ))}
              </ul>
            </Kaart>
          )}
        </Pagina>
      </div>
    );
  }

  const item = itemVan(db, sessie.itemId);
  const doel = doelenVan(db, ik.id).find((d) => d.itemIds.includes(sessie.itemId));
  const bewijs = laatsteBewijs(db, ik.id, sessie.itemId);
  const compleet = scores.inhoud > 0 && scores.docent > 0 && scores.toepasbaarheid > 0;

  return (
    <div className="smal">
      <Pagina id="S10" titel={sessie.titel} intro={`${fmtMoment(sessie.start, sessie.eind)} · ${sessie.locatie}`} eisen="LO-11, LO-12, LO-17, LO-18">
        {!inschrijving && (
          <Kaart>
            <Leeg>Je bent niet ingeschreven voor deze sessie. <Link to={`/ontdekken/item/${sessie.itemId}`}>Schrijf je eerst in</Link>.</Leeg>
          </Kaart>
        )}

        {inschrijving && !inschrijving.aanwezig && (
          <Kaart titel="Stap 1 van 2: check in">
            <div className="qr" aria-hidden="true">QR-code op het scherm in de zaal</div>
            <p className="gedempt">Scan de QR-code op locatie. Zo is je aanwezigheid direct geregistreerd.</p>
            <Button
              appearance="primary"
              size="large"
              onClick={() => {
                muteer((d) => checkIn(d, sessie.id, ik.id));
                meld('Je bent ingecheckt.');
              }}
            >
              Scan de QR-code (simulatie)
            </Button>
          </Kaart>
        )}

        {inschrijving?.aanwezig && !evaluatie && (
          <>
            <Status toon="goed">Je bent ingecheckt</Status>
            <Kaart titel="Stap 2 van 2: evalueer de sessie">
              {item?.evaluatieVerplicht && <span className="klein gedempt">De evaluatie is verplicht. Daarna krijg je je deelnamebewijs.</span>}
              {VRAGEN.map((vraag) => (
                <div className="stapel stapel--krap" key={vraag.id}>
                  <span id={`vraag-${vraag.id}`}>{vraag.label}</span>
                  <div className="scores" role="group" aria-labelledby={`vraag-${vraag.id}`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" aria-pressed={scores[vraag.id] === n} onClick={() => setScores((s) => ({ ...s, [vraag.id]: n }))}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <Field label="Wat wil je nog kwijt?">
                <Textarea value={opmerkingen} onChange={(_, d) => setOpmerkingen(d.value)} />
              </Field>
              <Button
                appearance="primary"
                size="large"
                disabled={!compleet}
                onClick={() => {
                  muteer((d) => evalueer(d, sessie.id, ik.id, scores, opmerkingen));
                  meld('Bedankt voor je evaluatie. Je deelnamebewijs staat klaar.');
                }}
              >
                Verstuur je evaluatie
              </Button>
            </Kaart>
          </>
        )}

        {evaluatie && (
          <Kaart titel="Je bent klaar" variant="inverse">
            <p>Je aanwezigheid en evaluatie zijn vastgelegd. Je deelnamebewijs staat in je leerdossier.</p>
            {doel ? (
              <>
                <span className="vet">Je doel: {doel.titel}</span>
                <Voortgang pct={doelVoortgang(db, doel).pct} label={doel.afrondingscriterium} detail={`${doelVoortgang(db, doel).gedaan} van ${doelVoortgang(db, doel).nodig}`} />
              </>
            ) : (
              <span>Deze sessie is niet aan een leerdoel gekoppeld.</span>
            )}
            <div className="rij">
              {bewijs && <Button appearance="secondary" onClick={() => navigate(certificaatPad(bewijs.id))}>Bekijk je deelnamebewijs</Button>}
              <Button appearance="secondary" onClick={() => navigate('/ontwikkeling')}>Bekijk je voortgang</Button>
              <Button appearance="secondary" onClick={() => navigate('/leerdossier')}>Open je leerdossier</Button>
            </div>
          </Kaart>
        )}
      </Pagina>
    </div>
  );
}
