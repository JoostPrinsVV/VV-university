import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Radio, RadioGroup, Select, Switch,
  Tab, TabList, Textarea,
} from '@fluentui/react-components';
import { Avatar, Kaart, Label, Leeg, Melding, Pagina, Status, Tabel } from '../../components/ui';
import { MELDSOORTEN, VERPLICHTE_MELDINGEN, type Meldkanaal, type Notificatiesoort, type Rolbezetting, type Voorkeuren } from '../../data';
import { fmtDatum, NU, VANDAAG } from '../../lib/datum';
import { bewaarVoorkeuren, vraagCorrectie } from '../../state/acties';
import { certificatenVan } from '../../state/certificaten';
import { actieveCyclus, competentieNaam, functieNaam, naamVan, voorkeurenVan } from '../../state/selectors';
import { useApp } from '../../state/store';
import { ROLNAAM } from '../beheer/B05RollenGroepen';

const TABS = [
  { id: 'profiel', label: 'Profiel' },
  { id: 'meldingen', label: 'Meldingen' },
  { id: 'voorkeuren', label: 'Voorkeuren' },
  { id: 'privacy', label: 'Privacy en gegevens' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const KANALEN: { id: Meldkanaal; naam: string }[] = [
  { id: 'platform', naam: 'In het platform' },
  { id: 'teams', naam: 'Teams' },
  { id: 'eMail', naam: 'E-mail' },
];

const ACCOUNT: Record<'privé' | 'zakelijk' | 'extern', string> = {
  zakelijk: 'Zakelijk account',
  privé: 'Privé-e-mailadres',
  extern: 'Extern account',
};

const TAALNAAM = { nl: 'Nederlands', en: 'English' } as const;

const VELDEN = ['Naam', 'Functie', 'Team', 'Vestiging', 'Werkgever', 'Leidinggevende', 'Datum in dienst', 'PE-plicht', 'Iets anders'];

function scopeTekst(r: Rolbezetting): string {
  switch (r.scopeType) {
    case 'alle': return 'Hele organisatie';
    case 'mentees': return 'Je mentees';
    case 'team': return `Team ${r.scopeId ?? ''}`;
    case 'vestiging': return `Vestiging ${r.scopeId ?? ''}`;
    case 'discipline': return `Discipline ${r.scopeId ?? ''}`;
    default: return r.rol === 'externeDocent' ? 'Eén sessie' : 'Eigen gegevens';
  }
}

/** Profiel en persoonlijke instellingen (S18): gegevens uit AFAS zijn alleen-lezen, voorkeuren bewaar je direct. */
export function S18Profiel() {
  const { tab: tabParam } = useParams();
  const { db, ik, muteer, meld } = useApp();
  const navigate = useNavigate();
  const tab: TabId = TABS.some((t) => t.id === tabParam) ? (tabParam as TabId) : 'profiel';
  const v = voorkeurenVan(db, ik.id);
  const [bewaard, setBewaard] = useState(false);
  const [correctie, setCorrectie] = useState(false);
  const [veld, setVeld] = useState(VELDEN[0]);
  const [toelichting, setToelichting] = useState('');
  const [dieet, setDieet] = useState(v.dieetwensen);
  const klok = useRef<number>();
  useEffect(() => () => window.clearTimeout(klok.current), []);

  /** Elke wijziging wordt direct bewaard; de kop bevestigt dat kort. */
  const bewaar = (wijziging: Parameters<typeof bewaarVoorkeuren>[2]) => {
    muteer((d) => bewaarVoorkeuren(d, ik.id, wijziging));
    setBewaard(true);
    window.clearTimeout(klok.current);
    klok.current = window.setTimeout(() => setBewaard(false), 2200);
  };

  const intern = Boolean(ik.personeelsnummer);
  // Wie nog niet in dienst is (pre-onboarding), heeft de rol Medewerker nog niet.
  const inDienst = intern && Boolean(ik.indienstdatum) && ik.indienstdatum! <= VANDAAG;
  const functie = db.functies.find((f) => f.id === ik.functieId);
  const cyclus = actieveCyclus(db, ik.id);
  const identiteiten = db.identiteiten.filter((i) => i.persoonId === ik.id);
  const rollen = db.rolbezettingen.filter((r) => r.persoonId === ik.id);
  const verzoeken = db.correctieverzoeken.filter((c) => c.persoonId === ik.id);
  const bewijzen = certificatenVan(db, ik.id).filter((c) => c.record.certificaatnummer);
  const ongelezen = db.notificaties.filter((n) => n.persoonId === ik.id && !n.gelezen).length;

  const zetKanaal = (soort: Notificatiesoort, kanaal: Meldkanaal, aan: boolean) => {
    const meldingen: Voorkeuren['meldingen'] = { ...v.meldingen, [soort]: { ...v.meldingen[soort], [kanaal]: aan } };
    bewaar({ meldingen });
  };

  const wisselInteresse = (id: string) =>
    bewaar({ interesseIds: v.interesseIds.includes(id) ? v.interesseIds.filter((x) => x !== id) : [...v.interesseIds, id] });

  const exporteer = () => {
    // Inzagerecht en geen lock-in: alles wat het platform over jou vastlegt, in één bestand (AVG, NF-10).
    const cyclusIds = db.cycli.filter((c) => c.persoonId === ik.id).map((c) => c.id);
    const studieIds = db.studies.filter((s) => s.persoonId === ik.id).map((s) => s.id);
    const alles = {
      geexporteerdOp: NU,
      persoon: ik,
      identiteiten,
      rollen,
      voorkeuren: v,
      cycli: db.cycli.filter((c) => c.persoonId === ik.id),
      leerdoelen: db.leerdoelen.filter((d) => cyclusIds.includes(d.cyclusId)),
      ontvangenFeedback: db.feedbackverzoeken.filter((f) => f.aanvragerId === ik.id),
      gesprekken: db.gesprekken.filter((g) => cyclusIds.includes(g.cyclusId)),
      leerrecords: db.leerrecords.filter((r) => r.persoonId === ik.id),
      inschrijvingen: db.inschrijvingen.filter((i) => i.persoonId === ik.id),
      evaluaties: db.evaluaties.filter((e) => e.persoonId === ik.id),
      toewijzingen: db.toewijzingen.filter((t) => t.persoonId === ik.id),
      interesses: db.interesses.filter((i) => i.persoonId === ik.id),
      aanvragen: db.aanvragen.filter((a) => a.persoonId === ik.id),
      studies: db.studies.filter((s) => s.persoonId === ik.id),
      studievakken: db.studievakken.filter((x) => studieIds.includes(x.studieId)),
      studiedocumenten: db.studiedocumenten.filter((x) => studieIds.includes(x.studieId)),
      meldingen: db.notificaties.filter((n) => n.persoonId === ik.id),
      correctieverzoeken: verzoeken,
    };
    const blob = new Blob([JSON.stringify(alles, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `mijn-gegevens-${ik.personeelsnummer ?? ik.id}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    meld('Je gegevens zijn gedownload.');
  };

  const verstuurCorrectie = () => {
    muteer((d) => vraagCorrectie(d, ik.id, veld, toelichting));
    meld('Je verzoek ligt bij HR. Je ziet de status op je profiel.');
    setCorrectie(false);
    setToelichting('');
  };

  return (
    <Pagina
      id="S18"
      titel="Hoe wil jij V&V University gebruiken?"
      intro="Je gegevens, je meldingen en je voorkeuren op één plek. Een wijziging in je instellingen bewaar je direct."
      eisen="RR-01, RR-03, TW-03, NF-04, NF-05, NF-10, AVG"
      acties={<Status toon={bewaard ? 'goed' : 'neutraal'}>{bewaard ? 'Bewaard' : 'Wijzigingen bewaar je direct'}</Status>}
    >
      <section className="kaart profielkop">
        <Avatar naam={ik.naam} groot />
        <div className="stapel stapel--krap">
          <h2 className="subheading">{ik.naam}</h2>
          <span className="gedempt">{intern ? `${functieNaam(db, ik)} · ${ik.team} · ${ik.vestiging}` : 'Extern account'}</span>
          <div className="rij">
            {inDienst && <Label>Medewerker</Label>}
            {rollen.map((r) => (
              <Label key={r.id}>{ROLNAAM[r.rol]}</Label>
            ))}
            {ik.pePlichtig && <Label verplicht>PE-plichtig</Label>}
          </div>
        </div>
      </section>

      <TabList selectedValue={tab} onTabSelect={(_, d) => navigate(`/profiel/${d.value as string}`, { replace: true })} aria-label="Onderdelen van je profiel">
        {TABS.map((t) => (
          <Tab key={t.id} value={t.id}>{t.label}</Tab>
        ))}
      </TabList>

      {tab === 'profiel' && (
        <>
          <Kaart titel="Basisgegevens" extra={<Label>{intern ? 'Bron: AFAS' : 'Bron: je uitnodiging'}</Label>}>
            <dl className="dl">
              <dt>Naam</dt><dd>{ik.naam}</dd>
              {intern && (<><dt>Personeelsnummer</dt><dd>{ik.personeelsnummer}</dd></>)}
              <dt>E-mail</dt><dd>{ik.eMail}</dd>
              {intern && (
                <>
                  <dt>Functie</dt><dd>{functieNaam(db, ik)}</dd>
                  <dt>Loopbaanniveau</dt><dd>{functie?.loopbaanniveau ?? 'Niet bekend'}</dd>
                  <dt>Discipline</dt><dd>{ik.discipline}</dd>
                  <dt>Team</dt><dd>{ik.team}</dd>
                  <dt>Vestiging</dt><dd>{ik.vestiging}</dd>
                  <dt>Werkgever</dt><dd>{ik.werkgever}</dd>
                  <dt>{inDienst ? 'In dienst sinds' : 'Eerste werkdag'}</dt><dd>{fmtDatum(ik.indienstdatum)}</dd>
                  <dt>PE-plichtig</dt><dd>{ik.pePlichtig ? 'Ja' : 'Nee'}</dd>
                  <dt>Leidinggevende</dt><dd>{ik.leidinggevendeId ? naamVan(db, ik.leidinggevendeId) : 'Geen'}</dd>
                  <dt>Mentor</dt><dd>{cyclus?.mentorId ? naamVan(db, cyclus.mentorId) : 'Nog niet gekoppeld'}</dd>
                </>
              )}
            </dl>
            {intern ? (
              <>
                <p className="klein gedempt">Deze gegevens komen uit AFAS en wijzig je hier niet. Je mentor wordt in het platform gekoppeld (RR-03).</p>
                <div>
                  <Button appearance="outline" onClick={() => setCorrectie(true)}>Klopt er iets niet? Vraag een correctie aan</Button>
                </div>
              </>
            ) : (
              <p className="klein gedempt">Je bent uitgenodigd als externe. Klopt er iets niet, neem dan contact op met de organisator van je sessie.</p>
            )}
          </Kaart>

          <div className="raster raster--2">
            <Kaart titel="Accounts en inloggen">
              <ul className="regels">
                {identiteiten.map((i) => (
                  <li key={i.id}>
                    <div className="stapel stapel--krap">
                      <span className="vet">{ACCOUNT[i.type]}</span>
                      <span className="klein gedempt">{i.eMail}</span>
                    </div>
                    <Status toon={i.geldigTot ? 'let-op' : 'goed'}>{i.geldigTot ? `Geldig tot ${fmtDatum(i.geldigTot)}` : 'Actief'}</Status>
                  </li>
                ))}
              </ul>
              {identiteiten.some((i) => i.type === 'zakelijk') && (
                <p className="klein gedempt">Je logt in met je Microsoft-account van Visser &amp; Visser. Je wachtwoord en tweestapsverificatie beheer je bij Microsoft, niet hier.</p>
              )}
              {identiteiten.some((i) => i.type === 'privé') && (
                <p className="klein gedempt">Je privé-e-mailadres gebruiken we alleen tot je eerste werkdag. Daarna koppelen we je zakelijke account aan hetzelfde dossier en verwijderen we dit adres.</p>
              )}
              {identiteiten.some((i) => i.type === 'extern') && (
                <p className="klein gedempt">Je toegang is tijdelijk en geldt voor één sessie (RR-05). Na de einddatum wordt je account uitgeschakeld en worden je gegevens na 30 dagen verwijderd.</p>
              )}
            </Kaart>

            <Kaart titel="Je rollen">
              <ul className="regels">
                {inDienst && (
                  <li>
                    <div className="stapel stapel--krap">
                      <span className="vet">Medewerker</span>
                      <span className="klein gedempt">Eigen gegevens</span>
                    </div>
                    <Status toon="goed">Actief</Status>
                  </li>
                )}
                {rollen.map((r) => (
                  <li key={r.id}>
                    <div className="stapel stapel--krap">
                      <span className="vet">{ROLNAAM[r.rol]}</span>
                      <span className="klein gedempt">{scopeTekst(r)}</span>
                    </div>
                    <Status toon={r.tot ? 'let-op' : 'goed'}>{r.tot ? `Tot ${fmtDatum(r.tot)}` : 'Actief'}</Status>
                  </li>
                ))}
              </ul>
              <p className="klein gedempt">Je rechten volgen uit je rollen. Een rol vraag je aan bij de functioneel beheerder; de relatie met je leidinggevende komt uit AFAS.</p>
            </Kaart>
          </div>

          {verzoeken.length > 0 && (
            <Kaart titel="Je correctieverzoeken">
              <ul className="regels">
                {verzoeken.map((c) => (
                  <li key={c.id}>
                    <div className="stapel stapel--krap">
                      <span className="vet">{c.veld}</span>
                      <span className="klein gedempt">{fmtDatum(c.datum)} · {c.toelichting}</span>
                    </div>
                    <Status toon={c.status === 'verwerkt' ? 'goed' : 'info'}>{c.status === 'verwerkt' ? 'Verwerkt in AFAS' : 'Ligt bij HR'}</Status>
                  </li>
                ))}
              </ul>
            </Kaart>
          )}
        </>
      )}

      {tab === 'meldingen' && (
        <>
          <Kaart titel="Welke meldingen wil je krijgen?" extra={<span className="klein gedempt">{ongelezen} ongelezen</span>}>
            <p className="gedempt">Kies per soort melding waar je die wilt ontvangen. Alleen meldingen over afspraken en events staan altijd aan, zodat een uitnodiging of wijziging je altijd bereikt.</p>
            <Tabel koppen={['Melding', ...KANALEN.map((k) => k.naam)]}>
              {MELDSOORTEN.map((soort) => {
                const vast = VERPLICHTE_MELDINGEN.includes(soort.id);
                return (
                  <tr key={soort.id}>
                    <td>
                      <div className="stapel stapel--krap">
                        <span className="rij"><span className="vet">{soort.naam}</span>{vast && <Label>Altijd aan</Label>}</span>
                        <span className="klein gedempt">{soort.uitleg}</span>
                      </div>
                    </td>
                    {KANALEN.map((kanaal) => (
                      <td key={kanaal.id}>
                        <Switch
                          aria-label={`${soort.naam} via ${kanaal.naam.toLowerCase()}`}
                          checked={v.meldingen[soort.id][kanaal.id]}
                          disabled={vast}
                          onChange={(_, d) => zetKanaal(soort.id, kanaal.id, d.checked)}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </Tabel>
          </Kaart>

          <Kaart titel="Hoe vaak wil je e-mail?" variant="subtiel">
            <RadioGroup value={v.eMailRitme} onChange={(_, d) => bewaar({ eMailRitme: d.value as Voorkeuren['eMailRitme'] })} aria-label="Ritme van e-mail">
              <Radio value="direct" label="Direct, per melding" />
              <Radio value="dagelijks" label="Eén samenvatting per dag, om 8.00 uur" />
            </RadioGroup>
            <Melding toon="info">In de mock-up zie je alleen de meldingen in het platform. Teams en e-mail worden niet echt verstuurd.</Melding>
          </Kaart>
        </>
      )}

      {tab === 'voorkeuren' && (
        <>
          <Kaart titel="Taal en weergave">
            <div className="raster raster--2">
              <Field label="Taal van de interface" hint={intern ? 'Standaard volgt de taal je gegevens in AFAS. Je mag zelf iets anders kiezen.' : undefined}>
                <Select value={v.taal ?? 'volg'} onChange={(_, d) => bewaar({ taal: d.value === 'volg' ? null : (d.value as 'nl' | 'en') })}>
                  <option value="volg">{intern ? 'Volg AFAS' : 'Standaard'} ({TAALNAAM[ik.taal]})</option>
                  <option value="nl">Nederlands</option>
                  <option value="en">English</option>
                </Select>
              </Field>
              <Field label="Catalogus opent als">
                <Select value={v.catalogusWeergave} onChange={(_, d) => bewaar({ catalogusWeergave: d.value as Voorkeuren['catalogusWeergave'] })}>
                  <option value="galerij">Galerij met omslagen</option>
                  <option value="lijst">Lijst</option>
                </Select>
              </Field>
            </div>
            {(v.taal ?? ik.taal) === 'en' && <Melding toon="let-op">Je voorkeur is bewaard. De Engelse interface is in de mock-up nog niet beschikbaar (NF-04); je ziet voorlopig Nederlands.</Melding>}
            <Switch
              label="Minder beweging: toon schermen zonder animaties"
              checked={v.minderBeweging}
              onChange={(_, d) => bewaar({ minderBeweging: d.checked })}
            />
            <p className="klein gedempt">Heb je in je besturingssysteem al "minder beweging" ingesteld, dan staan animaties vanzelf uit.</p>
          </Kaart>

          <Kaart titel="Waar wil je meer over leren?" extra={<span className="klein gedempt">{v.interesseIds.length} gekozen</span>}>
            <p className="gedempt">Kies de competenties die je interesseren, ook als je er geen leerdoel voor hebt. Bij Ontdekken krijg je dan een rij "Past bij je interesses".</p>
            <div className="rij">
              {db.competenties.map((k) => (
                <button key={k.id} type="button" className="keuzechip" aria-pressed={v.interesseIds.includes(k.id)} onClick={() => wisselInteresse(k.id)}>
                  {k.naam}
                </button>
              ))}
            </div>
            {functie && <span className="klein gedempt">Bij je functie horen: {functie.competentieIds.map((k) => competentieNaam(db, k)).join(', ')}.</span>}
          </Kaart>

          <Kaart titel="Events met lunch" variant="subtiel">
            <p className="gedempt">Dit is vrijwillig. Je vult het alleen in als je dat zelf wilt, en je haalt het weg wanneer je wilt.</p>
            <Field label="Dieetwensen of allergieën" hint="Alleen zichtbaar voor de organisatie van een sessie met lunch.">
              <Input
                value={dieet}
                onChange={(_, d) => setDieet(d.value)}
                onBlur={() => dieet.trim() !== v.dieetwensen && bewaar({ dieetwensen: dieet.trim() })}
              />
            </Field>
            {v.dieetwensen && (
              <div>
                <Button
                  appearance="outline"
                  onClick={() => {
                    setDieet('');
                    bewaar({ dieetwensen: '' });
                  }}
                >
                  Verwijder je dieetwensen
                </Button>
              </div>
            )}
          </Kaart>
        </>
      )}

      {tab === 'privacy' && (
        <>
          <Kaart titel="Wie ziet wat van jou?">
            <p className="gedempt">De inhoud van je doelen en feedback is alleen zichtbaar voor jou, je mentor en je leidinggevende (RR-01).</p>
            <ul className="regels">
              <li>
                <div className="stapel stapel--krap">
                  <span className="vet">Jij</span>
                  <span className="klein gedempt">Alles: je doelen, feedback, gesprekken, leerdossier, bewijzen en studies.</span>
                </div>
              </li>
              {intern && (
                <>
                  <li>
                    <div className="stapel stapel--krap">
                      <span className="vet">Je mentor{cyclus?.mentorId ? `: ${naamVan(db, cyclus.mentorId)}` : ''}</span>
                      <span className="klein gedempt">Je doelen, voortgang, feedback en leerdossier.</span>
                    </div>
                  </li>
                  <li>
                    <div className="stapel stapel--krap">
                      <span className="vet">Je leidinggevende{ik.leidinggevendeId ? `: ${naamVan(db, ik.leidinggevendeId)}` : ''}</span>
                      <span className="klein gedempt">Je doelen, voortgang, feedback, leerdossier, verplichte items en de voortgang van je studie.</span>
                    </div>
                  </li>
                  <li>
                    <div className="stapel stapel--krap">
                      <span className="vet">HR / L&amp;O</span>
                      <span className="klein gedempt">Je leerdossier, verplichte items, studies en facturen, en de status van je cyclus. Niet de inhoud van je doelen en feedback.</span>
                    </div>
                  </li>
                  <li>
                    <div className="stapel stapel--krap">
                      <span className="vet">Secretariaat en docent</span>
                      <span className="klein gedempt">Je inschrijving en aanwezigheid bij een sessie, en je dieetwensen als er lunch is.</span>
                    </div>
                  </li>
                  <li>
                    <div className="stapel stapel--krap">
                      <span className="vet">Vestigingsleider, disciplineverantwoordelijke en directie</span>
                      <span className="klein gedempt">Alleen cijfers over groepen van minimaal {db.instellingen.minimaleGroepsgrootte} personen, zonder namen (RR-02).</span>
                    </div>
                  </li>
                </>
              )}
              <li>
                <div className="stapel stapel--krap">
                  <span className="vet">Collega's</span>
                  <span className="klein gedempt">Niets. Wie jou feedback geeft, ziet alleen de eigen antwoorden.</span>
                </div>
              </li>
            </ul>
          </Kaart>

          <Kaart titel="Mogen derden je bewijzen controleren?">
            <Switch
              label="Laat een werkgever, opdrachtgever of toezichthouder mijn bewijzen controleren met het nummer"
              checked={v.bewijsDeelbaar}
              onChange={(_, d) => bewaar({ bewijsDeelbaar: d.checked })}
            />
            <p className="klein gedempt">
              Je hebt {bewijzen.length} {bewijzen.length === 1 ? 'bewijs' : 'bewijzen'} met een nummer. Wie het nummer heeft, ziet op de <Link to="/controleer">controlepagina</Link> alleen je naam, het aanbod, de datum en de geldigheid.
              {v.bewijsDeelbaar ? '' : ' Nu staat dit uit: de controlepagina meldt dat het bewijs niet wordt gedeeld.'}
            </p>
          </Kaart>

          <Kaart titel="Je gegevens" variant="subtiel">
            <p>Je hebt recht op inzage en correctie. Download alles wat het platform over jou vastlegt, of vraag een correctie aan van je gegevens uit AFAS.</p>
            <div className="rij">
              <Button appearance="primary" onClick={exporteer}>Exporteer al je gegevens</Button>
              {intern && <Button appearance="outline" onClick={() => setCorrectie(true)}>Vraag een correctie aan</Button>}
            </div>
            <span className="vet">Hoe lang bewaren we je gegevens?</span>
            <ul className="lijst klein">
              <li>Leerdossier en PE: tijdens je dienstverband en daarna de wettelijke termijn.</li>
              <li>Inhoud van feedback: na twee cycli geanonimiseerd.</li>
              <li>Gegevens van externen: 30 dagen na de einddatum verwijderd.</li>
            </ul>
            <span className="klein gedempt">Deze termijnen zijn een voorstel uit het ontwerp en moeten nog worden bevestigd.</span>
          </Kaart>
        </>
      )}

      {tab === 'profiel' && !intern && identiteiten.length === 0 && <Leeg>Er zijn geen accounts gekoppeld.</Leeg>}

      <Dialog open={correctie} onOpenChange={(_, d) => setCorrectie(d.open)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Vraag een correctie aan</DialogTitle>
            <DialogContent>
              <div className="stapel">
                <p className="gedempt">HR past het gegeven aan in AFAS. Daarna staat het hier vanzelf goed.</p>
                <Field label="Welk gegeven klopt niet?">
                  <Select value={veld} onChange={(_, d) => setVeld(d.value)}>
                    {VELDEN.map((naam) => (
                      <option key={naam} value={naam}>{naam}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Wat moet het zijn?" required>
                  <Textarea rows={3} value={toelichting} onChange={(_, d) => setToelichting(d.value)} />
                </Field>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setCorrectie(false)}>Annuleer</Button>
              <Button appearance="primary" disabled={!toelichting.trim()} onClick={verstuurCorrectie}>Verstuur naar HR</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
