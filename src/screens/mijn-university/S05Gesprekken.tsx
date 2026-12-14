import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Field, Input, Select, Textarea } from '@fluentui/react-components';
import { Kaart, Leeg, Melding, Pagina, Status, Voortgang } from '../../components/ui';
import type { Gesprek, Gesprekstype } from '../../data';
import { dagenTot, fmtDatum, plusDagen, VANDAAG } from '../../lib/datum';
import { bevestigVerslag, bewaarVoorbereiding, legVerslagVast, planGesprek } from '../../state/acties';
import { cyclusstappen, GESPREKSNAAM, isAfgesloten, REFLECTIE_PAD, verslagBevestigd, zonderBegeleider, type Cyclusstap } from '../../state/cyclus';
import { actieveCyclus, doelVoortgang, naamVan, type Toon } from '../../state/selectors';
import { useApp } from '../../state/store';

export function S05Gesprekken() {
  const { db, ik, muteer, meld } = useApp();
  const cyclus = actieveCyclus(db, ik.id);
  const cyclusIds = db.cycli.filter((c) => c.persoonId === ik.id).map((c) => c.id);
  const regels = db.instellingen.cyclusregels;
  // Wat nog loopt staat bovenaan, op datum; afgeronde gesprekken daaronder, het nieuwste eerst.
  const gesprekken = db.gesprekken
    .filter((g) => cyclusIds.includes(g.cyclusId))
    .sort((a, b) => {
      const klaarA = verslagBevestigd(db, a);
      const klaarB = verslagBevestigd(db, b);
      if (klaarA !== klaarB) return Number(klaarA) - Number(klaarB);
      return klaarA ? (b.datum ?? '').localeCompare(a.datum ?? '') : (a.datum ?? '').localeCompare(b.datum ?? '');
    });

  const stappen = cyclus ? cyclusstappen(db, cyclus) : [];
  const gesprekstappen = stappen.filter((s) => s.soort === 'gesprek');
  // Het eerste gesprek in de cyclus dat nog niet gepland is.
  const teGaan = gesprekstappen.find((s) => !s.gepland);
  const voorstel = (stap: Cyclusstap | undefined): string => {
    const dag = stap ? plusDagen(stap.termijn, -7) : '';
    return dag > VANDAAG ? dag : plusDagen(VANDAAG, 7);
  };
  const [type, setType] = useState<Gesprekstype>(teGaan?.gesprekstype ?? 'voortgang');
  const [datum, setDatum] = useState(voorstel(teGaan));
  const [voorbereiding, setVoorbereiding] = useState<Record<string, string>>({});
  const [verslag, setVerslag] = useState<Record<string, string>>({});

  const typen = (Object.keys(GESPREKSNAAM) as Gesprekstype[]).filter((t) => t !== 'mentor' || !!cyclus?.mentorId);
  const deelnemers = cyclus
    ? [...new Set((type === 'mentor' ? [ik.id, cyclus.mentorId] : [ik.id, cyclus.mentorId, cyclus.leidinggevendeId]).filter((x): x is string => !!x))]
    : [ik.id];

  const kiesType = (nieuw: Gesprekstype) => {
    setType(nieuw);
    setDatum(voorstel(gesprekstappen.find((s) => s.gesprekstype === nieuw && !s.gepland)));
  };

  const plan = () => {
    if (!cyclus) return;
    muteer((d) => planGesprek(d, cyclus.id, type, datum, deelnemers, ik.id));
    meld(`${GESPREKSNAAM[type]} gepland op ${fmtDatum(datum)}. De Outlook-uitnodiging is verstuurd (simulatie).`);
  };

  const statusVan = (g: Gesprek): { toon: Toon; label: string } => {
    if (verslagBevestigd(db, g)) return { toon: 'goed', label: `Gehouden op ${fmtDatum(g.datum)}, verslag ${regels.verslagBevestigen ? 'bevestigd' : 'vastgelegd'}` };
    if (g.verslag) return { toon: 'let-op', label: 'Verslag wacht op je bevestiging' };
    if (g.datum && dagenTot(g.datum) < 0) return { toon: 'let-op', label: `Gehouden op ${fmtDatum(g.datum)}, verslag volgt` };
    return { toon: 'info', label: `Gepland op ${fmtDatum(g.datum)}` };
  };

  return (
    <Pagina
      id="S05"
      titel="Welk gesprek brengt je verder?"
      intro="Plan je gesprekken en bereid ze voor. Je mentor of leidinggevende legt het verslag vast en jij bevestigt het. De beoordeling en ontwikkelscores blijven in AFAS; hier zie je alleen of de beoordeling is afgerond."
      eisen="PC-04, PC-06, PC-07, PC-08, SM-10"
    >
      <Kaart titel="Plan een gesprek" variant="subtiel">
        <div className="rij rij--boven">
          <Field label="Soort gesprek">
            <Select value={type} onChange={(_, d) => kiesType(d.value as Gesprekstype)}>
              {typen.map((t) => (
                <option key={t} value={t}>{GESPREKSNAAM[t]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Datum">
            <Input type="date" value={datum} onChange={(_, d) => setDatum(d.value)} />
          </Field>
          <Field label="Deelnemers">
            <span className="klein">{deelnemers.map((p) => naamVan(db, p)).join(', ')}</span>
          </Field>
        </div>
        <div className="rij">
          <Button appearance="primary" disabled={!cyclus || !datum} onClick={plan}>Plan in Outlook</Button>
          {cyclus && (
            <span className="klein gedempt">
              In je cyclus {cyclus.jaar}: {gesprekstappen.map((s) => `${s.label.toLowerCase()} vóór ${fmtDatum(s.termijn)}`).join(', ')}.
            </span>
          )}
        </div>
      </Kaart>

      {gesprekken.length === 0 && <Leeg>Er zijn nog geen gesprekken gepland.</Leeg>}

      {gesprekken.map((g) => {
        const gesprekCyclus = db.cycli.find((c) => c.id === g.cyclusId)!;
        const cyclusStappen = cyclusstappen(db, gesprekCyclus);
        const doelen = db.leerdoelen.filter((d) => d.cyclusId === g.cyclusId);
        const status = statusVan(g);
        const zelf = zonderBegeleider(gesprekCyclus);
        const begeleiders = [...new Set(g.deelnemers.filter((p) => p !== ik.id))].map((p) => naamVan(db, p)).join(' of ');
        const metOverzicht = g.type === 'voortgang' || g.type === 'eind';
        // Wat er vóór dit gesprek klaar hoort te zijn. Het gesprek gaat ook door als er iets ontbreekt.
        const reflectie = metOverzicht ? cyclusStappen.find((s) => s.id === `reflectie-${g.type}`) : undefined;
        const feedback = metOverzicht ? cyclusStappen.find((s) => s.id === `feedback-${g.type === 'voortgang' ? 'tussentijds' : 'eind'}`) : undefined;
        const ontbreekt = [reflectie, feedback].filter((s): s is Cyclusstap => !!s && s.verplicht && s.status !== 'klaar' && !g.verslag);
        const tekst = voorbereiding[g.id] ?? g.voorbereiding;
        return (
          <Kaart key={g.id} titel={`${GESPREKSNAAM[g.type]} ${gesprekCyclus.jaar}`} extra={<Status toon={status.toon}>{status.label}</Status>}>
            <span className="klein gedempt">Deelnemers: {g.deelnemers.map((p) => naamVan(db, p)).join(', ')}</span>

            {ontbreekt.map((s) => (
              <Melding key={s.id} toon="let-op">
                {s.label}: {s.detail.toLowerCase()}. {s.actie && <Link to={s.actie.pad}>{s.actie.knop}</Link>}
              </Melding>
            ))}

            {metOverzicht && (
              <div className="kaart kaart--subtiel">
                <span className="vet">Automatisch overzicht voor dit gesprek</span>
                {doelen.length === 0 && <span className="klein gedempt">Geen doelen vastgelegd in deze cyclus.</span>}
                {doelen.map((d) => {
                  const v = doelVoortgang(db, d);
                  return <Voortgang key={d.id} pct={v.pct} label={d.titel} detail={`${v.gedaan} van ${v.nodig}`} />;
                })}
                {feedback && <span className="klein gedempt">{feedback.label}: {feedback.detail.toLowerCase()}.</span>}
                {reflectie && (
                  <span className="klein gedempt">
                    Zelfreflectie: {reflectie.detail.toLowerCase()}. {reflectie.status === 'klaar' && <Link to={REFLECTIE_PAD}>Lees je reflectie</Link>}
                  </span>
                )}
              </div>
            )}

            {g.type === 'eind' && doelen.some(isAfgesloten) && (
              <div className="kaart kaart--subtiel">
                <span className="vet">Uitkomst per leerdoel</span>
                {doelen.filter(isAfgesloten).map((d) => (
                  <div className="stapel stapel--krap" key={d.id}>
                    <div className="rij rij--tussen">
                      <span>{d.titel}</span>
                      <Status toon={d.status === 'afgerond' ? 'goed' : 'te-laat'}>{d.status === 'afgerond' ? 'Behaald' : 'Niet behaald'}</Status>
                    </div>
                    {(d.uitkomstToelichting || d.meenemen) && (
                      <span className="klein gedempt">
                        {d.uitkomstToelichting}
                        {d.meenemen ? ` Dit doel gaat als concept mee naar ${gesprekCyclus.jaar + 1}.` : ''}
                      </span>
                    )}
                  </div>
                ))}
                <span className="klein gedempt">Vastgelegd door je leidinggevende na het gesprek. De beoordeling zelf staat in AFAS.</span>
              </div>
            )}

            {g.verslag ? (
              g.voorbereiding && (
                <div>
                  <div className="klein gedempt">Je voorbereiding</div>
                  <div>{g.voorbereiding}</div>
                </div>
              )
            ) : (
              <Field label="Je voorbereiding" hint={zelf ? undefined : `${begeleiders} leest mee.`}>
                <Textarea rows={2} value={tekst} onChange={(_, d) => setVoorbereiding((x) => ({ ...x, [g.id]: d.value }))} />
              </Field>
            )}

            {g.verslag && (
              <div className="kaart kaart--subtiel">
                <span className="vet">Verslag</span>
                <span>{g.verslag}</span>
                <span className="klein gedempt">
                  Vastgelegd door {g.vastgelegdDoor === ik.id ? 'jou' : naamVan(db, g.vastgelegdDoor)}
                  {g.bevestigdOp && g.vastgelegdDoor !== ik.id ? `, door jou bevestigd op ${fmtDatum(g.bevestigdOp)}` : ''}
                </span>
                {regels.verslagBevestigen && !g.bevestigdOp && (
                  <div className="rij">
                    <Button
                      appearance="primary"
                      onClick={() => {
                        muteer((d) => bevestigVerslag(d, g.id, ik.id));
                        meld(`Je hebt het verslag bevestigd. ${naamVan(db, g.vastgelegdDoor)} krijgt een melding.`);
                      }}
                    >
                      Bevestig het verslag
                    </Button>
                    <span className="klein gedempt">Klopt het niet? Bespreek het met {naamVan(db, g.vastgelegdDoor)}; die past het verslag aan.</span>
                  </div>
                )}
              </div>
            )}

            {!g.verslag && zelf && (
              <Field label="Verslag" hint="Je hebt in het platform geen mentor of leidinggevende; je legt het verslag zelf vast.">
                <Textarea rows={3} value={verslag[g.id] ?? ''} onChange={(_, d) => setVerslag((x) => ({ ...x, [g.id]: d.value }))} />
              </Field>
            )}
            {!g.verslag && !zelf && <span className="klein gedempt">{begeleiders || 'Je begeleider'} legt het verslag vast na het gesprek. Daarna bevestig jij het.</span>}

            <div className="rij">
              {!g.verslag && (
                <Button
                  appearance="outline"
                  disabled={voorbereiding[g.id] === undefined || voorbereiding[g.id] === g.voorbereiding}
                  onClick={() => {
                    muteer((d) => bewaarVoorbereiding(d, g.id, tekst));
                    meld('Je voorbereiding is bewaard.');
                  }}
                >
                  Bewaar je voorbereiding
                </Button>
              )}
              {!g.verslag && zelf && (
                <Button
                  appearance="primary"
                  disabled={!(verslag[g.id] ?? '').trim()}
                  onClick={() => {
                    muteer((d) => legVerslagVast(d, g.id, verslag[g.id].trim(), ik.id));
                    meld('Het verslag is vastgelegd.');
                  }}
                >
                  Leg het verslag vast
                </Button>
              )}
              {g.type === 'eind' && (
                <>
                  <Button appearance="outline" onClick={() => meld('In de mock-up opent AFAS niet. In het platform ga je hier naar je beoordeling.', 'info')}>
                    Open je beoordeling in AFAS
                  </Button>
                  <Status toon={gesprekCyclus.beoordelingAfgerond ? 'goed' : 'neutraal'}>
                    {gesprekCyclus.beoordelingAfgerond ? 'Beoordeling in AFAS afgerond' : 'Beoordeling in AFAS nog niet afgerond'}
                  </Status>
                </>
              )}
            </div>
          </Kaart>
        );
      })}
    </Pagina>
  );
}
