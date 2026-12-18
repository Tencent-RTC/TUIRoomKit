import { useRoomKitState } from '../../../core/useRoomKitState';
import { resolveShareLink } from '../../../features/RoomInfo/CurrentRoomInfoPC/useRoomInfo';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useLoginState } from 'tuikit-atomicx-react/room';
import {
  IconCheck,
  IconChevronRightMobile,
  IconCopy,
  IconEduPreEmpty,
  IconLogout,
  RoomKitProvider,
  TUIAvatar,
  TUIDatePicker,
  TUIDialog,
  TUILoading,
  TUISegmented,
  TUIToast,
  useI18n,
  useOrientation,
} from '../../../base';
import type { PickedContact } from '../../../features/Participants/contactData';
import eduIconUrl from './assets/roomkit-edu-icon.svg';
import ProfileUserId from './ProfileUserId';
import ResumeBanner from './ResumeBanner';
import { CLASS_MODES } from '../../../features/Schedule/classMode';
import type { ClassCourse, ClassRole, PreClassViewProps } from '../../../features/Schedule/classTypes';
import CourseCard from '../../../features/Schedule/ClassBoardPC/CourseCard';
import { copyText, inviteText, useCopyFeedback } from '../../../features/Schedule/classCopy';
import {
  addDays,
  browserTimezoneLabel,
  dayStart,
  durationLabel,
  formatClock,
  formatDayLabel,
  sameDay,
  toDateKey,
  weekStart,
} from '../../../features/Schedule/classScheduleTime';
import { useClassSchedule } from '../../../features/Schedule/useClassSchedule';
import './PreClassViewMobile.scss';

type Screen = 'home' | 'detail' | 'members';

const WEEK_KEYS = [
  'Schedule.CalSun',
  'Schedule.CalMon',
  'Schedule.CalTue',
  'Schedule.CalWed',
  'Schedule.CalThu',
  'Schedule.CalFri',
  'Schedule.CalSat',
] as const;

const mark = (name: string) => name.trim().slice(0, 1);

