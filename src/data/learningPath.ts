import type { LearningPath } from '../types';

export const LEARNING_PATH: LearningPath = {
  id: 'ops-lead-path',
  title: 'Operations Team Lead Pathway',
  description:
    'A structured route from experienced operations specialist to confident team lead, combining compliance, communication, data and people-leadership skills.',
  targetRole: 'Operations Team Lead',
  milestones: [
    {
      id: 'ms-foundations',
      title: 'Foundations & Compliance',
      description: 'Complete the core compliance training required for every people lead.',
      skillCategory: 'Compliance',
      courseIds: ['workplace-safety', 'data-privacy'],
    },
    {
      id: 'ms-communication',
      title: 'Communicate with Clarity',
      description: 'Build the communication habits that keep a team aligned and informed.',
      skillCategory: 'Communication',
      courseIds: ['effective-communication', 'presenting-with-impact'],
    },
    {
      id: 'ms-data',
      title: 'Data-Informed Decisions',
      description: 'Use operational data to spot problems early and justify improvements.',
      skillCategory: 'Data & Analytics',
      courseIds: ['excel-analysis', 'lean-operations'],
    },
    {
      id: 'ms-leadership',
      title: 'Lead People',
      description: 'Develop the coaching and feedback skills needed to lead a team day to day.',
      skillCategory: 'Leadership',
      courseIds: ['leading-teams', 'inclusive-workplace'],
    },
    {
      id: 'ms-strategy',
      title: 'Think Strategically',
      description: 'Connect your team’s work to longer-term goals and plan with confidence.',
      skillCategory: 'Leadership',
      courseIds: ['strategic-thinking', 'project-management'],
    },
  ],
};
