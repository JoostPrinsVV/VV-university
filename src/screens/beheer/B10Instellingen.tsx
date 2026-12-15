import { useState } from 'react';
import { Button, Checkbox, Field, Input, Select } from '@fluentui/react-components';
import { Eis, Kaart, Pagina, Status, Tabel } from '../../components/ui';
import type { Cyclusfase, Cyclusregels, Cyclusuitzondering } from '../../data';
import { integraties } from '../../data/rapportage';
import { fmtDatum, fmtTijd } from '../../lib/datum';
import { beoordeelToewijzing, bewaarInstellingen, nieuwId, verwerkAfasMutatie, type AfasMutatie } from '../../state/acties';
import { dagelijkseVerwerking } from '../../state/automatisering';
import { FASEN, functieNaam, groepsleden, inDienst, itemVan, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

export function B10Instellingen() {
  const { db, ik, muteer, meld } = useApp();
  const inst = db.instellingen;

  const zetTermijn = (fase: Cyclusfase, datum: string) => {
    if (datum) muteer((d) => bewaarInstellingen(d, { cyclusTermijnen: { ...d.instellingen.cyclusTermijnen, [fase]: datum } }, ik.id));
  };

  // Mutatie uit AFAS (TW-08, RR-04): in het platform komt die uit de koppeling; hier kies je hem met de hand.
  type Mutatiesoort = 'functie' | 'team' | 'vestiging' | 'uitdienst';
  const medewerkers = inDienst(db).sort((a, b) => a.naam.localeCompare(b.naam));
  const [mutatie, setMutatie] = useState<{ persoonId: string; soort: Mutatiesoort; waarde: string; leidinggevendeId: string }>({ persoonId: '', soort: 'functie', waarde: '', leidinggevendeId: '' });
  const teams = [...new Set(medewerkers.map((p) => p.team))].sort();
  const vestigingen = [...new Set(medewerkers.map((p) => p.vestiging))].sort();
  const teBeoordelen = db.toewijzingen.filter((t) => t.herbeoordelen && t.status !== 'gesloten' && t.status !== 'afgerond');
  const mutatieKlaar = !!mutatie.persoonId && (mutatie.soort === 'uitdienst' || !!mutatie.waarde);
  const verwerkMutatie = () => {
    const invoer: AfasMutatie =
      mutatie.soort === 'functie' ? { functieId: mutatie.waarde }
        : mutatie.soort === 'team' ? { team: mutatie.waarde, ...(mutatie.leidinggevendeId ? { leidinggevendeId: mutatie.leidinggevendeId } : {}) }
          : mutatie.soort === 'vestiging' ? { vestiging: mutatie.waarde }
            : { uitdienstdatum: db.personen.find((p) => p.id === mutatie.persoonId)?.uitdienstdatum ?? '2026-12-07' };
    const r = verwerkAfasMutatie(structuredClone(db), mutatie.persoonId, invoer, ik.id);
    muteer((d) => {
      verwerkAfasMutatie(d, mutatie.persoonId, invoer, ik.id);
    });
    const naam = naamVan(db, mutatie.persoonId);
    meld(
      mutatie.soort === 'uitdienst'
        ? `${naam} is uit dienst: ${r.gesloten} toewijzingen gesloten, ${r.cycli} ${r.cycli === 1 ? 'cyclus' : 'cycli'} afgesloten.`
        : `Mutatie van ${naam} verwerkt: ${r.toegewezen} nieuw toegewezen, ${r.herbeoordelen} te beoordelen${r.cycli ? ', de cyclus volgt de nieuwe leidinggevende' : ''}.`,
      'info',
    );
    setMutatie({ persoonId: '', soort: 'functie', waarde: '', leidinggevendeId: '' });
  };

  const regels = inst.cyclusregels;
  // Uitzonderingen per groep (PC-01): een groep krijgt eigen regels in plaats van de regels voor iedereen.
  const [nieuweGroep, setNieuweGroep] = useState('');
  const vrijeGroepen = db.groepen.filter((g) => !inst.cyclusuitzonderingen.some((u) => u.groepId === g.id));
  const zetUitzonderingen = (lijst: Cyclusuitzondering[]) => muteer((d) => bewaarInstellingen(d, { cyclusuitzonderingen: lijst }, ik.id));
  const wijzigUitzondering = (id: string, wijziging: Partial<Cyclusuitzondering>) =>
    zetUitzonderingen(inst.cyclusuitzonderingen.map((u) => (u.id === id ? { ...u, ...wijziging } : u)));
  const voegUitzonderingToe = () => {
    if (!nieuweGroep) return;
    zetUitzonderingen([...inst.cyclusuitzonderingen, {
      id: nieuwId('cu'), groepId: nieuweGroep, mentorgesprekken: regels.mentorgesprekken.length,
      zelfreflectieVerplicht: regels.zelfreflectieVerplicht, feedbackVerplicht: regels.feedbackVerplicht, aantalFeedbackgevers: inst.aantalFeedbackgevers,
    }]);
    setNieuweGroep('');
  };
  const zetRegel = (wijziging: Partial<Cyclusregels>) =>
    muteer((d) => bewaarInstellingen(d, { cyclusregels: { ...d.instellingen.cyclusregels, ...wijziging } }, ik.id));
  /** Nul tot vier mentorgesprekken; een nieuw gesprek krijgt een voorgestelde datum die HR kan aanpassen. */
  const zetAantalMentorgesprekken = (waarde: string) => {
    const aantal = Math.max(0, Math.min(4, Math.round(Number(waarde))));
    if (waarde === '' || Number.isNaN(aantal)) return;
    const voorstel = ['03-31', '09-30', '05-15', '11-15'];
    const lijst = [...regels.mentorgesprekken];
    while (lijst.length < aantal) lijst.push(`${inst.cyclusJaar}-${voorstel[lijst.length]}`);
    zetRegel({ mentorgesprekken: lijst.slice(0, aantal).sort() });
  };
  const zetDagen = (veld: 'voorbereidingDagen' | 'doelZonderActiviteitDagen', waarde: string) => {
    const getal = Number(waarde);
    if (getal > 0) zetRegel({ [veld]: getal });
  };

  /** De dagelijkse run, hier met de hand gestart. Eerst tellen op een kopie, dan echt uitvoeren. */
  const draaiVerwerking = () => {
    const r = dagelijkseVerwerking(structuredClone(db));
    muteer((d) => {
      dagelijkseVerwerking(d);
    });
    const totaal = r.opnieuwToegewezen + r.herinneringen + r.escalaties + r.studiesignalen + r.gedeactiveerd + r.overig;
    meld(
      totaal
        ? `Verwerkt: ${r.opnieuwToegewezen} opnieuw toegewezen, ${r.herinneringen} herinneringen, ${r.escalaties} escalaties, ${r.studiesignalen} studiesignalen${r.gedeactiveerd ? `, ${r.gedeactiveerd} ${r.gedeactiveerd === 1 ? 'extern account' : 'externe accounts'} gedeactiveerd` : ''}.`
        : 'Verwerkt: er zijn geen nieuwe herinneringen of escalaties sinds de vorige run.',
      totaal ? 'success' : 'info',
    );
  };
  const zet = (veld: 'interesseDrempel' | 'studieActueelMaanden' | 'aantalFeedbackgevers' | 'minimaleGroepsgrootte' | 'annuleringDagen', waarde: string) => {
    const getal = Number(waarde);
    if (getal > 0) muteer((d) => bewaarInstellingen(d, { [veld]: getal }, ik.id));
  };

  return (
    <Pagina
      id="B10"
      titel="Lopen de koppelingen, en kloppen de termijnen?"
      intro="Status van de integraties, het synchronisatielog en de termijnen en drempels die functioneel beheer zelf instelt."
      eisen="TO-01, TO-02, TO-03, TO-04, TO-05, TO-06, TO-07, TO-08, PC-01, PC-05, PC-08, TW-03, TW-08, LO-14, LO-19, RR-04, RR-06, NF-09"
    >
      <Kaart titel="Dagelijkse verwerking" extra={<Button appearance="primary" onClick={draaiVerwerking}>Start de verwerking nu</Button>}>
        <p className="gedempt">
          Elke nacht controleert het platform de deadlines en geldigheid. Verlopen verplichte items worden opnieuw toegewezen,
          herinneringen gaan {inst.herinneringDagen.join(' en ')} dagen vóór de deadline, en na de deadline volgt escalatie naar de leidinggevende en HR.
          In de mock-up start je de run hier met de hand.
        </p>
      </Kaart>

      <Kaart titel={`Performancecyclus ${inst.cyclusJaar}`} variant="subtiel">
        <p className="gedempt">Stel per fase de uiterste datum in. Medewerkers zien deze termijnen in hun tijdlijn; het proces is voor iedereen gelijk.</p>
        <div className="raster raster--3">
          {FASEN.map((f) => (
            <Field key={f.id} label={f.label}>
              <Input type="date" value={inst.cyclusTermijnen[f.id]} onChange={(_, d) => zetTermijn(f.id, d.value)} />
            </Field>
          ))}
        </div>
      </Kaart>

      <Kaart titel="Wat is verplicht in de cyclus?" variant="subtiel">
        <p className="gedempt">
          Elke verplichte stap wordt een taak met een termijn voor de medewerker en een signaal voor mentor en leidinggevende.
          Het platform waarschuwt en herinnert, maar houdt geen gesprek tegen. De waarden hieronder zijn een voorstel.
        </p>
        <div className="raster raster--3">
          <Field label="Tussentijdse mentorgesprekken per jaar" hint="Voor wie een mentor heeft; 0 betekent niet verplicht">
            <Input type="number" min={0} max={4} value={String(regels.mentorgesprekken.length)} onChange={(_, d) => zetAantalMentorgesprekken(d.value)} />
          </Field>
          {regels.mentorgesprekken.map((datum, i) => (
            <Field key={i} label={`Mentorgesprek ${i + 1} uiterlijk`}>
              <Input
                type="date"
                value={datum}
                onChange={(_, d) => d.value && zetRegel({ mentorgesprekken: regels.mentorgesprekken.map((x, j) => (j === i ? d.value : x)).sort() })}
              />
            </Field>
          ))}
          <Field label="Feedbackgevers per ronde" hint={<>Minimum per medewerker, tussentijds en aan het einde<Eis>PC-05</Eis></>}>
            <Input type="number" value={String(inst.aantalFeedbackgevers)} onChange={(_, d) => zet('aantalFeedbackgevers', d.value)} />
          </Field>
          <Field label="Voorbereiding klaar (dagen)" hint="Zelfreflectie en eindfeedback, zoveel dagen vóór de termijn van het gesprek">
            <Input type="number" value={String(regels.voorbereidingDagen)} onChange={(_, d) => zetDagen('voorbereidingDagen', d.value)} />
          </Field>
          <Field label="Doel zonder leeractiviteit (dagen)" hint={<>Signaal na de termijn voor doelen<Eis>PC-08</Eis></>}>
            <Input type="number" value={String(regels.doelZonderActiviteitDagen)} onChange={(_, d) => zetDagen('doelZonderActiviteitDagen', d.value)} />
          </Field>
        </div>
        <div className="stapel stapel--krap">
          <Checkbox checked={regels.zelfreflectieVerplicht} onChange={(_, d) => zetRegel({ zelfreflectieVerplicht: !!d.checked })} label="Zelfreflectie verplicht vóór het voortgangsgesprek en het evaluatiegesprek" />
          <Checkbox checked={regels.feedbackVerplicht} onChange={(_, d) => zetRegel({ feedbackVerplicht: !!d.checked })} label="Feedback vragen verplicht, tussentijds en aan het einde" />
          <Checkbox checked={regels.verslagBevestigen} onChange={(_, d) => zetRegel({ verslagBevestigen: !!d.checked })} label="De medewerker bevestigt het gespreksverslag van de mentor of leidinggevende" />
        </div>
        <div className="stapel stapel--krap">
          <span className="vet">Uitzonderingen per groep</span>
          <span className="klein gedempt">
            Voor de leden van een groep gelden deze regels in plaats van de regels hierboven. Zit iemand in meer groepen, dan telt de bovenste. Groepen beheer je bij Rollen en groepen.
          </span>
          {inst.cyclusuitzonderingen.map((u) => {
            const groep = db.groepen.find((g) => g.id === u.groepId);
            return (
              <div className="kaart kaart--subtiel" key={u.id}>
                <div className="rij rij--tussen">
                  <span className="vet">{groep?.naam ?? 'Onbekende groep'} <span className="klein gedempt">· {groepsleden(db, u.groepId).length} leden</span></span>
                  <Button size="small" appearance="subtle" onClick={() => zetUitzonderingen(inst.cyclusuitzonderingen.filter((x) => x.id !== u.id))}>Verwijder de uitzondering</Button>
                </div>
                <div className="rij rij--boven">
                  <Field label="Mentorgesprekken">
                    <Select aria-label={`Mentorgesprekken voor ${groep?.naam}`} value={String(Math.min(u.mentorgesprekken, regels.mentorgesprekken.length))} onChange={(_, d) => wijzigUitzondering(u.id, { mentorgesprekken: Number(d.value) })}>
                      {Array.from({ length: regels.mentorgesprekken.length + 1 }, (_, n) => (
                        <option key={n} value={n}>{n === 0 ? 'Geen' : n}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Feedbackgevers per ronde">
                    <Input type="number" style={{ width: 96 }} aria-label={`Feedbackgevers voor ${groep?.naam}`} value={String(u.aantalFeedbackgevers)} onChange={(_, d) => Number(d.value) > 0 && wijzigUitzondering(u.id, { aantalFeedbackgevers: Number(d.value) })} />
                  </Field>
                  <Checkbox checked={u.zelfreflectieVerplicht} onChange={(_, d) => wijzigUitzondering(u.id, { zelfreflectieVerplicht: !!d.checked })} label="Zelfreflectie verplicht" />
                  <Checkbox checked={u.feedbackVerplicht} onChange={(_, d) => wijzigUitzondering(u.id, { feedbackVerplicht: !!d.checked })} label="Feedback vragen verplicht" />
                </div>
              </div>
            );
          })}
          {vrijeGroepen.length > 0 && (
            <div className="rij">
              <Select aria-label="Groep voor een uitzondering" value={nieuweGroep} onChange={(_, d) => setNieuweGroep(d.value)}>
                <option value="">Kies een groep</option>
                {vrijeGroepen.map((g) => (
                  <option key={g.id} value={g.id}>{g.naam}</option>
                ))}
              </Select>
              <Button appearance="outline" disabled={!nieuweGroep} onClick={voegUitzonderingToe}>Voeg een uitzondering toe</Button>
            </div>
          )}
        </div>
        <span className="klein gedempt">Wijzigingen gelden direct en worden gelogd.</span>
      </Kaart>

      <Kaart titel="Mutatie uit AFAS (simulatie)" variant="subtiel">
        <p className="gedempt">
          Een wijziging van functie, team of vestiging past de regels en rechten opnieuw toe: wat nu bij de medewerker hoort, wordt toegewezen.
          Lopende verplichtingen blijven staan tot je ze hieronder afsluit. Bij uitdienst sluiten toewijzingen, inschrijvingen en de cyclus.
        </p>
        <div className="rij rij--boven">
          <Field label="Medewerker">
            <Select value={mutatie.persoonId} onChange={(_, d) => setMutatie((m) => ({ ...m, persoonId: d.value }))}>
              <option value="">Kies een medewerker</option>
              {medewerkers.map((p) => (
                <option key={p.id} value={p.id}>{p.naam}, {functieNaam(db, p)}</option>
              ))}
            </Select>
          </Field>
          <Field label="Wat wijzigt">
            <Select value={mutatie.soort} onChange={(_, d) => setMutatie((m) => ({ ...m, soort: d.value as Mutatiesoort, waarde: '', leidinggevendeId: '' }))}>
              <option value="functie">Functie</option>
              <option value="team">Team en leidinggevende</option>
              <option value="vestiging">Vestiging</option>
              <option value="uitdienst">Uit dienst per vandaag</option>
            </Select>
          </Field>
          {mutatie.soort !== 'uitdienst' && (
            <Field label={mutatie.soort === 'functie' ? 'Nieuwe functie' : mutatie.soort === 'team' ? 'Nieuw team' : 'Nieuwe vestiging'}>
              <Select value={mutatie.waarde} onChange={(_, d) => setMutatie((m) => ({ ...m, waarde: d.value }))}>
                <option value="">Kies</option>
                {mutatie.soort === 'functie' && db.functies.map((f) => <option key={f.id} value={f.id}>{f.naam}</option>)}
                {mutatie.soort === 'team' && teams.map((t) => <option key={t}>{t}</option>)}
                {mutatie.soort === 'vestiging' && vestigingen.map((v) => <option key={v}>{v}</option>)}
              </Select>
            </Field>
          )}
          {mutatie.soort === 'team' && (
            <Field label="Nieuwe leidinggevende">
              <Select value={mutatie.leidinggevendeId} onChange={(_, d) => setMutatie((m) => ({ ...m, leidinggevendeId: d.value }))}>
                <option value="">Ongewijzigd</option>
                {medewerkers.filter((p) => p.id !== mutatie.persoonId).map((p) => (
                  <option key={p.id} value={p.id}>{p.naam}</option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        <div>
          <Button appearance="primary" disabled={!mutatieKlaar} onClick={verwerkMutatie}>Verwerk de mutatie</Button>
        </div>

        {teBeoordelen.length > 0 && (
          <div className="stapel stapel--krap">
            <span className="vet">Te beoordelen na een mutatie ({teBeoordelen.length})</span>
            <span className="klein gedempt">Deze toewijzingen vallen niet meer onder een regel. Ze blijven staan tot jij beslist.</span>
            <ul className="regels">
              {teBeoordelen.map((t) => (
                <li key={t.id}>
                  <div className="stapel stapel--krap">
                    <span className="vet">{naamVan(db, t.persoonId)}: {itemVan(db, t.itemId)?.titel}</span>
                    <span className="klein gedempt">{t.verplicht ? 'Verplicht' : 'Aanbevolen'}{t.deadline ? `, deadline ${fmtDatum(t.deadline)}` : ''}</span>
                  </div>
                  <div className="rij">
                    <Button size="small" appearance="outline" onClick={() => { muteer((d) => beoordeelToewijzing(d, t.id, false, ik.id)); meld('De toewijzing blijft staan.', 'info'); }}>Laat staan</Button>
                    <Button size="small" appearance="primary" onClick={() => { muteer((d) => beoordeelToewijzing(d, t.id, true, ik.id)); meld('De toewijzing is gesloten. De medewerker krijgt een melding.'); }}>Sluit af</Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Kaart>

      <Kaart inklapbaar titel="Koppelingen">
        <Tabel koppen={['ID', 'Systeem', 'Richting', 'Status', 'Laatste synchronisatie', 'Melding', '']}>
          {integraties.map((k) => (
            <tr key={k.id}>
              <td>{k.id}</td>
              <td className="vet">{k.systeem}</td>
              <td>{k.richting}</td>
              <td><Status toon={k.status}>{k.status === 'goed' ? 'In orde' : k.status === 'let-op' ? 'Let op' : k.status === 'info' ? 'Actie nodig' : 'Niet actief'}</Status></td>
              <td>{k.laatste ? `${fmtDatum(k.laatste)}, ${fmtTijd(k.laatste)}` : 'Geen'}</td>
              <td>{k.melding}</td>
              <td>
                {k.status !== 'neutraal' && (
                  <Button size="small" appearance="outline" onClick={() => meld(`Synchronisatie met ${k.systeem} gestart (simulatie).`, 'info')}>Start synchronisatie</Button>
                )}
              </td>
            </tr>
          ))}
        </Tabel>
      </Kaart>

      <Kaart titel="Termijnen en drempels" variant="subtiel">
        <div className="raster raster--3">
          <Field label="Drempel interesselijst" hint={<>Aantal geïnteresseerden voor een signaal<Eis>LO-05</Eis></>}>
            <Input type="number" value={String(inst.interesseDrempel)} onChange={(_, d) => zet('interesseDrempel', d.value)} />
          </Field>
          <Field label="Studie actueel (maanden)" hint={<>Maximale leeftijd van de voortgang<Eis>SM-12</Eis></>}>
            <Input type="number" value={String(inst.studieActueelMaanden)} onChange={(_, d) => zet('studieActueelMaanden', d.value)} />
          </Field>
          <Field label="Kosteloos afmelden (dagen)" hint={<>Daarna wordt de prijs doorbelast<Eis>LO-14</Eis></>}>
            <Input type="number" value={String(inst.annuleringDagen)} onChange={(_, d) => zet('annuleringDagen', d.value)} />
          </Field>
          <Field label="Terugbetaling studiekosten (maanden)" hint={<>Glijdende schaal bij uitdienst<Eis>SM-03</Eis></>}>
            <Input type="number" value={String(inst.studie.terugbetaalMaanden)} onChange={(_, d) => Number(d.value) > 0 && muteer((x) => bewaarInstellingen(x, { studie: { ...x.instellingen.studie, terugbetaalMaanden: Number(d.value) } }, ik.id))} />
          </Field>
          <Field label="Minimale groepsgrootte" hint={<>Voor geaggregeerde rapportages<Eis>RR-02</Eis></>}>
            <Input type="number" value={String(inst.minimaleGroepsgrootte)} onChange={(_, d) => zet('minimaleGroepsgrootte', d.value)} />
          </Field>
        </div>
        <span className="klein gedempt">Herinneringen gaan {inst.herinneringDagen.join(' en ')} dagen vóór een deadline. Wijzigingen gelden direct en worden gelogd.</span>
      </Kaart>

      <Kaart inklapbaar titel="Audit trail" extra={<span className="klein gedempt">Laatste {Math.min(12, db.auditlog.length)} mutaties door beheerrollen</span>}>
        <Tabel koppen={['Tijdstip', 'Door', 'Actie', 'Entiteit', 'Oud', 'Nieuw']}>
          {db.auditlog.slice(0, 12).map((a) => (
            <tr key={a.id}>
              <td>{fmtDatum(a.tijdstip)}, {fmtTijd(a.tijdstip)}</td>
              <td>{naamVan(db, a.actorId)}</td>
              <td className="vet">{a.actie}</td>
              <td>{a.entiteit}</td>
              <td>{a.oudeWaarde ?? ''}</td>
              <td>{a.nieuweWaarde ?? ''}</td>
            </tr>
          ))}
        </Tabel>
      </Kaart>
    </Pagina>
  );
}
