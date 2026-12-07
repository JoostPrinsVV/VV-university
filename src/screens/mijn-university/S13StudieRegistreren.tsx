import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Checkbox, Field, Input, MessageBar, MessageBarBody, Radio, RadioGroup, Select } from '@fluentui/react-components';
import { Kaart, Pagina } from '../../components/ui';
import { fmtDatum, fmtEuro } from '../../lib/datum';
import { registreerStudie } from '../../state/acties';
import { useApp } from '../../state/store';

const STAPPEN = ['Opleiding', 'Planning en kosten', 'Contractpartij', 'Overeenkomst'];

export function S13StudieRegistreren() {
  const { ik, muteer, meld } = useApp();
  const navigate = useNavigate();
  const [stap, setStap] = useState(0);
  const [opleiding, setOpleiding] = useState('');
  const [instelling, setInstelling] = useState('Avans Hogeschool');
  const [niveau, setNiveau] = useState('HBO-bachelor');
  const [start, setStart] = useState('2027-02-01');
  const [verwachtEind, setVerwachtEind] = useState('2031-01-31');
  const [kosten, setKosten] = useState('4900');
  const [contractpartij, setContractpartij] = useState<'werkgever' | 'medewerker'>('medewerker');
  const [verplicht, setVerplicht] = useState(false);
  const [getekend, setGetekend] = useState(false);

  const kanVerder = [opleiding.trim() && instelling.trim(), start && verwachtEind && Number(kosten) > 0, true, getekend][stap];

  const dienIn = () => {
    muteer((d) => {
      registreerStudie(
        d,
        {
          persoonId: ik.id, instelling, opleiding, niveau, start, verwachtEind, contractpartij, verplichtVoorFunctie: verplicht,
          studiekostenbeding: !verplicht, kostenPerJaar: Number(kosten), status: 'aangevraagd', laatsteUpdate: null,
        },
        ik.id,
      );
    });
    meld('Je studie is ingediend. HR beoordeelt je aanvraag.');
    navigate('/studies');
  };

  return (
    <Pagina id="S13" titel="Registreer je studie" intro="In vier stappen leg je je opleiding, planning en overeenkomst vast." eisen="SM-01, SM-02, SM-03">
      <ol className="tijdlijn">
        {STAPPEN.map((naam, i) => (
          <li key={naam} className={i < stap ? 'klaar' : i === stap ? 'nu' : ''}>
            <strong>{i + 1}. {naam}</strong>
          </li>
        ))}
      </ol>

      <Kaart titel={`Stap ${stap + 1}: ${STAPPEN[stap]}`}>
        {stap === 0 && (
          <>
            <Field label="Opleiding" required>
              <Input value={opleiding} placeholder="Bijvoorbeeld HBO Accountancy (deeltijd)" onChange={(_, d) => setOpleiding(d.value)} />
            </Field>
            <Field label="Onderwijsinstelling" required>
              <Input value={instelling} onChange={(_, d) => setInstelling(d.value)} />
            </Field>
            <Field label="Niveau">
              <Select value={niveau} onChange={(_, d) => setNiveau(d.value)}>
                {['MBO', 'HBO-bachelor', 'Post-hbo', 'WO-bachelor', 'WO-master', 'Post-master'].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </Select>
            </Field>
          </>
        )}

        {stap === 1 && (
          <>
            <div className="rij rij--boven">
              <Field label="Startdatum" required>
                <Input type="date" value={start} onChange={(_, d) => setStart(d.value)} />
              </Field>
              <Field label="Verwachte einddatum" required>
                <Input type="date" value={verwachtEind} onChange={(_, d) => setVerwachtEind(d.value)} />
              </Field>
            </div>
            <Field label="Kosten per jaar in euro" required>
              <Input type="number" value={kosten} onChange={(_, d) => setKosten(d.value)} />
            </Field>
          </>
        )}

        {stap === 2 && (
          <>
            <Field label="Wie sluit het contract met de onderwijsinstelling?">
              <RadioGroup value={contractpartij} onChange={(_, d) => setContractpartij(d.value as 'werkgever' | 'medewerker')}>
                <Radio value="medewerker" label="Ik zelf: ik upload elk half jaar mijn curriculum en voortgang" />
                <Radio value="werkgever" label="Visser & Visser: de instelling levert de voortgangsrapportage aan" />
              </RadioGroup>
            </Field>
            <Checkbox label="Deze opleiding is verplicht voor mijn functie" checked={verplicht} onChange={(_, d) => setVerplicht(d.checked === true)} />
            <MessageBar layout="multiline" intent="info">
              <MessageBarBody>
                {verplicht
                  ? 'Bij verplichte scholing geldt geen studiekostenbeding (art. 7:611a BW, juridisch te toetsen).'
                  : 'Bij niet-verplichte scholing kan een studiekostenbeding gelden. Bij uitdiensttreding berekent het platform de terugbetaling volgens de overeenkomst.'}
              </MessageBarBody>
            </MessageBar>
          </>
        )}

        {stap === 3 && (
          <>
            <div className="kaart kaart--subtiel">
              <span className="vet">Studieovereenkomst (uit sjabloon)</span>
              <dl className="dl">
                <dt>Medewerker</dt><dd>{ik.naam}</dd>
                <dt>Opleiding</dt><dd>{opleiding}, {niveau}</dd>
                <dt>Instelling</dt><dd>{instelling}</dd>
                <dt>Looptijd</dt><dd>{fmtDatum(start)} tot {fmtDatum(verwachtEind)}</dd>
                <dt>Kosten</dt><dd>{fmtEuro(Number(kosten))} per jaar</dd>
                <dt>Contractpartij</dt><dd>{contractpartij === 'medewerker' ? 'Medewerker' : 'Visser & Visser'}</dd>
                <dt>Studiekostenbeding</dt><dd>{verplicht ? 'Niet van toepassing (verplichte scholing)' : 'Van toepassing'}</dd>
                <dt>Voortgang</dt><dd>Factuur wordt vrijgegeven bij actuele voortgang; de derde herkansing is voor eigen rekening</dd>
              </dl>
            </div>
            <Checkbox label="Ik heb de overeenkomst gelezen en onderteken digitaal" checked={getekend} onChange={(_, d) => setGetekend(d.checked === true)} />
          </>
        )}

        <div className="rij">
          {stap > 0 && <Button appearance="outline" onClick={() => setStap(stap - 1)}>Vorige</Button>}
          {stap < STAPPEN.length - 1 ? (
            <Button appearance="primary" disabled={!kanVerder} onClick={() => setStap(stap + 1)}>Volgende</Button>
          ) : (
            <Button appearance="primary" disabled={!kanVerder} onClick={dienIn}>Dien je studie in</Button>
          )}
          <Button appearance="subtle" onClick={() => navigate('/studies')}>Annuleer</Button>
        </div>
      </Kaart>
    </Pagina>
  );
}
