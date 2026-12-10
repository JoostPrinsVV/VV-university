import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { Certificaatblad } from '../../components/Certificaatblad';
import { itemPad } from '../../components/ItemKaart';
import { Kaart, Leeg, Melding, Pagina, Status, Zweefbalk } from '../../components/ui';
import { fmtDatum } from '../../lib/datum';
import { certificaatVan, controlePad, heeftBewijs, magCertificaatZien } from '../../state/certificaten';
import { competentieNaam, naamVan, voorkeurenVan } from '../../state/selectors';
import { useApp } from '../../state/store';

/** Adres van de controlepagina, zoals een derde het opent. */
const controleBasis = (): string => `${window.location.origin}${window.location.pathname}#/controleer`;

export function S17Certificaat() {
  const { id } = useParams();
  const { db, ik, rol, meld } = useApp();
  const navigate = useNavigate();
  const record = db.leerrecords.find((r) => r.id === id);

  if (!record || !heeftBewijs(record) || !magCertificaatZien(db, rol, ik, record)) {
    return (
      <Pagina id="S17" titel="Dit bewijs is niet beschikbaar" eisen="LO-17">
        <Leeg>Het bewijs bestaat niet of je hebt er geen toegang toe. <Link to="/leerdossier">Ga naar je leerdossier</Link>.</Leeg>
      </Pagina>
    );
  }

  const cert = certificaatVan(db, record);
  const { item, soort } = cert;
  const eigen = record.persoonId === ik.id;
  const terug = eigen ? '/leerdossier' : `/team/${record.persoonId}`;
  const nummer = record.certificaatnummer;
  const link = nummer ? `${controleBasis()}/${nummer}` : null;
  const doel = db.leerdoelen.find((d) => d.id === record.leerdoelId);
  const woord = soort.toLowerCase();
  const gedeeld = voorkeurenVan(db, record.persoonId).bewijsDeelbaar;

  const kopieer = () => {
    if (!link) return;
    navigator.clipboard.writeText(link).then(
      () => meld('De controlelink staat op je klembord.'),
      () => meld('Kopiëren lukt hier niet. Selecteer de link en kopieer hem zelf.', 'warning'),
    );
  };

  return (
    <Pagina
      id="S17"
      titel={record.titel}
      intro={
        nummer
          ? `${eigen ? 'Je' : 'Het'} ${woord} van V&V University. Druk het af, bewaar het als pdf of laat een derde het controleren met het nummer.`
          : 'Een extern certificaat dat zelf is geüpload. V&V University geeft hiervoor geen eigen bewijs uit.'
      }
      eisen="LO-03, LO-16, LO-17, LO-19, LO-20"
      acties={<Status toon={cert.toon}>{cert.label}</Status>}
    >
      {(cert.status === 'verloopt' || cert.status === 'verlopen') && item && (
        <div className="niet-afdrukken">
          <Melding toon={cert.toon === 'te-laat' ? 'te-laat' : 'let-op'}>
            {cert.status === 'verlopen' ? `Dit ${woord} is verlopen op ${fmtDatum(cert.geldigTot)}.` : `Dit ${woord} verloopt op ${fmtDatum(cert.geldigTot)}.`}{' '}
            {eigen && <Link to={itemPad(item)}>Volg {item.titel} opnieuw</Link>}
            {eigen && ' om een nieuw bewijs te krijgen.'}
          </Melding>
        </div>
      )}

      {nummer ? (
        <Certificaatblad db={db} cert={cert} controleAdres={controleBasis().replace(/^https?:\/\//, '')} />
      ) : (
        <Kaart titel="Geüpload bestand">
          <p>Dit certificaat komt van een externe opleider. In het platform open je hier het bestand dat je hebt geüpload.</p>
          <span className="controlelink">{record.bewijsDocument}</span>
          <Melding toon="info">In de mock-up wordt geen bestand opgeslagen.</Melding>
        </Kaart>
      )}

      <div className="raster raster--2 niet-afdrukken">
          <Kaart titel="Gegevens">
            <dl className="dl">
              <dt>Soort</dt><dd>{soort}</dd>
              <dt>Uitgereikt aan</dt><dd>{naamVan(db, record.persoonId)}</dd>
              <dt>Datum</dt><dd>{fmtDatum(record.datum)}</dd>
              {record.duur > 0 && (<><dt>Studielast</dt><dd>{record.duur} uur</dd></>)}
              <dt>PE-relevant</dt><dd>{record.peRelevant ? 'Ja' : 'Nee'}</dd>
              {record.score !== null && (<><dt>Resultaat</dt><dd>{record.score}%{item?.toets ? ` (norm ${item.toets.normPct}%)` : ''}</dd></>)}
              <dt>Geldig tot</dt><dd>{cert.geldigTot ? fmtDatum(cert.geldigTot) : 'Onbeperkt'}</dd>
              {item && item.competentieIds.length > 0 && (<><dt>Competenties</dt><dd>{item.competentieIds.map((k) => competentieNaam(db, k)).join(', ')}</dd></>)}
              {doel && (<><dt>Leerdoel</dt><dd>{doel.titel}</dd></>)}
              {nummer && (<><dt>Nummer</dt><dd>{nummer}</dd></>)}
            </dl>
            {item && eigen && (
              <div>
                <Button appearance="outline" onClick={() => navigate(itemPad(item))}>Bekijk het aanbod</Button>
              </div>
            )}
          </Kaart>

          {link && (
            <Kaart titel="Laat het controleren" variant="subtiel">
              <p className="klein gedempt">Een werkgever, opdrachtgever of toezichthouder controleert het bewijs zonder in te loggen. Die ziet alleen de naam, het aanbod, de datum en de geldigheid.</p>
              {!gedeeld && (
                <Melding toon="let-op">
                  Delen met derden staat uit: de controlepagina toont dit bewijs niet.{' '}
                  {eigen && <Link to="/profiel/privacy">Zet het aan bij je instellingen</Link>}
                </Melding>
              )}
              <span className="controlelink">{link}</span>
              <div className="rij">
                <Button appearance="outline" onClick={kopieer}>Kopieer de controlelink</Button>
                <Button appearance="subtle" onClick={() => navigate(controlePad(nummer!))}>Open de controlepagina</Button>
              </div>
            </Kaart>
          )}
      </div>

      <Zweefbalk tekst={nummer ? `${soort} ${nummer}` : soort}>
        <Button appearance="outline" onClick={() => navigate(terug)}>{eigen ? 'Terug naar je leerdossier' : 'Terug naar het teamlid'}</Button>
        {nummer && eigen && (
          <Button appearance="outline" onClick={() => meld('In het platform opent LinkedIn met dit bewijs ingevuld onder Licenties en certificaten (simulatie).', 'info')}>
            Deel op LinkedIn
          </Button>
        )}
        {nummer && <Button className="primair" appearance="primary" onClick={() => window.print()}>Druk af of bewaar als pdf</Button>}
      </Zweefbalk>
    </Pagina>
  );
}
