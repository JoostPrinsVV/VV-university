import { Navigate, Route, Routes } from 'react-router-dom';
import { B01Beheerdashboard } from '../screens/beheer/B01Beheerdashboard';
import { B02Catalogusbeheer } from '../screens/beheer/B02Catalogusbeheer';
import { B03Events } from '../screens/beheer/B03Events';
import { B04Toewijzingsregels } from '../screens/beheer/B04Toewijzingsregels';
import { B05RollenGroepen } from '../screens/beheer/B05RollenGroepen';
import { B06Onboarding } from '../screens/beheer/B06Onboarding';
import { B07StudiesFacturen } from '../screens/beheer/B07StudiesFacturen';
import { B08Rapportages } from '../screens/beheer/B08Rapportages';
import { B09Interesselijsten } from '../screens/beheer/B09Interesselijsten';
import { B10Instellingen } from '../screens/beheer/B10Instellingen';
import { B11Bewijzen } from '../screens/beheer/B11Bewijzen';
import { B12Functies } from '../screens/beheer/B12Functies';
import { B13Cyclusbeheer } from '../screens/beheer/B13Cyclusbeheer';
import { E01Sessieportaal } from '../screens/extern/E01Sessieportaal';
import { E02PreOnboarding } from '../screens/extern/E02PreOnboarding';
import { S14Teamoverzicht } from '../screens/mijn-team/S14Teamoverzicht';
import { S15Teamlid } from '../screens/mijn-team/S15Teamlid';
import { S16Toewijzen } from '../screens/mijn-team/S16Toewijzen';
import { S01Start } from '../screens/mijn-university/S01Start';
import { S02Ontwikkeling } from '../screens/mijn-university/S02Ontwikkeling';
import { S03DoelBewerken } from '../screens/mijn-university/S03DoelBewerken';
import { S04Feedback } from '../screens/mijn-university/S04Feedback';
import { S05Gesprekken } from '../screens/mijn-university/S05Gesprekken';
import { S06Catalogus } from '../screens/mijn-university/S06Catalogus';
import { S07Itemdetail } from '../screens/mijn-university/S07Itemdetail';
import { S08Leerlijn } from '../screens/mijn-university/S08Leerlijn';
import { S09Agenda } from '../screens/mijn-university/S09Agenda';
import { S10CheckIn } from '../screens/mijn-university/S10CheckIn';
import { S11Leerdossier } from '../screens/mijn-university/S11Leerdossier';
import { S12Studies } from '../screens/mijn-university/S12Studies';
import { S13StudieRegistreren } from '../screens/mijn-university/S13StudieRegistreren';
import { S17Certificaat } from '../screens/mijn-university/S17Certificaat';
import { S18Profiel } from '../screens/mijn-university/S18Profiel';
import { S19Loopbaan } from '../screens/mijn-university/S19Loopbaan';
import { S20Zelfreflectie } from '../screens/mijn-university/S20Zelfreflectie';
import { DEMO_ROLLEN, useApp } from '../state/store';
import { AppShell } from './AppShell';

function NaarStart() {
  const { rol } = useApp();
  return <Navigate to={DEMO_ROLLEN.find((r) => r.id === rol)!.start} replace />;
}

/** Eén route per scherm; de scherm-ID staat in de componentnaam. */
export function AppRoutes() {
  const { rol, ik } = useApp();
  // De sleutel zorgt dat formulieren opnieuw beginnen als je van rol of persona wisselt.
  const k = `${rol}-${ik.id}`;
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<NaarStart />} />

        {/* Mijn University */}
        <Route path="start" element={<S01Start key={k} />} />
        <Route path="ontwikkeling" element={<S02Ontwikkeling key={k} />} />
        <Route path="ontwikkeling/doel/:id" element={<S03DoelBewerken key={k} />} />
        <Route path="ontwikkeling/loopbaan" element={<S19Loopbaan key={k} />} />
        <Route path="ontwikkeling/loopbaan/:tab" element={<S19Loopbaan key={k} />} />
        <Route path="ontwikkeling/feedback" element={<S04Feedback key={k} />} />
        <Route path="ontwikkeling/reflectie" element={<S20Zelfreflectie key={k} />} />
        <Route path="ontwikkeling/gesprekken" element={<S05Gesprekken key={k} />} />
        <Route path="ontdekken" element={<S06Catalogus key={k} />} />
        <Route path="ontdekken/item/:id" element={<S07Itemdetail key={k} />} />
        <Route path="ontdekken/leerlijn/:id" element={<S08Leerlijn key={k} />} />
        <Route path="agenda" element={<S09Agenda key={k} />} />
        <Route path="check-in" element={<S10CheckIn key={k} />} />
        <Route path="check-in/:sessieId" element={<S10CheckIn key={k} />} />
        <Route path="leerdossier" element={<S11Leerdossier key={k} />} />
        <Route path="leerdossier/certificaat/:id" element={<S17Certificaat key={k} />} />
        <Route path="studies" element={<S12Studies key={k} />} />
        <Route path="studies/nieuw" element={<S13StudieRegistreren key={k} />} />

        <Route path="profiel" element={<S18Profiel key={k} />} />
        <Route path="profiel/:tab" element={<S18Profiel key={k} />} />

        {/* Mijn team */}
        <Route path="team" element={<S14Teamoverzicht key={k} />} />
        <Route path="team/:persoonId" element={<S15Teamlid key={k} />} />
        <Route path="toewijzen" element={<S16Toewijzen key={k} />} />

        {/* Beheer */}
        <Route path="beheer" element={<B01Beheerdashboard key={k} />} />
        <Route path="beheer/catalogus" element={<B02Catalogusbeheer key={k} />} />
        <Route path="beheer/events" element={<B03Events key={k} />} />
        <Route path="beheer/toewijzingsregels" element={<B04Toewijzingsregels key={k} />} />
        <Route path="beheer/rollen-en-groepen" element={<B05RollenGroepen key={k} />} />
        <Route path="beheer/onboarding" element={<B06Onboarding key={k} />} />
        <Route path="beheer/studies" element={<B07StudiesFacturen key={k} />} />
        <Route path="beheer/rapportages" element={<B08Rapportages key={k} />} />
        <Route path="beheer/interesselijsten" element={<B09Interesselijsten key={k} />} />
        <Route path="beheer/instellingen" element={<B10Instellingen key={k} />} />
        <Route path="beheer/bewijzen" element={<B11Bewijzen key={k} />} />
        <Route path="beheer/functies" element={<B12Functies key={k} />} />
        <Route path="beheer/cyclus" element={<B13Cyclusbeheer key={k} />} />

        {/* Extern */}
        <Route path="extern/sessie" element={<E01Sessieportaal key={k} />} />
        <Route path="welkom" element={<E02PreOnboarding key={k} />} />

        <Route path="*" element={<NaarStart />} />
      </Route>
    </Routes>
  );
}
