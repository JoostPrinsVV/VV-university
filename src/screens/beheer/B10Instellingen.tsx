import { Button, Checkbox, Field, Input } from '@fluentui/react-components';
import { Kaart, Pagina, Status, Tabel } from '../../components/ui';
import type { Cyclusfase, Cyclusregels } from '../../data';
import { integraties } from '../../data/rapportage';
import { fmtDatum, fmtTijd } from '../../lib/datum';
import { bewaarInstellingen } from '../../state/acties';
import { dagelijkseVerwerking } from '../../state/automatisering';
import { FASEN, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

export function B10Instellingen() {
  const { db, ik, muteer, meld } = useApp();
  const inst = db.instellingen;

  const zetTermijn = (fase: Cyclusfase, datum: string) => {
    if (datum) muteer((d) => bewaarInstellingen(d, { cyclusTermijnen: { ...d.instellingen.cyclusTermijnen, [fase]: datum } }, ik.id));
  };

  const regels = inst.cyclusregels;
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
    const totaal = r.opnieuwToegewezen + r.herinneringen + r.escalaties + r.studiesignalen + r.overig;
    meld(
      totaal
        ? `Verwerkt: ${r.opnieuwToegewezen} opnieuw toegewezen, ${r.herinneringen} herinneringen, ${r.escalaties} escalaties, ${r.studiesignalen} studiesignalen.`
        : 'Verwerkt: er zijn geen nieuwe herinneringen of escalaties sinds de vorige run.',
      totaal ? 'success' : 'info',
    );
  };
  const zet = (veld: 'interesseDrempel' | 'studieActueelMaanden' | 'aantalFeedbackgevers' | 'minimaleGroepsgrootte', waarde: string) => {
    const getal = Number(waarde);
    if (getal > 0) muteer((d) => bewaarInstellingen(d, { [veld]: getal }, ik.id));
  };

  return (
    <Pagina
      id="B10"
      titel="Lopen de koppelingen, en kloppen de termijnen?"
      intro="Status van de integraties, het synchronisatielog en de termijnen en drempels die functioneel beheer zelf instelt."
      eisen="TO-01, TO-02, TO-03, TO-04, TO-05, TO-06, TO-07, TO-08, PC-01, PC-05, PC-08, TW-03, LO-19, RR-06, NF-09"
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
          <Field label="Feedbackgevers per ronde" hint="Minimum per medewerker, tussentijds en aan het einde (PC-05)">
            <Input type="number" value={String(inst.aantalFeedbackgevers)} onChange={(_, d) => zet('aantalFeedbackgevers', d.value)} />
          </Field>
          <Field label="Voorbereiding klaar (dagen)" hint="Zelfreflectie en eindfeedback, zoveel dagen vóór de termijn van het gesprek">
            <Input type="number" value={String(regels.voorbereidingDagen)} onChange={(_, d) => zetDagen('voorbereidingDagen', d.value)} />
          </Field>
          <Field label="Doel zonder leeractiviteit (dagen)" hint="Signaal na de termijn voor doelen (PC-08)">
            <Input type="number" value={String(regels.doelZonderActiviteitDagen)} onChange={(_, d) => zetDagen('doelZonderActiviteitDagen', d.value)} />
          </Field>
        </div>
        <div className="stapel stapel--krap">
          <Checkbox checked={regels.zelfreflectieVerplicht} onChange={(_, d) => zetRegel({ zelfreflectieVerplicht: !!d.checked })} label="Zelfreflectie verplicht vóór het voortgangsgesprek en het evaluatiegesprek" />
          <Checkbox checked={regels.feedbackVerplicht} onChange={(_, d) => zetRegel({ feedbackVerplicht: !!d.checked })} label="Feedback vragen verplicht, tussentijds en aan het einde" />
          <Checkbox checked={regels.verslagBevestigen} onChange={(_, d) => zetRegel({ verslagBevestigen: !!d.checked })} label="De medewerker bevestigt het gespreksverslag van de mentor of leidinggevende" />
        </div>
        <span className="klein gedempt">Wijzigingen gelden direct voor iedereen en worden gelogd. Uitzonderingen per groep zijn in de mock-up niet uitgewerkt.</span>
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
          <Field label="Drempel interesselijst" hint="Aantal geïnteresseerden voor een signaal (LO-05)">
            <Input type="number" value={String(inst.interesseDrempel)} onChange={(_, d) => zet('interesseDrempel', d.value)} />
          </Field>
          <Field label="Studie actueel (maanden)" hint="Maximale leeftijd van de voortgang (SM-12)">
            <Input type="number" value={String(inst.studieActueelMaanden)} onChange={(_, d) => zet('studieActueelMaanden', d.value)} />
          </Field>
          <Field label="Minimale groepsgrootte" hint="Voor geaggregeerde rapportages (RR-02)">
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
