import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Field, Textarea } from '@fluentui/react-components';
import { Kaart, Leeg, Melding, Pagina, Status, Voortgang } from '../../components/ui';
import type { Cyclus, Reflectiemoment } from '../../data';
import { REFLECTIEVRAGEN } from '../../data/ontwikkeling';
import { fmtDatum, fmtTermijn } from '../../lib/datum';
import { bewaarZelfreflectie } from '../../state/acties';
import { cyclusstappen, FEEDBACK_PAD, GESPREKSNAAM, regelsVoor, type Cyclusstap } from '../../state/cyclus';
import { doelVoortgang, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

const MOMENTEN: Reflectiemoment[] = ['voortgang', 'eind'];

export function S20Zelfreflectie() {
  const { db, ik, muteer, meld } = useApp();
  const [concept, setConcept] = useState<Record<string, string[]>>({});
  const [bewerk, setBewerk] = useState<Record<string, boolean>>({});

  const cycli = db.cycli.filter((c) => c.persoonId === ik.id).sort((a, b) => a.jaar - b.jaar);
  const alle = cycli.flatMap((cyclus) => {
    const stappen = cyclusstappen(db, cyclus);
    return MOMENTEN.map((moment) => ({
      cyclus,
      moment,
      sleutel: `${cyclus.id}.${moment}`,
      stap: stappen.find((s) => s.id === `reflectie-${moment}`)!,
      reflectie: db.zelfreflecties.find((z) => z.cyclusId === cyclus.id && z.moment === moment),
      // Na het verslag van het gesprek ligt de reflectie vast.
      gesprekVastgelegd: db.gesprekken.some((g) => g.cyclusId === cyclus.id && g.type === moment && !!g.verslag),
    }));
  });
  const nu = alle.filter((x) => x.stap.status === 'open' || x.stap.status === 'te laat');
  const ingediend = alle.filter((x) => x.reflectie?.ingediendOp).reverse();
  const later = alle.filter((x) => x.stap.status === 'later');
  const verplicht = regelsVoor(db, ik.id).zelfreflectieVerplicht;

  const titel = (x: { cyclus: Cyclus; moment: Reflectiemoment }) => `Voor je ${GESPREKSNAAM[x.moment].toLowerCase()} ${x.cyclus.jaar}`;

  const bewaar = (x: (typeof alle)[number], antwoorden: string[], indienen: boolean) => {
    muteer((d) => bewaarZelfreflectie(d, x.cyclus.id, x.moment, antwoorden, indienen, ik.id));
    setConcept((c) => {
      const rest = { ...c };
      delete rest[x.sleutel];
      return rest;
    });
    setBewerk((b) => ({ ...b, [x.sleutel]: false }));
    meld(indienen ? 'Je zelfreflectie is ingediend. Je mentor en leidinggevende kunnen haar nu lezen.' : 'Je concept is bewaard. Alleen jij ziet het.');
  };

  const formulier = (x: (typeof alle)[number], opnieuw: boolean) => {
    const vragen = REFLECTIEVRAGEN[x.moment];
    const antwoorden = concept[x.sleutel] ?? vragen.map((_, i) => x.reflectie?.antwoorden[i] ?? '');
    const compleet = antwoorden.every((a) => a.trim());
    const zet = (i: number, tekst: string) => setConcept((c) => ({ ...c, [x.sleutel]: antwoorden.map((a, j) => (j === i ? tekst : a)) }));
    return (
      <>
        {vragen.map((vraag, i) => (
          <Field key={vraag} label={vraag}>
            <Textarea rows={3} value={antwoorden[i]} onChange={(_, d) => zet(i, d.value)} />
          </Field>
        ))}
        <div className="rij">
          <Button appearance="primary" disabled={!compleet} onClick={() => bewaar(x, antwoorden, true)}>{opnieuw ? 'Dien opnieuw in' : 'Dien je reflectie in'}</Button>
          {opnieuw ? (
            <Button
              appearance="subtle"
              onClick={() => {
                setBewerk((b) => ({ ...b, [x.sleutel]: false }));
                setConcept((c) => {
                  const rest = { ...c };
                  delete rest[x.sleutel];
                  return rest;
                });
              }}
            >
              Annuleer
            </Button>
          ) : (
            <Button appearance="outline" disabled={!concept[x.sleutel]} onClick={() => bewaar(x, antwoorden, false)}>Bewaar als concept</Button>
          )}
          {!compleet && <span className="klein gedempt">Beantwoord alle vragen om in te dienen.</span>}
        </div>
      </>
    );
  };

  /** Waar je op terugkijkt: je doelen en de feedback uit deze cyclus. */
  const terugblik = (cyclus: Cyclus) => {
    const doelen = db.leerdoelen.filter((d) => d.cyclusId === cyclus.id);
    const feedback = db.feedbackverzoeken.filter((f) => f.cyclusId === cyclus.id && f.aanvragerId === ik.id && f.status === 'beantwoord').length;
    return (
      <div className="kaart kaart--subtiel">
        <span className="vet">Waar je op terugkijkt</span>
        {doelen.length === 0 && <span className="klein gedempt">Geen doelen vastgelegd in deze cyclus.</span>}
        {doelen.map((d) => {
          const v = doelVoortgang(db, d);
          return <Voortgang key={d.id} pct={v.pct} label={d.titel} detail={`${v.gedaan} van ${v.nodig}`} />;
        })}
        <span className="klein">
          {feedback} {feedback === 1 ? 'feedbackreactie' : 'feedbackreacties'} ontvangen. <Link to={FEEDBACK_PAD}>Lees je feedback</Link>
        </span>
      </div>
    );
  };

  const statusVan = (stap: Cyclusstap) => (
    <Status toon={stap.status === 'te laat' ? 'te-laat' : 'info'}>
      {stap.status === 'te laat' ? 'Te laat' : 'Open'}, uiterlijk {fmtDatum(stap.termijn)} ({fmtTermijn(stap.termijn)})
    </Status>
  );

  return (
    <Pagina
      id="S20"
      titel="Hoe kijk je zelf terug?"
      intro={`Vóór je voortgangsgesprek en vóór je evaluatiegesprek beantwoord je vier vaste vragen${verplicht ? '' : ' (niet verplicht)'}. Een concept zie alleen jij. Na het indienen lezen je mentor en je leidinggevende mee (RR-01); HR ziet de inhoud niet.`}
      eisen="PC-06, PC-08, PC-10, RR-01"
    >
      {nu.length === 0 && (
        <Melding toon="goed">Er staat nu geen zelfreflectie voor je open.</Melding>
      )}

      {nu.map((x) => (
        <Kaart key={x.sleutel} titel={titel(x)} extra={statusVan(x.stap)}>
          {x.reflectie && !x.reflectie.ingediendOp && <span className="klein gedempt">Je hebt een concept bewaard op {fmtDatum(x.reflectie.gewijzigdOp)}.</span>}
          {terugblik(x.cyclus)}
          {formulier(x, false)}
        </Kaart>
      ))}

      {ingediend.length > 0 && <h2 className="subheading">Ingediend</h2>}
      {ingediend.map((x) => (
        <Kaart
          key={x.sleutel}
          inklapbaar
          dicht={nu.length > 0}
          titel={titel(x)}
          extra={<Status toon="goed">Ingediend op {fmtDatum(x.reflectie!.ingediendOp)}</Status>}
        >
          {bewerk[x.sleutel] ? (
            formulier(x, true)
          ) : (
            <>
              <dl className="stapel">
                {REFLECTIEVRAGEN[x.moment].map((vraag, i) => (
                  <div key={vraag}>
                    <dt className="klein gedempt">{vraag}</dt>
                    <dd style={{ margin: 0 }}>{x.reflectie!.antwoorden[i]}</dd>
                  </div>
                ))}
              </dl>
              <div className="rij">
                {x.gesprekVastgelegd ? (
                  <span className="klein gedempt">Het verslag van het gesprek is vastgelegd; je reflectie ligt daarmee vast.</span>
                ) : (
                  <Button appearance="outline" onClick={() => setBewerk((b) => ({ ...b, [x.sleutel]: true }))}>Pas je reflectie aan</Button>
                )}
                <span className="klein gedempt">
                  Zichtbaar voor {[...new Set([x.cyclus.mentorId, x.cyclus.leidinggevendeId].filter(Boolean))].map((p) => naamVan(db, p)).join(' en ') || 'jou'}.
                </span>
              </div>
            </>
          )}
        </Kaart>
      ))}

      {later.length > 0 && (
        <Kaart titel="Later" variant="subtiel">
          <ul className="regels">
            {later.map((x) => (
              <li key={x.sleutel}>
                <span>{titel(x)}</span>
                <span className="klein gedempt">uiterlijk {fmtDatum(x.stap.termijn)}</span>
              </li>
            ))}
          </ul>
        </Kaart>
      )}

      {alle.length === 0 && <Leeg>Voor jou is nog geen cyclus gestart.</Leeg>}
    </Pagina>
  );
}
