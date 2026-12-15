import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Field, Input, Select } from '@fluentui/react-components';
import { Kaart, Leeg, Melding, Pagina, Status, Tabel } from '../../components/ui';
import type { Factuur, Studie, Studievak } from '../../data';
import { fmtDatum, fmtEuro } from '../../lib/datum';
import { koppelStudieAanDoel, registreerFactuur, voegVakToe, werkStudieBij, werkVakBij } from '../../state/acties';
import { isAfgesloten } from '../../state/cyclus';
import { actieveCyclus, pogingLabel, studieActueel, type Toon } from '../../state/selectors';
import { terugbetaling } from '../../state/studies';
import { useApp } from '../../state/store';

export const factuurToon = (status: Factuur['status']): Toon =>
  status === 'aangehouden' ? 'te-laat' : status === 'ontvangen' ? 'info' : 'goed';

export const studieToon = (status: Studie['status']): Toon =>
  status === 'actief' || status === 'afgerond' ? 'goed' : status === 'gestopt' ? 'te-laat' : status === 'gepauzeerd' ? 'let-op' : 'info';

const VAKSTATUS: Studievak['status'][] = ['gepland', 'bezig', 'behaald', 'niet behaald'];

export function S12Studies() {
  const { db, ik, muteer, meld } = useApp();
  const navigate = useNavigate();
  const studies = db.studies.filter((x) => x.persoonId === ik.id);
  const [declaratie, setDeclaratie] = useState<Record<string, { periode: string; bedrag: string }>>({});
  const cyclus = actieveCyclus(db, ik.id);
  const doelen = db.leerdoelen.filter((d) => d.cyclusId === cyclus?.id && !isAfgesloten(d));

  return (
    <Pagina
      id="S12"
      titel="Hoe gaat het echt met je studie?"
      intro="Houd per vak je voortgang bij. Een factuur of declaratie wordt pas vrijgegeven als je voortgang actueel is: upload elk half jaar je curriculum en resultaten."
      eisen="SM-02, SM-03, SM-04, SM-06, SM-08, SM-11, SM-12"
      acties={<Button appearance="primary" onClick={() => navigate('/studies/nieuw')}>Registreer een studie</Button>}
    >
      {studies.length === 0 && <Leeg>Je hebt geen lopende studie geregistreerd.</Leeg>}

      {studies.map((studie) => {
        const actueel = studieActueel(db, studie);
        const vakken = db.studievakken.filter((v) => v.studieId === studie.id);
        const facturen = db.facturen.filter((f) => f.studieId === studie.id);
        const documenten = db.studiedocumenten.filter((x) => x.studieId === studie.id).sort((a, b) => b.datum.localeCompare(a.datum));
        const behaald = vakken.filter((v) => v.status === 'behaald').reduce((som, v) => som + v.studiepunten, 0);
        const totaal = vakken.reduce((som, v) => som + v.studiepunten, 0);
        const terug = terugbetaling(db, studie);
        const concept = declaratie[studie.id] ?? { periode: '', bedrag: '' };
        return (
          <Kaart key={studie.id} titel={studie.opleiding} extra={<Status toon={studieToon(studie.status)}>{studie.status}</Status>}>
            <dl className="dl">
              <dt>Instelling</dt><dd>{studie.instelling}</dd>
              <dt>Niveau</dt><dd>{studie.niveau}</dd>
              <dt>Looptijd</dt><dd>{fmtDatum(studie.start)} tot {fmtDatum(studie.verwachtEind)}</dd>
              <dt>Contractpartij</dt><dd>{studie.contractpartij === 'medewerker' ? 'Jij (je uploadt zelf je voortgang)' : 'Visser & Visser (de instelling levert de voortgang aan)'}</dd>
              <dt>Verplicht voor je functie</dt><dd>{studie.verplichtVoorFunctie ? 'Ja, geen studiekostenbeding' : `Nee${studie.studiekostenbeding ? ', met studiekostenbeding' : ''}`}</dd>
              <dt>Studiepunten</dt><dd>{behaald} van {totaal} behaald</dd>
              <dt>Overeenkomst</dt>
              <dd>
                {studie.getekendDoorMedewerker ? `Door jou getekend op ${fmtDatum(studie.getekendDoorMedewerker)}` : 'Nog niet door jou getekend'}
                {studie.getekendDoorWerkgever ? `, door Visser & Visser op ${fmtDatum(studie.getekendDoorWerkgever)}` : ', wacht op Visser & Visser'}
              </dd>
              {!terug.vrijgesteld && (
                <>
                  <dt>Bij vertrek vandaag</dt>
                  <dd>
                    {terug.totaal > 0 ? `Je betaalt ${fmtEuro(terug.totaal)} terug` : 'Je betaalt niets terug'}
                    <span className="gedempt"> (elke maand vervalt een deel; na {db.instellingen.studie.terugbetaalMaanden} maanden niets meer)</span>
                  </dd>
                </>
              )}
            </dl>

            <Field label="Telt mee voor je leerdoel" hint="Je mentor en leidinggevende zien de studie dan bij dat doel. Een afgeronde studie telt als één activiteit.">
              <Select value={studie.leerdoelId ?? ''} onChange={(_, d) => { muteer((x) => koppelStudieAanDoel(x, studie.id, d.value || null)); meld(d.value ? 'Je studie is gekoppeld aan je leerdoel.' : 'De koppeling is weggehaald.'); }}>
                <option value="">Niet gekoppeld</option>
                {doelen.map((d) => (
                  <option key={d.id} value={d.id}>{d.titel}</option>
                ))}
                {studie.leerdoelId && !doelen.some((d) => d.id === studie.leerdoelId) && (
                  <option value={studie.leerdoelId}>{db.leerdoelen.find((d) => d.id === studie.leerdoelId)?.titel ?? 'Eerder doel'}</option>
                )}
              </Select>
            </Field>

            {studie.status === 'actief' && (
              <Melding toon={actueel ? 'goed' : 'te-laat'}>{actueel
                    ? `Je voortgang is actueel (laatste update ${fmtDatum(studie.laatsteUpdate)}).`
                    : `Je voortgang is niet actueel: de laatste update is van ${fmtDatum(studie.laatsteUpdate)}, ouder dan ${db.instellingen.studieActueelMaanden} maanden. Facturen worden aangehouden tot je je voortgang uploadt.`}</Melding>
            )}
            {studie.status === 'aangevraagd' && (
              <Melding toon="info">Je aanvraag ligt bij HR. Jij hebt de overeenkomst getekend; na goedkeuring tekent Visser & Visser.</Melding>
            )}
            {studie.status === 'overeenkomst getekend' && (
              <Melding toon="goed">De overeenkomst is door beide partijen getekend. Je studie start op {fmtDatum(studie.start)}.</Melding>
            )}

            {studie.status === 'actief' && (
              <div className="rij">
                <Button
                  appearance={actueel ? 'outline' : 'primary'}
                  onClick={() => {
                    muteer((d) => werkStudieBij(d, studie.id, ik.id));
                    meld('Je curriculum en voortgang zijn geüpload (simulatie). Je studie is weer actueel.');
                  }}
                >
                  Upload je voortgang
                </Button>
                <span className="klein gedempt">Elk half jaar: curriculum en cijferlijst als pdf.</span>
              </div>
            )}

            {vakken.length > 0 && (
              <>
                <h3 className="vet">Curriculum</h3>
                <Tabel koppen={['Vak', 'Punten', 'Periode', 'Status', 'Poging', 'Resultaat']}>
                  {vakken.map((v) => (
                    <tr key={v.id}>
                      <td className="vet">{v.naam}</td>
                      <td>{v.studiepunten}</td>
                      <td>{v.periode}</td>
                      <td>
                        <Select size="small" value={v.status} aria-label={`Status van ${v.naam}`} onChange={(_, d) => muteer((x) => werkVakBij(x, v.id, { status: d.value as Studievak['status'] }))}>
                          {VAKSTATUS.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </Select>
                      </td>
                      <td>
                        <Select size="small" value={String(v.poging)} aria-label={`Poging voor ${v.naam}`} onChange={(_, d) => muteer((x) => werkVakBij(x, v.id, { poging: Number(d.value) }))}>
                          {[1, 2, 3, 4].map((p) => (
                            <option key={p} value={p}>{pogingLabel(p)}</option>
                          ))}
                        </Select>
                        {v.poging >= 4 && <div className="klein"><Status toon="te-laat">Voor eigen rekening</Status></div>}
                      </td>
                      <td>
                        <Input size="small" style={{ width: 72 }} value={v.resultaat ?? ''} aria-label={`Resultaat voor ${v.naam}`} onChange={(_, d) => muteer((x) => werkVakBij(x, v.id, { resultaat: d.value || null }))} />
                      </td>
                    </tr>
                  ))}
                </Tabel>
                <div>
                  <Button size="small" appearance="outline" onClick={() => muteer((d) => voegVakToe(d, studie.id, 'Nieuw vak', ik.id))}>Voeg een vak toe</Button>
                </div>
              </>
            )}

            <div className="raster raster--2">
              <div className="stapel stapel--krap">
                <h3 className="vet">Facturen</h3>
                {facturen.length === 0 && <Leeg>Nog geen facturen.</Leeg>}
                <ul className="regels">
                  {facturen.map((f) => (
                    <li key={f.id}>
                      <span>{f.periode} · {fmtEuro(f.bedrag)}{f.soort === 'declaratie' ? ' · declaratie' : ''}</span>
                      <Status toon={factuurToon(f.status)}>{f.status}{f.override ? ' (override)' : ''}</Status>
                    </li>
                  ))}
                </ul>
                {studie.contractpartij === 'medewerker' && studie.status === 'actief' && (
                  <div className="rij rij--boven">
                    <Field label="Periode">
                      <Input size="small" placeholder="2026-2027 semester 2" value={concept.periode} onChange={(_, d) => setDeclaratie((x) => ({ ...x, [studie.id]: { ...concept, periode: d.value } }))} />
                    </Field>
                    <Field label="Bedrag in euro">
                      <Input size="small" type="number" style={{ width: 110 }} value={concept.bedrag} onChange={(_, d) => setDeclaratie((x) => ({ ...x, [studie.id]: { ...concept, bedrag: d.value } }))} />
                    </Field>
                    <Button
                      size="small"
                      appearance="outline"
                      disabled={!concept.periode.trim() || !(Number(concept.bedrag) > 0)}
                      onClick={() => {
                        muteer((d) => {
                          registreerFactuur(d, studie.id, 'declaratie', Number(concept.bedrag), concept.periode.trim(), ik.id);
                        });
                        meld(actueel ? 'Je declaratie is ingediend. HR beoordeelt hem.' : 'Je declaratie is ingediend, maar wordt aangehouden tot je je voortgang uploadt.', actueel ? 'success' : 'warning');
                        setDeclaratie((x) => ({ ...x, [studie.id]: { periode: '', bedrag: '' } }));
                      }}
                    >
                      Dien een declaratie in
                    </Button>
                  </div>
                )}
              </div>
              <div className="stapel stapel--krap">
                <h3 className="vet">Documenten</h3>
                {documenten.length === 0 && <Leeg>Nog geen documenten.</Leeg>}
                <ul className="regels">
                  {documenten.map((x) => (
                    <li key={x.id}>
                      <span>{x.type}: {x.bestand}</span>
                      <span className="klein gedempt">{fmtDatum(x.datum)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Kaart>
        );
      })}
    </Pagina>
  );
}
