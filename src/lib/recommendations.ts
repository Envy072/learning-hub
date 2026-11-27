import type { Course, Enrolment, EmployeeProfile, LearningPath } from '../types';
import { COURSES } from '../data/courses';
import { getStatus } from './courses';
import { getMilestoneProgress } from './learningPath';

export interface Recommendation {
  course: Course;
  score: number;
  reasons: string[];
}

const DIFFICULTY_RANK = { Beginner: 0, Intermediate: 1, Advanced: 2 } as const;

/**
 * Transparent, rule-based recommendations (no machine learning). Each rule adds
 * points and a human-readable reason, so users can see why a course appears.
 *
 *  +5  part of the current learning-path milestone
 *  +4  mandatory course not yet enrolled
 *  +3  matches a selected interest
 *  +1  difficulty is a natural next step for the user's completed courses in that category
 *  +0.1 × rating as a tie-breaker
 */
export function getRecommendations(
  profile: EmployeeProfile,
  enrolments: Enrolment[],
  path: LearningPath,
  limit = 4,
): Recommendation[] {
  const enrolled = new Set(enrolments.map((e) => e.courseId));
  const current = getMilestoneProgress(path, enrolments).find((m) => m.state === 'current');
  const pathCourseIds = new Set(current?.milestone.courseIds ?? []);

  const completedLevelByCategory = new Map<string, number>();
  for (const e of enrolments) {
    const course = COURSES.find((c) => c.id === e.courseId);
    if (course && getStatus(course, e) === 'completed') {
      const level = DIFFICULTY_RANK[course.difficulty];
      completedLevelByCategory.set(course.category, Math.max(level, completedLevelByCategory.get(course.category) ?? -1));
    }
  }

  return COURSES.filter((course) => !enrolled.has(course.id))
    .map((course) => {
      let score = course.rating * 0.1;
      const reasons: string[] = [];
      if (pathCourseIds.has(course.id) && current) {
        score += 5;
        reasons.push(`Next step in your “${current.milestone.title}” milestone`);
      }
      if (course.mandatory) {
        score += 4;
        reasons.push('Mandatory training for your role');
      }
      if (profile.interests.includes(course.category)) {
        score += 3;
        reasons.push(`Matches your interest in ${course.category}`);
      }
      const completedLevel = completedLevelByCategory.get(course.category);
      if (completedLevel !== undefined && DIFFICULTY_RANK[course.difficulty] === completedLevel + 1) {
        score += 1;
        reasons.push(`Builds on ${course.category} courses you have completed`);
      }
      if (reasons.length === 0) reasons.push(`Highly rated in ${course.category}`);
      return { course, score, reasons };
    })
    .sort((a, b) => b.score - a.score || a.course.title.localeCompare(b.course.title))
    .slice(0, limit);
}
