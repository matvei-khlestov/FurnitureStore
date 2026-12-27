import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Alert, Button, Input, Modal } from '../../components/ui';
import button from '../../components/ui/Button.module.css';
import { useAuth } from '../../hooks/useAuth';
import { fieldText, useForm } from '../../hooks/useForm';
import { PATHS } from '../../router/paths';
import { userService } from '../../services/userService';
import { ProfileConflict } from '../../services/userValidation';
import type { UserProfile } from '../../types/user.types';
import { validateContacts } from '../auth/validation';
import { UnsavedChanges } from './UnsavedChanges';
import { useProfileAction, profileError } from './useProfileAction';
import { normalizeContacts, sameContacts } from './validation';
import styles from './ProfileForm.module.css';

function readContacts(form: FormData) {
  return normalizeContacts({
    firstName: fieldText(form, 'firstName'),
    lastName: fieldText(form, 'lastName'),
    email: fieldText(form, 'email'),
    phone: fieldText(form, 'phone'),
  });
}

export function ProfileEditForm({ profile, token }: { profile: UserProfile; token: string }) {
  const { applyProfile } = useAuth();
  const run = useProfileAction(token);
  const [original, setOriginal] = useState(profile);
  const [dirty, setDirty] = useState(false);
  const [conflict, setConflict] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [failed, setFailed] = useState(false);
  const { formProps, loading, error, errors, succeeded } = useForm(
    readContacts,
    validateContacts,
    async (values) => {
      try {
        const saved = await run((signal) => userService.update(values, token, original, signal));
        applyProfile(saved);
      } catch (cause) {
        if (cause instanceof ProfileConflict) setConflict(cause.message);
        throw cause;
      }
    },
    profileError,
  );

  async function reload() {
    setConfirming(false);
    setReloading(true);
    setFailed(false);
    try {
      const current = await run((signal) => userService.getMe(token, signal));
      applyProfile(current);
      setOriginal(current);
      setDirty(false);
      setConflict('');
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) setFailed(true);
    } finally {
      setReloading(false);
    }
  }

  if (succeeded) return <Navigate to={PATHS.profile} replace state={{ saved: 'contacts' }} />;
  const blocked = loading || reloading;
  const disabled = !dirty || !!conflict || blocked;
  return (
    <>
      <UnsavedChanges dirty={dirty} />
      <form
        {...formProps}
        className={styles.form}
        onInput={(event) => {
          formProps.onInput(event);
          setDirty(
            !sameContacts(
              readContacts(new FormData(event.currentTarget)),
              normalizeContacts(original),
            ),
          );
        }}
        onSubmit={(event) => {
          if (disabled) event.preventDefault();
          else void formProps.onSubmit(event);
        }}
      >
        <fieldset key={original.updatedAt} disabled={blocked} className={styles.fields}>
          <Input
            name="firstName"
            label="Имя"
            required
            autoComplete="given-name"
            defaultValue={original.firstName}
            error={errors.firstName}
          />
          <Input
            name="lastName"
            label="Фамилия"
            required
            autoComplete="family-name"
            defaultValue={original.lastName}
            error={errors.lastName}
          />
          <Input
            name="email"
            label="Электронная почта"
            type="email"
            required
            autoComplete="email"
            autoCapitalize="none"
            defaultValue={original.email}
            error={errors.email}
            hint="После смены почты используйте новый адрес для входа. Другие сеансы и ссылки восстановления станут недействительными."
          />
          <Input
            name="phone"
            label="Телефон (необязательно)"
            type="tel"
            autoComplete="tel"
            defaultValue={original.phone ?? ''}
            error={errors.phone}
          />
        </fieldset>
        {conflict ? (
          <>
            <Alert variant="warning">{conflict}</Alert>
            {failed && (
              <Alert variant="error">
                Не удалось загрузить актуальные данные. Попробуйте ещё раз.
              </Alert>
            )}
            <Button
              variant="secondary"
              loading={reloading}
              onClick={() => (dirty ? setConfirming(true) : void reload())}
            >
              Загрузить актуальные данные
            </Button>
          </>
        ) : (
          error && <Alert variant="error">{error}</Alert>
        )}
        <div className={styles.actions}>
          <Button type="submit" disabled={disabled} loading={loading}>
            Сохранить изменения
          </Button>
          <Link className={button.button + ' ' + button.ghost} to={PATHS.profile}>
            Отмена
          </Link>
        </div>
      </form>
      <Modal
        open={confirming}
        title="Загрузить актуальные данные?"
        onClose={() => setConfirming(false)}
      >
        <p>Ваши несохранённые изменения будут заменены данными из профиля.</p>
        <div className={styles.actions}>
          <Button onClick={() => setConfirming(false)}>Остаться</Button>
          <Button variant="secondary" onClick={() => void reload()}>
            Загрузить
          </Button>
        </div>
      </Modal>
    </>
  );
}
