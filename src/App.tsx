import React from 'react';

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SyncProvider } from './contexts/SyncContext';
import MobileLayout from './layouts/MobileLayout';
import HomeDashboard from './modules/dashboard/HomeDashboard';
import CircleMode from './modules/circle/CircleMode';
import JourneyModule from './modules/journey/JourneyModule';
import UserProfileModule from './modules/profile/UserProfileModule';
import IncidentVault from './modules/vault/IncidentVault';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ThemeProvider>
        <SyncProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<MobileLayout />}>
                <Route index element={<HomeDashboard />} />
                <Route path="journey" element={<JourneyModule />} />
                <Route path="vault" element={<IncidentVault />} />
                <Route path="groups" element={<CircleMode />} />
                <Route path="profile" element={<UserProfileModule />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </SyncProvider>
      </ThemeProvider>
    </AuthProvider>
  );
};

export default App;
