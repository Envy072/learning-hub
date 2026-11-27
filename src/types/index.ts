export type CourseCategory =
  | 'Leadership'
  | 'Technology'
  | 'Data & Analytics'
  | 'Communication'
  | 'Compliance'
  | 'Operations'
  | 'Wellbeing';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface CourseModule {
  id: string;
  title: string;
  durationMinutes: number;
}

export interface Course {
  id: string;
  title: string;
  summary: string;
  description: string;
  category: CourseCategory;
  difficulty: Difficulty;
  instructor: string;
  rating: number;
  skills: string[];
  modules: CourseModule[];
  /** Mandatory courses carry a due date expressed as days from "today". */
  mandatory?: boolean;
  dueInDays?: number;
}

export interface Enrolment {
  courseId: string;
  enrolledAt: string;
  lastAccessedAt: string;
  completedModuleIds: string[];
  completedAt?: string;
}

export type CourseStatus = 'not-enrolled' | 'not-started' | 'in-progress' | 'completed';

export type TrainingEventType = 'live-session' | 'workshop' | 'deadline' | 'webinar';

export interface TrainingEvent {
  id: string;
  title: string;
  type: TrainingEventType;
  /** ISO date (yyyy-mm-dd). */
  date: string;
  startTime?: string;
  endTime?: string;
  location: string;
  description: string;
  courseId?: string;
  host?: string;
}

export type NotificationCategory = 'course' | 'deadline' | 'achievement' | 'system';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  createdAt: string;
  read: boolean;
  link?: string;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  skillCategory: CourseCategory;
  courseIds: string[];
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  targetRole: string;
  milestones: Milestone[];
}

export type SkillLevel = 1 | 2 | 3 | 4 | 5;

export interface Skill {
  name: string;
  level: SkillLevel;
}

export interface DevelopmentGoal {
  id: string;
  text: string;
  done: boolean;
}

export interface EmployeeProfile {
  firstName: string;
  lastName: string;
  jobTitle: string;
  department: string;
  location: string;
  email: string;
  bio: string;
  employeeId: string;
  startDate: string;
  manager: string;
  interests: CourseCategory[];
  skills: Skill[];
  goals: DevelopmentGoal[];
  weeklyGoalMinutes: number;
}

export type FeedbackCategory = 'Course content' | 'Usability' | 'Bug report' | 'Feature request' | 'Other';

export interface FeedbackEntry {
  id: string;
  rating: number;
  category: FeedbackCategory;
  comment: string;
  createdAt: string;
  page?: string;
}

export interface AccessRequest {
  id: string;
  resource: string;
  role: string;
  justification: string;
  requestedAt: string;
  status: 'pending';
  reference: string;
}

export interface AppState {
  version: number;
  /** ISO timestamp the demo data was generated; relative dates are anchored to it. */
  seededAt: string;
  enrolments: Enrolment[];
  notifications: AppNotification[];
  profile: EmployeeProfile;
  feedback: FeedbackEntry[];
  accessRequests: AccessRequest[];
}
