import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FarmerProvider } from './context/FarmerContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppLayout } from './layouts/AppLayout';
import { AssistantPage } from './pages/AssistantPage';
import { CropDetailPage } from './pages/CropDetailPage';
import { CropsPage } from './pages/CropsPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';
import { TipsPage } from './pages/TipsPage';
import { WeatherPage } from './pages/WeatherPage';

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <FarmerProvider>
          <HashRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/weather" element={<WeatherPage />} />
                <Route path="/crops" element={<CropsPage />} />
                <Route path="/crops/:cropId" element={<CropDetailPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/tips" element={<TipsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </HashRouter>
        </FarmerProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
