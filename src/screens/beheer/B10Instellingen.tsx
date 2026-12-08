import { Button, Field, Input } from '@fluentui/react-components';
import { Kaart, Pagina, Status, Tabel } from '../../components/ui';
import { integraties } from '../../data/rapportage';
import { fmtDatum, fmtTijd } from '../../lib/datum';
import { bewaarInstellingen } from '../../state/acties';
import { naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

export function B10Instellingen() {
  const { db, ik, muteer, meld } = useApp();
  const inst = db.instellingen;
  const zet = (veld: 'interesseDrempel' | 'studieActueelMaanden' | 'aantalFeedbackgevers' | 'minimaleGroepsgrootte', waarde: string) => {
    const getal = Number(waarde);
    if (getal > 0) muteer((d) => bewaarInstellingen(d, { [veld]: getal }, ik.id));
  };

  return (
    <Pagina
      id="B10"
      titel="Lopen de koppelingen, en kloppen de termijnen?"
      intro="Status van de integraties, het synchronisatielog en de termijnen en drempels die functioneel beheer zelf instelt."
      eisen="TO-01, TO-02, TO-03, TO-04, TO-05, TO-06, TO-07, TO-08, RR-06, NF-09"
    >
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
        <div className="raster raster--4">
          <Field label="Drempel interesselijst" hint="Aantal geïnteresseerden voor een signaal (LO-05)">
            <Input type="number" value={String(inst.interesseDrempel)} onChange={(_, d) => zet('interesseDrempel', d.value)} />
          </Field>
          <Field label="Studie actueel (maanden)" hint="Maximale leeftijd van de voortgang (SM-12)">
            <Input type="number" value={String(inst.studieActueelMaanden)} onChange={(_, d) => zet('studieActueelMaanden', d.value)} />
          </Field>
          <Field label="Aantal feedbackgevers" hint="Standaard per medewerker (PC-05)">
            <Input type="number" value={String(inst.aantalFeedbackgevers)} onChange={(_, d) => zet('aantalFeedbackgevers', d.value)} />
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
