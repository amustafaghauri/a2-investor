import { useState } from 'react';
import { StudioProvider } from './state/StudioContext';
import { Sidebar } from './components/layout/Sidebar';
import { StatusHeader } from './components/layout/StatusHeader';
import { Dashboard } from './components/dashboard/Dashboard';
import { Builder } from './components/builder/Builder';
import { Logger } from './components/logger/Logger';
import { CreatorStudio } from './components/studio/CreatorStudio';
import type { WorkspaceTab } from './types';

function Workspace() {
  const [tab, setTab] = useState<WorkspaceTab>('dashboard');

  return (
    <div className="flex h-full w-full overflow-hidden">
      <Sidebar activeTab={tab} onTabChange={setTab} />

      <div className="flex min-w-0 flex-1 flex-col">
        <StatusHeader />
        <main className="flex-1 overflow-y-auto px-8 py-7">
          <div className="mx-auto w-full max-w-[1560px]">
            {tab === 'dashboard' ? <Dashboard /> : null}
            {tab === 'builder' ? <Builder /> : null}
            {tab === 'logger' ? <Logger /> : null}
            {tab === 'studio' ? <CreatorStudio /> : null}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StudioProvider>
      <Workspace />
    </StudioProvider>
  );
}