import type { Course, CourseCategory, CourseModule, Difficulty } from '../types';

/** Builds a module list from [title, minutes] tuples with stable ids. */
function modules(courseId: string, items: Array<[string, number]>): CourseModule[] {
  return items.map(([title, durationMinutes], index) => ({
    id: `${courseId}-m${index + 1}`,
    title,
    durationMinutes,
  }));
}

export const CATEGORIES: CourseCategory[] = [
  'Leadership',
  'Technology',
  'Data & Analytics',
  'Communication',
  'Compliance',
  'Operations',
  'Wellbeing',
];

export const DIFFICULTIES: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced'];

export const COURSES: Course[] = [
  {
    id: 'workplace-safety',
    title: 'Workplace Health & Safety Essentials',
    summary: 'Annual refresher on hazard awareness, incident reporting and safe working practices.',
    description:
      'This mandatory annual refresher covers how to identify common workplace hazards, the correct way to report incidents and near misses, and the shared responsibilities that keep every site safe. Includes short scenario-based checks at the end of each module.',
    category: 'Compliance',
    difficulty: 'Beginner',
    instructor: 'Priya Raman',
    rating: 4.6,
    skills: ['Risk awareness', 'Incident reporting'],
    mandatory: true,
    dueInDays: 9,
    modules: modules('workplace-safety', [
      ['Why safety is everyone’s job', 10],
      ['Identifying hazards', 15],
      ['Reporting incidents and near misses', 15],
      ['Emergency procedures', 12],
      ['Knowledge check', 8],
    ]),
  },
  {
    id: 'data-privacy',
    title: 'Data Privacy & Information Security',
    summary: 'Handle personal and confidential data responsibly and recognise phishing attempts.',
    description:
      'Learn the principles of data minimisation, how to classify and store information correctly, and how to spot social-engineering and phishing attempts. Required for all employees who use company systems.',
    category: 'Compliance',
    difficulty: 'Beginner',
    instructor: 'Marcus Chen',
    rating: 4.4,
    skills: ['Data protection', 'Security awareness'],
    mandatory: true,
    dueInDays: 21,
    modules: modules('data-privacy', [
      ['Principles of data privacy', 12],
      ['Classifying information', 14],
      ['Recognising phishing', 16],
      ['Secure working habits', 12],
    ]),
  },
  {
    id: 'code-of-conduct',
    title: 'Code of Conduct & Ethical Decision Making',
    summary: 'Understand expected standards of behaviour and how to raise concerns safely.',
    description:
      'Covers conflicts of interest, gifts and hospitality, fair treatment of colleagues and the channels available for raising concerns. Short real-world dilemmas help you practise making ethical decisions.',
    category: 'Compliance',
    difficulty: 'Beginner',
    instructor: 'Marcus Chen',
    rating: 4.3,
    skills: ['Ethics', 'Integrity'],
    mandatory: true,
    dueInDays: 6,
    modules: modules('code-of-conduct', [
      ['Our standards of behaviour', 12],
      ['Conflicts of interest', 15],
      ['Gifts and hospitality', 10],
      ['Speaking up safely', 13],
    ]),
  },
  {
    id: 'leading-teams',
    title: 'Leading High-Performing Teams',
    summary: 'Set direction, build trust and run effective one-to-ones as a first-time people lead.',
    description:
      'A practical programme for new and aspiring team leads. Covers setting clear expectations, giving balanced feedback, running productive one-to-ones and building psychological safety across a team.',
    category: 'Leadership',
    difficulty: 'Intermediate',
    instructor: 'Dr. Amara Okafor',
    rating: 4.8,
    skills: ['People leadership', 'Coaching', 'Feedback'],
    modules: modules('leading-teams', [
      ['From contributor to lead', 20],
      ['Setting clear expectations', 25],
      ['Running effective one-to-ones', 25],
      ['Giving balanced feedback', 30],
      ['Building psychological safety', 25],
      ['Capstone: your 90-day plan', 30],
    ]),
  },
  {
    id: 'strategic-thinking',
    title: 'Strategic Thinking for Managers',
    summary: 'Connect daily decisions to long-term goals using simple strategy frameworks.',
    description:
      'Move from reactive to proactive planning. Explore prioritisation frameworks, scenario planning and how to communicate strategy so your team understands the “why” behind the work.',
    category: 'Leadership',
    difficulty: 'Advanced',
    instructor: 'Dr. Amara Okafor',
    rating: 4.7,
    skills: ['Strategy', 'Prioritisation', 'Decision making'],
    modules: modules('strategic-thinking', [
      ['What strategy really means', 20],
      ['Prioritisation frameworks', 30],
      ['Scenario planning', 30],
      ['Communicating the why', 25],
    ]),
  },
  {
    id: 'effective-communication',
    title: 'Clear & Effective Workplace Communication',
    summary: 'Write concise updates, run better meetings and adapt your message to any audience.',
    description:
      'Improve the clarity of your written and spoken communication. Learn to structure updates, write for busy readers, facilitate focused meetings and handle difficult conversations with confidence.',
    category: 'Communication',
    difficulty: 'Beginner',
    instructor: 'Hannah Lowe',
    rating: 4.5,
    skills: ['Written communication', 'Facilitation'],
    modules: modules('effective-communication', [
      ['Know your audience', 15],
      ['Writing concise updates', 20],
      ['Running focused meetings', 20],
      ['Difficult conversations', 25],
    ]),
  },
  {
    id: 'presenting-with-impact',
    title: 'Presenting with Impact',
    summary: 'Structure compelling presentations and deliver them with confidence.',
    description:
      'From storyline to delivery: build presentations around a single clear message, design simple supporting visuals and practise techniques for handling questions and nerves.',
    category: 'Communication',
    difficulty: 'Intermediate',
    instructor: 'Hannah Lowe',
    rating: 4.6,
    skills: ['Presenting', 'Storytelling'],
    modules: modules('presenting-with-impact', [
      ['Finding your core message', 20],
      ['Structuring the story', 25],
      ['Designing clear slides', 20],
      ['Delivery and handling questions', 25],
    ]),
  },
  {
    id: 'excel-analysis',
    title: 'Spreadsheet Analysis Fundamentals',
    summary: 'Clean, summarise and chart operational data using formulas and pivot tables.',
    description:
      'A hands-on introduction to analysing data in spreadsheets. Covers cleaning messy data, lookup formulas, pivot tables and building simple charts that answer real operational questions.',
    category: 'Data & Analytics',
    difficulty: 'Beginner',
    instructor: 'Tomás Alvarez',
    rating: 4.5,
    skills: ['Spreadsheets', 'Data cleaning'],
    modules: modules('excel-analysis', [
      ['Working with data tables', 15],
      ['Cleaning messy data', 20],
      ['Lookup formulas', 25],
      ['Pivot tables', 25],
      ['Charts that answer questions', 20],
    ]),
  },
  {
    id: 'sql-basics',
    title: 'Introduction to SQL',
    summary: 'Query relational databases to answer business questions without waiting on reports.',
    description:
      'Learn to write SELECT queries, filter and aggregate results, and join tables together. Each module ends with practice exercises based on a fictional warehouse dataset.',
    category: 'Data & Analytics',
    difficulty: 'Intermediate',
    instructor: 'Tomás Alvarez',
    rating: 4.7,
    skills: ['SQL', 'Data querying'],
    modules: modules('sql-basics', [
      ['Relational data concepts', 15],
      ['SELECT and WHERE', 25],
      ['Aggregations and GROUP BY', 30],
      ['Joining tables', 30],
      ['Practice project', 35],
    ]),
  },
  {
    id: 'dashboard-design',
    title: 'Designing Effective Dashboards',
    summary: 'Choose the right metrics and charts to build dashboards people actually use.',
    description:
      'Explore how to define meaningful metrics, pick the right chart types, and lay out dashboards that support quick, confident decisions. Includes critique of real-world dashboard examples.',
    category: 'Data & Analytics',
    difficulty: 'Advanced',
    instructor: 'Lena Fischer',
    rating: 4.8,
    skills: ['Data visualisation', 'Metrics design'],
    modules: modules('dashboard-design', [
      ['Defining the right metrics', 25],
      ['Choosing chart types', 25],
      ['Layout and hierarchy', 25],
      ['Dashboard critique workshop', 30],
    ]),
  },
  {
    id: 'cloud-fundamentals',
    title: 'Cloud Computing Fundamentals',
    summary: 'Understand core cloud concepts: compute, storage, networking and shared responsibility.',
    description:
      'A vendor-neutral overview of cloud computing. Learn the core service models, how compute, storage and networking fit together, and the basics of cost awareness and security in the cloud.',
    category: 'Technology',
    difficulty: 'Beginner',
    instructor: 'Samuel Adeyemi',
    rating: 4.6,
    skills: ['Cloud concepts', 'Infrastructure'],
    modules: modules('cloud-fundamentals', [
      ['What is the cloud?', 15],
      ['Compute and storage', 20],
      ['Networking basics', 20],
      ['Security and shared responsibility', 20],
      ['Cost awareness', 15],
    ]),
  },
  {
    id: 'automation-scripting',
    title: 'Automating Everyday Tasks with Python',
    summary: 'Write small scripts that remove repetitive manual work from your week.',
    description:
      'No prior programming experience needed. Learn Python fundamentals and apply them to automate file handling, data clean-up and simple reports.',
    category: 'Technology',
    difficulty: 'Intermediate',
    instructor: 'Samuel Adeyemi',
    rating: 4.7,
    skills: ['Python', 'Automation'],
    modules: modules('automation-scripting', [
      ['Python building blocks', 25],
      ['Working with files', 25],
      ['Processing spreadsheets', 30],
      ['Scheduling your scripts', 20],
      ['Mini project', 35],
    ]),
  },
  {
    id: 'accessible-design',
    title: 'Accessibility in Digital Products',
    summary: 'Design and build interfaces that work for everyone, including assistive technology users.',
    description:
      'Learn the principles of accessible design, common barriers users face, and practical techniques for keyboard support, colour contrast, semantic structure and testing with screen readers.',
    category: 'Technology',
    difficulty: 'Intermediate',
    instructor: 'Lena Fischer',
    rating: 4.9,
    skills: ['Accessibility', 'Inclusive design'],
    modules: modules('accessible-design', [
      ['Why accessibility matters', 15],
      ['Perceivable content', 20],
      ['Keyboard and focus', 20],
      ['Testing with assistive tech', 25],
    ]),
  },
  {
    id: 'lean-operations',
    title: 'Lean Principles for Operations',
    summary: 'Identify waste, map processes and run small continuous-improvement experiments.',
    description:
      'An introduction to lean thinking for operational teams. Covers the eight wastes, value-stream mapping, root-cause analysis and running small, measurable improvement cycles.',
    category: 'Operations',
    difficulty: 'Intermediate',
    instructor: 'Grace Nakamura',
    rating: 4.5,
    skills: ['Continuous improvement', 'Process mapping'],
    modules: modules('lean-operations', [
      ['Lean thinking basics', 15],
      ['The eight wastes', 20],
      ['Value-stream mapping', 30],
      ['Root-cause analysis', 25],
      ['Running improvement cycles', 20],
    ]),
  },
  {
    id: 'project-management',
    title: 'Project Management Essentials',
    summary: 'Plan, track and deliver projects on time with lightweight, practical methods.',
    description:
      'Learn to scope work, build realistic plans, manage risks and keep stakeholders informed. Blends traditional and agile techniques suitable for cross-functional projects.',
    category: 'Operations',
    difficulty: 'Beginner',
    instructor: 'Grace Nakamura',
    rating: 4.4,
    skills: ['Planning', 'Stakeholder management'],
    modules: modules('project-management', [
      ['Scoping a project', 15],
      ['Building a realistic plan', 25],
      ['Managing risks', 20],
      ['Stakeholder updates', 15],
    ]),
  },
  {
    id: 'resilience',
    title: 'Building Resilience & Managing Stress',
    summary: 'Practical techniques to manage workload pressure and protect your wellbeing.',
    description:
      'Evidence-informed strategies for recognising stress, managing energy rather than time, and building routines that support long-term wellbeing at work.',
    category: 'Wellbeing',
    difficulty: 'Beginner',
    instructor: 'Dr. Ines Moreau',
    rating: 4.7,
    skills: ['Self-management', 'Wellbeing'],
    modules: modules('resilience', [
      ['Understanding stress', 12],
      ['Managing your energy', 15],
      ['Healthy work routines', 15],
    ]),
  },
  {
    id: 'inclusive-workplace',
    title: 'Creating an Inclusive Workplace',
    summary: 'Recognise unconscious bias and practise everyday inclusive behaviours.',
    description:
      'Explore how bias shows up in everyday decisions, and practise small behaviours that make meetings, hiring and collaboration more inclusive for everyone.',
    category: 'Leadership',
    difficulty: 'Beginner',
    instructor: 'Dr. Ines Moreau',
    rating: 4.6,
    skills: ['Inclusion', 'Collaboration'],
    modules: modules('inclusive-workplace', [
      ['Understanding bias', 15],
      ['Inclusive meetings', 15],
      ['Inclusive decisions', 20],
    ]),
  },
];

const COURSE_INDEX = new Map(COURSES.map((course) => [course.id, course]));

export function getCourse(courseId: string): Course | undefined {
  return COURSE_INDEX.get(courseId);
}

export function getCourseDuration(course: Course): number {
  return course.modules.reduce((total, module) => total + module.durationMinutes, 0);
}
