import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { Omslag } from '../../components/ItemKaart';
import { Kaart, Label, Leeg, Pagina, Ring, Status } from '../../components/ui';
import { certificaatPad, laatsteBewijs } from '../../state/certificaten';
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
  const pct = Math.min(100, Math.round((klaar / Math.max(1, nodig)) * 100));
  const diploma = laatsteBewijs(db, ik.id, leerlijn.id);

  return (
    <Pagina
      id="S08"
      titel={leerlijn.titel}
      intro={leerlijn.metadata.omschrijving}
      eisen="LO-03, TW-07"
      boven={
        <Omslag item={leerlijn} groot>
          <div className="rij" style={{ flexWrap: 'nowrap' }}>
            <Ring pct={pct} grootte={96} label="Voortgang in de leerlijn" />
            <div className="stapel stapel--krap">
              <span className="omslag__titel">{klaar >= nodig ? 'Je hebt deze leerlijn afgerond' : `${klaar} van ${nodig} stappen gedaan`}</span>
              <span>{diploma ? 'Je diploma staat in je leerdossier.' : `Afrondingscriterium: ${nodig} van ${stappen.length} stappen. Daarna krijg je een diploma.`}</span>
              {diploma && (
                <div>
                  <Button appearance="primary" onClick={() => navigate(certificaatPad(diploma.id))}>Bekijk je diploma</Button>
                </div>
              )}
            </div>
          </div>
        </Omslag>
      }
    >
      <Kaart titel="Je pad">
        <ol className="pad">
          {stappen.map((stap) => {
            const item = itemVan(db, stap.itemId)!;
            const gedaan = heeftAfgerond(db, ik.id, stap.itemId);
            const nu = eerstvolgende?.id === stap.id;
            return (
              <li key={stap.id} className={gedaan ? 'klaar' : nu ? 'nu' : ''}>
                <span className="pad__punt" aria-hidden="true">{stap.volgorde}</span>
                <div className="pad__inhoud">
                  <div className="rij rij--tussen">
                    <div className="rij">
                      <span className="vet">{item.titel}</span>
                      <Label>{item.type}</Label>
                      <Label verplicht={stap.verplicht}>{stap.verplicht ? 'Verplicht' : 'Optioneel'}</Label>
                    </div>
                    <Button size="small" appearance={nu ? 'primary' : 'outline'} onClick={() => navigate(`/ontdekken/item/${item.id}`)}>
                      {gedaan ? 'Bekijk' : 'Start deze stap'}
                    </Button>
                  </div>
                  <span className="klein gedempt">{item.metadata.omschrijving}</span>
                  <Status toon={gedaan ? 'goed' : nu ? 'info' : 'neutraal'}>{gedaan ? 'Afgerond' : nu ? 'Hier ben je nu' : 'Nog te doen'}</Status>
                </div>
              </li>
            );
          })}
        </ol>
      </Kaart>
    </Pagina>
  );
}
