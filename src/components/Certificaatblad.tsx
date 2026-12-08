import { Link } from 'react-router-dom';
import type { Db } from '../data';
import { fmtDatum } from '../lib/datum';
import { certificaatPad, type Certificaat } from '../state/certificaten';
import { competentieNaam, naamVan } from '../state/selectors';
import { Status } from './ui';

const ZIN: Record<Certificaat['soort'], string> = {
  Diploma: 'heeft de leerlijn afgerond',
  Certificaat: 'is geslaagd voor',
  Deelnamebewijs: 'heeft deelgenomen aan',
  'Extern certificaat': 'heeft afgerond',
};

/** Stappen van een leerlijn die de persoon had afgerond toen het diploma werd uitgereikt. */
function afgerondeStappen(db: Db, cert: Certificaat): string[] {
  if (cert.item?.type !== 'leerlijn') return [];
  return db.leerlijnstappen
    .filter((stap) => stap.leerlijnId === cert.item!.id)
    .sort((a, b) => a.volgorde - b.volgorde)
    // De titel komt uit het leerrecord: zo heette het onderdeel toen het werd afgerond.
    .map((stap) => db.leerrecords.find((r) => r.persoonId === cert.record.persoonId && r.bronId === stap.itemId && r.datum <= cert.record.datum)?.titel)
    .filter((titel): titel is string => Boolean(titel));
}

/**
 * Het bewijs als blad op A4 liggend. Alle maten schalen mee met de breedte van het blad,
 * zodat het scherm, de afdruk en de pdf er hetzelfde uitzien.
 */
export function Certificaatblad({ db, cert, controleAdres }: { db: Db; cert: Certificaat; controleAdres: string }) {
  const { record, item, soort } = cert;
  const stappen = afgerondeStappen(db, cert);
  const competenties = item?.competentieIds.map((k) => competentieNaam(db, k)) ?? [];

  return (
    <article className={`certblad certblad--${soort.toLowerCase()}`} aria-label={`${soort} ${record.titel}`}>
      <div className="certblad__vel">
        <div className="certblad__band">
          <div className="certblad__merk">
            Visser &amp; Visser
            <span>University</span>
          </div>
          <span className="certblad__woord" aria-hidden="true">{soort}</span>
          <span className="certblad__pil" aria-hidden="true" />
        </div>

        <div className="certblad__inhoud">
          <span className="certblad__soort">{soort}</span>

          <div className="certblad__kern">
            <span className="certblad__klein">Uitgereikt aan</span>
            <span className="certblad__naam">{naamVan(db, record.persoonId)}</span>
            <span className="certblad__zin">{ZIN[soort]}</span>
            <span className="certblad__titel">{record.titel}</span>
          </div>

          {stappen.length > 0 && (
            <div className="certblad__stappen">
              <span className="certblad__klein">Afgeronde onderdelen</span>
              <ul>
                {stappen.map((titel) => (
                  <li key={titel}>{titel}</li>
                ))}
              </ul>
            </div>
          )}

          <dl className="certblad__feiten">
            <div><dt>Datum</dt><dd>{fmtDatum(record.datum)}</dd></div>
            {record.duur > 0 && <div><dt>Studielast</dt><dd>{record.duur} uur</dd></div>}
            {record.peRelevant && record.duur > 0 && <div><dt>PE</dt><dd>{record.duur} uur</dd></div>}
            {record.score !== null && <div><dt>Resultaat</dt><dd>{record.score}%</dd></div>}
            <div><dt>Geldig tot</dt><dd>{cert.geldigTot ? fmtDatum(cert.geldigTot) : 'Onbeperkt'}</dd></div>
            {competenties.length > 0 && stappen.length === 0 && <div><dt>Competenties</dt><dd>{competenties.join(', ')}</dd></div>}
          </dl>

          <div className="certblad__voet">
            <div>
              <span className="certblad__ondertekenaar">{item ? naamVan(db, item.eigenaarId) : 'V&V University'}</span>
              <span className="certblad__klein">Namens Visser &amp; Visser University</span>
            </div>
            <div className="certblad__nummer">
              <span className="certblad__klein">Nummer</span>
              <span className="certblad__code">{record.certificaatnummer}</span>
              <span className="certblad__klein">Controleer op {controleAdres}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Kaart in de galerij "Je certificaten": een klein blad met soort, titel en status. */
export function CertificaatKaart({ cert }: { cert: Certificaat }) {
  const { record, soort } = cert;
  return (
    <Link to={certificaatPad(record.id)} className={`certkaart certkaart--${soort.toLowerCase().replace(' ', '-')}`}>
      <div className="certkaart__blad">
        <span className="certkaart__woord" aria-hidden="true">{soort === 'Extern certificaat' ? 'Extern' : soort}</span>
        <span className="certkaart__soort">{soort}</span>
        <span className="certkaart__titel">{record.titel}</span>
      </div>
      <div className="certkaart__tekst">
        <span className="klein gedempt">
          {fmtDatum(record.datum)}
          {record.duur ? ` · ${record.duur} uur` : ''}
          {record.score !== null ? ` · ${record.score}%` : ''}
        </span>
        <Status toon={cert.toon}>{cert.label}</Status>
        {!record.certificaatnummer && <span className="klein gedempt">Zelf geüpload</span>}
      </div>
    </Link>
  );
}
