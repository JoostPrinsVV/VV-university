import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Field, Input, Select, Tab, TabList } from '@fluentui/react-components';
import { Avatar, Kaart, Kpi, Label, Leeg, Pagina, Status, Tabel, Zweefbalk } from '../../components/ui';
import { fmtDatum } from '../../lib/datum';
import { certificaatPad, certificaatVan, heeftBewijs, type Certificaat, type Certificaatsoort, type Certificaatstatus } from '../../state/certificaten';
import { functieNaam, persoonVan } from '../../state/selectors';
import { useApp } from '../../state/store';

const SOORTEN: Certificaatsoort[] = ['Diploma', 'Certificaat', 'Deelnamebewijs', 'Extern certificaat'];
const STATUSSEN: { id: Certificaatstatus; naam: string }[] = [
  { id: 'geldig', naam: 'Geldig' },
  { id: 'verloopt', naam: 'Verloopt binnenkort' },
  { id: 'verlopen', naam: 'Verlopen' },
  { id: 'vervangen', naam: 'Vervangen' },
];
const ERNST: Record<Certificaatstatus, number> = { verlopen: 0, verloopt: 1, geldig: 2, vervangen: 3 };

/**
 * Bewijzen per medewerker (B11). Alleen voor HR: bewijzen zijn afgeschermd,
 * en HR toont hiermee per medewerker aan wat is afgerond (CO-02).
 */
