import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Select, Tab, TabList } from '@fluentui/react-components';
import { Avatar, Kaart, Kpi, Label, Leeg, Pagina, Status, Tabel } from '../../components/ui';
import type { Gesprekstype, Persoon } from '../../data';
import { fmtDatum, fmtEuro } from '../../lib/datum';
import { beoordeelAanvraag, planGesprek } from '../../state/acties';
import { actieveCyclus, compliance, faseLabel, functieNaam, itemVan, signalenVoor, teamVan } from '../../state/selectors';
import { useApp } from '../../state/store';
import { cyclusstappen, GESPREKSNAAM } from '../../state/cyclus';

export function S14Teamoverzicht() {
  const { db, ik, rol, muteer, meld } = useApp();
  const navigate = useNavigate();
  const alsMentor = rol === 'mentor';
  const team = teamVan(db, ik.id, alsMentor ? 'mentor' : 'leidinggevende');
  const [gesprekVoor, setGesprekVoor] = useState<Persoon | null>(null);
  const [type, setType] = useState<Gesprekstype>('start');
  const [datum, setDatum] = useState('2026-12-16');
  const [weergave, setWeergave] = useState<'kaarten' | 'tabel'>('kaarten');

  const rijen = team.map((p) => {
    const cyclus = actieveCyclus(db, p.id);
    const doelen = cyclus ? db.leerdoelen.filter((d) => d.cyclusId === cyclus.id) : [];
    return { p, cyclus, doelen, comp: compliance(db, p.id), signalen: signalenVoor(db, p.id) };
  });
  const teLaat = rijen.filter((r) => r.comp.toon === 'te-laat');
  const akkoordOpen = rijen.filter((r) => r.doelen.some((d) => d.status === 'ter akkoord'));
  const zonderGesprek = rijen.filter((r) => r.signalen.some((s) => s.startsWith('Startgesprek niet gepland')));
  const gesprekCyclus = gesprekVoor ? actieveCyclus(db, gesprekVoor.id) : undefined;
  const typen = (Object.keys(GESPREKSNAAM) as Gesprekstype[]).filter((t) => t !== 'mentor' || !!gesprekCyclus?.mentorId);

  /** Opent de dialoog met het eerste gesprek uit de cyclus dat nog niet gepland is. */
  const openGesprek = (p: Persoon) => {
    const cyclus = actieveCyclus(db, p.id);
    const stap = cyclus ? cyclusstappen(db, cyclus).find((s) => s.soort === 'gesprek' && !s.gepland) : undefined;
    setGesprekVoor(p);
    setType(stap?.gesprekstype ?? 'voortgang');
  };
  // Aanvragen voor items waarvoor akkoord nodig is; alleen de leidinggevende beslist (LO-22).
  const aanvragen = alsMentor ? [] : db.aanvragen.filter((a) => a.status === 'aangevraagd' && team.some((p) => p.id === a.persoonId));

  const plan = () => {
    if (!gesprekVoor) return;
    const cyclus = actieveCyclus(db, gesprekVoor.id);
    if (!cyclus) return;
    // Een mentorgesprek is van de medewerker en de mentor; bij de andere gesprekken schuift de leidinggevende aan.
    const deelnemers = [...new Set((type === 'mentor' ? [gesprekVoor.id, cyclus.mentorId] : [gesprekVoor.id, ik.id, cyclus.mentorId]).filter((x): x is string => !!x))];
    muteer((d) => planGesprek(d, cyclus.id, type, datum, deelnemers, ik.id));
    meld(`${GESPREKSNAAM[type]} met ${gesprekVoor.naam} gepland op ${fmtDatum(datum)}. De Outlook-uitnodiging is verstuurd (simulatie).`);
    setGesprekVoor(null);
  };

  return (
    <Pagina
      hero
      id="S14"
      titel={alsMentor ? 'Hoe staan je mentees ervoor?' : 'Hoe staat je team ervoor?'}
      intro={`${alsMentor ? 'Je mentees' : `Team ${ik.team}`}: cyclusfase, doelen, verplichte items en signalen per persoon. Een signaal uit de cyclus betekent dat een verplichte stap openstaat. De inhoud van feedback en doelen zie je alleen bij je eigen ${alsMentor ? 'mentees' : 'teamleden'} (RR-01).`}
      eisen="PC-08, SM-09, RR-01, TW-03, LO-22"
      acties={<Button appearance="primary" onClick={() => navigate('/toewijzen')}>Wijs een item toe</Button>}
    >
      <div className="raster raster--4">
        <Kpi waarde={team.length} label={alsMentor ? 'Mentees' : 'Teamleden'} />
        <Kpi waarde={teLaat.length} label="Te laat op verplichte items" toon={teLaat.length ? 'te-laat' : 'goed'} />
        <Kpi waarde={akkoordOpen.length} label="Doelen wachten op akkoord" toon={akkoordOpen.length ? 'info' : 'goed'} />
        <Kpi waarde={zonderGesprek.length} label="Startgesprek niet gepland" toon={zonderGesprek.length ? 'let-op' : 'goed'} />
      </div>

      {aanvragen.length > 0 && (
        <Kaart titel="Aanvragen die op je akkoord wachten" extra={<Status toon="info">{aanvragen.length} open</Status>}>
          <ul className="regels">
            {aanvragen.map((a) => {
              const item = itemVan(db, a.itemId);
              const naam = team.find((p) => p.id === a.persoonId)?.naam;
              return (
                <li key={a.id}>
                  <div className="stapel stapel--krap">
                    <span className="vet">{naam}: {item?.titel}</span>
                    <span className="klein gedempt">{item ? `${fmtEuro(item.metadata.prijs)} · ${item.metadata.duurUren} uur · ${item.metadata.locatie}` : ''}</span>
                    <span className="klein">{a.motivatie}</span>
                  </div>
                  <div className="rij">
                    <Button
                      size="small"
                      appearance="outline"
                      onClick={() => {
                        muteer((d) => beoordeelAanvraag(d, a.id, false, 'Past dit jaar niet binnen het opleidingsbudget.', ik.id));
                        meld(`De aanvraag van ${naam} is afgewezen. ${naam} krijgt een melding.`, 'info');
                      }}
                    >
                      Wijs af
                    </Button>
                    <Button
                      size="small"
                      appearance="primary"
                      onClick={() => {
                        muteer((d) => beoordeelAanvraag(d, a.id, true, '', ik.id));
                        meld(`Akkoord gegeven. ${naam} kan zich nu inschrijven.`);
                      }}
                    >
                      Geef akkoord
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Kaart>
      )}

      <div className="rij rij--tussen">
        <h2 className="subheading">{alsMentor ? 'Je mentees' : 'Je team'}</h2>
        <TabList size="small" selectedValue={weergave} onTabSelect={(_, d) => setWeergave(d.value as 'kaarten' | 'tabel')} aria-label="Weergave">
          <Tab value="kaarten">Kaarten</Tab>
          <Tab value="tabel">Tabel</Tab>
        </TabList>
      </div>
      {team.length === 0 && <Leeg>Er vallen geen personen onder deze rol.</Leeg>}

      {weergave === 'kaarten' && (
        <div className="galerij">
          {rijen.map(({ p, cyclus, doelen, comp, signalen }) => (
            <article className="persoonkaart" key={p.id}>
              <div className="persoonkaart__kop">
                <Avatar naam={p.naam} groot />
                <div>
                  <Link to={`/team/${p.id}`}>{p.naam}</Link>
                  <div className="klein gedempt">{functieNaam(db, p)}</div>
                </div>
              </div>
              <div className="rij">
                <Status toon={comp.toon}>{comp.label}</Status>
                <Label>{cyclus ? `${cyclus.jaar}: ${faseLabel(cyclus.fase)}` : 'Geen cyclus'}</Label>
                <Label>{doelen.length} {doelen.length === 1 ? 'doel' : 'doelen'}{doelen.some((d) => d.status === 'ter akkoord') ? ', akkoord open' : ''}</Label>
              </div>
              {signalen.length > 0 ? (
                <ul className="lijst klein">
                  {signalen.slice(0, 3).map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                  {signalen.length > 3 && <li>en nog {signalen.length - 3}</li>}
                </ul>
              ) : (
                <span className="klein gedempt">Geen signalen</span>
              )}
              <div className="rij">
                <Button size="small" appearance="primary" onClick={() => navigate(`/team/${p.id}`)}>Open</Button>
                <Button size="small" appearance="outline" onClick={() => navigate(`/toewijzen?persoon=${p.id}`)}>Wijs toe</Button>
                <Button size="small" appearance="outline" onClick={() => openGesprek(p)}>Plan gesprek</Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {weergave === 'tabel' && (
      <Kaart>
        <Tabel koppen={['Naam', 'Cyclus', 'Doelen', 'Verplichte items', 'Signalen', 'Acties']}>
          {rijen.map(({ p, cyclus, doelen, comp, signalen }) => (
            <tr key={p.id}>
              <td>
                <Link to={`/team/${p.id}`} className="vet">{p.naam}</Link>
                <div className="klein gedempt">{functieNaam(db, p)}</div>
              </td>
              <td>{cyclus ? `${cyclus.jaar}: ${faseLabel(cyclus.fase)}` : 'Geen cyclus'}</td>
              <td>
                {doelen.length === 0 ? <Status toon="neutraal">Geen doelen</Status> : (
                  <div className="stapel stapel--krap">
                    {doelen.map((d) => (
                      <Status key={d.id} toon={d.status === 'akkoord' ? 'goed' : d.status === 'ter akkoord' ? 'info' : 'neutraal'}>{d.status}</Status>
                    ))}
                  </div>
                )}
              </td>
              <td>
                <Status toon={comp.toon}>{comp.label}</Status>
                {comp.teLaat.map((t) => (
                  <div className="klein gedempt" key={t.id}>{itemVan(db, t.itemId)?.titel}, deadline {fmtDatum(t.deadline)}</div>
                ))}
              </td>
              <td>
                {signalen.length === 0 ? <span className="klein gedempt">Geen</span> : (
                  <ul className="lijst klein">
                    {signalen.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
              </td>
              <td>
                <div className="stapel stapel--krap">
                  <Button size="small" appearance="outline" onClick={() => navigate(`/toewijzen?persoon=${p.id}`)}>Wijs toe</Button>
                  <Button size="small" appearance="outline" onClick={() => openGesprek(p)}>Plan gesprek</Button>
                  {comp.teLaat.length > 0 && (
                    <Button size="small" appearance="subtle" onClick={() => meld(`Herinnering verstuurd naar ${p.naam} via Teams en e-mail (simulatie).`)}>Stuur herinnering</Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Tabel>
      </Kaart>
      )}

      <Dialog open={!!gesprekVoor} onOpenChange={(_, d) => !d.open && setGesprekVoor(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Plan een gesprek met {gesprekVoor?.naam}</DialogTitle>
            <DialogContent>
              <div className="stapel">
                <Field label="Soort gesprek">
                  <Select value={type} onChange={(_, d) => setType(d.value as Gesprekstype)}>
                    {typen.map((t) => (
                      <option key={t} value={t}>{GESPREKSNAAM[t]}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Datum">
                  <Input type="date" value={datum} onChange={(_, d) => setDatum(d.value)} />
                </Field>
                <p className="klein gedempt">De uitnodiging gaat via Outlook, met het voorbereidingsformulier als bijlage. Het verslag leg je daarna vast op het scherm van {gesprekVoor?.naam.split(' ')[0]}; die bevestigt het.</p>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setGesprekVoor(null)}>Annuleer</Button>
              <Button appearance="primary" disabled={!datum} onClick={plan}>Plan in Outlook</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
