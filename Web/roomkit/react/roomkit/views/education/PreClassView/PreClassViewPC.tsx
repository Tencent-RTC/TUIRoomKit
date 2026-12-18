import { useRoomKitState } from '../../../core/useRoomKitState';
import { resolveShareLink } from '../../../features/RoomInfo/CurrentRoomInfoPC/useRoomInfo';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLoginState } from 'tuikit-atomicx-react/room';
import {
  IconCheck,
  IconChevron,
  IconClose,
  IconEduPreEmpty,
  IconEduPreSoonEmpty,
  IconPlus,
  RoomKitProvider,
  TUIDatePicker,
  TUISegmented,
  TUIToast,
  useI18n,
} from '../../../base';
import type { PickedContact } from '../../../features/Participants/contactData';
import ResumeBanner from './ResumeBanner';
import Topbar from './Topbar';
import BookForm from '../../../features/Schedule/ClassBookFormPC/ClassBookFormPC';
import CourseList from '../../../features/Schedule/ClassBoardPC/CourseList';
import CourseCancelDialog from '../../../features/Schedule/ClassCancelDialog/ClassCancelDialog';
import CourseDetailDialog from '../../../features/Schedule/ClassDetailDialog/ClassDetailDialog';
import { useClassSchedule } from '../../../features/Schedule/useClassSchedule';
import { addDays, dayStart, formatClock, sameDay, toDateKey } from '../../../features/Schedule/classScheduleTime';
import type { BookInput, CourseMoreCommand } from '../../../features/Schedule/useClassSchedule';
import type { ClassCourse, ClassRole } from '../../../features/Schedule/classTypes';
import './PreClassViewPC.scss';

const JOIN_MAX_DIGITS = 9;
const JOIN_STEP = 3;
const SOON_DAY_WINDOW = 3;
const WEEK_KEYS = [
  'Calendar.Sun',
  'Calendar.Mon',
  'Calendar.Tue',
  'Calendar.Wed',
  'Calendar.Thu',
  'Calendar.Fri',
  'Calendar.Sat',
];
const MONTH_WEEK_KEYS = [
  'Schedule.CalSun',
  'Schedule.CalMon',
  'Schedule.CalTue',
  'Schedule.CalWed',
  'Schedule.CalThu',
  'Schedule.CalFri',
  'Schedule.CalSat',
];
type PanelPane = 'list' | 'book' | 'join';

export interface PreClassViewPCProps {
  className?: string;
  role: ClassRole;
  resumeRoomId?: string;
  onJoin: (roomId: string) => void;
  onLogout: () => void;
  onRoleChange?: (role: ClassRole) => void;
  onResumeDismiss?: () => void;
}

