import { Route } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import {
  AccessRestrictedPage,
  CalendarPage,
  CataloguePage,
  CourseDetailPage,
  DashboardPage,
  LearningPathPage,
  MyLearningPage,
  NotFoundPage,
  NotificationsPage,
  ProfilePage,
} from './lazyPages';

/**
 * The internal application's routes, all inside the application shell. Shared by the real app
 * (`AppRoutes`) and the Landing Page's isolated preview (`src/preview/PreviewApp.tsx`), so both
 * always render the same pages.
 */
export const applicationRoutes = (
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
);