export function B11Bewijzen() {
  const { db, rol } = useApp();
  const [weergave, setWeergave] = useState<'medewerker' | 'lijst'>('medewerker');
  const [zoek, setZoek] = useState('');
  const [soort, setSoort] = useState('');
  const [status, setStatus] = useState('');
  const [team, setTeam] = useState('');

  if (rol !== 'hrLo') {
    return (
      <Pagina id="B11" titel="Dit overzicht is alleen voor HR" eisen="RR-01">
        <Leeg>Bewijzen zijn afgeschermd per medewerker. Alleen HR ziet het overzicht van alle medewerkers.</Leeg>
      </Pagina>
    );
  }

  const alle: Certificaat[] = db.leerrecords.filter(heeftBewijs).map((r) => certificaatVan(db, r));
  const teams = [...new Set(alle.map((c) => persoonVan(db, c.record.persoonId)?.team ?? ''))].filter(Boolean).sort();
  const term = zoek.trim().toLowerCase();
  const aantalFilters = [term, soort, status, team].filter(Boolean).length;

  const gefilterd = alle
    .filter((c) => {
      const p = persoonVan(db, c.record.persoonId);
      return (
        (!soort || c.soort === soort) &&
        (!status || c.status === status) &&
        (!team || p?.team === team) &&
        (!term || `${p?.naam ?? ''} ${c.record.titel} ${c.record.certificaatnummer ?? ''}`.toLowerCase().includes(term))
      );
    })
    .sort((a, b) => ERNST[a.status] - ERNST[b.status] || b.record.datum.localeCompare(a.record.datum));

  // Per medewerker: wie het meest aandacht vraagt staat vooraan.
  const perPersoon = [...new Set(gefilterd.map((c) => c.record.persoonId))]
    .map((id) => ({ persoon: persoonVan(db, id)!, bewijzen: gefilterd.filter((c) => c.record.persoonId === id) }))
    .filter((x) => x.persoon)
    .sort((a, b) => ERNST[a.bewijzen[0].status] - ERNST[b.bewijzen[0].status] || a.persoon.naam.localeCompare(b.persoon.naam));

  const wis = () => {
    setZoek('');
    setSoort('');
    setStatus('');
    setTeam('');
  };

  return (
    <Pagina
      id="B11"
      titel="Wie heeft welk bewijs?"
      intro="Alle diploma's, certificaten en deelnamebewijzen per medewerker. Bewijzen zijn afgeschermd: dit overzicht is er alleen voor HR. Zoek op naam of op het nummer van een bewijs."
      eisen="LO-16, LO-17, LO-19, RR-01, CO-02"
    >
      <div className="raster raster--4">
        <Kpi waarde={alle.length} label="Bewijzen in totaal" />
        <Kpi waarde={new Set(alle.map((c) => c.record.persoonId)).size} label="Medewerkers met een bewijs" />
        <Kpi waarde={alle.filter((c) => c.status === 'verloopt').length} label="Verloopt binnen 30 dagen" toon="let-op" />
        <Kpi waarde={alle.filter((c) => c.status === 'verlopen').length} label="Verlopen" toon="te-laat" />
      </div>

      <Kaart
        titel="Zoek en filter"
        extra={
          <TabList size="small" selectedValue={weergave} onTabSelect={(_, d) => setWeergave(d.value as 'medewerker' | 'lijst')} aria-label="Weergave">
            <Tab value="medewerker">Per medewerker</Tab>
            <Tab value="lijst">Alle bewijzen</Tab>
          </TabList>
        }
      >
        <div className="raster raster--4">
          <Field label="Zoek op naam, aanbod of nummer">
            <Input value={zoek} onChange={(_, d) => setZoek(d.value)} placeholder="Bijvoorbeeld VVU-2026-0004" />
          </Field>
          <Field label="Soort">
            <Select value={soort} onChange={(_, d) => setSoort(d.value)}>
              <option value="">Alle soorten</option>
              {SOORTEN.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Geldigheid">
            <Select value={status} onChange={(_, d) => setStatus(d.value)}>
              <option value="">Alle</option>
              {STATUSSEN.map((s) => (
                <option key={s.id} value={s.id}>{s.naam}</option>
              ))}
            </Select>
          </Field>
          <Field label="Team">
            <Select value={team} onChange={(_, d) => setTeam(d.value)}>
              <option value="">Alle teams</option>
              {teams.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </Field>
        </div>
      </Kaart>

      {gefilterd.length === 0 && <Leeg>Geen bewijzen gevonden. Pas je zoekterm of filters aan.</Leeg>}

      {weergave === 'medewerker' && gefilterd.length > 0 && (
        <div className="galerij">
          {perPersoon.map(({ persoon, bewijzen }) => {
            const aandacht = bewijzen.filter((c) => c.status === 'verloopt' || c.status === 'verlopen').length;
            return (
              <article className="persoonkaart" key={persoon.id}>
                <div className="persoonkaart__kop">
                  <Avatar naam={persoon.naam} groot />
                  <div>
                    <span className="vet">{persoon.naam}</span>
                    <div className="klein gedempt">{persoon.personeelsnummer ? `${functieNaam(db, persoon)} · ${persoon.team}` : 'Extern'}</div>
                  </div>
                </div>
                <div className="rij">
                  <Label>{bewijzen.length} {bewijzen.length === 1 ? 'bewijs' : 'bewijzen'}</Label>
                  {aandacht > 0 ? <Status toon={bewijzen[0].toon}>{aandacht} vraagt aandacht</Status> : <Status toon="goed">Alles geldig</Status>}
                </div>
                <ul className="regels">
                  {bewijzen.map((c) => (
                    <li key={c.record.id}>
                      <div className="stapel stapel--krap">
                        <Link to={certificaatPad(c.record.id)} className="vet">{c.record.titel}</Link>
                        <span className="klein gedempt">{c.soort} · {fmtDatum(c.record.datum)}</span>
                      </div>
                      {c.status !== 'geldig' && <Status toon={c.toon}>{STATUSSEN.find((s) => s.id === c.status)!.naam}</Status>}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      )}

      {weergave === 'lijst' && gefilterd.length > 0 && (
        <Tabel koppen={['Medewerker', 'Team', 'Soort', 'Aanbod', 'Datum', 'Geldigheid', 'Nummer', '']}>
          {gefilterd.map((c) => {
            const p = persoonVan(db, c.record.persoonId);
            return (
              <tr key={c.record.id}>
                <td className="vet">{p?.naam}</td>
                <td>{p?.team}</td>
                <td>{c.soort}</td>
                <td>{c.record.titel}</td>
                <td>{fmtDatum(c.record.datum)}</td>
                <td><Status toon={c.toon}>{c.label}</Status></td>
                <td>{c.record.certificaatnummer ?? 'Geen nummer'}</td>
                <td><Link to={certificaatPad(c.record.id)}>Open</Link></td>
              </tr>
            );
          })}
        </Tabel>
      )}

      {aantalFilters > 0 && (
        <Zweefbalk tekst={`${gefilterd.length} ${gefilterd.length === 1 ? 'bewijs' : 'bewijzen'} van ${perPersoon.length} ${perPersoon.length === 1 ? 'medewerker' : 'medewerkers'}`}>
          <Button className="primair" appearance="primary" onClick={wis}>Wis de filters</Button>
        </Zweefbalk>
      )}
    </Pagina>
  );
}
