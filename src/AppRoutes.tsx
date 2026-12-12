import { Route, Routes } from 'react-router-dom';
// The public entry page is loaded eagerly: it is the first thing a visitor sees, so it should not wait for a second request.
import LandingPage from './pages/LandingPage';
import { applicationRoutes } from './routes/applicationRoutes';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Landing Page, outside the application shell (no sidebar or user identity). */}
      <Route index element={<LandingPage />} />
      {applicationRoutes}
    </Routes>
  );
}
