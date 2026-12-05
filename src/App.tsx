import React, { useState } from 'react';
import { StudyProvider, useStudy } from './context/StudyContext';
import { AuthScreen } from './components/AuthScreen';
import { Layout } from './components/Layout';
import { StudySessionModal } from './components/StudySessionModal';
import { InicioPage } from './pages/InicioPage';
import { RaioXPage } from './pages/RaioXPage';
import { CalendarioPage } from './pages/CalendarioPage';
import { AnoPage } from './pages/AnoPage';
import { RotinaPage } from './pages/RotinaPage';
import { EditaisPage } from './pages/EditaisPage';
import { RevisoesPage } from './pages/RevisoesPage';
import { ErrosPage } from './pages/ErrosPage';
import { AnkiPage } from './pages/AnkiPage';
import { ComparativoPage } from './pages/ComparativoPage';
import type { NavSection } from './types/study';

const AppShell: React.FC = () => {
  const { auth } = useStudy();
  const [activeSection, setActiveSection] = useState<NavSection>('inicio');
  const [sessionModalOpen, setSessionModalOpen] = useState(false);

  if (auth.loading) {
    return (
      <div className="min-h-screen bg-[#FDF6F8] flex items-center justify-center text-sm text-[#7C636F]">
        Carregando StudyRat...
      </div>
    );
  }

  if (!auth.user && !auth.localMode) {
    return <AuthScreen />;
  }

  return (
    <>
      <Layout
        active={activeSection}
        onNavigate={setActiveSection}
        onOpenSession={() => setSessionModalOpen(true)}
      >
        {activeSection === 'inicio' && (
          <InicioPage
            onNavigate={setActiveSection}
            onOpenSession={() => setSessionModalOpen(true)}
          />
        )}
        {activeSection === 'raiox' && (
          <RaioXPage
            onNavigate={setActiveSection}
            onOpenSession={() => setSessionModalOpen(true)}
          />
        )}
        {activeSection === 'calendario' && <CalendarioPage />}
        {activeSection === 'ano' && <AnoPage />}
        {activeSection === 'rotina' && <RotinaPage />}
        {activeSection === 'editais' && <EditaisPage />}
        {activeSection === 'revisoes' && <RevisoesPage />}
        {activeSection === 'erros' && <ErrosPage />}
        {activeSection === 'anki' && <AnkiPage />}
        {activeSection === 'comparativo' && <ComparativoPage />}
      </Layout>

      <StudySessionModal
        open={sessionModalOpen}
        onOpen={() => setSessionModalOpen(true)}
        onClose={() => setSessionModalOpen(false)}
      />
    </>
  );
};

export default function App() {
  return (
    <StudyProvider>
      <AppShell />
    </StudyProvider>
  );
}
