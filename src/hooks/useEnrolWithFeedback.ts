import { useCallback } from 'react';
import { getCourse } from '../data/courses';
import { useAppState } from './useAppState';
import { useToast } from './useToast';

/** Enrols in a course and reports the outcome (including duplicate attempts) via a toast. */
export function useEnrolWithFeedback(): (courseId: string) => boolean {
  const { enrol } = useAppState();
  const { notify } = useToast();
  return useCallback(
    (courseId: string) => {
      const title = getCourse(courseId)?.title ?? 'this course';
      const result = enrol(courseId);
      if (result === 'enrolled') {
        notify({ tone: 'success', title: 'Enrolled successfully', description: `${title} has been added to My Learning.` });
        return true;
      }
      if (result === 'already-enrolled') {
        notify({ tone: 'info', title: 'Already enrolled', description: `You’re already enrolled in ${title}.` });
      } else {
        notify({ tone: 'error', title: 'Enrolment failed', description: 'That course could not be found. It may have been removed.' });
      }
      return false;
    },
    [enrol, notify],
  );
}
