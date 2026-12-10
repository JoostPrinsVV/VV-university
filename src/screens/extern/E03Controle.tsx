import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Field, Input } from '@fluentui/react-components';
import { Melding } from '../../components/ui';
import { normaliseerNummer } from '../../lib/certificaat';
import { fmtDatum } from '../../lib/datum';
import { controlePad, zoekCertificaat, type Certificaat } from '../../state/certificaten';
import { naamVan, voorkeurenVan } from '../../state/selectors';
import { DEMO_ROLLEN, useApp } from '../../state/store';

const OORDEEL: Record<Certificaat['status'], string> = {
  geldig: 'Dit bewijs is echt en geldig',
  verloopt: 'Dit bewijs is echt en nog geldig',
  verlopen: 'Dit bewijs is echt, maar verlopen',
  vervangen: 'Dit bewijs is echt, maar vervangen door een nieuwer bewijs',
};

/**
 * Controlepagina voor derden (E03): staat buiten de applicatie en vraagt geen inlog.
 * Toont alleen wat nodig is om een bewijs te controleren.
 */
export function E03Controle() {
  const { nummer } = useParams();
  const { db, rol } = useApp();
  const navigate = useNavigate();
  const [invoer, setInvoer] = useState(nummer ?? '');
  // Het veld volgt het adres, ook als iemand een andere controlelink opent.
  useEffect(() => setInvoer(nummer ?? ''), [nummer]);
  const gevonden = nummer ? zoekCertificaat(db, nummer) : undefined;
  // De houder bepaalt of derden een bewijs mogen controleren (S18).
  const gedeeld = gevonden ? voorkeurenVan(db, gevonden.record.persoonId).bewijsDeelbaar : false;
  const cert = gedeeld ? gevonden : undefined;
  const start = DEMO_ROLLEN.find((r) => r.id === rol)!.start;

  const controleer = () => {
    const schoon = normaliseerNummer(invoer);
    if (schoon) navigate(controlePad(schoon));
  };

  return (
    <main className="controle">
      <div className="controle__kolom">
        <div className="controle__merk">Visser &amp; Visser <span>University</span></div>

        <section className="kaart">
          <h1 className="heading">Controleer een bewijs</h1>
          <p className="gedempt">
            Vul het nummer in dat op het diploma, certificaat of deelnamebewijs staat. Je ziet dan of V&amp;V University het heeft uitgegeven en of het nog geldig is.
          </p>
          <form
            className="controle__vorm"
            onSubmit={(e) => {
              e.preventDefault();
              controleer();
            }}
          >
            <Field label="Nummer van het bewijs" hint="Bijvoorbeeld VVU-2026-0001-AB2C">
              <Input value={invoer} onChange={(_, d) => setInvoer(d.value)} />
            </Field>
            <Button appearance="primary" type="submit" disabled={!invoer.trim()}>Controleer</Button>
          </form>
        </section>

        {gevonden && !gedeeld && (
          <Melding toon="let-op">
            Dit bewijs bestaat, maar de houder deelt het niet met derden. Vraag de houder om het delen aan te zetten.
          </Melding>
        )}

        {nummer && !gevonden && (
          <Melding toon="te-laat">
            We vinden geen bewijs met het nummer {normaliseerNummer(nummer)}. Controleer het nummer, of vraag de houder om de controlelink.
          </Melding>
        )}

        {cert && (
          <section className={`controle__uitslag controle__uitslag--${cert.toon}`} aria-live="polite">
            <span className="controle__oordeel">{OORDEEL[cert.status]}</span>
            <dl className="dl">
              <dt>Soort</dt><dd>{cert.soort}</dd>
              <dt>Uitgereikt aan</dt><dd>{naamVan(db, cert.record.persoonId)}</dd>
              <dt>Voor</dt><dd>{cert.record.titel}</dd>
              <dt>Uitgereikt op</dt><dd>{fmtDatum(cert.record.datum)}</dd>
              <dt>Geldig tot</dt><dd>{cert.geldigTot ? fmtDatum(cert.geldigTot) : 'Onbeperkt'}</dd>
              <dt>Uitgever</dt><dd>Visser &amp; Visser University</dd>
              <dt>Nummer</dt><dd>{cert.record.certificaatnummer}</dd>
            </dl>
            <span className="klein">Je ziet alleen wat nodig is om het bewijs te controleren. Resultaten en andere gegevens uit het leerdossier tonen we niet.</span>
          </section>
        )}

        <div className="controle__demo">
          <span>E03 · Aanvulling op het ontwerp. Zo ziet een derde deze pagina, zonder in te loggen.</span>
          <Link to={start}>Terug naar de mock-up</Link>
        </div>
      </div>
    </main>
  );
}
