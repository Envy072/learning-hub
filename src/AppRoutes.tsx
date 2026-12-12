import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
// The public entry page is loaded eagerly: it is the first thing a visitor sees, so it should not wait for a second request.
import LandingPage from './pages/LandingPage';

// Route-level code splitting; AppLayout renders a skeleton while each page loads.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MyLearningPage = lazy(() => import('./pages/MyLearningPage'));
const CataloguePage = lazy(() => import('./pages/CataloguePage'));
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage'));
const LearningPathPage = lazy(() => import('./pages/LearningPathPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AccessRestrictedPage = lazy(() => import('./pages/AccessRestrictedPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Landing Page, outside the application shell (no sidebar or user identity). */}
      <Route index element={<LandingPage />} />
      <Route element={<AppLayout />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="my-learning" element={<MyLearningPage />} />
        <Route path="catalogue" element={<CataloguePage />} />
        <Route path="courses/:courseId" element={<CourseDetailPage />} />
        <Route path="learning-path" element={<LearningPathPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="team-reports" element={<AccessRestrictedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
