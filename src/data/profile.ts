import type { EmployeeProfile } from '../types';

/** Fictional demo identity. No real employee information is used anywhere in the app. */
export const DEMO_PROFILE: EmployeeProfile = {
  firstName: 'Yasin',
  lastName: 'Morgan',
  jobTitle: 'Senior Operations Specialist',
  department: 'Fulfilment Operations',
  location: 'Manchester, UK',
  email: 'yasin.morgan@learninghub.example',
  bio: 'Operations specialist focused on process improvement. Working towards a team lead role in the next 12 months.',
  employeeId: 'DEMO-10482',
  startDate: '2022-03-14',
  manager: 'Jordan Ellis',
  interests: ['Leadership', 'Data & Analytics', 'Operations'],
  skills: [
    { name: 'Process improvement', level: 4 },
    { name: 'Data analysis', level: 3 },
    { name: 'Stakeholder communication', level: 3 },
    { name: 'People leadership', level: 2 },
    { name: 'Presenting', level: 2 },
  ],
  goals: [
    { id: 'goal-1', text: 'Complete the Operations Team Lead pathway', done: false },
    { id: 'goal-2', text: 'Lead a continuous-improvement project this quarter', done: false },
    { id: 'goal-3', text: 'Finish all mandatory compliance training on time', done: true },
  ],
  weeklyGoalMinutes: 120,
};
