import { lazy } from 'react';

// Route-level code splitting; AppLayout renders a skeleton while each page loads.
export const DashboardPage = lazy(() => import('../pages/DashboardPage'));
export const MyLearningPage = lazy(() => import('../pages/MyLearningPage'));
export const CataloguePage = lazy(() => import('../pages/CataloguePage'));
export const CourseDetailPage = lazy(() => import('../pages/CourseDetailPage'));
export const LearningPathPage = lazy(() => import('../pages/LearningPathPage'));
export const CalendarPage = lazy(() => import('../pages/CalendarPage'));
export const NotificationsPage = lazy(() => import('../pages/NotificationsPage'));
export const ProfilePage = lazy(() => import('../pages/ProfilePage'));
export const AccessRestrictedPage = lazy(() => import('../pages/AccessRestrictedPage'));
export const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
