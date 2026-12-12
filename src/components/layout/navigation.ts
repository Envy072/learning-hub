import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  LayoutDashboard,
  Library,
  Route,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: 'unread';
  restricted?: boolean;
}

export const PRIMARY_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/my-learning', label: 'My Learning', icon: BookOpen },
  { to: '/catalogue', label: 'Course Catalogue', icon: Library },
  { to: '/learning-path', label: 'Learning Path', icon: Route },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
  { to: '/profile', label: 'My Profile', icon: UserRound },
];

export const SECONDARY_NAV: NavItem[] = [{ to: '/team-reports', label: 'Team Reports', icon: BarChart3, restricted: true }];
