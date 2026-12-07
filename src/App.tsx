import { FluentProvider, Toaster } from '@fluentui/react-components';
import { HashRouter } from 'react-router-dom';
import { AppRoutes } from './app/routes';
import { AppProvider, TOASTER } from './state/store';
import { vvTheme } from './theme/vvTheme';

export function App() {
  return (
    <FluentProvider theme={vvTheme}>
      <Toaster toasterId={TOASTER} position="bottom-end" />
      <AppProvider>
        {/* HashRouter: de mock-up werkt dan ook als statische bestanden, zonder serverconfiguratie. */}
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </AppProvider>
    </FluentProvider>
  );
}
