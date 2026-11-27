import {
  BarChart3,
  Briefcase,
  Cpu,
  HeartPulse,
  MessagesSquare,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { CourseCategory } from '../../types';

export const CATEGORY_ICON: Record<CourseCategory, LucideIcon> = {
  Leadership: Users,
  Technology: Cpu,
  'Data & Analytics': BarChart3,
  Communication: MessagesSquare,
  Compliance: ShieldCheck,
  Operations: Briefcase,
  Wellbeing: HeartPulse,
};

/** Restrained per-category tint used for course thumbnails. */
export const CATEGORY_TINT: Record<CourseCategory, string> = {
  Leadership: 'bg-navy-100 text-navy-800',
  Technology: 'bg-sky-100 text-sky-800',
  'Data & Analytics': 'bg-violet-100 text-violet-800',
  Communication: 'bg-teal-100 text-teal-800',
  Compliance: 'bg-amber-100 text-amber-800',
  Operations: 'bg-slate-200 text-slate-800',
  Wellbeing: 'bg-rose-100 text-rose-800',
};
