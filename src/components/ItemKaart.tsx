import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Catalogusitem } from '../data';
import { afrondstatus, competentieNaam } from '../state/selectors';
import { useApp } from '../state/store';
import { Label, Status } from './ui';

export const itemPad = (item: Catalogusitem): string =>
  item.type === 'leerlijn' ? `/ontdekken/leerlijn/${item.id}` : `/ontdekken/item/${item.id}`;

/**
 * Omslag van een item: een kleurvlak in merkkleur met een groot woord, in plaats van een foto.
 * De kleur volgt het type; het woord is de eerste competentie, of anders het type.
 */
export function Omslag({ item, groot, children }: { item: Catalogusitem; groot?: boolean; children?: ReactNode }) {
  const { db } = useApp();
  const woord = item.competentieIds[0] ? competentieNaam(db, item.competentieIds[0]) : item.type;
  return (
    <div className={`omslag omslag--${item.type}${groot ? ' omslag--groot' : ''}`}>
      <span className="omslag__woord" aria-hidden="true">{woord}</span>
      <div className="rij">
        <Label>{item.type}</Label>
        {item.verplicht && <Label verplicht>Verplicht</Label>}
        {item.peRelevant && <Label>PE</Label>}
      </div>
      {children ?? <span className="omslag__duur">{item.metadata.duurUren} uur · {item.metadata.locatie}</span>}
    </div>
  );
}

/** Kaart in de galerij: omslag, titel, korte omschrijving en je eigen status. */
export function ItemKaart({ item, reden }: { item: Catalogusitem; reden?: string }) {
  const { db, ik } = useApp();
  const klaar = afrondstatus(db, ik.id, item.id);
  return (
    <Link to={itemPad(item)} className="itemkaart">
      <Omslag item={item} />
      <div className="itemkaart__tekst">
        <span className="vet">{item.titel}</span>
        <span className="klein gedempt itemkaart__omschrijving">{item.metadata.omschrijving}</span>
        {reden && <span className="klein">{reden}</span>}
        {klaar && <Status toon={klaar.toon}>{klaar.label}</Status>}
      </div>
    </Link>
  );
}
