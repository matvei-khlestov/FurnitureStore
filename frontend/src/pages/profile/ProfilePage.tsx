import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, Navigate, useLocation, useMatch, useNavigationType } from 'react-router-dom';
import { Alert, Button, Card, Spinner } from '../../components/ui';
import { LogoutButton } from '../../features/auth/LogoutButton';
import { ProfileEditForm } from '../../features/profile/ProfileEditForm';
import { ChangePasswordForm } from '../../features/profile/ChangePasswordForm';
import { ProfileInformation } from '../../features/profile/ProfileInformation';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { PATHS } from '../../router/paths';
import { isProfile } from '../../services/authValidation';
import type { User } from '../../types/user.types';
import styles from './ProfilePage.module.css';

function ProfileContents({ user, token }: { user: User; token: string }) {
  const { refreshUser } = useAuth();
  const state: unknown = useLocation().state;
  const saved =
    useNavigationType() === 'REPLACE' && state && typeof state === 'object' && 'saved' in state
      ? state.saved
      : null;
  const [initial] = useState(user);
  const editing = useMatch(PATHS.editProfile);
  const changing = useMatch(PATHS.changePassword);
  const title = editing
    ? 'Редактирование профиля'
    : changing
      ? 'Изменение пароля'
      : 'Личный кабинет';
  const profile = isProfile(user) ? user : null;
  const needsProfile = !profile || (saved === 'password' && initial === user);
  const { error, retry } = useRequest(needsProfile ? refreshUser : null);
  return (
    <div className={styles.page}>
      <title>{title + ' — FurnitureStore'}</title>
      <nav className={styles.crumbs} aria-label="Хлебные крошки">
        <Link to={PATHS.home}>Главная</Link>
        <ChevronRight size={14} aria-hidden="true" />
        {(editing || changing) && (
          <>
            <Link to={PATHS.profile}>Личный кабинет</Link>
            <ChevronRight size={14} aria-hidden="true" />
          </>
        )}
        <span aria-current="page">{title}</span>
      </nav>
      <div className={styles.title}>
        <h1>{title}</h1>
        {!editing && !changing && <LogoutButton />}
      </div>
      {saved === 'password' && <Alert variant="success">Пароль успешно изменён</Alert>}
      {error ? (
        <div className={styles.feedback}>
          <Alert variant="error">Не удалось загрузить профиль. Попробуйте ещё раз.</Alert>
          <Button onClick={retry}>Повторить загрузку</Button>
        </div>
      ) : !profile || needsProfile ? (
        <Spinner label="Загрузка профиля" />
      ) : editing || changing ? (
        <Card className={styles.form}>
          {editing ? (
            <ProfileEditForm profile={profile} token={token} />
          ) : (
            <ChangePasswordForm token={token} />
          )}
        </Card>
      ) : (
        <>
          <p className={styles.greeting}>Здравствуйте, {profile.firstName}!</p>
          {saved === 'contacts' && <Alert variant="success">Изменения профиля сохранены.</Alert>}
          <ProfileInformation user={profile} />
        </>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { key } = useLocation();
  const { user, accessToken } = useAuth();
  if (user?.role !== 'USER' || !accessToken) return <Navigate to={PATHS.admin} replace />;
  return <ProfileContents key={accessToken + key} user={user} token={accessToken} />;
}
