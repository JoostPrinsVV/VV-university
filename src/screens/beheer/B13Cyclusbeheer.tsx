import { useState } from 'react';
import {
  Button, Checkbox, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Select,
} from '@fluentui/react-components';
import { Kaart, Kpi, Leeg, Pagina, Status, Tabel } from '../../components/ui';
import type { Cyclus } from '../../data';
import { dagenTot, fmtDatum, plusDagen } from '../../lib/datum';
import { sluitCyclusAf, startCyclusjaar, wijsMentorToe, zetCyclusKlaar } from '../../state/acties';
import { actieveCyclus, isGestart } from '../../state/cyclus';
import { FASEN, faseLabel, functieNaam, inDienst, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

const plusJaar = (iso: string): string => `${Number(iso.slice(0, 4)) + 1}${iso.slice(4)}`;

export function B13Cyclusbeheer() {
  const { db, ik, rol, muteer, meld } = useApp();
  const [zoek, setZoek] = useState('');
  const [zonderMentor, setZonderMentor] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [sluit, setSluit] = useState<{ cyclus: Cyclus; reden: string } | null>(null);

  if (rol !== 'hrLo') {
    return (
      <Pagina id="B13" titel="Dit scherm is alleen voor HR" eisen="RR-06">
        <Leeg>De cyclus en de mentoren beheert HR. Vraag HR om een wijziging.</Leeg>
      </Pagina>
    );
  }

  const inst = db.instellingen;
  const jaar = inst.cyclusJaar;
  const medewerkers = inDienst(db).sort((a, b) => a.naam.localeCompare(b.naam));
  const rijen = medewerkers.map((p) => {
    const cycli = db.cycli.filter((c) => c.persoonId === p.id).sort((a, b) => a.jaar - b.jaar);
    const open = cycli.filter((c) => c.fase !== 'afgerond');
    return { p, open, huidig: cycli.find((c) => c.jaar === jaar), mentorId: (actieveCyclus(db, p.id) ?? open[0])?.mentorId ?? null };
  });
  const zonderCyclus = rijen.filter((r) => !r.huidig);
  const geenMentor = rijen.filter((r) => r.open.length > 0 && !r.mentorId);
  const vorige = db.cycli.filter((c) => c.jaar === jaar - 1);
  const vorigeOpen = vorige.filter((c) => c.fase !== 'afgerond');
  // Een volgend jaar zet je klaar zodra het ingestelde jaar loopt.
  const jaarLoopt = dagenTot(inst.cyclusTermijnen.start) <= 60;
  const gaanMee = db.leerdoelen.filter((d) => d.status === 'niet behaald' && d.meenemen && !db.leerdoelen.some((x) => x.voortgezetVan === d.id)).length;
  const zichtbaar = rijen.filter((r) => r.p.naam.toLowerCase().includes(zoek.trim().toLowerCase()) && (!zonderMentor || (r.open.length > 0 && !r.mentorId)));

  const zetAllenKlaar = () => {
    muteer((d) => zonderCyclus.forEach((r) => zetCyclusKlaar(d, r.p.id, jaar, ik.id)));
    meld(`De cyclus ${jaar} staat klaar voor ${zonderCyclus.length} ${zonderCyclus.length === 1 ? 'medewerker' : 'medewerkers'}. Ze krijgen een melding.`);
  };

  const startJaar = () => {
    muteer((d) => {
      startCyclusjaar(d, ik.id);
    });
    meld(`De cyclus ${jaar + 1} staat klaar voor ${medewerkers.length} medewerkers. De termijnen zijn een jaar opgeschoven.`);
    setStartOpen(false);
  };

  const kiesMentor = (persoonId: string, naam: string, mentorId: string) => {
    muteer((d) => wijsMentorToe(d, persoonId, mentorId || null, ik.id));
    meld(mentorId ? `${naamVan(db, mentorId)} is nu mentor van ${naam}. Beiden krijgen een melding.` : `${naam} heeft nu geen mentor.`);
  };

  return (
    <Pagina
      id="B13"
      titel="Wie begeleidt wie, en in welk jaar?"
      intro="Koppel mentoren, zet de cyclus klaar voor wie instroomt en start het nieuwe cyclusjaar. Je ziet per medewerker de fase en de begeleiders, niet de inhoud van doelen, feedback, reflecties of verslagen."
      eisen="PC-01, PC-03, RR-01, RR-03, RR-06"
    >
      <div className="raster raster--4">
        <Kpi waarde={medewerkers.length} label="Medewerkers in dienst" />
        <Kpi waarde={zonderCyclus.length} label={`Zonder cyclus ${jaar}`} toon={zonderCyclus.length ? 'let-op' : 'goed'} />
        <Kpi waarde={geenMentor.length} label="In een cyclus zonder mentor" toon={geenMentor.length ? 'info' : 'goed'} />
        <Kpi waarde={vorigeOpen.length} label={`Cyclus ${jaar - 1} nog open`} toon={vorigeOpen.length ? 'info' : 'goed'} />
      </div>

      <Kaart titel="Jaarovergang">
        <ul className="regels">
          <li>
            <div className="stapel stapel--krap">
              <span className="vet">Cyclus {jaar - 1} afronden</span>
              <span className="klein gedempt">
                {vorige.length - vorigeOpen.length} van {vorige.length} cycli afgerond. Een cyclus sluit vanzelf als alle stappen klaar zijn; in de lijst hieronder sluit je er een met de hand af.
              </span>
            </div>
            <Status toon={vorigeOpen.length ? 'info' : 'goed'}>{vorigeOpen.length ? `${vorigeOpen.length} nog open` : 'Afgerond'}</Status>
          </li>
          <li>
            <div className="stapel stapel--krap">
              <span className="vet">Cyclus {jaar} klaarzetten</span>
              <span className="klein gedempt">
                {zonderCyclus.length
                  ? `${zonderCyclus.length} ${zonderCyclus.length === 1 ? 'medewerker heeft' : 'medewerkers hebben'} nog geen cyclus ${jaar}. Wie instroomt terwijl de cyclus loopt, krijgt een eigen termijn voor het startgesprek en de doelen; wat eerder had moeten gebeuren, vervalt.`
                  : `Iedereen in dienst heeft een cyclus ${jaar}. Bij een indiensttreding komt de cyclus er vanzelf bij.`}
              </span>
            </div>
            {zonderCyclus.length > 0 && (
              <Button appearance="primary" onClick={zetAllenKlaar}>Zet klaar voor {zonderCyclus.length} {zonderCyclus.length === 1 ? 'medewerker' : 'medewerkers'}</Button>
            )}
          </li>
          <li>
            <div className="stapel stapel--krap">
              <span className="vet">Cyclus {jaar + 1} starten</span>
              <span className="klein gedempt">
                {jaarLoopt
                  ? `De termijnen schuiven een jaar op en iedereen in dienst krijgt een cyclus ${jaar + 1}. De mentor gaat mee, net als de doelen die niet zijn behaald en meegaan. De cyclus ${jaar} loopt door tot hij is afgerond.`
                  : `De cyclus ${jaar} staat klaar en gaat lopen rond ${fmtDatum(plusDagen(inst.cyclusTermijnen.start, -60))}. Een volgend jaar start je daarna.`}
              </span>
            </div>
            <Button appearance="outline" disabled={!jaarLoopt} onClick={() => setStartOpen(true)}>Start cyclus {jaar + 1}</Button>
          </li>
        </ul>
      </Kaart>

      <Kaart
        titel="Medewerkers en hun begeleiders"
        extra={
          <div className="rij">
            <Checkbox label="Alleen zonder mentor" checked={zonderMentor} onChange={(_, d) => setZonderMentor(d.checked === true)} />
            <Input placeholder="Zoek op naam" aria-label="Zoek op naam" value={zoek} onChange={(_, d) => setZoek(d.value)} />
          </div>
        }
      >
        {zichtbaar.length === 0 && <Leeg>Geen medewerkers gevonden.</Leeg>}
        {zichtbaar.length > 0 && (
          <Tabel koppen={['Medewerker', 'Leidinggevende', 'Mentor', 'Cyclus', 'Acties']}>
            {zichtbaar.map(({ p, open, huidig, mentorId }) => (
              <tr key={p.id}>
                <td>
                  <div className="vet">{p.naam}</div>
                  <div className="klein gedempt">{functieNaam(db, p)}, {p.team}</div>
                </td>
                <td>
                  {p.leidinggevendeId ? naamVan(db, p.leidinggevendeId) : <span className="gedempt">Niet in het platform</span>}
                  <div className="klein gedempt">Uit AFAS</div>
                </td>
                <td>
                  {open.length === 0 ? (
                    <span className="klein gedempt">Zet eerst de cyclus klaar</span>
                  ) : (
                    <Select aria-label={`Mentor van ${p.naam}`} value={mentorId ?? ''} onChange={(_, d) => kiesMentor(p.id, p.naam, d.value)}>
                      <option value="">Geen mentor</option>
                      {medewerkers.filter((m) => m.id !== p.id).map((m) => (
                        <option key={m.id} value={m.id}>{m.naam}</option>
                      ))}
                    </Select>
                  )}
                </td>
                <td>
                  <div className="stapel stapel--krap">
                    {open.map((c) => (
                      <span key={c.id}>
                        {c.jaar}: {isGestart(db, c) ? faseLabel(c.fase) : 'staat klaar'}
                        {c.startdatum && <span className="klein gedempt"> · ingestroomd op {fmtDatum(c.startdatum)}</span>}
                      </span>
                    ))}
                    {!huidig && <Status toon="let-op">Geen cyclus {jaar}</Status>}
                  </div>
                </td>
                <td>
                  <div className="stapel stapel--krap">
                    {!huidig && (
                      <Button
                        size="small"
                        appearance="outline"
                        onClick={() => {
                          muteer((d) => {
                            zetCyclusKlaar(d, p.id, jaar, ik.id);
                          });
                          meld(`De cyclus ${jaar} staat klaar voor ${p.naam}.`);
                        }}
                      >
                        Zet cyclus {jaar} klaar
                      </Button>
                    )}
                    {open.map((c) => (
                      <Button key={c.id} size="small" appearance="subtle" onClick={() => setSluit({ cyclus: c, reden: '' })}>Sluit {c.jaar} af</Button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </Tabel>
        )}
        <span className="klein gedempt">
          Een nieuwe mentor ziet de doelen, feedback, reflecties en verslagen van de lopende cyclus; de vorige mentor niet meer. Geplande gesprekken gaan mee. De leidinggevende volgt uit AFAS.
        </span>
      </Kaart>

      <Dialog open={startOpen} onOpenChange={(_, d) => !d.open && setStartOpen(false)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Start cyclus {jaar + 1}</DialogTitle>
            <DialogContent>
              <div className="stapel">
                <p>
                  {medewerkers.length} medewerkers krijgen een cyclus {jaar + 1} en een melding. {gaanMee === 1 ? '1 doel gaat' : `${gaanMee} doelen gaan`} mee als concept.
                  De cyclus {jaar} loopt door tot hij is afgerond.
                </p>
                <dl className="dl">
                  {FASEN.map((f) => (
                    <div key={f.id} style={{ display: 'contents' }}>
                      <dt>{f.label}</dt>
                      <dd>uiterlijk {fmtDatum(plusJaar(inst.cyclusTermijnen[f.id]))}</dd>
                    </div>
                  ))}
                  {inst.cyclusregels.mentorgesprekken.map((d, i) => (
                    <div key={d} style={{ display: 'contents' }}>
                      <dt>Mentorgesprek {i + 1}</dt>
                      <dd>uiterlijk {fmtDatum(plusJaar(d))}</dd>
                    </div>
                  ))}
                </dl>
                <p className="klein gedempt">De termijnen pas je daarna aan bij Instellingen. Dit kun je niet terugdraaien.</p>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setStartOpen(false)}>Annuleer</Button>
              <Button appearance="primary" onClick={startJaar}>Start cyclus {jaar + 1}</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>

      <Dialog open={!!sluit} onOpenChange={(_, d) => !d.open && setSluit(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Sluit de cyclus {sluit?.cyclus.jaar} van {naamVan(db, sluit?.cyclus.persoonId)} af</DialogTitle>
            <DialogContent>
              <div className="stapel">
                <p>Open stappen vervallen en de medewerker krijgt een melding met de reden. Doelen, feedback en verslagen blijven bewaard. Dit kun je niet terugdraaien.</p>
                <Field label="Reden" required hint="Bijvoorbeeld: uit dienst per 1 februari, of langdurig afwezig.">
                  <Input value={sluit?.reden ?? ''} onChange={(_, d) => setSluit((s) => (s ? { ...s, reden: d.value } : s))} />
                </Field>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setSluit(null)}>Annuleer</Button>
              <Button
                appearance="primary"
                disabled={!sluit?.reden.trim()}
                onClick={() => {
                  if (!sluit) return;
                  muteer((d) => sluitCyclusAf(d, sluit.cyclus.id, sluit.reden.trim(), ik.id));
                  meld(`De cyclus ${sluit.cyclus.jaar} van ${naamVan(db, sluit.cyclus.persoonId)} is afgesloten.`);
                  setSluit(null);
                }}
              >
                Sluit de cyclus af
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