export default function PreClassViewPC({ className, role, resumeRoomId, onJoin, onLogout, onRoleChange, onResumeDismiss }: PreClassViewPCProps) {
  const { t } = useI18n();
  const config = useRoomKitState();
  const shareLinkOf = (roomId: string) => resolveShareLink(roomId, config.shareLink);
  const { loginUserInfo } = useLoginState();
  const userName = loginUserInfo?.userName || loginUserInfo?.userId || '';
  const avatarUrl = loginUserInfo?.avatarUrl || '';
  const isTeacher = role === 'teacher';

  const { now, courses, isLoaded, fetchAttendees, book, update, cancel } = useClassSchedule();

  const today = useMemo(() => dayStart(new Date(now)), [now]);
  const [selectedDay, setSelectedDay] = useState(() => dayStart(new Date()));
  const [pane, setPane] = useState<PanelPane>('list');

  const markedDays = useMemo(() => new Set(courses.map(course => toDateKey(new Date(course.start * 1000)))), [courses]);
  const dayCourses = useMemo(() => courses.filter(course => sameDay(new Date(course.start * 1000), selectedDay)), [courses, selectedDay]);

  const isToday = sameDay(selectedDay, today);
  const weekdayLabel = t(WEEK_KEYS[selectedDay.getDay()]);
  const panelTitle = pane === 'list'
    ? t('Preclass.MonthDay', { m: selectedDay.getMonth() + 1, d: selectedDay.getDate() })
    : t(pane === 'book' ? 'Preclass.Book' : 'Preclass.Join');
  const panelTitleTail = pane === 'list'
    ? [weekdayLabel, isToday ? t('Calendar.Today') : ''].filter(Boolean).join(' · ')
    : '';
  const daySummary = (() => {
    const total = dayCourses.length;
    if (!total) return t('Preclass.DayNone');
    const live = dayCourses.filter(course => course.status === 'live').length;
    return t('Preclass.DaySummary', { count: total, live, idle: total - live });
  })();
  const dayEmptyKey = isTeacher ? 'Preclass.EmptyTeacher' : 'Preclass.EmptyStudent';

  /* ── Sidebar: upcoming days and this month's counter ─────────────────── */

  const soonDays = useMemo(() => {
    const days = new Map<number, number>();
    const windowEnd = addDays(today, SOON_DAY_WINDOW).getTime();
    courses.forEach((course) => {
      const day = dayStart(new Date(course.start * 1000));
      // Only the nearest three days count, today included.
      if (day < today || day.getTime() >= windowEnd) return;
      days.set(day.getTime(), (days.get(day.getTime()) ?? 0) + 1);
    });
    return [...days.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([time, count]) => {
        const date = new Date(time);
        return {
          key: time,
          date,
          count,
          label: `${date.getMonth() + 1}/${date.getDate()} ${t(WEEK_KEYS[date.getDay()])}`,
        };
      });
  }, [courses, today, t]);

  const monthRemaining = useMemo(() => {
    const month = today.getMonth();
    const year = today.getFullYear();
    return courses.filter((course) => {
      const date = new Date(course.start * 1000);
      return course.status !== 'live' && date.getMonth() === month && date.getFullYear() === year;
    }).length;
  }, [courses, today]);

  const nextCourse = useMemo(() => courses
    .filter(course => course.status !== 'live' && course.start * 1000 > now)
    .sort((a, b) => a.start - b.start)[0], [courses, now]);

  const nextCourseLabel = (() => {
    if (!nextCourse) return '';
    const date = new Date(nextCourse.start * 1000);
    const dayText = sameDay(date, today) ? t('Calendar.Today') : `${date.getMonth() + 1}/${date.getDate()}`;
    return `${dayText} ${formatClock(nextCourse.start)}`;
  })();

  function onMonthPick(iso: string) {
    const [year, month, day] = iso.split('-').map(Number);
    selectDay(new Date(year, month - 1, day));
  }

  function selectDay(date: Date) {
    setSelectedDay(dayStart(date));
    setPane('list');
  }

  /* ── Booking ──────────────────────────────────────────────────────────── */

  const [editingCourse, setEditingCourse] = useState<ClassCourse>();
  const [formKey, setFormKey] = useState(0);
  const [bookSeedDateKey, setBookSeedDateKey] = useState<string>();
  const [isSubmitting, setSubmitting] = useState(false);
  const [attendeeCache, setAttendeeCache] = useState<Record<string, PickedContact[]>>({});
  const isSaving = useRef(false);

  useEffect(() => {
    setPane('list');
    setEditingCourse(undefined);
    setBookSeedDateKey(undefined);
  }, [isTeacher]);

  function attendeesOf(roomId: string) {
    return attendeeCache[roomId];
  }

  function loadAttendees(roomId: string, force = false) {
    if (!roomId || (!force && attendeeCache[roomId])) return Promise.resolve();
    return fetchAttendees(roomId).then((list) => {
      setAttendeeCache(current => ({ ...current, [roomId]: list }));
    }).catch((error) => {
      console.error('[PreClassView] Failed to load class members:', error);
    });
  }

  function openBookPane(seedDateKey?: string) {
    if (!isTeacher) return;
    setEditingCourse(undefined);
    setBookSeedDateKey(seedDateKey);
    setFormKey(current => current + 1);
    setPane('book');
  }

  function showListPane() {
    setEditingCourse(undefined);
    setBookSeedDateKey(undefined);
    setPane('list');
  }

  function submitBook(input: BookInput) {
    if (isSaving.current) return;
    const editing = editingCourse;
    isSaving.current = true;
    setSubmitting(true);
    void (async () => {
      try {
        const outcome = editing ? await update(editing.roomId, input) : await book(input);
        if ('failure' in outcome) {
          TUIToast.error(t(editing ? 'Preclass.UpdateFailed' : 'Preclass.BookFailed'));
          return;
        }
        TUIToast.success(t(editing ? 'Preclass.Updated' : 'Preclass.BookedToast'));
        setAttendeeCache(current => ({ ...current, [outcome.roomId]: input.attendees }));
        showListPane();
        selectDay(new Date(input.start * 1000));
      } finally {
        isSaving.current = false;
        setSubmitting(false);
      }
    })();
  }

  function openEdit(course: ClassCourse) {
    setEditingCourse(course);
    setBookSeedDateKey(undefined);
    setFormKey(current => current + 1);
    setPane('book');
    loadAttendees(course.roomId, true);
  }

  /* ── Detail / cancel ──────────────────────────────────────────────────── */

  const [isDetailOpen, setDetailOpen] = useState(false);
  const [detailCourse, setDetailCourse] = useState<ClassCourse>();
  const [isCancelOpen, setCancelOpen] = useState(false);
  const [cancelCourse, setCancelCourse] = useState<ClassCourse>();
  const [isCancelling, setCancelling] = useState(false);
  const isCancellingRef = useRef(false);

  function findCourseByRoomId(roomId: string) {
    return courses.find(course => course.roomId === roomId);
  }

  function openDetail(course: ClassCourse) {
    setDetailCourse(course);
    setDetailOpen(true);
    loadAttendees(course.roomId);
  }

  function handleMore(course: ClassCourse, command: CourseMoreCommand) {
    if (command === 'detail') openDetail(course);
    else if (command === 'edit') openEdit(course);
    else {
      setCancelCourse(course);
      setCancelOpen(true);
    }
  }

  function confirmCancel() {
    if (!cancelCourse || isCancellingRef.current) return;
    isCancellingRef.current = true;
    setCancelling(true);
    cancel(cancelCourse.roomId).then(() => {
      setCancelOpen(false);
      setCancelCourse(undefined);
      TUIToast.success(t('Preclass.Cancelled'));
    }).catch((error) => {
      console.error('[PreClassView] Failed to cancel class:', error);
      TUIToast.error(t('Preclass.CancelFailed'));
    }).finally(() => {
      isCancellingRef.current = false;
      setCancelling(false);
    });
  }

  /* ── Join by class id ────────────────────────────────────────────────── */

  const [joinInput, setJoinInput] = useState('');
  const [joinErrorKey, setJoinErrorKey] = useState('');
  const joinDigits = joinInput.replace(/\D/g, '').slice(0, JOIN_MAX_DIGITS);

  /** Scheduled ids carry a scene prefix; a bare number still matches those rows. */
  function resolveJoinRoom(digits: string): string {
    if (!digits) return '';
    if (findCourseByRoomId(digits)) return digits;
    return ['', 'edu_1v1_', 'edu_small_']
      .map(prefix => findCourseByRoomId(`${prefix}${digits}`))
      .find(Boolean)?.roomId ?? digits;
  }

  const joinFoundLabel = (() => {
    if (!joinDigits) return '';
    const course = findCourseByRoomId(resolveJoinRoom(joinDigits));
    if (!course) return '';
    return [course.title, t(course.status === 'live' ? 'Preclass.StatusLive' : 'Preclass.StatusIdle')]
      .filter(Boolean)
      .join(' · ');
  })();

  function onJoinInput(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, JOIN_MAX_DIGITS);
    const grouped = digits.match(new RegExp(`.{1,${JOIN_STEP}}`, 'g'))?.join(' ') ?? '';
    setJoinInput(grouped);
    setJoinErrorKey('');
  }

  function submitJoin() {
    const digits = joinDigits;
    if (!digits) {
      setJoinErrorKey('Preclass.RoomIdRequired');
      return;
    }
    enterClass(resolveJoinRoom(digits));
    setJoinInput('');
    setJoinErrorKey('');
  }

  /* ── Enter flow: join first; the room opens the device check ───────────── */

  function enterClass(roomId: string) {
    onJoin(roomId);
  }

  return (
    <RoomKitProvider className={`preclass-root ${className ?? ''}`.trim()} scene="education">
      <div className="preclass-view">
        <Topbar
          userName={userName}
          userId={loginUserInfo?.userId}
          avatarUrl={avatarUrl}
          onLogout={onLogout}
          actions={(
            <TUISegmented
              className="preclass-role"
              size="sm"
              track="var(--pre-fill)"
              modelValue={role}
              options={[
                { value: 'teacher', label: t('Preclass.RoleTeacher') },
                { value: 'student', label: t('Preclass.RoleStudent') },
              ]}
              ariaLabel={t('Preclass.Identity')}
              onUpdateModelValue={value => onRoleChange?.(value as ClassRole)}
            />
          )}
        />
        {resumeRoomId && (
          <ResumeBanner
            roomId={resumeRoomId}
            course={findCourseByRoomId(resumeRoomId)}
            onBack={() => enterClass(resumeRoomId)}
            onDismiss={() => onResumeDismiss?.()}
          />
        )}

        <main className="preclass-main">
          <div className="preclass-lobby">
            <aside className="preclass-side">
              {isTeacher && (
                <button type="button" className="preclass-book-btn" onClick={() => openBookPane(toDateKey(selectedDay))}>
                  <span className="preclass-book-badge">
                    <IconPlus size={16} />
                  </span>
                  <span className="preclass-book-text">
                    <b>{t('Preclass.Book')}</b>
                    <small>{t('Preclass.BookTip')}</small>
                  </span>
                  <IconChevron className="preclass-book-arrow" size={16} />
                </button>
              )}

              <TUIDatePicker
                mode="card"
                modelValue={toDateKey(selectedDay)}
                markedDays={markedDays}
                weekdays={MONTH_WEEK_KEYS.map(key => t(key))}
                formatMonth={(year, month) => t('Preclass.MonthFull', { y: year, m: month })}
                prevMonthLabel={t('Schedule.PrevMonth')}
                nextMonthLabel={t('Schedule.NextMonth')}
                todayLabel={t('Calendar.Today')}
                onUpdateModelValue={onMonthPick}
              />

              <div className="preclass-soon">
                <span className="preclass-soon-title">{t('Preclass.Upcoming')}</span>
                {soonDays.length > 0
                  ? soonDays.map(row => (
                    <button key={row.key} type="button" className="preclass-soon-day" onClick={() => selectDay(row.date)}>
                      <span>{row.label}</span>
                      <b>{t('Preclass.Lessons', { count: row.count })}</b>
                    </button>
                  ))
                  : (
                    <div className="preclass-soon-none">
                      <IconEduPreSoonEmpty className="preclass-soon-none-art" />
                      <span>{t('Preclass.UpcomingNone')}</span>
                    </div>
                  )}
              </div>

              {nextCourse
                ? (
                  <button
                    type="button"
                    className={`preclass-stat ${monthRemaining ? '' : 'is-zero'}`.trim()}
                    onClick={() => selectDay(new Date(nextCourse.start * 1000))}
                  >
                    <b className="preclass-stat-value">{monthRemaining}</b>
                    <span className="preclass-stat-label">
                      <span>{t('Preclass.MonthLeft')}</span>
                      <span>{t('Preclass.NextStart', { time: nextCourseLabel })}</span>
                    </span>
                  </button>
                )
                : (
                  <div className={`preclass-stat is-zero ${monthRemaining ? '' : ''}`.trim()}>
                    <b className="preclass-stat-value">{monthRemaining}</b>
                    <span className="preclass-stat-label">
                      <span>{t('Preclass.MonthLeft')}</span>
                      {isTeacher && <span>{t('Preclass.BookHint')}</span>}
                    </span>
                  </div>
                )}
            </aside>

            <section className="preclass-panel">
              <header className="preclass-panel-head">
                {pane !== 'list' && (
                  <button type="button" className="preclass-back" aria-label={t('Preclass.Back')} onClick={showListPane}>
                    <IconChevron className="preclass-back-icon" size={18} />
                  </button>
                )}
                <div className="preclass-panel-titles">
                  <h2 className="preclass-panel-title">
                    {panelTitle}
                    {panelTitleTail && (
                      <em>
                        {' '}
                        {panelTitleTail}
                      </em>
                    )}
                  </h2>
                  {pane === 'list' && <p className="preclass-panel-sub">{daySummary}</p>}
                </div>
              </header>

              <div className="preclass-panel-body">
                {pane === 'list' && (
                  <div className="preclass-pane">
                    <CourseList
                      courses={dayCourses}
                      canManage={isTeacher}
                      isLoaded={isLoaded}
                      linkOf={shareLinkOf}
                      empty={(
                        <div className="preclass-day-empty">
                          <IconEduPreEmpty className="preclass-day-empty-art" />
                          <b className="preclass-day-empty-title">{t(dayEmptyKey)}</b>
                          {isTeacher && selectedDay >= today && (
                            <button
                              type="button"
                              className="preclass-day-empty-book"
                              onClick={() => openBookPane(toDateKey(selectedDay))}
                            >
                              <IconPlus size={16} />
                              <span>{t('Preclass.BookOnDay', { date: t('Preclass.MonthDay', { m: selectedDay.getMonth() + 1, d: selectedDay.getDate() }) })}</span>
                            </button>
                          )}
                        </div>
                      )}
                      onJoin={enterClass}
                      onOpen={openDetail}
                      onMore={handleMore}
                    />
                  </div>
                )}

                {pane === 'book' && (
                  <div className="preclass-pane">
                    <BookForm
                      contactList={config.contactList}
                      key={formKey}
                      course={editingCourse}
                      attendees={editingCourse ? attendeesOf(editingCourse.roomId) : undefined}
                      defaultTitle={t('Classroom.DefaultName', { name: userName })}
                      defaultDateKey={bookSeedDateKey}
                      submitting={isSubmitting}
                      onSubmit={submitBook}
                      onCancel={showListPane}
                    />
                  </div>
                )}

                {pane === 'join' && (
                  <form
                    className="preclass-pane preclass-join"
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault();
                      submitJoin();
                    }}
                  >
                    <div className="preclass-join-room">
                      <label className="preclass-join-label" htmlFor="preclass-join-input">
                        {t('Preclass.RoomId')}
                      </label>
                      <div className="preclass-join-box">
                        <input
                          id="preclass-join-input"
                          className="preclass-join-input"
                          type="text"
                          inputMode="numeric"
                          maxLength={JOIN_MAX_DIGITS + 2}
                          autoComplete="off"
                          placeholder={t('Preclass.RoomIdPlaceholder')}
                          value={joinInput}
                          onChange={event => onJoinInput(event.target.value)}
                        />
                        {joinDigits && (
                          <button
                            type="button"
                            className="preclass-join-clear"
                            aria-label={t('Preclass.RoomIdRequired')}
                            onClick={() => {
                              setJoinInput('');
                              setJoinErrorKey('');
                            }}
                          >
                            <IconClose size={11} />
                          </button>
                        )}
                      </div>
                      {joinFoundLabel && (
                        <p className="preclass-join-found">
                          <IconCheck size={14} />
                          <span>{joinFoundLabel}</span>
                        </p>
                      )}
                    </div>
                    {joinErrorKey && <p className="preclass-join-error" role="alert">{t(joinErrorKey)}</p>}
                    <button type="submit" className="preclass-join-submit">{t('Preclass.Join')}</button>
                  </form>
                )}
              </div>
            </section>
          </div>
        </main>

        <CourseDetailDialog
          open={isDetailOpen}
          course={detailCourse}
          link={detailCourse ? shareLinkOf(detailCourse.roomId) : ''}
          attendees={detailCourse ? attendeesOf(detailCourse.roomId) ?? [] : []}
          onJoin={enterClass}
          onUpdateOpen={setDetailOpen}
        />
        <CourseCancelDialog open={isCancelOpen} busy={isCancelling} onConfirm={confirmCancel} onUpdateOpen={setCancelOpen} />
      </div>
    </RoomKitProvider>
  );
}
