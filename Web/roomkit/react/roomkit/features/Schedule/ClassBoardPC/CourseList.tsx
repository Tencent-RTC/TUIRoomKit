import type { ReactNode } from 'react';
import { IconCourseEmpty, TUILoading, useI18n } from '../../../base';
import CourseCard from './CourseCard';
import type { ClassCourse } from '../classTypes';
import type { CourseMoreCommand } from '../useClassSchedule';
import './CourseList.scss';

export interface CourseListProps {
  courses: ClassCourse[];
  canManage: boolean;
  isLoaded: boolean;
  linkOf: (roomId: string) => string;
  /** Scene-owned empty state, e.g. the lobby's day-empty card. */
  empty?: ReactNode;
  onJoin: (roomId: string) => void;
  onOpen: (course: ClassCourse) => void;
  onMore: (course: ClassCourse, command: CourseMoreCommand) => void;
}

export default function CourseList({ courses, canManage, isLoaded, linkOf, empty, onJoin, onOpen, onMore }: CourseListProps) {
  const { t } = useI18n();
  return (
    <div className="preclass-list" aria-label={t('Preclass.CourseList')} role="list">
      {!courses.length && (
        <div className="preclass-list-empty" role={!isLoaded ? 'status' : undefined}>
          {!isLoaded
            ? <TUILoading size="lg" />
            : (empty ?? (
              <>
                <IconCourseEmpty className="preclass-list-empty-art" />
                <span>{t('Preclass.ListEmpty')}</span>
              </>
            ))}
        </div>
      )}
      {courses.map(course => <CourseCard key={course.roomId} course={course} link={linkOf(course.roomId)} canManage={canManage} onJoin={onJoin} onOpen={onOpen} onMore={onMore} />)}
    </div>
  );
}
