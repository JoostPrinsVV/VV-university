import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Popover, PopoverSurface, PopoverTrigger } from '@fluentui/react-components';
import type { Notificatiesoort } from '../data';
import { markeerGelezen } from '../state/acties';
import type { Toon } from '../state/selectors';
import { useApp } from '../state/store';

const SOORT: Record<Notificatiesoort, { naam: string; toon: Toon }> = {
  herinnering: { naam: 'Herinnering', toon: 'let-op' },
  escalatie: { naam: 'Te laat', toon: 'te-laat' },
  toewijzing: { naam: 'Toegewezen', toon: 'info' },
  akkoord: { naam: 'Akkoord', toon: 'goed' },
  feedback: { naam: 'Feedback', toon: 'info' },
  sessie: { naam: 'Sessie', toon: 'info' },
  studie: { naam: 'Studie', toon: 'let-op' },
  certificaat: { naam: 'Certificaat', toon: 'goed' },
};

/** Meldingencentrum: herinneringen, escalaties en signalen voor de gekozen persona (TW-03, PC-08, SM-09). */
export function Meldingen() {
  const { db, ik, muteer } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const mijn = db.notificaties.filter((n) => n.persoonId === ik.id);
  const ongelezen = mijn.filter((n) => !n.gelezen).length;

  return (
    <Popover open={open} onOpenChange={(_, d) => setOpen(d.open)} positioning="below-end" trapFocus>
      <PopoverTrigger disableButtonEnhancement>
        <Button size="small" appearance="outline" aria-label={`Meldingen, ${ongelezen} ongelezen`}>
          Meldingen
          {ongelezen > 0 && <span className="teller" aria-hidden="true">{ongelezen}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverSurface className="meldingen">
        <div className="rij rij--tussen">
          <h2 className="subheading">Meldingen</h2>
          {ongelezen > 0 && (
            <Button size="small" appearance="subtle" onClick={() => muteer((d) => markeerGelezen(d, ik.id))}>Markeer alles als gelezen</Button>
          )}
        </div>
        {mijn.length === 0 && <p className="gedempt">Je hebt geen meldingen.</p>}
        <ul className="meldingen__lijst">
          {mijn.slice(0, 12).map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className={`meldingen__item${n.gelezen ? '' : ' meldingen__item--nieuw'}`}
                onClick={() => {
                  muteer((d) => markeerGelezen(d, ik.id, n.id));
                  if (n.link) {
                    navigate(n.link);
                    setOpen(false);
                  }
                }}
              >
                <span className={`status status--${SOORT[n.soort].toon}`}>{SOORT[n.soort].naam}</span>
                <span>{n.tekst}</span>
              </button>
            </li>
          ))}
        </ul>
        {mijn.length > 12 && <p className="klein gedempt">En nog {mijn.length - 12} oudere meldingen.</p>}
        <p className="klein gedempt">
          In het platform krijg je deze meldingen ook via Teams en e-mail.{' '}
          <a
            href="#/profiel/meldingen"
            onClick={(e) => {
              e.preventDefault();
              navigate('/profiel/meldingen');
              setOpen(false);
            }}
          >
            Stel je meldingen in
          </a>
        </p>
      </PopoverSurface>
    </Popover>
  );
}
