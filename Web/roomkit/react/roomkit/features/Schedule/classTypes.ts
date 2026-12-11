import type { ClassMode } from './classMode';

export type ClassRole = 'teacher' | 'assistant' | 'student';

/** PC owns the identity switch; the mobile lobby renders assistant/student. */
export interface PreClassViewProps {
  className?: string;
  role: ClassRole;
  resumeRoomId?: string;
  onJoin: (roomId: string) => void;
  onLogout: () => void;
  onRoleChange?: (role: ClassRole) => void;
  onResumeDismiss?: () => void;
}

export interface ClassCourse {
  roomId: string;
  title: string;
  /** Seconds. */
  start: number;
  /** Seconds. */
  end: number;
  teacherName: string;
  isMine: boolean;
  status: 'idle' | 'live';
  muteAll: boolean;
  classMode: ClassMode;
}
