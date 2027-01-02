import { useLayoutEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { Button, Modal } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import styles from './ProfileForm.module.css';

export function UnsavedChanges({
  dirty,
  message = 'Изменения профиля будут потеряны.',
}: {
  dirty: boolean;
  message?: string;
}) {
  const { logoutGuardRef } = useAuth();
  const [pendingLogout, setPendingLogout] = useState<() => void>();
  const [leaving, setLeaving] = useState(false);
  const guard = dirty && !leaving;
  const blocker = useBlocker(guard);
  useLayoutEffect(() => {
    if (!guard) return;
    // Logout would remove the protected form before the router could block navigation.
    logoutGuardRef.current = (proceed) => setPendingLogout(() => proceed);
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => {
      logoutGuardRef.current = null;
      window.removeEventListener('beforeunload', warn);
    };
  }, [guard, logoutGuardRef]);
  if (!pendingLogout && blocker.state !== 'blocked') return null;

  function stay() {
    setPendingLogout(undefined);
    blocker.reset?.();
  }

  function leave() {
    if (pendingLogout) {
      setLeaving(true);
      setPendingLogout(undefined);
      pendingLogout();
    } else blocker.proceed?.();
  }

  return (
    <Modal title="Выйти без сохранения?" open onClose={stay}>
      <p>{message}</p>
      <div className={styles.actions}>
        <Button onClick={stay}>Остаться</Button>
        <Button variant="secondary" onClick={leave}>
          Выйти без сохранения
        </Button>
      </div>
    </Modal>
  );
}
