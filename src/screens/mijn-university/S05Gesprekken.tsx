import { useState } from 'react';
import { Button, Field, Input, Select, Textarea } from '@fluentui/react-components';
import { Kaart, Leeg, Pagina, Status, Voortgang } from '../../components/ui';
import type { Gesprek, Gesprekstype } from '../../data';
import { dagenTot, fmtDatum } from '../../lib/datum';
import { bewaarGesprek, planGesprek } from '../../state/acties';
import { actieveCyclus, doelVoortgang, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

export const GESPREKSNAAM: Record<Gesprekstype, string> = {
  start: 'Startgesprek',
  voortgang: 'Voortgangsgesprek',
  eind: 'Evaluatiegesprek',
  studievoortgang: 'Studievoortgangsgesprek',
};

export function S05Gesprekken() {
  const { db, ik, muteer, meld } = useApp();
  const cyclus = actieveCyclus(db, ik.id);
  const cyclusIds = db.cycli.filter((c) => c.persoonId === ik.id).map((c) => c.id);
  const gesprekken = db.gesprekken
    .filter((g) => cyclusIds.includes(g.cyclusId))
    .sort((a, b) => (b.datum ?? '').localeCompare(a.datum ?? ''));
  const [type, setType] = useState<Gesprekstype>('voortgang');
  const [datum, setDatum] = useState('2027-06-15');
  const [concept, setConcept] = useState<Record<string, Partial<Gesprek>>>({});

  const plan = () => {
    if (!cyclus) return;
    const deelnemers = [ik.id, cyclus.mentorId, cyclus.leidinggevendeId].filter((x): x is string => !!x);
    muteer((d) => planGesprek(d, cyclus.id, type, datum, [...new Set(deelnemers)], ik.id));
    meld(`${GESPREKSNAAM[type]} gepland op ${fmtDatum(datum)}. De Outlook-uitnodiging is verstuurd (simulatie).`);
  };

  return (
    <Pagina
      id="S05"
      titel="Welk gesprek brengt je verder?"
      intro="Plan en bereid je gesprekken voor en leg het verslag vast. De beoordeling en ontwikkelscores blijven in AFAS; hier zie je alleen of de beoordeling is afgerond."
      eisen="PC-04, PC-06, PC-07, SM-10"
    >
      <Kaart titel="Plan een gesprek" variant="subtiel">
        <div className="rij rij--boven">
          <Field label="Soort gesprek">
            <Select value={type} onChange={(_, d) => setType(d.value as Gesprekstype)}>
              {(Object.keys(GESPREKSNAAM) as Gesprekstype[]).map((t) => (
                <option key={t} value={t}>{GESPREKSNAAM[t]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Datum">
            <Input type="date" value={datum} onChange={(_, d) => setDatum(d.value)} />
          </Field>
          <Field label="Deelnemers">
            <span className="klein">{cyclus ? [ik.naam, naamVan(db, cyclus.mentorId), naamVan(db, cyclus.leidinggevendeId)].filter((n, i, a) => n !== 'Onbekend' && a.indexOf(n) === i).join(', ') : ik.naam}</span>
          </Field>
        </div>
        <div>
          <Button appearance="primary" disabled={!cyclus || !datum} onClick={plan}>Plan in Outlook</Button>
        </div>
      </Kaart>

      {gesprekken.length === 0 && <Leeg>Er zijn nog geen gesprekken gepland.</Leeg>}

      {gesprekken.map((g) => {
        const gesprekCyclus = db.cycli.find((c) => c.id === g.cyclusId)!;
        const doelen = db.leerdoelen.filter((d) => d.cyclusId === g.cyclusId);
        const feedback = db.feedbackverzoeken.filter((f) => f.cyclusId === g.cyclusId && f.status === 'beantwoord').length;
        const gehouden = !!g.datum && dagenTot(g.datum) < 0;
        const c = concept[g.id] ?? {};
        return (
          <Kaart
            key={g.id}
            titel={`${GESPREKSNAAM[g.type]} ${gesprekCyclus.jaar}`}
            extra={<Status toon={gehouden ? 'goed' : 'info'}>{gehouden ? `Gehouden op ${fmtDatum(g.datum)}` : `Gepland op ${fmtDatum(g.datum)}`}</Status>}
          >
            <span className="klein gedempt">Deelnemers: {g.deelnemers.map((p) => naamVan(db, p)).join(', ')}</span>

            {(g.type === 'voortgang' || g.type === 'eind') && (
              <div className="kaart kaart--subtiel">
                <span className="vet">Automatisch overzicht voor dit gesprek</span>
                {doelen.length === 0 && <span className="klein gedempt">Geen doelen vastgelegd in deze cyclus.</span>}
                {doelen.map((d) => {
                  const v = doelVoortgang(db, d);
                  return <Voortgang key={d.id} pct={v.pct} label={d.titel} detail={`${v.gedaan} van ${v.nodig}`} />;
                })}
                <span className="klein gedempt">{feedback} feedbackreacties ontvangen in deze cyclus.</span>
              </div>
            )}

            <Field label="Je voorbereiding">
              <Textarea rows={2} value={c.voorbereiding ?? g.voorbereiding} onChange={(_, d) => setConcept((x) => ({ ...x, [g.id]: { ...x[g.id], voorbereiding: d.value } }))} />
            </Field>
            <Field label="Verslag">
              <Textarea rows={3} value={c.verslag ?? g.verslag} onChange={(_, d) => setConcept((x) => ({ ...x, [g.id]: { ...x[g.id], verslag: d.value } }))} />
            </Field>
            <div className="rij">
              <Button
                appearance="outline"
                disabled={!concept[g.id]}
                onClick={() => {
                  muteer((d) => bewaarGesprek(d, g.id, { voorbereiding: c.voorbereiding, verslag: c.verslag }));
                  setConcept((x) => {
                    const rest = { ...x };
                    delete rest[g.id];
                    return rest;
                  });
                  meld('Je gesprek is bijgewerkt.');
                }}
              >
                Sla op
              </Button>
              {g.type === 'eind' && (
                <>
                  <Button appearance="outline" onClick={() => meld('In de mock-up opent AFAS niet. In het platform ga je hier naar je beoordeling.', 'info')}>
                    Open je beoordeling in AFAS
                  </Button>
                  <Status toon="neutraal">Beoordeling in AFAS nog niet afgerond</Status>
                </>
              )}
            </div>
          </Kaart>
        );
      })}
    </Pagina>
  );
}
