import { useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { RoomEntryContext, RoomEntryStatus } from '../../core/roomkitManager/session/roomEntryState';

export function useRoomEntry(scene: 'conference' | 'education' = 'conference') {
  const entry = useContext(RoomEntryContext);
  const snapshot = useSyncExternalStore(entry.subscribe, entry.getSnapshot, entry.getSnapshot);
  const [password, setPassword] = useState('');
  const [passwordErrorKey, setPasswordErrorKey] = useState('');
  const loadingKeys: Partial<Record<RoomEntryStatus, string>> = {
    [RoomEntryStatus.LoggingIn]: 'RoomEntry.LoggingIn',
    [RoomEntryStatus.UpdatingProfile]: scene === 'education' ? 'Education.Entry.Preparing' : 'RoomEntry.Preparing',
    [RoomEntryStatus.JoiningRoom]: scene === 'education' ? 'Education.Entry.Joining' : 'RoomEntry.Joining',
  };

  useEffect(() => {
    if (snapshot.status === RoomEntryStatus.WaitingForPassword) {
      setPassword('');
      setPasswordErrorKey(snapshot.isPasswordIncorrect ? 'RoomEntry.WrongPassword' : '');
    }
  }, [snapshot]);

  function onPasswordInput(value: string | number | null) {
    setPassword(String(value ?? '').replace(/\D/g, '').slice(0, 6));
    setPasswordErrorKey('');
  }

  function submitPassword() {
    if (password.length !== 6) {
      setPasswordErrorKey('RoomEntry.InvalidPassword');
      return;
    }
    entry.submitPassword(password);
  }

  return {
    isEnteringRoom: snapshot.status !== RoomEntryStatus.Idle,
    isPasswordRequired: snapshot.status === RoomEntryStatus.WaitingForPassword,
    loadingKey: loadingKeys[snapshot.status],
    password,
    passwordErrorKey,
    onPasswordInput,
    submitPassword,
    cancelPassword: entry.cancelPassword,
  };
}
