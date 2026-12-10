import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogSurface } from '@fluentui/react-components';
import { zichtbareItems } from '../state/selectors';
import { useApp } from '../state/store';
import { menuVoor } from './navigatie';

interface Resultaat {
  groep: string;
  titel: string;
  detail: string;
  pad: string;
}

/** Zoekpalet: spring met een paar toetsen naar een scherm of naar een item uit de catalogus (Ctrl+K). */
export function Zoekpalet({ open, sluit }: { open: boolean; sluit: () => void }) {
  const { db, ik, rol } = useApp();
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setTerm('');
      setIndex(0);
    }
  }, [open]);

  const resultaten = useMemo<Resultaat[]>(() => {
    const t = term.trim().toLowerCase();
    const schermen = [
      ...menuVoor(rol).flatMap((g) => g.items.map((i) => ({ groep: 'Schermen', titel: i.label, detail: g.titel, pad: i.pad }))),
      { groep: 'Schermen', titel: 'Profiel en instellingen', detail: ik.naam, pad: '/profiel' },
    ]
      .filter((r) => !t || r.titel.toLowerCase().includes(t));
    const magOntdekken = menuVoor(rol).some((g) => g.items.some((i) => i.pad === '/ontdekken'));
    const aanbod = !magOntdekken ? [] : zichtbareItems(db, ik)
      .filter((c) => t && `${c.titel} ${c.metadata.omschrijving}`.toLowerCase().includes(t))
      .slice(0, 7)
      .map((c) => ({ groep: 'Aanbod', titel: c.titel, detail: c.type, pad: c.type === 'leerlijn' ? `/ontdekken/leerlijn/${c.id}` : `/ontdekken/item/${c.id}` }));
    return [...schermen.slice(0, t ? 5 : 9), ...aanbod];
  }, [db, ik, rol, term]);

  const kies = (r: Resultaat | undefined) => {
    if (!r) return;
    navigate(r.pad);
    sluit();
  };

  return (
    <Dialog open={open} onOpenChange={(_, d) => !d.open && sluit()}>
      <DialogSurface className="zoekpalet" aria-label="Zoeken">
        <input
          className="zoekpalet__veld"
          autoFocus
          type="search"
          placeholder="Zoek een scherm of een training"
          aria-label="Zoek een scherm of een training"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIndex((i) => Math.min(resultaten.length - 1, i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter') {
              kies(resultaten[index]);
            }
          }}
        />
        <ul className="zoekpalet__lijst" role="listbox" aria-label="Resultaten">
          {resultaten.length === 0 && <li className="zoekpalet__groep">Niets gevonden. Probeer een ander woord.</li>}
          {resultaten.map((r, i) => (
            <li key={r.pad + r.titel}>
              {(i === 0 || resultaten[i - 1].groep !== r.groep) && <div className="zoekpalet__groep">{r.groep}</div>}
              <button type="button" role="option" className="zoekpalet__item" aria-selected={i === index} onMouseEnter={() => setIndex(i)} onClick={() => kies(r)}>
                <span className="vet">{r.titel}</span>
                <span className="klein gedempt">{r.detail}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="klein gedempt" style={{ margin: 'var(--space-3) var(--space-3) 0' }}>Pijltjes om te kiezen, Enter om te openen, Esc om te sluiten.</p>
      </DialogSurface>
    </Dialog>
  );
}