export default function PreClassViewMobile({
  className,
  role,
  resumeRoomId,
  onJoin,
  onLogout,
  onRoleChange,
  onResumeDismiss,
}: PreClassViewProps) {
  const { t } = useI18n();
  const config = useRoomKitState();
  const shareLinkOf = (roomId: string) => resolveShareLink(roomId, config.shareLink);
  const { loginUserInfo } = useLoginState();
  const userName = loginUserInfo?.userName || loginUserInfo?.userId || '';
  const avatarUrl = loginUserInfo?.avatarUrl || '';

  const roleOptions = useMemo(
    () => [
      { value: 'student', label: t('Preclass.RoleStudent') },
    ],
    [t],
  );

  const { courses, isLoaded, fetchAttendees } = useClassSchedule();
  const { copied, copy, reset } = useCopyFeedback();

  function enterClass(roomId: string) {
    onJoin(roomId);
  }

  const [screen, setScreen] = useState<Screen>('home');
  const [selectedCourse, setSelectedCourse] = useState<ClassCourse>();
  const selected = courses.find(course => course.roomId === selectedCourse?.roomId) ?? selectedCourse;
  const [attendeeCache, setAttendeeCache] = useState<Record<string, PickedContact[]>>({});
  const [isAccountOpen, setAccountOpen] = useState(false);
  const [isAccountDragging, setAccountDragging] = useState(false);
  const [accountOffset, setAccountOffset] = useState(0);
  const [isLogoutOpen, setLogoutOpen] = useState(false);
  const accountDragCleanup = useRef<() => void>();

  const rootRef = useRef<HTMLDivElement>(null);
  const { orientation } = useOrientation(rootRef);
  const isLandscape = orientation === 'landscape';

  /* Chrome on iOS already keeps the page inside the notch gutters in landscape;
     the CSS drops the env() side insets it reports for this token. */
  const isIOSChrome = /CriOS/.test(navigator.userAgent) && (
    /iPad|iPhone|iPod/.test(navigator.userAgent)
    // iPadOS 13+ desktop-mode UA; the education mobile view can run there too.
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );

  const today = useMemo(() => dayStart(new Date()), []);
  const [selectedDay, setSelectedDay] = useState(() => dayStart(new Date()));
  /** Portrait's week strip starts on the Sunday of the selected day's week. */
  const [anchorDay, setAnchorDay] = useState(() => weekStart(dayStart(new Date())));

  const markedDays = useMemo(
    () => new Set(courses.map(course => toDateKey(new Date(course.start * 1000)))),
    [courses],
  );

  const dayCourses = useMemo(
    () => courses.filter(course => sameDay(new Date(course.start * 1000), selectedDay)),
    [courses, selectedDay],
  );

  const isToday = sameDay(selectedDay, today);
  const selectedKey = toDateKey(selectedDay);

  function selectKey(iso: string) {
    const [year, month, day] = iso.split('-').map(Number);
    selectDay(new Date(year, month - 1, day));
  }

  function selectDay(date: Date) {
    const day = dayStart(date);
    setSelectedDay(day);
    setAnchorDay(weekStart(day));
  }

  function shiftDay(delta: number) {
    // Portrait steps by week and lands on the strip's first day, like the mock.
    selectDay(addDays(anchorDay, delta * 7));
  }

  function goToday() {
    selectDay(new Date());
  }

  const attendees = selected ? attendeeCache[selected.roomId] : undefined;
  const faceAttendees = (attendees ?? []).slice(0, 3);
  const shareLink = selected ? shareLinkOf(selected.roomId) : '';
  const startLabel = selected
    ? `${formatDayLabel(new Date(selected.start * 1000))} ${formatClock(selected.start)}`
    : '';
  const durationMinutes = selected
    ? Math.max(1, Math.round((selected.end - selected.start) / 60))
    : 0;

  useEffect(() => {
    if (screen === 'home') {
      reset();
      setAccountOpen(false);
    }
  }, [screen, reset]);

  useEffect(() => () => accountDragCleanup.current?.(), []);

  async function loadAttendees(roomId: string) {
    if (!roomId || attendeeCache[roomId]) {
      return;
    }
    try {
      const list = await fetchAttendees(roomId);
      setAttendeeCache(current => ({ ...current, [roomId]: list }));
    } catch (error) {
      console.error('[PreclassMobile] Failed to load class members:', error);
    }
  }

  function openDetail(course: ClassCourse) {
    setSelectedCourse(course);
    setAccountOpen(false);
    loadAttendees(course.roomId).catch(() => {});
    setScreen('detail');
  }

  async function copyInvite() {
    if (!selected) {
      return;
    }
    const names = (attendees ?? []).map(user => user.userName).filter(Boolean).join(t('Schedule.NameSep'));
    const text = [
      inviteText(selected, shareLink),
      names ? `${t('Preclass.Members')}${t('LabelSep')}${names}` : '',
    ].filter(Boolean).join('\n');
    try {
      await copyText(text);
      TUIToast.success(t('Preclass.Copied'));
    } catch {
      TUIToast.error(t('Preclass.CopyFailed'));
    }
  }

  function askLogout() {
    setAccountOpen(false);
    setLogoutOpen(true);
  }

  function handleAccountDragStart(event: ReactPointerEvent<HTMLDivElement>) {
    if (!isAccountOpen || event.button !== 0) {
      return;
    }
    const sheet = event.currentTarget.parentElement;
    if (!sheet) {
      return;
    }
    accountDragCleanup.current?.();
    sheet.setPointerCapture(event.pointerId);
    const startY = event.clientY;
    let lastY = startY;
    let lastTime = performance.now();
    let velocity = 0;
    let isDragging = false;
    let offset = 0;

    function move(next: PointerEvent) {
      const now = performance.now();
      velocity = (next.clientY - lastY) / (now - lastTime || 16);
      lastY = next.clientY;
      lastTime = now;
      const raw = next.clientY - startY;
      if (!isDragging) {
        if (raw < 8) {
          return;
        }
        isDragging = true;
        setAccountDragging(true);
      }
      offset = Math.max(0, raw);
      setAccountOffset(offset);
    }

    function cleanup() {
      sheet?.removeEventListener('pointermove', move);
      sheet?.removeEventListener('pointerup', end);
      sheet?.removeEventListener('pointercancel', end);
    }

    function end() {
      cleanup();
      setAccountDragging(false);
      setAccountOffset(0);
      if (isDragging && (offset > 48 || velocity > 0.55)) {
        setAccountOpen(false);
      }
    }

    accountDragCleanup.current = cleanup;
    sheet.addEventListener('pointermove', move);
    sheet.addEventListener('pointerup', end);
    sheet.addEventListener('pointercancel', end);
  }

  return (
    <RoomKitProvider className={['preclass-mobile-root', className].filter(Boolean).join(' ')} scene="education">
      <div ref={rootRef} className="preclass-mobile" data-orient={orientation} data-browser={isIOSChrome ? 'ios-chrome' : undefined}>
        <div className="preclass-mobile-main">
          <header className="preclass-mobile-bar">
            <div className="preclass-mobile-brand">
              <img className="preclass-mobile-mark" src={eduIconUrl} alt="" aria-hidden="true" draggable={false} />
              <span className="preclass-mobile-brand-name">
                RoomKit
                <em>· EDU</em>
              </span>
            </div>
            <TUISegmented
              className="preclass-mobile-role"
              size="sm"
              variant="outline"
              modelValue={role}
              options={roleOptions}
              ariaLabel={t('Preclass.Identity')}
              onUpdateModelValue={value => onRoleChange?.(value as ClassRole)}
            />
            <button
              className="preclass-mobile-user"
              type="button"
              aria-haspopup="dialog"
              aria-expanded={isAccountOpen}
              aria-label={userName}
              onClick={() => setAccountOpen(!isAccountOpen)}
            >
              <TUIAvatar size={32} src={avatarUrl} alt={userName || t('Preconference.AvatarFallback')} />
            </button>
          </header>

          {resumeRoomId && (
            <ResumeBanner
              roomId={resumeRoomId}
              course={courses.find(course => course.roomId === resumeRoomId)}
              compact={isLandscape}
              onBack={() => enterClass(resumeRoomId)}
              onDismiss={() => onResumeDismiss?.()}
            />
          )}

          <div className="preclass-mobile-body">
            <section className="preclass-mobile-panel">
              {/* Both boards stay mounted; a container query picks one so the
                  landscape layout does not depend on JS orientation state. */}
              <div className="preclass-mobile-top">
                <div className="preclass-mobile-date is-week">
                  <TUIDatePicker
                    mode="week"
                    modelValue={selectedKey}
                    weekStart={toDateKey(anchorDay)}
                    formatMonth={(year, month) => t('Preclass.MonthFull', { y: year, m: month })}
                    weekdays={WEEK_KEYS.map(key => t(key))}
                    markedDays={markedDays}
                    todayLabel={t('Calendar.Today')}
                    prevMonthLabel={t('Calendar.PreviousWeek')}
                    nextMonthLabel={t('Calendar.NextWeek')}
                    onUpdateModelValue={selectKey}
                    onShift={shiftDay}
                  />
                </div>
                <div className="preclass-mobile-date is-month">
                  <TUIDatePicker
                    mode="card"
                    modelValue={selectedKey}
                    formatMonth={(year, month) => t('Preclass.MonthFull', { y: year, m: month })}
                    weekdays={WEEK_KEYS.map(key => t(key))}
                    markedDays={markedDays}
                    todayLabel={t('Calendar.Today')}
                    prevMonthLabel={t('Schedule.PrevMonth')}
                    nextMonthLabel={t('Schedule.NextMonth')}
                    onUpdateModelValue={selectKey}
                  />
                </div>
              </div>

              <div className="preclass-mobile-pane">
                {!dayCourses.length && !isLoaded && (
                  <div className="preclass-mobile-empty" role="status">
                    <TUILoading size="lg" />
                  </div>
                )}
                {!dayCourses.length && isLoaded && (
                  <div className="preclass-mobile-empty is-day">
                    <IconEduPreEmpty className="preclass-mobile-empty-art" />
                    <b className="preclass-mobile-empty-title">{t('Preclass.EmptyStudent')}</b>
                    <p className="preclass-mobile-empty-hint">
                      {t(isToday ? 'Preclass.EmptyTodayHint' : 'Preclass.EmptyDayHint')}
                    </p>
                    {!isToday && (
                      <button type="button" className="preclass-mobile-empty-btn" onClick={goToday}>
                        {t('Preclass.BackToday')}
                      </button>
                    )}
                  </div>
                )}
                {!!dayCourses.length && (
                  <div className="preclass-mobile-cards">
                    {dayCourses.map(course => (
                      <CourseCard
                        key={course.roomId}
                        course={course}
                        link={shareLinkOf(course.roomId)}
                        canManage={false}
                        onJoin={enterClass}
                        onOpen={openDetail}
                        onMore={() => {}}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {selected && (
          <div
            className="preclass-mobile-detail"
            data-screen={screen}
            aria-hidden={screen === 'home'}
            {...{ inert: screen === 'home' ? '' : undefined }}
          >
            <section className="preclass-mobile-page" {...{ inert: screen === 'members' ? '' : undefined }}>
              <header className="preclass-mobile-nav">
                <button
                  className="preclass-mobile-back"
                  type="button"
                  aria-label={t('Preclass.Back')}
                  onClick={() => setScreen('home')}
                >
                  <IconChevronRightMobile size={22} />
                </button>
                <div className="preclass-mobile-nav-title">{t('Preclass.DetailTitle')}</div>
              </header>
              <div className="preclass-mobile-sheet">
                <div className="preclass-mobile-block">
                  <div className="preclass-mobile-line">
                    <span>{t('Preclass.RoomName')}</span>
                    <b>{selected.title}</b>
                  </div>
                  <div className="preclass-mobile-line">
                    <span>{t('Preclass.Teacher')}</span>
                    <b>
                      <i className="preclass-mobile-face">{mark(selected.teacherName)}</i>
                      {selected.teacherName}
                    </b>
                  </div>
                  <div className="preclass-mobile-line">
                    <span>{t('Preclass.StartTime')}</span>
                    <b>{startLabel}</b>
                  </div>
                  <div className="preclass-mobile-line">
                    <span>{t('Preclass.Duration')}</span>
                    <b>{durationLabel(durationMinutes)}</b>
                  </div>
                  <div className="preclass-mobile-line">
                    <span>{t('Preclass.Timezone')}</span>
                    <b>{browserTimezoneLabel()}</b>
                  </div>
                  <div className="preclass-mobile-line">
                    <span>{t('Preclass.ClassMode')}</span>
                    <b>{t(CLASS_MODES[selected.classMode].label)}</b>
                  </div>
                  <button
                    className="preclass-mobile-line"
                    type="button"
                    disabled={!attendees?.length}
                    onClick={() => setScreen('members')}
                  >
                    <span>{t('Preclass.Members')}</span>
                    <b>
                      <span className="preclass-mobile-faces">
                        {faceAttendees.map(user => (
                          <i key={user.userId}>{mark(user.userName)}</i>
                        ))}
                      </span>
                      <span>
                        {attendees ? t('Schedule.AttendeeCount', { count: attendees.length }) : '—'}
                      </span>
                      {!!attendees?.length && <IconChevronRightMobile className="preclass-mobile-chev" size={16} />}
                    </b>
                  </button>
                </div>
                <div className="preclass-mobile-block">
                  <div className="preclass-mobile-line">
                    <span>{t('Preclass.RoomId')}</span>
                    <b>
                      <span>{selected.roomId}</span>
                      <button
                        className={`preclass-mobile-copy${copied === 'room' ? ' is-copied' : ''}`}
                        type="button"
                        aria-label={t('Preclass.CopyRoomId')}
                        onClick={() => {
                          copy('room', selected.roomId).catch(() => {});
                        }}
                      >
                        {copied === 'room' ? <IconCheck size={14} /> : <IconCopy size={14} />}
                      </button>
                    </b>
                  </div>
                  {shareLink && (
                    <div className="preclass-mobile-line">
                      <span>{t('Preclass.ShareLink')}</span>
                      <b>
                        <span>{shareLink}</span>
                        <button
                          className={`preclass-mobile-copy${copied === 'link' ? ' is-copied' : ''}`}
                          type="button"
                          aria-label={t('Preclass.CopyLink')}
                          onClick={() => {
                            copy('link', shareLink).catch(() => {});
                          }}
                        >
                          {copied === 'link' ? <IconCheck size={14} /> : <IconCopy size={14} />}
                        </button>
                      </b>
                    </div>
                  )}
                </div>
              </div>
              <footer className="preclass-mobile-foot">
                <button
                  className="preclass-mobile-go is-secondary"
                  type="button"
                  onClick={() => {
                    copyInvite().catch(() => {});
                  }}
                >
                  {t('Preclass.CopyInvite')}
                </button>
                <button className="preclass-mobile-go" type="button" onClick={() => enterClass(selected.roomId)}>
                  {t('Preclass.EnterClass')}
                </button>
              </footer>
            </section>

            <section className="preclass-mobile-page" data-page="members" {...{ inert: screen !== 'members' ? '' : undefined }}>
              <header className="preclass-mobile-nav">
                <button
                  className="preclass-mobile-back"
                  type="button"
                  aria-label={t('Preclass.Back')}
                  onClick={() => setScreen('detail')}
                >
                  <IconChevronRightMobile size={22} />
                </button>
                <div className="preclass-mobile-nav-title">{t('Preclass.Members')}</div>
              </header>
              <div className="preclass-mobile-sheet">
                <div className="preclass-mobile-block">
                  {attendees && !attendees.length && (
                    <p className="preclass-mobile-member-empty">{t('Schedule.NoScheduledMembers')}</p>
                  )}
                  {attendees?.map(user => (
                    <div key={user.userId} className="preclass-mobile-member">
                      <i>{mark(user.userName)}</i>
                      <span>{user.userName}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {screen === 'home' && (
          <>
            <div
              className={`preclass-mobile-mask${isAccountOpen ? ' is-open' : ''}`}
              onClick={() => setAccountOpen(false)}
            />
            <div
              className={[
                'preclass-mobile-account',
                isAccountOpen ? 'is-open' : '',
                isAccountDragging ? 'is-dragging' : '',
              ].filter(Boolean).join(' ')}
              style={isAccountDragging ? { transform: `translateY(${accountOffset}px)` } : undefined}
              role="dialog"
              aria-label={t('Home.Logout')}
              aria-hidden={!isAccountOpen}
              {...{ inert: !isAccountOpen ? '' : undefined }}
            >
              <div className="preclass-mobile-handle" onPointerDown={handleAccountDragStart}>
                <i />
              </div>
              <div className="preclass-mobile-account-head">
                <TUIAvatar size={44} src={avatarUrl} alt={userName || t('Preconference.AvatarFallback')} />
                <div className="preclass-mobile-account-name">{userName}</div>
              </div>
              {loginUserInfo?.userId && (
                <ProfileUserId className="preclass-mobile-account-uid" userId={loginUserInfo.userId} size="lg" />
              )}
              <button className="preclass-mobile-logout" type="button" onClick={askLogout}>
                <IconLogout size={18} />
                {t('Home.Logout')}
              </button>
            </div>
          </>
        )}

        <TUIDialog
          open={isLogoutOpen}
          onUpdateOpen={setLogoutOpen}
          title={t('Home.Logout')}
          confirmText={t('Home.Logout')}
          cancelText={t('Preclass.Cancel')}
          closable={false}
          closeOnOverlay={false}
          onConfirm={onLogout}
        >
          {t('Preclass.LogoutConfirm')}
        </TUIDialog>
      </div>
    </RoomKitProvider>
  );
}
