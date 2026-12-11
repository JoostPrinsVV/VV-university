// Gedeelde bouwstenen voor functieprofiel en loopbaanpad (S19, S15, B12).
import { Link } from 'react-router-dom';
import { niveauNaam, type Db, type Functie, type Id, type Niveau, type Persoon } from '../data';
import { eisStatus } from '../state/loopbaan';
import { Label, Leeg, Status } from './ui';

/**
 * Niveau als vier korte pilaren. `vanaf` laat zien wat erbij komt ten opzichte van een lager niveau;
 * `eigen` geeft de eigen inschatting een andere kleur dan wat de functie vraagt.
 */
export function Niveaumeter({ niveau, vanaf, eigen, label }: { niveau: Niveau | null; vanaf?: Niveau | null; eigen?: boolean; label: string }) {
  const tekst = niveau ? `${label}: ${niveauNaam(niveau)} (${niveau} van 4)` : `${label}: niet gevraagd`;
  return (
    <span className={`niveau${eigen ? ' niveau--eigen' : ''}`} role="img" aria-label={tekst}>
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className={niveau && n <= niveau ? (vanaf !== undefined && n > (vanaf ?? 0) ? 'erbij' : 'vol') : ''} />
      ))}
    </span>
  );
}

/** Het pad van functies; de huidige functie en de richting zijn gemarkeerd. Met `opKies` is elke stap een knop. */
export function Looppad({ pad, huidigId, richtingId, richtingLabel = 'Je richting', gekozenId, opKies }: {
  pad: Functie[];
  huidigId: Id;
  richtingId?: Id | null;
  richtingLabel?: string;
  gekozenId?: Id | null;
  opKies?: (functie: Functie) => void;
}) {
  const hier = pad.findIndex((f) => f.id === huidigId);
  return (
    <ol className="tijdlijn looppad">
      {pad.map((f, i) => {
        const inhoud = (
          <>
            <strong>{f.loopbaanniveau}</strong>
            <span className="gedempt">{f.naam}</span>
            {richtingId === f.id && <Label verplicht>{richtingLabel}</Label>}
          </>
        );
        return (
          <li key={f.id} className={i < hier ? 'klaar' : i === hier ? 'nu' : ''}>
            {opKies && i !== hier ? (
              <button type="button" className="looppad__stap" aria-pressed={gekozenId === f.id} onClick={() => opKies(f)}>{inhoud}</button>
            ) : (
              <span className="looppad__stap">{inhoud}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Overige eisen van een functie, met de status van één persoon. */
export function Eisenlijst({ db, functie, persoon, metLinks }: { db: Db; functie: Functie; persoon: Persoon; metLinks?: boolean }) {
  if (functie.eisen.length === 0) return <Leeg>Deze functie heeft geen overige eisen.</Leeg>;
  return (
    <ul className="regels">
      {functie.eisen.map((eis) => {
        const status = eisStatus(db, persoon, eis);
        return (
          <li key={eis.id}>
            <div className="stapel stapel--krap">
              <span className="vet">{eis.omschrijving}</span>
              <span className="klein gedempt">
                {eis.soort === 'studie' ? 'Uit Mijn studies' : eis.soort === 'training' ? 'Uit het leerdossier' : 'Uit AFAS'}
                {metLinks && status.link && <> · <Link to={status.link}>{eis.soort === 'studie' ? 'Bekijk je studies' : 'Bekijk het aanbod'}</Link></>}
              </span>
            </div>
            <Status toon={status.toon}>{status.label}</Status>
          </li>
        );
      })}
    </ul>
  );
}
