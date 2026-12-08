import { useNavigate } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { Kaart, Label, Leeg, Pagina, Status, Voortgang } from '../../components/ui';
import { naamVan } from '../../state/selectors';
import { beheerScope, zichtbaarInScope } from '../../state/scope';
import { useApp } from '../../state/store';

export function B09Interesselijsten() {
  const { db, ik, rol } = useApp();
  const navigate = useNavigate();
  const drempel = db.instellingen.interesseDrempel;

  const lijsten = db.catalogus
    .map((item) => ({ item, personen: db.interesses.filter((i) => i.itemId === item.id) }))
    .filter((x) => x.personen.length > 0 && zichtbaarInScope(beheerScope(rol, ik), x.item.discipline))
    .sort((a, b) => b.personen.length - a.personen.length);

  return (
    <Pagina
      id="B09"
      titel="Waar is genoeg belangstelling voor?"
      intro={`Medewerkers geven per item aan dat ze interesse hebben. Bij ${drempel} geïnteresseerden krijg je een signaal om een groep in te plannen.`}
      eisen="LO-05"
    >
      {lijsten.length === 0 && <Leeg>Er zijn nog geen interesselijsten.</Leeg>}
      <div className="raster raster--2">
        {lijsten.map(({ item, personen }) => {
          const boven = personen.length >= drempel;
          return (
            <Kaart key={item.id} titel={item.titel} extra={<Label>{item.type}</Label>}>
              <Voortgang pct={Math.min(100, Math.round((personen.length / drempel) * 100))} label="Geïnteresseerden" detail={`${personen.length} van ${drempel}`} />
              <Status toon={boven ? 'info' : 'neutraal'}>{boven ? 'Boven de drempel: plan een groep' : 'Nog onder de drempel'}</Status>
              <span className="klein gedempt">{personen.map((p) => naamVan(db, p.persoonId)).join(', ')}</span>
              <div>
                <Button appearance={boven ? 'primary' : 'outline'} onClick={() => navigate(`/beheer/events?plan=${item.id}`)}>Plan een groep</Button>
              </div>
            </Kaart>
          );
        })}
      </div>
    </Pagina>
  );
}
