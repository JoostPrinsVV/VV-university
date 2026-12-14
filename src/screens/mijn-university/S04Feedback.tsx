import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Checkbox, Field, Select, Tab, TabList, Textarea } from '@fluentui/react-components';
import { Kaart, Label, Leeg, Pagina, Status } from '../../components/ui';
import type { Feedbackronde, Feedbackverzoek } from '../../data';
import { FEEDBACKVRAGEN } from '../../data/ontwikkeling';
import { fmtDatum, fmtTermijn, VANDAAG } from '../../lib/datum';
import { geefFeedback, herinnerFeedback, vraagFeedback } from '../../state/acties';
import { cyclusstappen, openCycli, RONDENAAM } from '../../state/cyclus';
import { functieNaam, inDienst, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

type Tabblad = 'ontvangen' | 'geven' | 'vragen';

const RONDES: Feedbackronde[] = ['tussentijds', 'eind'];

export function S04Feedback() {
  const { db, ik, muteer, meld } = useApp();
  const [zoek] = useSearchParams();
  const gevraagd = zoek.get('vraag');
  const [tab, setTab] = useState<Tabblad>(gevraagd ? 'vragen' : 'ontvangen');
  const [antwoorden, setAntwoorden] = useState<Record<string, string[]>>({});
  const [gekozen, setGekozen] = useState<string[]>([]);

  // Elke open cyclus heeft twee rondes: vóór het voortgangsgesprek en vóór het evaluatiegesprek.
  const rondes = openCycli(db, ik.id).flatMap((cyclus) => {
    const stappen = cyclusstappen(db, cyclus);
    return RONDES.map((ronde) => ({ cyclus, ronde, sleutel: `${cyclus.id}.${ronde}`, stap: stappen.find((s) => s.id === `feedback-${ronde}`)! }));
  });
  const eersteOpen = rondes.find((r) => r.stap.status === 'open' || r.stap.status === 'te laat') ?? rondes.find((r) => r.stap.status !== 'klaar') ?? rondes[0];
  const [rondeSleutel, setRondeSleutel] = useState(rondes.some((r) => r.sleutel === gevraagd) ? gevraagd! : eersteOpen?.sleutel ?? '');
  const ronde = rondes.find((r) => r.sleutel === rondeSleutel);

  const jaarVan = (f: Feedbackverzoek) => db.cycli.find((c) => c.id === f.cyclusId)?.jaar ?? '';
  const mijnVerzoeken = db.feedbackverzoeken
    .filter((f) => f.aanvragerId === ik.id)
    .sort((a, b) => Number(a.status === 'beantwoord') - Number(b.status === 'beantwoord') || b.deadline.localeCompare(a.deadline));
  const teGeven = db.feedbackverzoeken.filter((f) => f.gevraagdAanId === ik.id && f.status === 'open');
  // In één ronde vraag je een collega maar één keer.
  const alGevraagd = new Set(ronde ? mijnVerzoeken.filter((f) => f.cyclusId === ronde.cyclus.id && f.ronde === ronde.ronde).map((f) => f.gevraagdAanId) : []);
  const collegas = inDienst(db).filter((p) => p.team === ik.team && p.id !== ik.id);
  const minimum = db.instellingen.aantalFeedbackgevers;
  const verplicht = db.instellingen.cyclusregels.feedbackVerplicht;
  const nogNodig = ronde ? Math.max(0, minimum - alGevraagd.size) : 0;

  const verstuurAntwoord = (verzoekId: string) => {
    muteer((d) => geefFeedback(d, verzoekId, antwoorden[verzoekId] ?? []));
    meld('Je feedback is verstuurd.');
  };

  const verstuurVerzoeken = () => {
    if (!ronde) return;
    muteer((d) => gekozen.forEach((p) => vraagFeedback(d, ronde.cyclus.id, ronde.ronde, ik.id, p, FEEDBACKVRAGEN)));
    meld(`Je feedbackverzoek is verstuurd naar ${gekozen.length} ${gekozen.length === 1 ? 'collega' : 'collega’s'}.`);
    setGekozen([]);
    setTab('ontvangen');
  };

  return (
    <Pagina
      id="S04"
      titel="Wie helpt jou groeien met feedback?"
      intro={`Je vraagt twee keer per cyclus feedback aan collega’s met wie je samenwerkt: vóór je voortgangsgesprek en vóór je evaluatiegesprek, ${verplicht ? `telkens aan minimaal ${minimum}` : `bij voorkeur aan ${minimum}`}. De inhoud is alleen zichtbaar voor jou, je mentor en je leidinggevende (RR-01).`}
      eisen="PC-05, PC-08, RR-01"
    >
      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as Tabblad)}>
        <Tab value="ontvangen">Ontvangen ({mijnVerzoeken.length})</Tab>
        <Tab value="geven">Te geven ({teGeven.length})</Tab>
        <Tab value="vragen">Vraag feedback</Tab>
      </TabList>

      {tab === 'ontvangen' && (
        <div className="stapel">
          {mijnVerzoeken.length === 0 && <Leeg>Je hebt nog geen feedback gevraagd.</Leeg>}
          {mijnVerzoeken.map((f) => (
            <Kaart
              key={f.id}
              titel={naamVan(db, f.gevraagdAanId)}
              extra={
                <div className="rij">
                  <Label>{RONDENAAM[f.ronde]} {jaarVan(f)}</Label>
                  <Status toon={f.status === 'beantwoord' ? 'goed' : 'info'}>{f.status === 'beantwoord' ? 'Beantwoord' : `Open tot ${fmtDatum(f.deadline)}`}</Status>
                </div>
              }
            >
              {f.status === 'beantwoord' ? (
                <dl className="stapel">
                  {f.vragen.map((vraag, i) => (
                    <div key={vraag}>
                      <dt className="klein gedempt">{vraag}</dt>
                      <dd style={{ margin: 0 }}>{f.antwoorden[i]}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="rij rij--tussen">
                  <span className="gedempt">Nog geen antwoord. Het verzoek staat in de takenlijst van je collega.</span>
                  {f.herinnerdOp === VANDAAG ? (
                    <span className="klein gedempt">Vandaag herinnerd</span>
                  ) : (
                    <Button
                      size="small"
                      appearance="outline"
                      onClick={() => {
                        muteer((d) => herinnerFeedback(d, f.id));
                        meld(`${naamVan(db, f.gevraagdAanId)} krijgt een herinnering.`);
                      }}
                    >
                      Stuur een herinnering
                    </Button>
                  )}
                </div>
              )}
            </Kaart>
          ))}
        </div>
      )}

      {tab === 'geven' && (
        <div className="stapel">
          {teGeven.length === 0 && <Leeg>Er staan geen feedbackverzoeken voor je open.</Leeg>}
          {teGeven.map((f) => (
            <Kaart
              key={f.id}
              titel={`Feedback voor ${naamVan(db, f.aanvragerId)}`}
              extra={<span className="klein gedempt">{RONDENAAM[f.ronde]} · vóór {fmtDatum(f.deadline)}</span>}
            >
              {f.vragen.map((vraag, i) => (
                <Field label={vraag} key={vraag}>
                  <Textarea
                    rows={2}
                    value={antwoorden[f.id]?.[i] ?? ''}
                    onChange={(_, d) =>
                      setAntwoorden((a) => {
                        const rij = [...(a[f.id] ?? f.vragen.map(() => ''))];
                        rij[i] = d.value;
                        return { ...a, [f.id]: rij };
                      })
                    }
                  />
                </Field>
              ))}
              <div>
                <Button appearance="primary" disabled={!(antwoorden[f.id] ?? []).some((a) => a?.trim())} onClick={() => verstuurAntwoord(f.id)}>
                  Verstuur je feedback
                </Button>
              </div>
            </Kaart>
          ))}
        </div>
      )}

      {tab === 'vragen' && !ronde && <Leeg>Voor jou is nog geen cyclus gestart. HR zet de cyclus per jaar klaar.</Leeg>}

      {tab === 'vragen' && ronde && (
        <Kaart
          titel={nogNodig ? `Kies ${alGevraagd.size ? 'nog ' : ''}${nogNodig} ${nogNodig === 1 ? 'collega' : 'collega’s'}` : 'Vraag een extra collega'}
          extra={
            <Status toon={ronde.stap.status === 'klaar' ? 'goed' : ronde.stap.status === 'te laat' ? 'te-laat' : 'info'}>
              {alGevraagd.size} van {minimum} gevraagd{ronde.stap.status !== 'klaar' ? `, uiterlijk ${fmtDatum(ronde.stap.termijn)}` : ''}
            </Status>
          }
        >
          <Field label="Voor welke ronde" hint={ronde.stap.status === 'later' ? `Deze ronde komt later: uiterlijk ${fmtDatum(ronde.stap.termijn)}. Eerder vragen mag.` : ronde.stap.status !== 'klaar' ? `Uiterlijk ${fmtDatum(ronde.stap.termijn)} (${fmtTermijn(ronde.stap.termijn)}).` : undefined}>
            <Select
              value={rondeSleutel}
              onChange={(_, d) => {
                setRondeSleutel(d.value);
                setGekozen([]);
              }}
            >
              {rondes.map((r) => (
                <option key={r.sleutel} value={r.sleutel}>{RONDENAAM[r.ronde]} {r.cyclus.jaar}</option>
              ))}
            </Select>
          </Field>
          <p className="gedempt">Ze krijgen deze vaste vragen:</p>
          <ul className="lijst">
            {FEEDBACKVRAGEN.map((v) => (
              <li key={v}>{v}</li>
            ))}
          </ul>
          <div className="raster raster--3">
            {collegas.map((p) => (
              <Checkbox
                key={p.id}
                disabled={alGevraagd.has(p.id)}
                checked={gekozen.includes(p.id) || alGevraagd.has(p.id)}
                label={`${p.naam}, ${functieNaam(db, p)}${alGevraagd.has(p.id) ? ' (al gevraagd)' : ''}`}
                onChange={(_, d) => setGekozen((g) => (d.checked ? [...g, p.id] : g.filter((x) => x !== p.id)))}
              />
            ))}
          </div>
          <div className="rij">
            <Button appearance="primary" disabled={gekozen.length === 0} onClick={verstuurVerzoeken}>
              Vraag feedback aan {gekozen.length || ''} {gekozen.length === 1 ? 'collega' : 'collega’s'}
            </Button>
            {gekozen.length > 0 && gekozen.length < nogNodig && (
              <span className="klein gedempt">{verplicht ? `Je hebt er daarna nog ${nogNodig - gekozen.length} nodig.` : `Bij voorkeur vraag je er ${minimum}.`}</span>
            )}
          </div>
        </Kaart>
      )}
    </Pagina>
  );
}
