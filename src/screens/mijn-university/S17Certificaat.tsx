import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@fluentui/react-components';
import { Certificaatblad } from '../../components/Certificaatblad';
import { itemPad } from '../../components/ItemKaart';
import { Kaart, Leeg, Melding, Pagina, Status, Zweefbalk } from '../../components/ui';
import { fmtDatum } from '../../lib/datum';
import { certificaatVan, heeftBewijs, magCertificaatZien } from '../../state/certificaten';
import { actieveCyclus, competentieNaam, naamVan, persoonVan } from '../../state/selectors';
import { useApp } from '../../state/store';

/** Een bewijs (S17). Afgeschermd: alleen de medewerker zelf, de mentor, de leidinggevende en HR openen het. */
export function S17Certificaat() {
  const { id } = useParams();
  const { db, ik, rol } = useApp();
  const navigate = useNavigate();
  const record = db.leerrecords.find((r) => r.id === id);

  if (!record || !heeftBewijs(record) || !magCertificaatZien(db, rol, ik, record)) {
    return (
      <Pagina id="S17" titel="Dit bewijs is niet beschikbaar" eisen="LO-17, RR-01">
        <Leeg>
          Het bewijs bestaat niet of je hebt er geen toegang toe. Een bewijs is alleen zichtbaar voor de medewerker zelf, de mentor, de leidinggevende en HR.{' '}
          <Link to="/leerdossier">Ga naar je leerdossier</Link>.
        </Leeg>
      </Pagina>
    );
  }

  const cert = certificaatVan(db, record);
  const { item, soort } = cert;
  const eigen = record.persoonId === ik.id;
  const viaTeam = rol === 'leidinggevende' || rol === 'mentor';
  const terug = eigen ? '/leerdossier' : viaTeam ? `/team/${record.persoonId}` : '/beheer/bewijzen';
  const nummer = record.certificaatnummer;
  const doel = db.leerdoelen.find((d) => d.id === record.leerdoelId);
  const woord = soort.toLowerCase();
  const houder = persoonVan(db, record.persoonId);
  const mentorId = actieveCyclus(db, record.persoonId)?.mentorId;

  return (
    <Pagina
      id="S17"
      titel={record.titel}
      intro={
        nummer
          ? `${eigen ? 'Je' : 'Het'} ${woord} van V&V University. Druk het af of bewaar het als pdf.`
          : 'Een extern certificaat dat zelf is geüpload. V&V University geeft hiervoor geen eigen bewijs uit.'
      }
      eisen="LO-03, LO-16, LO-17, LO-19, LO-20, RR-01"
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
        <Certificaatblad db={db} cert={cert} />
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

        <Kaart titel="Wie kan dit bewijs zien?" variant="subtiel">
          <ul className="lijst">
            <li>{eigen ? 'Jij' : naamVan(db, record.persoonId)}</li>
            {mentorId && <li>De mentor: {naamVan(db, mentorId)}</li>}
            {houder?.leidinggevendeId && <li>De leidinggevende: {naamVan(db, houder.leidinggevendeId)}</li>}
            <li>HR / L&amp;O</li>
          </ul>
          <p className="klein gedempt">
            Het bewijs is afgeschermd. Collega's en mensen buiten Visser &amp; Visser kunnen het niet opzoeken.
            {eigen ? ' Wil je het aan een ander laten zien, dan druk je het zelf af of bewaar je het als pdf.' : ''}
          </p>
        </Kaart>
      </div>

      <Zweefbalk tekst={nummer ? `${soort} ${nummer}` : soort}>
        <Button appearance="outline" onClick={() => navigate(terug)}>
          {eigen ? 'Terug naar je leerdossier' : viaTeam ? 'Terug naar het teamlid' : 'Terug naar alle bewijzen'}
        </Button>
        {nummer && <Button className="primair" appearance="primary" onClick={() => window.print()}>Druk af of bewaar als pdf</Button>}
      </Zweefbalk>
    </Pagina>
  );
}
