import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { Kaart, Label, Leeg, Pagina, Status, Voortgang } from '../../components/ui';
import { heeftAfgerond, itemVan } from '../../state/selectors';
import { useApp } from '../../state/store';

export function S08Leerlijn() {
  const { id } = useParams();
  const { db, ik, rol } = useApp();
  const navigate = useNavigate();
  const leerlijn = itemVan(db, id);
  const terug = rol === 'nieuweMedewerker' ? '/welkom' : '/ontdekken';

  if (!leerlijn || leerlijn.type !== 'leerlijn') {
    return (
      <Pagina id="S08" titel="Deze leerlijn bestaat niet" eisen="LO-03">
        <Leeg><Link to={terug}>Ga terug</Link>.</Leeg>
      </Pagina>
    );
  }

  const stappen = db.leerlijnstappen.filter((x) => x.leerlijnId === leerlijn.id).sort((a, b) => a.volgorde - b.volgorde);
  const klaar = stappen.filter((x) => heeftAfgerond(db, ik.id, x.itemId)).length;
  const nodig = leerlijn.afrondingAantal ?? stappen.filter((x) => x.verplicht).length;
  const eerstvolgende = stappen.find((x) => !heeftAfgerond(db, ik.id, x.itemId));

  return (
    <Pagina id="S08" titel={leerlijn.titel} intro={leerlijn.metadata.omschrijving} eisen="LO-03, TW-07">
      <Kaart titel="Je voortgang" variant="inverse">
        <Voortgang pct={Math.min(100, Math.round((klaar / nodig) * 100))} label={`Afrondingscriterium: ${nodig} van ${stappen.length} stappen`} detail={`${klaar} afgerond`} />
        {klaar >= nodig && <span className="vet">Je hebt deze leerlijn afgerond.</span>}
      </Kaart>

      <Kaart titel="Stappen">
        <ol className="regels">
          {stappen.map((stap) => {
            const item = itemVan(db, stap.itemId)!;
            const gedaan = heeftAfgerond(db, ik.id, stap.itemId);
            return (
              <li key={stap.id}>
                <div className="stapel stapel--krap">
                  <div className="rij">
                    <span className="vet">{stap.volgorde}. {item.titel}</span>
                    <Label>{item.type}</Label>
                    <Label verplicht={stap.verplicht}>{stap.verplicht ? 'Verplicht' : 'Optioneel'}</Label>
                  </div>
                  <span className="klein gedempt">{item.metadata.omschrijving}</span>
                  <Status toon={gedaan ? 'goed' : 'neutraal'}>{gedaan ? 'Afgerond' : 'Nog te doen'}</Status>
                </div>
                <Button
                  size="small"
                  appearance={eerstvolgende?.id === stap.id ? 'primary' : 'outline'}
                  onClick={() => navigate(`/ontdekken/item/${item.id}`)}
                >
                  {gedaan ? 'Bekijk' : 'Start deze stap'}
                </Button>
              </li>
            );
          })}
        </ol>
      </Kaart>
    </Pagina>
  );
}
