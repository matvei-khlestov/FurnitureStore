import {
  ArrowRight,
  ClipboardList,
  Heart,
  KeyRound,
  Pencil,
  ShoppingCart,
  UserRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui';
import button from '../../components/ui/Button.module.css';
import { PATHS } from '../../router/paths';
import type { UserContacts } from '../../types/user.types';
import styles from './ProfileInformation.module.css';

export function ProfileInformation({ user }: { user: UserContacts }) {
  return (
    <>
      <Card>
        <div className={styles.heading}>
          <h2>
            <UserRound aria-hidden="true" />
            Профиль
          </h2>
          <Link className={button.button + ' ' + button.secondary} to={PATHS.editProfile}>
            <Pencil size={17} aria-hidden="true" />
            Изменить профиль
          </Link>
        </div>
        <dl className={styles.contacts}>
          <div>
            <dt>Имя</dt>
            <dd>{user.firstName}</dd>
          </div>
          <div>
            <dt>Фамилия</dt>
            <dd>{user.lastName}</dd>
          </div>
          <div>
            <dt>Электронная почта</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Телефон</dt>
            <dd>{user.phone || 'Не указан'}</dd>
          </div>
        </dl>
        <Link className={styles.password} to={PATHS.changePassword}>
          <KeyRound size={18} aria-hidden="true" />
          Изменить пароль
        </Link>
      </Card>
      <nav className={styles.sections} aria-label="Разделы личного кабинета">
        <Link to={PATHS.orders}>
          <ClipboardList aria-hidden="true" />
          <span>
            Мои заявки<small>Раздел в разработке</small>
          </span>
          <ArrowRight aria-hidden="true" size={19} />
        </Link>
        <Link to={PATHS.favorites}>
          <Heart aria-hidden="true" />
          Избранное
          <ArrowRight aria-hidden="true" size={19} />
        </Link>
        <Link to={PATHS.cart}>
          <ShoppingCart aria-hidden="true" />
          Корзина
          <ArrowRight aria-hidden="true" size={19} />
        </Link>
      </nav>
    </>
  );
}
