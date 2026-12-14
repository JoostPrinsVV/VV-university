import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { fmtDatum, fmtTermijn } from '../lib/datum';
import type { Cyclusstap, Stapstatus } from '../state/cyclus';
import type { Toon } from '../state/selectors';
import { Label, Status } from './ui';

const STATUS: Record<Stapstatus, { toon: Toon; label: string }> = {
  klaar: { toon: 'goed', label: 'Klaar' },
  open: { toon: 'info', label: 'Open' },
  'te laat': { toon: 'te-laat', label: 'Te laat' },
  later: { toon: 'neutraal', label: 'Later' },
};

/** De stappen van één cyclus op volgorde. Met acties zie je als medewerker bij elke open stap wat je kunt doen. */
export function Stappenlijst({ stappen, metActies }: { stappen: Cyclusstap[]; metActies?: boolean }) {
  const navigate = useNavigate();
  // Wat later in het jaar komt, staat ingeklapt: zo zie je eerst wat nu speelt.
  const [toonLater, setToonLater] = useState(false);
  const later = stappen.filter((s) => s.status === 'later').length;
  const zichtbaar = toonLater || later < 3 ? stappen : stappen.filter((s) => s.status !== 'later');
  return (
    <ol className="stappen">
      {zichtbaar.map((stap) => {
        const { toon, label } = STATUS[stap.status];
        const lopend = stap.status === 'open' || stap.status === 'te laat';
        return (
          <li key={stap.id} className={`stappen__stap stappen__stap--${toon}`}>
            <div className="stapel stapel--krap">
              <div className="rij">
                <span className="vet">{stap.label}</span>
                <Status toon={toon}>{stap.status === 'open' && stap.detail.startsWith('Gepland') ? 'Gepland' : label}</Status>
                {!stap.verplicht && <Label>Niet verplicht</Label>}
              </div>
              <span className="klein gedempt">
                {stap.detail}
                {stap.status !== 'klaar' && <> · uiterlijk {fmtDatum(stap.termijn)}{lopend ? ` (${fmtTermijn(stap.termijn)})` : ''}</>}
              </span>
            </div>
            {metActies && stap.actie && (
              <Button size="small" appearance={stap.verplicht ? 'primary' : 'outline'} onClick={() => navigate(stap.actie!.pad)}>
                {stap.actie.knop}
              </Button>
            )}
          </li>
        );
      })}
      {later >= 3 && (
        <li className="stappen__meer">
          <Button size="small" appearance="subtle" aria-expanded={toonLater} onClick={() => setToonLater((t) => !t)}>
            {toonLater ? 'Verberg wat later komt' : `Toon ${later} stappen die later komen`}
          </Button>
        </li>
      )}
    </ol>
  );
}
