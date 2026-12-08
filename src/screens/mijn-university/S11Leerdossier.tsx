import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button, Checkbox, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Select, Tab, TabList, Textarea,
} from '@fluentui/react-components';
import { CertificaatKaart } from '../../components/Certificaatblad';
import { Kaart, Kpi, Label, Leeg, Melding, Pagina, Status, Tabel } from '../../components/ui';
import { fmtDatum, VANDAAG } from '../../lib/datum';
import { bewaarReflectie, uploadCertificaat } from '../../state/acties';
import { certificaatPad, certificatenVan, heeftBewijs } from '../../state/certificaten';
import { competentieNaam, doelenVan, functieNaam, itemVan } from '../../state/selectors';
import { useApp } from '../../state/store';
import { studieToon } from './S12Studies';

const PE_JAAR = 2026;

export function S11Leerdossier() {
  const { db, ik, muteer, meld } = useApp();
  const [upload, setUpload] = useState(false);
  const [titel, setTitel] = useState('');
  const [datum, setDatum] = useState(VANDAAG);
  const [duur, setDuur] = useState('4');
  const [pe, setPe] = useState(ik.pePlichtig);
  const [doelId, setDoelId] = useState('');
  const [verslag, setVerslag] = useState(false);
  const [weergave, setWeergave] = useState<'tijdlijn' | 'tabel'>('tijdlijn');
  const [filter, setFilter] = useState<'alle' | 'geldig' | 'aandacht'>('alle');

  const records = db.leerrecords.filter((r) => r.persoonId === ik.id).sort((a, b) => b.datum.localeCompare(a.datum));
  const doelen = doelenVan(db, ik.id);
  const peRecords = records.filter((r) => r.peRelevant && r.datum.startsWith(String(PE_JAAR)));
  const peUren = peRecords.reduce((som, r) => som + r.duur, 0);
  const peCyclus = db.cycli.find((c) => c.persoonId === ik.id && c.jaar === PE_JAAR);
  const peDoelen = db.leerdoelen.filter((d) => d.cyclusId === peCyclus?.id && d.isPeDoel);
  const reflectieCompleet = peDoelen.length > 0 && peDoelen.every((d) => d.reflectie.trim());
  // Opleidings-cv: studies en externe opleidingen (SM-04, SM-05).
  const studies = db.studies.filter((s) => s.persoonId === ik.id).sort((a, b) => b.start.localeCompare(a.start));
  const externe = records.filter((r) => r.bronType === 'extern');
  // Diploma's, certificaten en deelnamebewijzen (LO-17); wat verloopt staat vooraan.
  const certificaten = certificatenVan(db, ik.id);
  const aandacht = certificaten.filter((c) => c.status === 'verloopt' || c.status === 'verlopen');
  const getoond = certificaten.filter((c) => (filter === 'alle' ? true : filter === 'geldig' ? c.status === 'geldig' : c.status === 'verloopt' || c.status === 'verlopen'));

  const exporteer = () => {
    // Volledige export van het leerdossier (NF-10, geen lock-in).
    const blob = new Blob([JSON.stringify({ persoon: ik.naam, personeelsnummer: ik.personeelsnummer, leerrecords: records }, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `leerdossier-${ik.personeelsnummer}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const bewaarUpload = () => {
    muteer((d) => uploadCertificaat(d, ik.id, titel, datum, Number(duur) || 0, pe, doelId || null));
    meld('Je certificaat staat in je leerdossier.');
    setUpload(false);
    setTitel('');
  };

  return (
    <Pagina
      id="S11"
      titel="Wat heb je al geleerd?"
      intro="Je persoonlijke leerdossier: alles wat je hebt afgerond, met je diploma's, certificaten en deelnamebewijzen. PE-plichtigen vinden hier ook hun PE-overzicht en reflectieverslag."
      eisen="LO-16, LO-17, PC-09, SM-04, SM-05, NF-10"
      acties={
        <>
          <Button appearance="outline" onClick={exporteer}>Exporteer je dossier</Button>
          <Button appearance="primary" onClick={() => setUpload(true)}>Upload een certificaat</Button>
        </>
      }
    >
      <div className="raster raster--4">
        <Kpi waarde={records.length} label="Afgeronde activiteiten" />
        <Kpi waarde={`${records.reduce((som, r) => som + r.duur, 0)} uur`} label="Totale leertijd" />
        <Kpi waarde={certificaten.length} label="Diploma's en certificaten" />
        <Kpi waarde={ik.pePlichtig ? `${peUren} uur` : 'Niet PE-plichtig'} label={`PE ${PE_JAAR}`} />
      </div>

      <Kaart
        titel="Je certificaten"
        extra={
          <TabList size="small" selectedValue={filter} onTabSelect={(_, d) => setFilter(d.value as 'alle' | 'geldig' | 'aandacht')} aria-label="Filter op geldigheid">
            <Tab value="alle">Alle ({certificaten.length})</Tab>
            <Tab value="geldig">Geldig</Tab>
            <Tab value="aandacht">Aandacht ({aandacht.length})</Tab>
          </TabList>
        }
      >
        {aandacht.length > 0 && filter !== 'geldig' && (
          <Melding toon="let-op">
            {aandacht.length === 1 ? 'Eén bewijs verloopt binnenkort of is verlopen.' : `${aandacht.length} bewijzen verlopen binnenkort of zijn verlopen.`} Volg het aanbod opnieuw om een nieuw bewijs te krijgen.
          </Melding>
        )}
        {certificaten.length === 0 && <Leeg>Je hebt nog geen bewijzen. Na een training, e-learning of leerlijn staat je bewijs hier.</Leeg>}
        {certificaten.length > 0 && getoond.length === 0 && <Leeg>Geen bewijzen in deze selectie.</Leeg>}
        <div className="galerij galerij--bewijzen">
          {getoond.map((c) => (
            <CertificaatKaart key={c.record.id} cert={c} />
          ))}
        </div>
      </Kaart>

      <Kaart
        inklapbaar
        titel="Historie van activiteiten"
        extra={
          <TabList size="small" selectedValue={weergave} onTabSelect={(_, d) => setWeergave(d.value as 'tijdlijn' | 'tabel')} aria-label="Weergave">
            <Tab value="tijdlijn">Tijdlijn</Tab>
            <Tab value="tabel">Tabel</Tab>
          </TabList>
        }
      >
        {records.length === 0 && <Leeg>Je hebt nog niets afgerond.</Leeg>}
        {weergave === 'tijdlijn' && (
          <ol className="pad pad--klein">
            {records.map((r) => (
              <li key={r.id} className="klaar">
                <span className="pad__punt" aria-hidden="true" />
                <div className="stapel stapel--krap">
                  <div className="rij">
                    <span className="vet">{r.titel}</span>
                    {r.peRelevant && <Label>PE</Label>}
                    {r.leerdoelId && <Status toon="goed">Telt mee voor je doel</Status>}
                  </div>
                  <span className="klein gedempt">
                    {fmtDatum(r.datum)} · {r.bronType === 'item' ? itemVan(db, r.bronId)?.type ?? 'item' : r.bronType === 'extern' ? 'extern certificaat' : 'studie'}
                    {r.duur ? ` · ${r.duur} uur` : ''}
                    {r.leerdoelId ? ` · ${doelen.find((d) => d.id === r.leerdoelId)?.titel ?? ''}` : ''}
                  </span>
                  {heeftBewijs(r) && <Link className="klein" to={certificaatPad(r.id)}>Bekijk het bewijs</Link>}
                </div>
              </li>
            ))}
          </ol>
        )}
        {weergave === 'tabel' && (
        <Tabel koppen={['Datum', 'Activiteit', 'Type', 'Duur', 'PE', 'Leerdoel', 'Bewijs']}>
          {records.map((r) => (
            <tr key={r.id}>
              <td>{fmtDatum(r.datum)}</td>
              <td className="vet">{r.titel}</td>
              <td>{r.bronType === 'item' ? itemVan(db, r.bronId)?.type ?? 'item' : r.bronType === 'extern' ? 'Extern certificaat' : 'Studie'}</td>
              <td>{r.duur} uur</td>
              <td>{r.peRelevant ? 'Ja' : 'Nee'}</td>
              <td>{doelen.find((d) => d.id === r.leerdoelId)?.titel ?? ''}</td>
              <td>
                {heeftBewijs(r) && <Link to={certificaatPad(r.id)}>Bekijk</Link>}
              </td>
            </tr>
          ))}
        </Tabel>
        )}
      </Kaart>

      <Kaart inklapbaar titel="Opleidings-cv" extra={<span className="klein gedempt">Zichtbaar voor jou en HR</span>}>
        <p className="gedempt">Je studies en externe opleidingen op een rij. Lopende studies werk je bij onder Mijn studies.</p>
        {studies.length === 0 && externe.length === 0 && <Leeg>Nog geen studies of externe opleidingen geregistreerd.</Leeg>}
        <ul className="regels">
          {studies.map((studie) => {
            const vakken = db.studievakken.filter((v) => v.studieId === studie.id);
            const behaald = vakken.filter((v) => v.status === 'behaald').reduce((som, v) => som + v.studiepunten, 0);
            const totaal = vakken.reduce((som, v) => som + v.studiepunten, 0);
            return (
              <li key={studie.id}>
                <div className="stapel stapel--krap">
                  <span className="vet">{studie.opleiding}</span>
                  <span className="klein gedempt">
                    {studie.instelling} · {studie.niveau} · {fmtDatum(studie.start)} tot {fmtDatum(studie.verwachtEind)}
                    {totaal ? ` · ${behaald} van ${totaal} studiepunten behaald` : ''}
                  </span>
                </div>
                <Status toon={studieToon(studie.status)}>{studie.status}</Status>
              </li>
            );
          })}
          {externe.map((r) => (
            <li key={r.id}>
              <div className="stapel stapel--krap">
                <span className="vet">{r.titel}</span>
                <span className="klein gedempt">Externe opleiding · {fmtDatum(r.datum)} · {r.duur} uur</span>
              </div>
              <Status toon="goed">afgerond</Status>
            </li>
          ))}
        </ul>
      </Kaart>

      {ik.pePlichtig ? (
        <Kaart
          titel={`PE-overzicht ${PE_JAAR}`}
          extra={<Status toon={reflectieCompleet ? 'goed' : 'let-op'}>{reflectieCompleet ? 'Reflectie compleet' : 'Reflectieverslag nog open, deadline 31 jan 2027'}</Status>}
        >
          <p className="gedempt">Je jaardoelen en PE-doelen zijn gecombineerd. Vul per PE-doel je reflectie in; het verslag wordt daarna voor je opgebouwd.</p>
          {peDoelen.length === 0 && <Leeg>Je hebt geen PE-doelen in {PE_JAAR}.</Leeg>}
          {peDoelen.map((d) => (
            <div className="kaart kaart--subtiel" key={d.id}>
              <div className="rij">
                <Label>{competentieNaam(db, d.competentieId)}</Label>
                <span className="vet">{d.titel}</span>
              </div>
              <ul className="lijst klein">
                {peRecords.filter((r) => r.leerdoelId === d.id).map((r) => (
                  <li key={r.id}>{fmtDatum(r.datum)}: {r.titel} ({r.duur} uur)</li>
                ))}
              </ul>
              <Field label="Je reflectie op dit doel">
                <Textarea rows={3} value={d.reflectie} onChange={(_, x) => muteer((db2) => bewaarReflectie(db2, d.id, x.value))} />
              </Field>
            </div>
          ))}
          <div className="rij">
            <Button appearance="primary" disabled={!reflectieCompleet} onClick={() => setVerslag(true)}>Genereer je reflectieverslag</Button>
            {!reflectieCompleet && <span className="klein gedempt">Vul eerst je reflectie per PE-doel in.</span>}
          </div>
          {verslag && (
            <div className="kaart">
              <h3 className="subheading">Reflectieverslag PE {PE_JAAR}</h3>
              <dl className="dl">
                <dt>Naam</dt><dd>{ik.naam}</dd>
                <dt>Functie</dt><dd>{functieNaam(db, ik)}</dd>
                <dt>Werkzaamheden</dt><dd>{ik.discipline}, {ik.team}</dd>
                <dt>PE-uren</dt><dd>{peUren} uur in {peRecords.length} activiteiten</dd>
              </dl>
              {peDoelen.map((d) => (
                <div className="stapel stapel--krap" key={d.id}>
                  <span className="vet">{d.titel}</span>
                  <span>{d.smartOmschrijving}</span>
                  <ul className="lijst klein">
                    {peRecords.filter((r) => r.leerdoelId === d.id).map((r) => (
                      <li key={r.id}>{fmtDatum(r.datum)}, {r.duur} uur: {r.titel}</li>
                    ))}
                  </ul>
                  <span>Reflectie: {d.reflectie}</span>
                </div>
              ))}
              <div>
                <Button appearance="outline" onClick={() => window.print()}>Exporteer als pdf</Button>
              </div>
            </div>
          )}
        </Kaart>
      ) : (
        <Melding toon="info">Je bent niet PE-plichtig. Voor PE-plichtigen staat hier het PE-overzicht per jaar met het reflectieverslag.</Melding>
      )}

      <Dialog open={upload} onOpenChange={(_, d) => setUpload(d.open)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Upload een extern certificaat</DialogTitle>
            <DialogContent>
              <div className="stapel">
                <Field label="Naam van de opleiding of cursus" required>
                  <Input value={titel} onChange={(_, d) => setTitel(d.value)} />
                </Field>
                <div className="rij rij--boven">
                  <Field label="Datum">
                    <Input type="date" value={datum} onChange={(_, d) => setDatum(d.value)} />
                  </Field>
                  <Field label="Duur in uren">
                    <Input type="number" value={duur} onChange={(_, d) => setDuur(d.value)} />
                  </Field>
                </div>
                <Field label="Koppel aan een leerdoel" hint="Een gekoppeld certificaat telt automatisch mee voor je voortgang.">
                  <Select value={doelId} onChange={(_, d) => setDoelId(d.value)}>
                    <option value="">Niet koppelen</option>
                    {doelen.map((d) => (
                      <option key={d.id} value={d.id}>{d.titel}</option>
                    ))}
                  </Select>
                </Field>
                <Checkbox label="PE-relevant" checked={pe} onChange={(_, d) => setPe(d.checked === true)} />
                <Field label="Bestand" hint="Toegestaan: pdf en afbeeldingen. In de mock-up wordt geen bestand opgeslagen.">
                  <input type="file" accept=".pdf,image/*" />
                </Field>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={() => setUpload(false)}>Annuleer</Button>
              <Button appearance="primary" disabled={!titel.trim()} onClick={bewaarUpload}>Voeg toe aan je dossier</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </Pagina>
  );
}
