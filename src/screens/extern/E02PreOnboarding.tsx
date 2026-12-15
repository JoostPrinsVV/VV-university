import { Button } from '@fluentui/react-components';
import { Kaart, Label, Pagina, Status, Voortgang } from '../../components/ui';
import { fmtDatum, fmtTermijn } from '../../lib/datum';
import { registreerAfronding } from '../../state/acties';
import { heeftAfgerond, itemVan, naamVan } from '../../state/selectors';
import { useApp } from '../../state/store';

const LEERLIJN = 'c-preonb';

/** Mobiel-eerst: pre-onboarding voor een nieuwe collega, nog op het privé-e-mailadres. */
export function E02PreOnboarding() {
  const { db, ik, muteer, meld } = useApp();
  const stappen = db.leerlijnstappen.filter((x) => x.leerlijnId === LEERLIJN).sort((a, b) => a.volgorde - b.volgorde);
  const klaar = stappen.filter((x) => heeftAfgerond(db, ik.id, x.itemId)).length;
  const eerstvolgende = stappen.find((x) => !heeftAfgerond(db, ik.id, x.itemId));
  const identiteit = db.identiteiten.find((i) => i.persoonId === ik.id && i.type === 'privé');
  const gestart = !!ik.indienstdatum && fmtTermijn(ik.indienstdatum) === 'vandaag';
  // Programma's die na de pre-onboarding zijn gestart: bij indiensttreding of doordat het vorige programma is afgerond (TW-07).
  const vervolg = db.toewijzingen
    .filter((t) => t.persoonId === ik.id && t.itemId !== LEERLIJN && itemVan(db, t.itemId)?.type === 'leerlijn')
    .map((t) => {
      const regel = db.toewijzingsregels.find((r) => r.itemId === t.itemId && r.trigger === 'item afgerond');
      const stappenVan = db.leerlijnstappen.filter((x) => x.leerlijnId === t.itemId).sort((a, b) => a.volgorde - b.volgorde);
      return { toewijzing: t, item: itemVan(db, t.itemId)!, stappen: stappenVan, na: regel?.naItemId ? itemVan(db, regel.naItemId)?.titel : undefined };
    });

  return (
    <div className="smal">
      <Pagina
        hero
        id="E02"
        titel={`Welkom bij Visser & Visser, ${ik.naam.split(' ')[0]}`}
        intro={ik.indienstdatum ? `Je eerste werkdag is ${fmtDatum(ik.indienstdatum)}${gestart ? '' : ` (${fmtTermijn(ik.indienstdatum)})`}. Maak alvast kennis.` : undefined}
        eisen="TW-05, TW-06, TW-07"
      >
        <Kaart titel="Je pre-onboarding" variant="inverse">
          <Voortgang pct={Math.round((klaar / Math.max(1, stappen.length)) * 100)} label="Stappen afgerond" detail={`${klaar} van ${stappen.length}`} />
          <span>{klaar === stappen.length ? 'Je bent er klaar voor. Tot op je eerste werkdag.' : 'Een paar korte stappen om alvast kennis te maken.'}</span>
        </Kaart>

        <Kaart titel="Je leerlijn">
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
                    </div>
                    <span className="klein gedempt">{item.metadata.omschrijving}</span>
                    <Status toon={gedaan ? 'goed' : 'neutraal'}>{gedaan ? 'Afgerond' : `${Math.round(item.metadata.duurUren * 60)} minuten`}</Status>
                  </div>
                  {!gedaan && (
                    <Button
                      appearance={eerstvolgende?.id === stap.id ? 'primary' : 'outline'}
                      onClick={() => {
                        muteer((d) => registreerAfronding(d, ik.id, item.id));
                        meld(`${item.titel} is afgerond (simulatie).`);
                      }}
                    >
                      Start
                    </Button>
                  )}
                </li>
              );
            })}
          </ol>
        </Kaart>

        {vervolg.map(({ toewijzing, item, stappen: stappenVan, na }) => {
          const gedaan = stappenVan.filter((x) => heeftAfgerond(db, ik.id, x.itemId)).length;
          const afgerond = heeftAfgerond(db, ik.id, item.id);
          return (
            <Kaart
              key={toewijzing.id}
              titel={item.titel}
              extra={<Status toon={afgerond ? 'goed' : 'info'}>{afgerond ? 'Afgerond' : `${gedaan} van ${stappenVan.length} stappen`}</Status>}
            >
              <span className="klein gedempt">
                {na ? `Gestart omdat je ${na} hebt afgerond.` : 'Gestart bij je indiensttreding.'}
                {toewijzing.deadline && !afgerond ? ` Rond af vóór ${fmtDatum(toewijzing.deadline)}.` : ''}
              </span>
              <ol className="regels">
                {stappenVan.map((stap) => {
                  const stapItem = itemVan(db, stap.itemId)!;
                  const klaarStap = heeftAfgerond(db, ik.id, stap.itemId);
                  return (
                    <li key={stap.id}>
                      <div className="stapel stapel--krap">
                        <div className="rij">
                          <span className="vet">{stap.volgorde}. {stapItem.titel}</span>
                          <Label>{stapItem.type}</Label>
                        </div>
                        <Status toon={klaarStap ? 'goed' : 'neutraal'}>{klaarStap ? 'Afgerond' : stap.verplicht ? 'Verplicht' : 'Optioneel'}</Status>
                      </div>
                      {!klaarStap && (
                        <Button
                          appearance="outline"
                          onClick={() => {
                            muteer((d) => registreerAfronding(d, ik.id, stapItem.id));
                            meld(`${stapItem.titel} is afgerond (simulatie).`);
                          }}
                        >
                          Rond af
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ol>
            </Kaart>
          );
        })}

        <Kaart titel="Praktische informatie" variant="subtiel">
          <dl className="dl">
            <dt>Eerste werkdag</dt><dd>{fmtDatum(ik.indienstdatum)}, 09.00 uur</dd>
            <dt>Waar</dt><dd>Vestiging {ik.vestiging}, meld je bij de receptie</dd>
            <dt>Je team</dt><dd>{ik.team}</dd>
            <dt>Je leidinggevende</dt><dd>{naamVan(db, ik.leidinggevendeId)}</dd>
            <dt>Neem mee</dt><dd>Een geldig identiteitsbewijs</dd>
          </dl>
        </Kaart>

        <p className="klein gedempt">
          Je bent aangemeld met {identiteit?.eMail ?? ik.eMail}. Op je eerste werkdag krijg je een zakelijk account; je voortgang en dossier gaan mee.
          Je privé-e-mailadres wordt daarna verwijderd.
        </p>
      </Pagina>
    </div>
  );
}
