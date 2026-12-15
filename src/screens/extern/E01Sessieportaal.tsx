import { useState } from 'react';
import { Checkbox, Select } from '@fluentui/react-components';
import { Kaart, Leeg, Melding, Pagina, Status, Tabel } from '../../components/ui';
import { fmtDatum, fmtMoment, VANDAAG } from '../../lib/datum';
import { zetAanwezigheid } from '../../state/acties';
import { bezetting, inschrijfToon, itemVan } from '../../state/selectors';
import { useApp } from '../../state/store';

/** Beperkte omgeving voor een externe docent: alleen de eigen sessie(s), tot de einddatum. */
export function E01Sessieportaal() {
  const { db, ik, muteer } = useApp();
  const toegang = db.identiteiten.find((i) => i.persoonId === ik.id);
  // Na de einddatum is het account gedeactiveerd: er is dan niets meer te zien (RR-05).
  const verlopen = !!toegang?.geldigTot && toegang.geldigTot < VANDAAG;
  const sessies = verlopen
    ? []
    : db.sessies.filter((x) => x.docentIds.includes(ik.id) && (!toegang?.geldigTot || x.start.slice(0, 10) <= toegang.geldigTot)).sort((a, b) => a.start.localeCompare(b.start));
  const [sessieId, setSessieId] = useState(sessies[0]?.id ?? '');
  const sessie = sessies.find((x) => x.id === sessieId);
  const deelnemers = db.inschrijvingen.filter((i) => i.sessieId === sessieId && i.status !== 'afgemeld' && i.status !== 'wachtlijst');
  const aanwezig = deelnemers.filter((i) => i.aanwezig).length;

  return (
    <Pagina
      hero
      id="E01"
      titel={`Welkom, ${ik.naam.split(' ')[0]}`}
      intro="Je sessie-informatie, de deelnemerslijst en de aanwezigheidsregistratie. Je ziet alleen de sessies waarvoor je bent uitgenodigd."
      eisen="LO-13, LO-11, RR-05"
    >
      {verlopen ? (
        <Melding toon="te-laat">Je toegang liep tot en met {fmtDatum(toegang?.geldigTot)} en is vervallen. Neem contact op met je contactpersoon bij Visser & Visser als je nog toegang nodig hebt.</Melding>
      ) : (
        <Melding toon="info">Je hebt als externe docent toegang tot en met {fmtDatum(toegang?.geldigTot)}. Daarna wordt je account automatisch gedeactiveerd.</Melding>
      )}

      {verlopen ? null : !sessie ? <Leeg>Er staan geen sessies voor je klaar.</Leeg> : (
        <>
          <Kaart titel="Je sessie">
            {sessies.length > 1 && (
              <Select value={sessieId} aria-label="Kies een sessie" onChange={(_, d) => setSessieId(d.value)}>
                {sessies.map((x) => (
                  <option key={x.id} value={x.id}>{x.titel}, {fmtMoment(x.start, x.eind)}</option>
                ))}
              </Select>
            )}
            <dl className="dl">
              <dt>Training</dt><dd>{itemVan(db, sessie.itemId)?.titel}</dd>
              <dt>Wanneer</dt><dd>{fmtMoment(sessie.start, sessie.eind)}</dd>
              <dt>Locatie</dt><dd>{sessie.locatie}</dd>
              <dt>Ruimte en middelen</dt><dd>{sessie.logistiek.ruimte} · {sessie.logistiek.middelen}{sessie.logistiek.lunch ? ' · lunch is geregeld' : ''}</dd>
              <dt>Deelnemers</dt><dd>{bezetting(db, sessie.id)} van {sessie.capaciteit}</dd>
            </dl>
          </Kaart>

          <Kaart titel="Deelnemers en aanwezigheid" extra={<span className="klein gedempt">{aanwezig} van {deelnemers.length} aanwezig</span>}>
            {deelnemers.length === 0 && <Leeg>Nog geen inschrijvingen.</Leeg>}
            {deelnemers.length > 0 && (
              <Tabel koppen={['Naam', 'Team', 'Status', 'Aanwezig']}>
                {deelnemers.map((i) => {
                  const p = db.personen.find((x) => x.id === i.persoonId);
                  return (
                    <tr key={i.id}>
                      <td className="vet">{p?.naam}</td>
                      <td>{p?.team}</td>
                      <td><Status toon={inschrijfToon(i.status)}>{i.status}</Status></td>
                      <td>
                        <Checkbox aria-label={`${p?.naam} aanwezig`} checked={i.aanwezig === true} onChange={(_, d) => muteer((x) => zetAanwezigheid(x, i.id, d.checked === true, ik.id))} />
                      </td>
                    </tr>
                  );
                })}
              </Tabel>
            )}
            <span className="klein gedempt">Deelnemers kunnen ook zelf inchecken met de QR-code in de zaal. Je correcties worden gelogd.</span>
          </Kaart>
        </>
      )}
    </Pagina>
  );
}
