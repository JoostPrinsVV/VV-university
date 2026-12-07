import { Button, Checkbox, Field, Input } from '@fluentui/react-components';
import { Kaart, Label, Pagina, Status, Tabel, Voortgang } from '../../components/ui';
import { fmtDatum, fmtTermijn, NU, plusDagen, VANDAAG } from '../../lib/datum';
import { nieuwId } from '../../state/acties';
import { heeftAfgerond, itemVan } from '../../state/selectors';
import { useApp } from '../../state/store';

// De keten van onboardingprogramma's: elke afronding start het volgende programma (TW-07).
const PROGRAMMAS = [
  { regelId: 'tr-1', itemId: 'c-preonb', start: 'Contract getekend (signaal uit AFAS)' },
  { regelId: 'tr-2', itemId: 'c-onb', start: 'Indiensttreding (signaal uit AFAS)' },
  { regelId: 'tr-6', itemId: 'c-onb-audit', start: 'Onboarding V&V afgerond' },
];

export function B06Onboarding() {
  const { db, muteer, meld } = useApp();
  const nieuw = db.personen.filter((p) => p.indienstdatum && p.indienstdatum > VANDAAG);
  const netGestart = db.personen.filter((p) => db.toewijzingen.some((t) => t.persoonId === p.id && t.itemId === 'c-onb'));

  /** Simuleert het AFAS-signaal bij indiensttreding: identiteit wisselt, dossier blijft (TW-06). */
  const simuleerIndienst = (persoonId: string) => {
    muteer((d) => {
      const p = d.personen.find((x) => x.id === persoonId)!;
      p.indienstdatum = VANDAAG;
      p.eMail = `${p.naam.toLowerCase().replace(/ /g, '.')}@vv-demo.example`;
      const prive = d.identiteiten.find((i) => i.persoonId === persoonId && i.type === 'privé');
      if (prive) prive.geldigTot = VANDAAG;
      d.identiteiten.push({ id: nieuwId('i'), aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: 'systeem', persoonId, type: 'zakelijk', eMail: p.eMail, entraObjectId: `entra-${persoonId}`, geldigTot: null });
      d.rolbezettingen = d.rolbezettingen.filter((r) => !(r.persoonId === persoonId && r.rol === 'nieuweMedewerker'));
      for (const itemId of ['c-onb', 'c-security', 'c-avg', 'c-wwft']) {
        d.toewijzingen.push({
          id: nieuwId('tw'), aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: 'systeem', itemId, persoonId, bron: 'regel', toegewezenDoorId: null,
          verplicht: true, deadline: plusDagen(VANDAAG, 30), status: 'open', herhaalOp: null, bericht: '',
        });
      }
      d.cycli.push({ id: nieuwId('cy'), aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: 'systeem', persoonId, jaar: 2027, fase: 'start', mentorId: null, leidinggevendeId: p.leidinggevendeId });
    });
    meld('Indiensttreding verwerkt: zakelijk account gekoppeld aan hetzelfde dossier, onboarding en verplichte basis toegewezen.');
  };

  return (
    <Pagina
      id="B06"
      titel="Hoe landt een nieuwe collega?"
      intro="Nieuwe collega's werken vanaf het contract in hetzelfde leerdossier. Bij indiensttreding wisselt alleen de identiteit; elke afronding start het volgende programma."
      eisen="TW-05, TW-06, TW-07"
    >
      <div className="raster raster--3">
        {PROGRAMMAS.map((prog, index) => {
          const item = itemVan(db, prog.itemId)!;
          const regel = db.toewijzingsregels.find((r) => r.id === prog.regelId)!;
          const stappen = db.leerlijnstappen.filter((x) => x.leerlijnId === prog.itemId).sort((a, b) => a.volgorde - b.volgorde);
          return (
            <Kaart key={prog.itemId} titel={`${index + 1}. ${item.titel}`} extra={<Status toon={regel.actief ? 'goed' : 'neutraal'}>{regel.actief ? 'Actief' : 'Uit'}</Status>}>
              <dl className="dl">
                <dt>Start bij</dt><dd>{prog.start}</dd>
                <dt>Voor</dt><dd>{item.metadata.doelgroep}</dd>
              </dl>
              <ol className="regels">
                {stappen.map((stap) => (
                  <li key={stap.id}>
                    <span>{stap.volgorde}. {itemVan(db, stap.itemId)?.titel}</span>
                    <Label verplicht={stap.verplicht}>{stap.verplicht ? 'Verplicht' : 'Optioneel'}</Label>
                  </li>
                ))}
              </ol>
              <Field label="Termijn in dagen" hint={regel.termijnDagen ? undefined : 'Beschikbaar tot de indienstdatum'}>
                <Input
                  type="number"
                  style={{ width: 96 }}
                  value={regel.termijnDagen ? String(regel.termijnDagen) : ''}
                  onChange={(_, x) => muteer((d) => { const r = d.toewijzingsregels.find((y) => y.id === regel.id); if (r) r.termijnDagen = Number(x.value) || null; })}
                />
              </Field>
              <Field label="Uitgesloten groepen (eigen onboarding)">
                <div className="stapel stapel--krap">
                  {db.groepen.filter((g) => g.type === 'handmatig').map((g) => (
                    <Checkbox
                      key={g.id}
                      label={g.naam}
                      checked={regel.uitsluitingen.includes(g.id)}
                      onChange={(_, x) => muteer((d) => {
                        const r = d.toewijzingsregels.find((y) => y.id === regel.id);
                        if (r) r.uitsluitingen = x.checked ? [...r.uitsluitingen, g.id] : r.uitsluitingen.filter((y) => y !== g.id);
                      })}
                    />
                  ))}
                </div>
              </Field>
            </Kaart>
          );
        })}
      </div>

      <Kaart titel="Nieuwe collega's">
        <Tabel koppen={['Naam', 'Start', 'Identiteit', 'Pre-onboarding', 'Onboarding V&V', '']}>
          {[...nieuw, ...netGestart.filter((p) => !nieuw.includes(p))].map((p) => {
            const identiteit = db.identiteiten.filter((i) => i.persoonId === p.id).find((i) => !i.geldigTot || i.geldigTot > VANDAAG) ?? db.identiteiten.find((i) => i.persoonId === p.id);
            const tel = (leerlijnId: string) => {
              const stappen = db.leerlijnstappen.filter((x) => x.leerlijnId === leerlijnId);
              const klaar = stappen.filter((x) => heeftAfgerond(db, p.id, x.itemId)).length;
              return { pct: Math.round((klaar / Math.max(1, stappen.length)) * 100), tekst: `${klaar} van ${stappen.length}` };
            };
            const pre = tel('c-preonb');
            const onb = tel('c-onb');
            const gestart = !!p.indienstdatum && p.indienstdatum <= VANDAAG;
            return (
              <tr key={p.id}>
                <td>
                  <span className="vet">{p.naam}</span>
                  <div className="klein gedempt">{p.team}</div>
                </td>
                <td>{fmtDatum(p.indienstdatum)}{p.indienstdatum && !gestart ? ` (${fmtTermijn(p.indienstdatum)})` : ''}</td>
                <td>
                  <Label>{identiteit?.type === 'zakelijk' ? 'Zakelijk account' : 'Privé-e-mail'}</Label>
                  <div className="klein gedempt">{identiteit?.eMail}</div>
                </td>
                <td style={{ minWidth: 140 }}><Voortgang pct={pre.pct} detail={pre.tekst} label="Stappen" /></td>
                <td style={{ minWidth: 140 }}>{gestart ? <Voortgang pct={onb.pct} detail={onb.tekst} label="Stappen" /> : <span className="klein gedempt">Start bij indiensttreding</span>}</td>
                <td>
                  {!gestart && <Button size="small" appearance="outline" onClick={() => simuleerIndienst(p.id)}>Simuleer indiensttreding</Button>}
                  {gestart && <Status toon="goed">In dienst</Status>}
                </td>
              </tr>
            );
          })}
        </Tabel>
        <span className="klein gedempt">Het privé-e-mailadres wordt na indiensttreding, of als iemand toch niet start, verwijderd.</span>
      </Kaart>
    </Pagina>
  );
}
