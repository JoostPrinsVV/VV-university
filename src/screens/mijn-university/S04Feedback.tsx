import { useState } from 'react';
import { Button, Checkbox, Field, Tab, TabList, Textarea } from '@fluentui/react-components';
import { Kaart, Leeg, Pagina, Status } from '../../components/ui';
import { FEEDBACKVRAGEN } from '../../data/ontwikkeling';
import { fmtDatum } from '../../lib/datum';
import { geefFeedback, vraagFeedback } from '../../state/acties';
import { actieveCyclus, functieNaam, inDienst, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

type Tabblad = 'ontvangen' | 'geven' | 'vragen';

export function S04Feedback() {
  const { db, ik, muteer, meld } = useApp();
  const [tab, setTab] = useState<Tabblad>('ontvangen');
  const [antwoorden, setAntwoorden] = useState<Record<string, string[]>>({});
  const [gekozen, setGekozen] = useState<string[]>([]);

  const cyclus = actieveCyclus(db, ik.id);
  const mijnVerzoeken = db.feedbackverzoeken.filter((f) => f.aanvragerId === ik.id);
  const teGeven = db.feedbackverzoeken.filter((f) => f.gevraagdAanId === ik.id && f.status === 'open');
  const alGevraagd = new Set(mijnVerzoeken.filter((f) => f.status === 'open').map((f) => f.gevraagdAanId));
  const collegas = inDienst(db).filter((p) => p.team === ik.team && p.id !== ik.id);
  const standaard = db.instellingen.aantalFeedbackgevers;

  const verstuurAntwoord = (verzoekId: string) => {
    muteer((d) => geefFeedback(d, verzoekId, antwoorden[verzoekId] ?? []));
    meld('Je feedback is verstuurd.');
  };

  const verstuurVerzoeken = () => {
    if (!cyclus) return;
    muteer((d) => gekozen.forEach((p) => vraagFeedback(d, cyclus.id, ik.id, p, FEEDBACKVRAGEN)));
    meld(`Je feedbackverzoek is verstuurd naar ${gekozen.length} ${gekozen.length === 1 ? 'collega' : 'collega’s'}.`);
    setGekozen([]);
    setTab('ontvangen');
  };

  return (
    <Pagina
      id="S04"
      titel="Wie helpt jou groeien met feedback?"
      intro={`Vraag gedurende het jaar en aan het einde feedback aan collega’s met wie je samenwerkt, standaard ${standaard}. De inhoud is alleen zichtbaar voor jou, je mentor en je leidinggevende (RR-01).`}
      eisen="PC-05, RR-01"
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
              extra={<Status toon={f.status === 'beantwoord' ? 'goed' : 'info'}>{f.status === 'beantwoord' ? 'Beantwoord' : `Open tot ${fmtDatum(f.deadline)}`}</Status>}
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
                <Leeg>Nog geen antwoord. Het verzoek staat in de takenlijst van je collega.</Leeg>
              )}
            </Kaart>
          ))}
        </div>
      )}

      {tab === 'geven' && (
        <div className="stapel">
          {teGeven.length === 0 && <Leeg>Er staan geen feedbackverzoeken voor je open.</Leeg>}
          {teGeven.map((f) => (
            <Kaart key={f.id} titel={`Feedback voor ${naamVan(db, f.aanvragerId)}`} extra={<span className="klein gedempt">Vóór {fmtDatum(f.deadline)}</span>}>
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

      {tab === 'vragen' && (
        <Kaart titel={`Kies ${standaard} collega’s`}>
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
            {gekozen.length > 0 && gekozen.length !== standaard && <span className="klein gedempt">Standaard vraag je {standaard} collega&rsquo;s.</span>}
          </div>
        </Kaart>
      )}
    </Pagina>
  );
}
